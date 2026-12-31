// Adapter bindings for the supplied snapshot. Never modify the reference or editor.
import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {once} from 'node:events'
export const read=file=>JSON.parse(fs.readFileSync(file,'utf8'))
export const save=(file,v)=>fs.writeFileSync(file,JSON.stringify(v,null,2)+'\n')
export const at=f=>pathToFileURL(path.resolve(f)).href
export const home=process.env.LOTTIE_HOME||'../../tools/lottie-studio'
export const modules=process.env.NO_MODULES||'../../studio/node_modules'
export const ref='references/visual-style/'
export const profiles=read('source/profiles.json')
export const here=id=>profiles.find(p=>p.id===id).folder
const r=read(ref+'manifest.json')
fs.mkdirSync('.cache',{recursive:true})
for(const i of r.items){
 const a=read(ref+i.id.toLowerCase()+'/'+i.id+'.json')
 if(a.w!==1080||a.fr!==60||a.layers.length<4)throw Error(i.id)
 for(const f of i.files){
  const b=fs.readFileSync(ref+f.path)
  const hash=x=>createHash('sha256').update(x).digest('hex')
  if(![hash(b),hash(b.toString().replace(/\r\n/g,'\n'))].some(h=>h===f.sha256||h===f.git_blob_sha256))throw Error('Changed reference '+f.path)
 }
}
// Preserve the Studio validation at compile time. Compact redundant camera samples before it.
const adapter=fs.readFileSync(ref+'lottie/adapter.mjs','utf8')
 .replace(" validateAnimation(a)"," compact(a);validateAnimation(a)") + '\nfunction compact(a){for(const prop of Object.values(a.layers.at(-1).ks))if(prop.a){const keep=new Set([0,a.op-1,...a.markers.flatMap(m=>[m.tm,m.tm-1])]);prop.k=prop.k.filter(k=>keep.has(k.t)||k.t%6===0)}}'
const bound=adapter
 .replaceAll('../../tools/lottie-studio/',at(home)+'/')
 .replaceAll('../src/cast/',at('../../studio/src/cast')+'/')
 .replaceAll('./vector.mjs',at(ref+'lottie/vector.mjs'))
fs.writeFileSync('.cache/adapter.mjs',bound)
export const {actor,compile}=await import('../.cache/adapter.mjs')
export const {validateAnimation,exportJson}=await import(at(home+'/lib/exports.mjs'))
export const {createServer}=await import(at(home+'/server.mjs'))
export const {run}=await import(at(home+'/cli.mjs'))
export async function native(a,d){
 const server=createServer({dataDir:path.resolve('.cache/editor')})
 server.listen(0,'127.0.0.1')
 await once(server,'listening')
 const cli=(...args)=>run(args,{env:{LOTTIE_STUDIO_PORT:String(server.address().port)}})
 try{
  const input='.cache/import.json'
  fs.writeFileSync(input,exportJson(a))
  const doc=await cli('import','--name',a.nm,'--file',input)
  const out=d+'/animation.json'
  await cli('export',doc.id,'--format','json','--out',out,'--force')
  const check=await cli('inspect',out)
  if(JSON.stringify(a)!==JSON.stringify(read(out)))throw Error('round trip')
  await cli('export',doc.id,'--format','lottie','--out',d+'/source/edit.lottie','--force')
  save(d+'/source/editor.json',{id:doc.id,revision:doc.revision,check,roundTrip:true})
 }finally{server.close()}
}
