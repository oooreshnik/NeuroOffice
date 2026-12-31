import fs from 'node:fs'
import {vector,keys,fixed,transform} from './vector.mjs'
import chatik from '../src/cast/trio/chatik.cjs'
import vera from '../src/cast/trio/vera.cjs'
import {compose} from '../../tools/lottie-studio/public/recipes.mjs'
import {validateAnimation} from '../../tools/lottie-studio/lib/exports.mjs'
import {nativeActor, nativeActorIds} from './actor-rig.mjs'
export {actorCapabilities} from './actor-rig.mjs'

const read=name=>JSON.parse(fs.readFileSync(new URL('../../tools/lottie-studio/public/'+name,import.meta.url)))
export function libraryStar(){
 const star=read('library/ready.json').layers[0].shapes.find(s=>s.nm==='warm star')
 return star.it[0]
}
// Retarget the Studio's named gestures to the pivots of the series, in output frames.
export function recipe(preset,part,channel,start,end,energy=100){
 const clip=compose(read('references/chatik-launch-original.json'),{preset,seconds:3,energy})
 let found
 function visit(v){
   if(!v||typeof v!=='object'||found)return
   if(v.ty==='gr'&&v.nm===part)found=v.it.find(i=>i.ty==='tr')?.[channel]
   else Object.values(v).forEach(visit)
 }
 visit(clip.layers)
 if(!found?.a)throw Error('Missing motion '+part)
 return found.k.map(k=>[start+(end-start)*k.t/clip.op,...k.s])
}
const neutral={talk:0,gesture:0,look:0,lift:0,blink:0,bob:0,tilt:0,brow:0}
export function actor(id,pose,speech){
 if(nativeActorIds.includes(id))return nativeActor(id,pose,speech)
 const bot=id==='chatik',art={chatik,vera}[id]
 if(!art)throw Error('No vector adapter for '+id)
 const rig=vector(api=>art(api,neutral)),ctrl=rig.control
 const set=(name,prop,rows)=>{if(rows)ctrl(name)[prop]=keys(rows)}
 set(bot?'turn 348 343':'turn 340 383','r',pose.tilt)
 set(bot?'turn 613 376':'turn 606 496','r',pose.gesture)
 if(bot){
   // Keep hand and arm on the same shoulder pivot. Preserve the wrist's secondary rotation.
   for(const [arm,hand,a,track] of [['thumb-arm','thumb',[235,550],pose.thumb],['waving-arm','shift -10 0',[446,510],pose.raise]]){
     for(const name of [arm,hand]){
       const t=ctrl(name)
       const offset=t.p.k
       // Retract the flexible hose, keeping the wrist and glove connection at the tip.
       const retract=pose.retract??0
       if(name==='thumb-arm')t.s=fixed([100*(1-retract),100])
       t.a=fixed([a[0]-offset[0]-(name==='thumb'?(235-86)*retract:0),a[1]-offset[1]])
       t.p=fixed(a)
       if(track)t.r=keys(track)
     }
   }
   set('turn 363 493','r',pose.tie)
   set('eyes','p',pose.look)
   const ant=ctrl('antenna')
   ant.a=ant.p=fixed([353,148]);set('antenna','r',pose.antenna)
 }else{
   // The original spectacles group also draws the nose. Only the frame can slide.
   const glasses=rig.named.glasses
   const head=rig.named['turn 340 383'].it
   head.splice(head.indexOf(glasses),0,...glasses.it.splice(0,2))
   set('brows','p',pose.brow)
   set('glasses','p',pose.glasses)
   // Only pupils track the phone, leaving the sclera inside the spectacles.
   for(const pivot of ['304 276','441 256']){
     const eye=rig.named['turn '+pivot]
     for(const g of eye.it.slice(0,2))g.it.at(-1).p=keys(pose.look)
   }
 }
 for(const pivot of bot?['275 272','421 279']:['304 276','441 256'])
   set('scale '+pivot,'s',pose.blink.map(([t,h])=>[t,100,h]))
 const [x,y]=bot?[344,355]:[402,355]
 const mouth=ctrl('mouth')
 mouth.a=mouth.p=fixed([x,y])
 // Swap in the speaking drawing while preserving the original resting smile.
 const open=bot?null:vector(api=>art(api,{...neutral,talk:.68})).named.mouth
 if(open)rig.named.mouth.it.unshift(open)
 const size=speech.map((m,i)=>[i,100-24*m,bot?37+94*m:100])
 if(open){
   const smile=rig.named.mouth.it[1].it.at(-1)
   const frown=vector(({l})=>l('M372 369Q400 341 434 359','#1c1028',8)).shapes[0]
   rig.named.mouth.it.unshift(frown)
   open.it.at(-1).a=open.it.at(-1).p=fixed([x,y])
   open.it.at(-1).s=keys(speech.map((m,i)=>[i,100,26+85*m]),true)
   open.it.at(-1).o=keys(speech.map((m,i)=>[i,m>.065?100:0]),true)
   const impatient=i=>pose.frown?.some(([a,b])=>i>=a&&i<b)
   smile.o=keys(speech.map((m,i)=>[i,m>.065||impatient(i)?0:100]),true)
   frown.it.at(-1).o=keys(speech.map((m,i)=>[i,m<=.065&&impatient(i)?100:0]),true)
 }else mouth.s=keys(size,true)
 if(pose.surprise){
   const swap=pose.surprise
   mouth.o=keys(swap.map(([t,o])=>[t,100-o]))
   const gasp=vector(({e})=>e(x,y,bot?16:12,bot?21:15,'#451935',bot?'#fff5d5':'#1c1028',5)).shapes[0]
   gasp.it.at(-1).o=keys(swap)
   if(bot)gasp.it.at(-1).s=keys(speech.map((m,i)=>[i,100-22*m,72+74*m]),true)
   gasp.it.at(-1).p=gasp.it.at(-1).a=fixed([x,y])
   rig.named[bot?'turn 348 343':'turn 340 383'].it.unshift(gasp)
 }
 return rig.shapes
}
export function compile(project,frames,mouth,stage,fps=60){
 const n=frames.length
 if(project.fps!==30||frames.some(f=>f.fade)||mouth.length!==n)throw Error('Expected 30fps hard cuts and one envelope per output frame')
 const layers=[]
 function layer(nm,shapes,k={},parent=1,ip=0,op=n){
   const ind=layers.length+1
   layers.unshift({ty:shapes?4:3,ind,nm,ip,op,st:0,sr:1,ks:transform(k),...(parent?{parent}:{}),...(shapes?{shapes}:{})})
   return ind
 }
 // 540x960 Motion Studio coordinates. A frame-accurate transform also preserves hard cuts.
 const cam=fn=>keys(frames.map(({cam},i)=>[i,...fn(...cam)]),true)
 layer('Камера',null,{a:cam((s,x,y)=>[x,y]),p:[540,960],s:cam(s=>[s*200,s*200]),r:cam((s,x,y,r)=>[r])},0)
 const marks=project.cuts.map((c,i)=>({tm:project.cuts.slice(0,i).reduce((a,c)=>a+c.length,0),cm:c.name,dr:c.length}))
 for(const f of project.hits)frames.forEach(({f:t},i)=>{if(Math.floor(t)===f)marks.push({tm:i,dr:1,cm:'hit '+f})})
 stage({layer,frames,marks,voice:id=>mouth.map(m=>m[id]??0),project})
 const a={v:'5.12.2',nm:project.title,w:1080,h:1920,fr:30,ip:0,op:n,ddd:0,assets:[],layers,markers:marks}
 if(![30,60].includes(fps))throw Error('Use 30 or 60 fps')
 if(fps===60){
   // Extend the authoring timebase, not the output frames. No interpolation across cuts.
   const edges=new Set(marks.filter(m=>m.dr>1).map(m=>m.tm-1))
   function retime(v){
     if(!v||typeof v!=='object')return
     if(v.a===1&&Array.isArray(v.k)){
       for(const key of v.k)key.t*=2
     }else Object.values(v).forEach(retime)
   }
   for(const l of layers){
     if(l.ind===1)for(const prop of Object.values(l.ks))
       if(prop.a===1)for(const k of prop.k)if(edges.has(k.t))k.h=1
     retime(l);l.ip*=2;l.op*=2;l.st*=2
   }
   for(const m of marks){m.tm*=2;m.dr*=2}
   a.op*=2;a.fr=60
 }
 validateAnimation(a)
 return a
}
