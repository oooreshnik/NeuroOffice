import fs from 'node:fs'
import {createRequire} from 'node:module'
const slug=process.argv[2]
if(!/^[a-z][a-z0-9-]{0,40}$/.test(slug))throw Error('Invalid scene ID')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const {compile}=createRequire(import.meta.url)('../src/scenes/'+slug+'.cjs')
const dir='../work/'+slug+'/'
const args=process.argv.slice(3)
if(args.length!==0&&args.length!==4)throw Error('Usage: compile.mjs slug [project frames keys output]')
const [project,frames,keys,out]=args.length?args:['../projects/'+slug+'.json',dir+'shots.json','keys.json',dir+'draft.json']
const result=await compile(read(project),read(frames),read(keys))
fs.writeFileSync(out,JSON.stringify(result),args.length?{flag:'wx'}:undefined)
