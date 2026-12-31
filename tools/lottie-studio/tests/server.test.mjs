import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import {createServer} from '../server.mjs'

const animation={v:'5.12.2',fr:60,ip:0,op:120,w:512,h:512,nm:'Synthetic circle',ddd:0,assets:[],layers:[{ddd:0,ind:1,ty:4,nm:'Circle',sr:1,ks:{o:{a:0,k:100},r:{a:0,k:0},p:{a:0,k:[256,256,0]},a:{a:0,k:[0,0,0]},s:{a:0,k:[100,100,100]}},ao:0,shapes:[{ty:'el',p:{a:0,k:[0,0]},s:{a:0,k:[100,100]},d:1,nm:'Ellipse'},{ty:'fl',c:{a:0,k:[0.1,0.8,0.7,1]},o:{a:0,k:100},r:1,nm:'Fill'}],ip:0,op:120,st:0,bm:0}]}
test('actual ephemeral loopback API: CRUD/revision, imports/exports, security controls',async t=>{
 const base=fs.realpathSync.native(os.tmpdir()),root=fs.mkdtempSync(path.join(base,'lottie-http-test-')),publicDir=path.join(root,'public')
 fs.mkdirSync(publicDir);fs.writeFileSync(path.join(publicDir,'index.html'),'<html><body>Fixture</body></html>');fs.writeFileSync(path.join(root,'private.json'),'private');fs.writeFileSync(path.join(publicDir,'blocked.svg'),'<svg/>')
 const server=createServer({dataDir:path.join(root,'data','projects'),publicDir})
 await new Promise((ok,bad)=>{server.once('error',bad);server.listen(0,'127.0.0.1',ok)})
 t.after(async()=>{server.closeAllConnections();await new Promise(r=>server.close(r));if(path.dirname(root)===base&&path.basename(root).startsWith('lottie-http-test-'))fs.rmSync(root,{recursive:true,force:true})})
 const port=server.address().port
 function request(method,pathname,body,headers={}){
  return new Promise((resolve,reject)=>{
   const bytes=body===undefined?null:Buffer.isBuffer(body)?body:Buffer.from(JSON.stringify(body))
   const req=http.request({host:'127.0.0.1',port,method,path:pathname,headers:{...(bytes?{'Content-Type':'application/json','Content-Length':bytes.length}:{}),...headers}},res=>{const parts=[];res.on('data',x=>parts.push(x));res.on('end',()=>{const bytes=Buffer.concat(parts);let value;try{value=JSON.parse(bytes)}catch{};resolve({status:res.statusCode,headers:res.headers,bytes,value})})})
   req.setTimeout(3000,()=>req.destroy(Error('HTTP fixture timed out')));req.on('error',reject);req.end(bytes??undefined)
  })
 }
 const health=await request('GET','/api/health');assert.equal(health.status,200);assert.equal(health.value.ok,true)
 const page=await request('GET','/');assert.equal(page.status,200);assert.match(page.headers['content-security-policy'],/script-src 'self'/)
 assert.equal((await request('GET','/blocked.svg')).status,404)
 assert.equal((await request('GET','/%2e%2e/private.json')).status,400)
 assert.equal((await request('GET','/api/health',undefined,{Host:'attacker.invalid'})).status,403)
 assert.equal((await request('POST','/api/projects',{name:'bad',animation},{Origin:'https://attacker.invalid'})).status,403)
 assert.equal((await request('POST','/api/projects',{name:'bad',animation},{'Content-Type':'text/plain'})).status,415)
 const created=await request('POST','/api/projects',{name:'Fixture',animation});assert.equal(created.status,201,JSON.stringify(created.value));const id=created.value.id
 assert.equal(created.value.revision,1)
 const list=await request('GET','/api/projects');assert.equal(list.value.projects.length,1);assert(!('animation' in list.value.projects[0]))
 const record=await request('GET','/api/projects/'+id);assert.deepEqual(record.value.animation,animation)
 const writes=await Promise.all([request('PUT','/api/projects/'+id,{name:'Writer A',animation,revision:1}),request('PUT','/api/projects/'+id,{name:'Writer B',animation,revision:1})]);assert.deepEqual(writes.map(x=>x.status).sort(),[200,409]);assert.equal(writes.find(x=>x.status===409).value.revision,2)
 const result=await request('POST','/api/import',animation);assert.equal(result.status,200);assert.deepEqual(result.value.animation,animation)
 assert.equal((await request('GET','/api/projects')).value.projects.length,1)
 for(const format of ['json','tgs','lottie']){
  const r=await request('GET','/api/projects/'+id+'/export/'+format)
  assert.equal(r.status,200,format+': '+JSON.stringify(r.value));assert.match(r.headers['content-disposition'],new RegExp('\\.'+format+'"'))
  if(format==='json')assert.deepEqual(JSON.parse(r.bytes),animation)
  else{
   const imported=await request('POST','/api/import',r.bytes,{'Content-Type':format==='tgs'?'application/x-tgsticker':'application/zip'})
   assert.equal(imported.status,200,format+': '+JSON.stringify(imported.value));assert.deepEqual(imported.value.animation,format==='tgs'?{...animation,tgs:1}:animation)
  }
 }
 assert.equal((await request('DELETE','/api/projects/'+id,{revision:1})).status,409)
 assert.equal((await request('DELETE','/api/projects/'+id,{revision:2})).status,200)
 assert.equal((await request('GET','/api/projects/'+id)).status,404)
})
