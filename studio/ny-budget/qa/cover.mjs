// An alternate portrait composition using the actual Lottie rigs. Render its frame 384.
import {transform,vector} from '../../lottie/vector.mjs'
import {validateAnimation} from '../../../tools/lottie-studio/lib/exports.mjs'
import fs from 'node:fs'
const load=f=>JSON.parse(fs.readFileSync(f,'utf8'))
const main=load('studio/ny-budget/ny-budget.json')
const display=load('studio/ny-ledger/ny-ledger.json').layers.find(l=>l.ind===5)
const words=load('studio/work/title.json')
main.nm='Новогоднее сокращение · обложка · кадр 384'
main.layers=main.layers.filter(l=>l.ind<=7)
const set=(id,props)=>{const l=main.layers.find(l=>l.ind===id);l.ks=transform(props);return l}
set(1,{s:[200,200]})
set(2,{a:[270,0],p:[270,0],s:[106,144]})
set(3,{p:[0,-55]})
set(4,{p:[44,188],s:[80,80],r:-9})
set(5,{p:[0,158]})
set(6,{a:[340,300],p:[145,536],s:[85,85]})
const bot=set(7,{a:[344,355],p:[392,393],s:[35,35],r:6})
bot.op=660
function offset(x){
 if(!x||typeof x!=='object')return
 if(x.a===1&&Array.isArray(x.k)){for(const k of x.k)k.t+=40;return}
 for(const v of Object.values(x))offset(v)
}
offset(bot.shapes)
Object.assign(display,{ind:10,ip:0,op:660,ks:transform({a:[270,386],p:[271,789],s:[79,79],r:-4})})
main.layers.unshift(display)
const ink='#27122c',shade='#a32b3b',cream='#fff0c1'
const {shapes}=vector(({box,p,l,f,group,e})=>{
 group('Заголовок',{r:-3,p:[270,154],a:[270,154]},()=>{
   for(const text of [words.a,words.b]){
    group('Тень',{p:[0,7]},()=>p(text,ink,shade,19))
    p(text,ink,ink,18)
    f(text,[0,80,0,205,'#fff479','#ffd336','#ffae1a'])
   }
   box(137,206,266,48,23,ink,'#fc7745',3)
   f(words.brand,cream)
   l('M111 215L85 200M107 229L73 227M112 242L91 256M429 215L455 200M433 229L467 227M428 242L449 256','#ffe14d',7)
 })
 for(const [x,y,r] of [[37,378,13],[498,528,14],[349,610,9],[61,705,9],[478,871,16]]){
   group('Блик',{p:[x,y],s:[r*8,r*8]},()=>p('M0 -15L4 -4L13 0L4 3L0 15L-4 3L-13 0L-4 -4Z','#fff478',ink,2))
 }
})
main.layers.unshift({ty:4,nm:'Обложка',parent:1,ind:11,ip:0,op:660,st:0,sr:1,ks:transform({}),shapes})
console.log(validateAnimation(main))
fs.writeFileSync('studio/work/cover.json',JSON.stringify(main))
