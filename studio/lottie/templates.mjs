// Build compact, independent library animations from the same models used by Vibro.
import {actor} from './adapter.mjs'
import {transform} from './vector.mjs'
import {perform} from '../../tools/lottie-studio/public/perform.mjs'
import {exportJson} from '../../tools/lottie-studio/lib/exports.mjs'
import fs from 'node:fs'
for(const id of ['chatik','vera']){
 const bot=id==='chatik'
 const shapes=actor(id,{blink:[[0,100],[90,100]],look:[[0,0,0],[90,0,0]],surprise:[[0,0],[90,0]]},[0,0])
 const root=shapes[0].it
 const head=root.find(g=>g.nm===(bot?'turn 348 343':'turn 340 383'))
 head.it[0].nm='gasp'
 if(!bot){
   const mouth=head.it.find(g=>g.nm==='mouth')
   mouth.it[1].nm='speech'
   mouth.it[2].nm='rest'
 }
 const nm=bot?'Чатик':'Вера'
 const l={ty:4,nm,mn:'neurooffice.'+id,ind:1,ip:0,op:180,st:0,sr:1,ks:transform({a:[362,362],p:[362,362]}),shapes}
 perform(l,id,{fps:60,first:0,last:180})
 const a={v:'5.12.2',nm:'Нейроофис · '+nm,fr:60,ip:0,op:180,w:724,h:724,assets:[],layers:[l]}
 const target=new URL('../../tools/lottie-studio/public/library/office-'+id+'.json',import.meta.url)
 const bytes=exportJson(a)
 if(fs.existsSync(target)){
   if(!fs.readFileSync(target).equals(bytes))throw Error('Reference changed. Save a versioned variant instead: '+id)
 }else fs.writeFileSync(target,bytes,{flag:'wx'})
}
