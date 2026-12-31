import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {makeStore,validateDocument} from '../lib/store.mjs'
const animation=()=>({v:'5.12.2',fr:30,ip:0,op:60,w:512,h:512,layers:[]})
function fixture(t){
 const base=fs.realpathSync.native(os.tmpdir()),root=fs.mkdtempSync(path.join(base,'lottie-store-test-'))
 t.after(()=>{if(path.dirname(root)===base&&path.basename(root).startsWith('lottie-store-test-'))fs.rmSync(root,{recursive:true,force:true})})
 return root
}
test('revisioned CRUD exact id, stable name, stale write does not touch disk',t=>{
 const dir=fixture(t),s=makeStore({dataDir:dir})
 const a=s.create({name:'Чатик',animation:animation()})
 assert.equal(a.revision,1);assert.match(a.id,/^project-[a-f0-9]{12}$/);assert.equal(s.list()[0].id,a.id)
 const b=s.update(a.id,{name:'Чатик 2',animation:animation(),revision:1})
 assert.equal(b.revision,2);assert.equal(s.get(a.id).name,'Чатик 2')
 assert.throws(()=>s.update(a.id,{name:'Stale',animation:animation(),revision:1}),e=>e.status===409&&e.revision===2)
 assert.equal(s.get(a.id).revision,2);assert.throws(()=>s.get('../other'),e=>e.status===404)
 assert.throws(()=>s.remove(a.id,1),e=>e.status===409);assert.equal(s.remove(a.id,2).deleted,true)
 assert.equal(s.list().length,0)
})
test('untrusted animation expressions, external/SVG/traversal assets and malformed metadata rejected safely',()=>{
 for(const a of [
  {...animation(),layers:[{ks:{o:{k:100,x:'alert(1)'}}}]},
  {...animation(),assets:[{p:'evil.svg',u:'assets/'}]},
  {...animation(),assets:[{p:'https://remote.invalid/x.png'}]},
  {...animation(),assets:[{p:'../secret.png',u:'assets/'}]},
  {...animation(),assets:[{p:'data:image/svg+xml;base64,abc',e:1}]},
  {...animation(),fonts:{list:[{fPath:'https://remote.invalid/font.woff'}]}},
  {...animation(),fr:0},
  JSON.parse('{"v":"5.0","w":512,"h":512,"fr":30,"ip":0,"op":60,"layers":[],"__proto__":{}}')
 ])assert.throws(()=>validateDocument(a),e=>e.status===400)
 assert.doesNotThrow(()=>validateDocument({...animation(),assets:[{u:'assets/',p:'local.png'}]}))
 assert.doesNotThrow(()=>validateDocument({...animation(),assets:[{e:1,p:'data:image/png;base64,AAAA'}]}))
})
