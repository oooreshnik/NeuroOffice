// Rebuild the nine native humans together. No data/projects or catalog writes.
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {spawnSync} from 'node:child_process'
import {validateAnimation} from '../../lib/exports.mjs'

const here=path.dirname(fileURLToPath(import.meta.url))
const studio=path.resolve(here,'../..')
const root=path.resolve(studio,'../..')
const lib=path.join(studio,'public/library')
const check=process.argv[2]==='--check'
if(!check&&process.argv[2]!=='--write')throw Error('Use --check or --write')
const work=path.join(root,'studio/work')
fs.mkdirSync(work,{recursive:true})
const out=fs.mkdtempSync(path.join(work,'cast-'))
const vector=path.join(root,'studio/lottie/vector.mjs')
const actors=['pasha','liza','grisha','misha','albina','artem','kira','semyon','nina']
for(const [file,...args] of [
 ['build-acting.mjs','--cast-dir',path.join(root,'studio/src/cast'),'--studio',studio,'--vector',vector,'--out',out],
 ['build-editing.mjs',root,out,studio],
 ['build-remaining.mjs',root,vector,out]
]){
 const result=spawnSync(process.execPath,[path.join(here,file),...args],{encoding:'utf8'})
 if(result.status!==0)throw result.error||Error(result.stderr)
}
const files=actors.flatMap(id=>['','-gesture','-nod','-surprise'].map(action=>'office-'+id+action+'.json'))
for(const file of files)validateAnimation(JSON.parse(fs.readFileSync(path.join(out,file),'utf8')))
let changed=0
for(const file of files){
 const src=path.join(out,file),dst=path.join(lib,file)
 if(fs.readFileSync(src).equals(fs.readFileSync(dst)))continue
 changed++
 if(!check)fs.copyFileSync(src,dst)
}
if(check&&changed)throw Error(changed+' differences. Review '+out)
console.log(files.length+' checked, '+changed+' written. Build directory: '+out)
