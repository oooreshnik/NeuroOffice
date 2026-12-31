import fs from 'node:fs'
import {createRequire} from 'node:module'
const slug=process.argv[2]
if(!/^[a-z][a-z0-9-]{0,40}$/.test(slug))throw Error('Invalid scene ID')
const read=file=>JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
const {compile}=createRequire(import.meta.url)('../src/scenes/'+slug+'.cjs')
const dir='../work/'+slug+'/'
const result=await compile(read('../projects/'+slug+'.json'),read(dir+'shots.json'),read('keys.json'))
fs.writeFileSync(dir+'draft.json',JSON.stringify(result))
