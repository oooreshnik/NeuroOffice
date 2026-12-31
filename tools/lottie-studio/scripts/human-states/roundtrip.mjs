// No project database or network required. Operate on fresh in-memory copies.
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {exportJson,exportLottie,importLottie} from '../../lib/exports.mjs'
import {perform} from '../../public/perform.mjs'

const library=new URL('../../public/library/',import.meta.url)
const read=name=>JSON.parse(fs.readFileSync(new URL(name+'.json',library),'utf8'))
const digest=doc=>createHash('sha256').update(JSON.stringify(doc)).digest('hex')
const report={}
const check=(id,doc)=>{
 assert.deepEqual(JSON.parse(exportJson(doc)),doc)
 assert.deepEqual(importLottie(exportLottie(doc)),doc)
 report[id]=digest(doc)
}
for(const {id,native,actions} of read('office-cast').characters){
 const base='office-'+id
 check(base,read(base))
 for(const action of Object.keys(actions)){
   const key=base+'-'+action
   const doc=read(native?key:base)
   if(!native)perform(doc.layers[0],id,{fps:doc.fr,first:doc.ip,last:doc.op,action})
   check(key,doc)
 }
}
const checksums=new URL('./sha256.json',import.meta.url)
if(process.argv[2]==='--update')fs.writeFileSync(checksums,JSON.stringify(report,null,2)+'\n')
else assert.deepEqual(report,JSON.parse(fs.readFileSync(checksums,'utf8')))
console.log(Object.keys(report).length+' documents validated (JSON, dotLottie, SHA-256)')
