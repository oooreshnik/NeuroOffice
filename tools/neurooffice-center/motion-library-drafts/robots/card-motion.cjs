'use strict'
// Whole-card animation ONLY. Reference portraits retain their original number,
// background, accessories, silhouette and pixels; never infer missing limbs.
const path=require('node:path'),fs=require('node:fs')
const ids=['planchik','fact','iskra','bukva','buffer','econom','tick','zen']
const neutral={x:0,y:0,scale:1,angle:0,alpha:1}
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:0))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}
const beat=(u,a,b,c)=>u<a||u>c?0:u<b?smooth((u-a)/(b-a)):1-smooth((u-b)/(c-b))
const sin=(u,n=1)=>Math.sin(2*Math.PI*u*n)
const lerp=(a,b,t)=>a+(b-a)*t
const personality={planchik:.63,fact:.56,iskra:1.2,bukva:.45,buffer:.76,econom:.55,tick:1.05,zen:.30}
const profile={
 'card-idle':{label:'Карточка · спокойное ожидание',frames:120,loop:true,fn:(u,k)=>({y:.026*k*sin(u,2),angle:1.4*k*sin(u)})},
 'card-greeting':{label:'Карточка · приветственное покачивание',frames:60,loop:false,fn:(u,k)=>{const e=beat(u,0,.23,1);return {y:-.07*k*e,angle:7*k*e*sin(u,2),scale:1+.035*e}}},
 'card-think':{label:'Карточка · наклон в раздумье',frames:96,loop:true,fn:(u,k)=>{const e=beat(u,0,.40,1);return {angle:-8*k*e,y:-.024*e,scale:1+.018*e}}},
 'card-react':{label:'Карточка · быстрый отскок',frames:45,loop:false,fn:(u,k)=>{const a=beat(u,.03,.18,.63),b=beat(u,.60,.75,1);return {scale:1+.10*k*a-.035*b,angle:-6*k*a+2*b,y:-.085*k*a+.025*b}}},
 'card-enter':{label:'Карточка · мягкий вход',frames:60,loop:false,from:'offscreen-left',fn:u=>({x:-1.25*(1-smooth(u)),alpha:smooth(Math.min(1,u*2)),angle:-6*(1-smooth(u))})},
 'card-exit':{label:'Карточка · мягкий выход',frames:54,loop:false,to:'offscreen-right',fn:u=>({x:1.25*smooth(u),alpha:1-smooth(Math.max(0,(u-.55)/.45)),angle:5*smooth(u)})},
 'card-celebrate':{label:'Карточка · радостный скачок',frames:66,loop:false,fn:(u,k)=>{const a=beat(u,0,.22,.48),b=beat(u,.48,.65,1);return {y:-k*(.1*a+.07*b),angle:6*k*a-4*k*b,scale:1+.055*(a+b)}}},
 'card-work':{label:'Карточка · рабочий ритм',frames:96,loop:true,fn:(u,k)=>({angle:2.3*k*sin(u,4),y:.023*k*sin(u,4),scale:1+.012*k*(1-Math.cos(2*Math.PI*u*2))})},
 'card-settle':{label:'Карточка · мягкий возврат',frames:30,loop:false,from:'previous-card-transform',fn:(u,k,o)=>Object.fromEntries(Object.entries(neutral).map(([p,v])=>[p,lerp(Number.isFinite(o.fromPose?.[p])?o.fromPose[p]:v,v,smooth(u))]))}
}
function parse(id){const [characterId,action,...rest]=String(id).split('.');if(rest.length||!ids.includes(characterId)||!Object.hasOwn(profile,action))throw Error('Unknown reference-card motion: '+id);return {characterId,action,clip:profile[action]}}
function sample(id,frame,o={}){
 const {characterId,action,clip:c}=parse(id);if(!Number.isFinite(frame))throw Error('frame must be finite')
 const f=c.loop?((Math.floor(frame)%c.frames)+c.frames)%c.frames:clamp(Math.floor(frame),0,c.frames-1),u=f/(c.loop?c.frames:c.frames-1)
 const raw={...neutral,...c.fn(u,personality[characterId],o)},limits={x:[-1.5,1.5],y:[-.4,.4],scale:[.7,1.25],angle:[-25,25],alpha:[0,1]}
 const pose=Object.fromEntries(Object.keys(neutral).map(p=>[p,clamp(raw[p],...limits[p])||0]))
 return {characterId,clipId:id,frame:f,pose,prototype:true}
}
const cache=new Map()
function loadPortrait(id,o){
 if(o.portrait)return o.portrait
 if(!o.repoRoot)throw Error('Pass repoRoot or original portrait image')
 const root=path.resolve(o.repoRoot),file=path.join(root,'cast','robots',id,'portrait.png')
 if(!cache.has(file))throw Error('Call await preload(repoRoot) before draw, or pass decoded portrait image')
 return cache.get(file)
}
async function preload(repoRoot){const root=path.resolve(repoRoot),{loadImage}=require(require.resolve('@napi-rs/canvas',{paths:[path.join(root,'studio')]}));for(const id of ids){const file=path.join(root,'cast','robots',id,'portrait.png');if(!cache.has(file)){const image=await loadImage(fs.readFileSync(file));if(!image.width||!image.height)throw Error('Invalid canonical portrait: '+id);cache.set(file,image)}}}
function draw(g,id,frame,o={}){
 const state=sample(id,frame,o),p=state.pose,image=loadPortrait(state.characterId,o)
 const size=Number.isFinite(o.size)?o.size:180,x=o.x??0,y=o.y??0
 const factor=size/Math.max(image.width,image.height),w=image.width*factor,h=image.height*factor
 g.save();try{g.translate(x+size/2+p.x*size,y+size/2+p.y*size);g.rotate(p.angle*Math.PI/180);g.scale(p.scale,p.scale);g.globalAlpha*=p.alpha;g.drawImage(image,-w/2,-h/2,w,h)}finally{g.restore()}
 return state
}
module.exports={ids,profile,sample,draw,preload}
