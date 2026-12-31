// Run from tools/lottie-studio. Usage and compatibility in docs/HANDOFF.md.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {validateAnimation,exportJson} from '../lib/exports.mjs'
import {perform} from '../public/perform.mjs'
import assert from 'node:assert/strict'
const dir=fileURLToPath(new URL('../public/library/',import.meta.url))
const read=f=>JSON.parse(fs.readFileSync(f,'utf8').replace(/^\uFEFF/,''))
const index=read(dir+'index.json')
const [cmd,src,meta]=process.argv.slice(2)
const save=(name,bytes)=>fs.writeFileSync(name,bytes,{flag:'wx'})
const ident=/^[a-z][a-z0-9-]{0,40}$/
const kinds=['pose','emotion','gesture','motion']
function validate(entry,a){
 const info=validateAnimation(a)
 assert.ok(a.ip===0&&Number.isInteger(a.op),'Use an integer zero-based timeline')
 assert.ok([entry.character,entry.action].every(id=>typeof id==='string'&&ident.test(id))&&kinds.includes(entry.kind),'Invalid character/action/kind')
 assert.ok(Number.isInteger(entry.version)&&entry.version>0)
 assert.equal(entry.id,[entry.character,'v'+entry.version,entry.kind,entry.action].join('-'))
 assert.ok(entry.name?.trim()&&entry.description?.trim()&&entry.compatibility?.trim())
 assert.ok(Array.isArray(entry.points)&&entry.points.length>0)
 let prev=-1
 for(const [f,label] of entry.points){
   assert.ok(Number.isInteger(f)&&f>prev&&f<a.op&&label.trim(),'Points must be ordered [frame,label] pairs')
   prev=f
 }
 assert.equal(entry.fps,info.fps)
 assert.equal(entry.frames,info.frames)
 assert.equal(entry.duration,info.duration)
}
if(cmd==='example'){
 const a=read(dir+'office-vera.json')
 perform(a.layers[0],'vera',{first:0,last:a.op,fps:a.fr,action:'nod'})
 a.layers[0].studioAction='nod'
 a.nm='Вера · Кивок'
 save(src,exportJson(a))
}else if(cmd==='add'){
 const a=read(src),m=read(meta),{character,version,kind,action,name,description,points,compatibility}=m
 const id=[character,'v'+version,kind,action].join('-')
 const {fps,frames,duration}=validateAnimation(a)
 const file='/library/'+id+'.json',preview='/library/'+id+'-preview.png'
 const entry={id,character,version,kind,action,name,description,points,compatibility,file,preview,fps,frames,duration}
 validate(entry,a)
 assert.ok(!index.samples.some(x=>x.id===id),'Already registered. Choose a new action or version.')
 const img=dir+id+'-preview.png',json=dir+id+'.json'
 assert.ok(!fs.existsSync(img)&&!fs.existsSync(json),'Asset already exists')
 const frame=points[Math.floor(points.length/2)][0]
 const result=spawnSync(process.execPath,[fileURLToPath(new URL('./player.mjs',import.meta.url)),src,'192',String(frame)],{maxBuffer:8*1024*1024})
 if(result.status!==0)throw Error(result.stderr?.toString()||String(result.error))
 assert.ok(result.stdout.subarray(1,4).toString()==='PNG')
 save(img,result.stdout);save(json,exportJson(a))
 index.samples.push(entry)
 fs.writeFileSync(dir+'index.json',JSON.stringify(index,null,2)+'\n')
 console.log(id)
}else if(cmd==='check'){
 const seen=new Set()
 for(const e of index.samples){
   assert.ok(!seen.has(e.id)&&/^[a-z0-9-]+$/.test(e.id),e.id)
   seen.add(e.id)
   assert.equal(e.file,'/library/'+e.id+'.json')
   assert.equal(e.preview,'/library/'+e.id+'-preview.png')
   assert.equal(fs.readFileSync(dir+e.id+'-preview.png').subarray(1,4).toString(),'PNG')
   const a=read(dir+e.id+'.json')
   if('character' in e||'version' in e||'points' in e)validate(e,a)
   else validateAnimation(a)
 }
 console.log(seen.size,'validated Studio assets')
}else throw Error('Use example OUTPUT.json | add CLIP.json METADATA.json | check')
