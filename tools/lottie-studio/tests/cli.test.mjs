import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import os from 'node:os'
import {fileURLToPath} from 'node:url'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {gunzipSync} from 'node:zlib'
import {createServer} from '../server.mjs'
import {parse,run} from '../cli.mjs'

const project=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),exec=promisify(execFile)
const p=k=>({a:0,k})
function fixtureAnimation(){return {v:'5.12.2',fr:60,ip:0,op:120,w:512,h:512,nm:'Synthetic circle',ddd:0,assets:[],layers:[{ddd:0,ind:1,ty:4,nm:'Circle',sr:1,ks:{o:p(100),r:p(0),p:p([256,256,0]),a:p([0,0,0]),s:p([100,100,100])},ao:0,shapes:[{ty:'gr',nm:'Circle group',it:[{ty:'el',nm:'Circle',d:1,p:p([0,0]),s:p([90,90])},{ty:'fl',nm:'Fill',c:p([0.1,0.8,0.7,1]),o:p(100),r:1},{ty:'tr',p:p([0,0]),a:p([0,0]),s:p([100,100]),r:p(0),o:p(100),sk:p(0),sa:p(0)}]}],ip:0,op:120,st:0,bm:0}]}}
const command=(args,env)=>exec(process.execPath,[path.join(project,'cli.mjs'),...args],{cwd:project,env:{...process.env,...env},windowsHide:true,timeout:30000,maxBuffer:8*1024*1024,encoding:'utf8'}).then(x=>JSON.parse(x.stdout))
async function rejected(args,env,expected,exit){await assert.rejects(command(args,env),e=>{const err=JSON.parse(e.stderr);return err.error===expected&&(exit===undefined||e.code===exit)})}

test('strict CLI parsing rejects traversal, extra arguments, unknown options and missing revision',()=>{
 assert.throws(()=>parse(['get','../other']),e=>e.code==='USAGE')
 assert.throws(()=>parse(['update','project-1','--file','animation.json']),e=>e.code==='USAGE')
 assert.throws(()=>parse(['export','project-1','--format','exe','--out','x']),e=>e.code==='USAGE')
 assert.throws(()=>parse(['list','--url','http://example.invalid']),e=>e.code==='USAGE')
 assert.throws(()=>parse(['get','project-1','--force']),e=>e.code==='USAGE')
 assert.throws(()=>parse(['delete','project-1']),e=>e.code==='USAGE')
})

test('real isolated HTTP server + actual CLI process: create/get/list/update/conflict/export/import/restart',async t=>{
 const temp=fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'lottie-cli-fixture-')),data=path.join(temp,'data')
 const server=createServer({dataDir:data,publicDir:path.join(project,'public')})
 await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
 const env={LOTTIE_STUDIO_PORT:String(server.address().port)}
 t.after(async()=>{server.closeAllConnections?.();await new Promise(ok=>server.close(ok));const resolved=fs.realpathSync.native(temp);if(path.dirname(resolved)===fs.realpathSync.native(os.tmpdir())&&path.basename(resolved).startsWith('lottie-cli-fixture-'))fs.rmSync(resolved,{recursive:true,force:true})})
 const first=fixtureAnimation(),input=path.join(temp,'input.json');fs.writeFileSync(input,JSON.stringify(first))
 const health=await command(['health'],env);assert.equal(health.ok,true)
 assert.deepEqual((await command(['list'],env)).projects,[])
 const offline=await command(['inspect',input],{LOTTIE_STUDIO_PORT:'1'});assert.equal(offline.animation.width,512);assert.equal(offline.animation.frames,120);assert.equal(offline.tgs.eligible,true)
 const created=await command(['create','--name','Synthetic circle','--file',input],env);assert.equal(created.revision,1);assert(created.id)
 const fetched=await command(['get',created.id],env);assert.deepEqual(fetched.animation,first)
 assert.equal((await command(['list'],env)).projects[0].id,created.id)
 const copy=path.join(temp,'copy.json'),got=await command(['get',created.id,'--out',copy],env);assert.equal(got.revision,1);assert.equal(JSON.parse(fs.readFileSync(copy,'utf8')).nm,'Synthetic circle')
 await rejected(['get',created.id,'--out',copy],env,'OUTPUT_EXISTS',1)
 const second=fixtureAnimation();second.nm='Updated circle';fs.writeFileSync(input,JSON.stringify(second))
 const updated=await command(['update',created.id,'--revision','1','--file',input],env);assert.equal(updated.revision,2);assert.equal(updated.name,created.name)
 await rejected(['update',created.id,'--revision','1','--file',input],env,'REVISION_CONFLICT',3)
 await rejected(['update',created.id,'--revision','1','--name','Stale name','--file',input],env,'REVISION_CONFLICT',3)
 assert.equal((await command(['get',created.id],env)).animation.nm,'Updated circle')
 await command(['get',created.id,'--out',copy,'--force'],env);assert.equal(JSON.parse(fs.readFileSync(copy,'utf8')).nm,'Updated circle')
 const hard=path.join(temp,'hard.json');fs.linkSync(copy,hard);await rejected(['get',created.id,'--out',copy,'--force'],env,'UNSAFE_OUTPUT',1);fs.unlinkSync(hard)
 const paths={}
 for(const format of ['json','tgs','lottie']){const file=path.join(temp,'export.'+format);paths[format]=file;const result=await command(['export',created.id,'--format',format,'--out',file],env);assert.equal(result.format,format);assert.equal(result.output.bytes,fs.statSync(file).size);assert.match(result.output.sha256,/^[a-f0-9]{64}$/)}
 assert.equal(JSON.parse(fs.readFileSync(paths.json,'utf8')).nm,'Updated circle')
 assert.equal(JSON.parse(gunzipSync(fs.readFileSync(paths.tgs))).w,512)
 assert.equal(fs.readFileSync(paths.lottie).subarray(0,2).toString(),'PK')
 for(const format of ['json','tgs','lottie']){const record=await command(['import','--name','Synthetic '+format,'--file',paths[format]],env);assert.equal(record.revision,1);assert.equal((await command(['get',record.id],env)).animation.w,512)}
 const inspect=await command(['inspect','--id',created.id],env);assert.equal(inspect.revision,2);assert.equal(inspect.animation.fps,60)
 assert.equal((await command(['inspect',paths.tgs],env)).animation.width,512)
 assert.equal((await command(['inspect',paths.lottie],env)).animation.width,512)
 const malformed=path.join(temp,'malformed.json');fs.writeFileSync(malformed,'{"v":');await rejected(['create','--name','Invalid','--file',malformed],env,'INVALID_JSON',1)
 const unsafe=fixtureAnimation();unsafe.layers[0].ks.p.x='alert(1)';fs.writeFileSync(malformed,JSON.stringify(unsafe));await rejected(['create','--name','Invalid','--file',malformed],env,'UNSAFE_EXPRESSION',1)
 assert.equal((await command(['list'],env)).projects.length,4)
 assert.throws(()=>parse(['get',created.id+'%2fother']))
 await assert.rejects(run(['health'],{env:{LOTTIE_STUDIO_PORT:'http://evil.invalid'}}),e=>e.code==='USAGE')
 // reopen independent store instance, proving persisted revisions without touching actual project data
 const again=createServer({dataDir:data,publicDir:path.join(project,'public')})
 await new Promise(ok=>again.listen(0,'127.0.0.1',ok))
 try{assert.equal((await command(['get',created.id],{LOTTIE_STUDIO_PORT:String(again.address().port)})).revision,2)}finally{again.closeAllConnections?.();await new Promise(ok=>again.close(ok))}
})
