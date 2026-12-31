import test from 'node:test'
import assert from 'node:assert/strict'
import {gunzipSync,gzipSync} from 'node:zlib'
import {spawnSync} from 'node:child_process'
import {validateAnimation,validateTgs,exportJson,exportTgs,exportLottie,importTgs,importLottie,LIMITS,FormatError} from '../lib/exports.mjs'
const prop=k=>({a:0,k})
const tr={ty:'tr',p:prop([0,0]),a:prop([0,0]),s:prop([100,100]),r:prop(0),o:prop(100)}
const fixture=()=>({v:'5.9.0',fr:60,ip:0,op:120,w:512,h:512,ddd:0,assets:[],layers:[{ty:4,ind:1,ip:0,op:120,st:0,sr:1,ddd:0,ks:{p:prop([256,256,0]),a:prop([0,0,0]),s:prop([100,100,100]),r:prop(0),o:prop(100)},shapes:[{ty:'gr',it:[{ty:'el',p:prop([0,0]),s:prop([120,80])},{ty:'fl',c:prop([.1,.8,.6,1]),o:prop(100)},structuredClone(tr)]}]}]})
const failure=(fn,code)=>assert.throws(fn,e=>e instanceof FormatError&&(!code||e.code===code))
test('JSON metadata and preservation',()=>{const a=fixture(),m=validateAnimation(a);assert.deepEqual([m.width,m.height,m.fps,m.frames,m.duration,m.layerCount],[512,512,60,120,2,1]);assert.deepEqual(JSON.parse(exportJson(a)),a)})
test('actual gzip and strict TGS',()=>{const a=fixture();let t=exportTgs(a);assert(t.length<=65536);assert.deepEqual(JSON.parse(gunzipSync(t)),{...a,tgs:1});assert.equal(validateTgs(a).compressedBytes,t.length);assert.equal(importTgs(t).tgs,1);assert.equal(a.tgs,undefined)})
test('actual v2 ZIP manifest/layout and independent Python ZIP verification',()=>{const a=fixture(),b=exportLottie(a);assert.equal(b.readUInt32LE(0),0x04034b50);assert.deepEqual(importLottie(b),a)
 const p=spawnSync('python',['-c',"import sys,io,zipfile,json; z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read())); assert z.testzip() is None; assert sorted(z.namelist())==['a/animation.json','manifest.json']; m=json.loads(z.read('manifest.json')); assert m['version']=='2' and m['animations']==[{'id':'animation'}]; print(json.loads(z.read('a/animation.json'))['w'])"],{input:b,encoding:'utf8',windowsHide:true})
 assert.equal(p.status,0,p.stderr);assert.equal(p.stdout.trim(),'512')
})
test('untrusted external assets, expressions, script strings, prototypes, cycles, bounds',()=>{for(const modify of [a=>a.assets.push({id:'asset',p:'x.png',u:'https://example.com/'}),a=>a.layers[0].ks.p.x='eval("code")',a=>a.layers[0].nm='javascript:alert(1)',a=>Object.defineProperty(a,'foo',{get(){throw Error('must not run')},enumerable:true}),a=>a.loop=a,a=>a.w=Infinity,a=>a.op=5000,a=>a.layers[0].ty=2,a=>a.layers[0].masksProperties=[{}]]){let a=fixture();modify(a);failure(()=>validateAnimation(a))}
 const a=fixture();a.nested={};let p=a.nested;for(let i=0;i<40;i++){p.x={};p=p.x}failure(()=>validateAnimation(a),'resource-limit')
 let b=fixture();b.metadata=JSON.parse('{"__proto__":{"bad":1}}');failure(()=>exportJson(b),'unsafe-property')
})
test('TGS constraints: canvas, fps, duration, unsupported feature, actual endpoint and geometry proof',()=>{
 for(const [modify,code] of [[a=>a.w=511,'tgs-canvas'],[a=>a.fr=30,'tgs-timeline'],[a=>a.op=181,'tgs-timeline'],[a=>a.layers[0].ks.p.k=[500,256,0],'tgs-outside-canvas'],[a=>a.layers[0].ks.p={a:1,k:[{t:0,s:[256,256,0]},{t:120,s:[270,256,0]}]},'tgs-loop'],[a=>a.layers[0].shapes[0].it.push({ty:'sr',p:prop([0,0])}),'tgs-feature']]){const a=fixture();modify(a);failure(()=>exportTgs(a),code)}
 const a=fixture();a.layers[0].ks.p={a:1,k:[{t:0,s:[256,256,0],o:{x:[.3],y:[.3]},i:{x:[.7],y:[.7]}},{t:60,s:[260,240,0],o:{x:[.3],y:[.3]},i:{x:[.7],y:[.7]}},{t:120,s:[256,256,0]}]};assert(validateTgs(a).tgs)
 a.layers[0].ks.p.k[0].o.y=[1.2];failure(()=>exportTgs(a),'tgs-easing')
})
test('strict import denies malformed/oversize and path tampering',()=>{
 failure(()=>importTgs(Buffer.from('not gzip')),'invalid-tgs')
 failure(()=>importTgs(gzipSync(Buffer.alloc(LIMITS.json+1,65))),'invalid-tgs')
 const b=Buffer.from(exportLottie(fixture()));const i=b.indexOf(Buffer.from('a/animation.json'));b.write('../animation.jso',i,'utf8');failure(()=>importLottie(b))
 failure(()=>importLottie(Buffer.from('not zip')))
 const broken=Buffer.from(exportLottie(fixture()));broken[50]^=255;failure(()=>importLottie(broken))
})
