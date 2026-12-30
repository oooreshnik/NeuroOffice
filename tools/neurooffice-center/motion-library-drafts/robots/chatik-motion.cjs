'use strict'
// NeuroOffice Motion Studio -- reusable deterministic 30fps poses of the original
// Chatik waist-up vector rig, no changed geometry or implicit audio.
const path=require('node:path')
const FPS=30,TAU=2*Math.PI
const channels=['bob','blink','look','brow','talk','tilt','gesture','lift']
const neutral={bob:0,blink:0,look:0,brow:0,talk:0,tilt:0,gesture:0,lift:0}
const pose=(o={})=>({...neutral,...o})
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,Number.isFinite(v)?v:0))
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
const mix=(a,b,t)=>a+(b-a)*t
const beat=(u,a,b,c)=>u<a||u>c?0:u<=b?smooth((u-a)/(b-a)):1-smooth((u-b)/(c-b))
const sin=(u,n=1)=>Math.sin(TAU*u*n)
const wave=(u,n=1)=>Math.sin(TAU*u*n)
const blink=(u,a,b,c)=>beat(u,a,b,c)
const profile={
 idle:{frames:120,loop:true,from:'neutral',to:'neutral',inFrames:8,outFrames:8,label:'Ожидание · парение',fn:u=>({bob:.34*sin(u,2),blink:blink(u,.20,.225,.26)+blink(u,.72,.74,.77),look:.12*sin(u),tilt:.08*sin(u)})},
 greeting:{frames:72,loop:false,from:'neutral',to:'neutral',inFrames:6,outFrames:8,label:'Приветствие · взмах',fn:u=>{const e=beat(u,.02,.25,.97);return {gesture:e*(.48+.45*sin(u,4)),lift:.16*e,bob:.42*e*sin(u,2),look:.24*e,brow:.24*e,tilt:-.26*e}}},
 think:{frames:96,loop:true,from:'neutral',to:'neutral',inFrames:8,outFrames:8,label:'Размышление · поиск решения',fn:u=>{const a=beat(u,.03,.35,.97),b=beat(u,.36,.63,.94);return {look:-.72*a+.40*b,brow:.65*a,tilt:-.54*a+.2*b,blink:blink(u,.4,.43,.48),bob:.22*sin(u),gesture:-.24*a}}},
 talk:{frames:90,loop:true,from:'neutral',to:'neutral',inFrames:5,outFrames:5,label:'Реплика · артикуляция от огибающей',fn:(u,o)=>{const a=beat(u,0,.16,1),v=typeof o.speech==='number'?clamp(o.speech):0;return {talk:v,bob:.22*sin(u,2),look:.18*a,tilt:.18*sin(u,2),gesture:a*(.34+.16*sin(u,3)),blink:blink(u,.67,.70,.74)}}},
 nod:{frames:42,loop:false,from:'neutral',to:'neutral',inFrames:5,outFrames:6,label:'Согласие · кивок-парение',fn:u=>{const a=beat(u,.05,.22,.46),b=beat(u,.46,.64,.92);return {bob:-.72*a-.51*b,brow:-.46*a-.25*b,tilt:.22*a+.14*b,blink:.52*a,lift:.28*(a+b)}}},
 react:{frames:48,loop:false,from:'neutral',to:'neutral',inFrames:4,outFrames:8,label:'Реакция · удивление',fn:u=>{const a=beat(u,.04,.16,.78),b=beat(u,.55,.72,.97);return {bob:.9*a-.3*b,brow:.88*a,look:-.28*a,talk:.58*a,tilt:-.38*a,gesture:-.57*a,lift:.36*a}}},
 enter:{frames:60,loop:false,from:'offscreen-left',to:'neutral',inFrames:0,outFrames:8,label:'Вход · пролет слева (без ног)',fn:u=>({dx:-1.15*(1-smooth(u)),bob:.36*sin(u,3),tilt:-.28*beat(u,0,.28,.92),gesture:.18*beat(u,.1,.4,.9)})},
 walk:{frames:48,loop:true,from:'neutral',to:'neutral',inFrames:6,outFrames:6,label:'Перемещение · цикл парения (не ходьба ногами)',fn:u=>({bob:.61*sin(u,2),tilt:.30*sin(u),gesture:.24*sin(u,2),lift:.17*(1-Math.cos(TAU*u))})},
 work:{frames:96,loop:true,from:'neutral',to:'neutral',inFrames:6,outFrames:8,label:'Рабочий режим · взгляд на задачу',fn:u=>{const a=beat(u,0,.22,.98);return {look:.60*a,brow:-.34*a,gesture:.14*sin(u,4),lift:.23*a,tilt:.24*a,bob:.15*sin(u,2),blink:blink(u,.55,.58,.62)}}},
 celebrate:{frames:66,loop:false,from:'neutral',to:'neutral',inFrames:5,outFrames:10,label:'Победа · поднятый большой палец',fn:u=>{const a=beat(u,.04,.26,.95);return {lift:.95*a,gesture:a*(.51+.33*sin(u,3)),bob:.8*a*sin(u,2),brow:.5*a,blink:.6*beat(u,.18,.27,.39),tilt:-.2*a,talk:.4*a}}},
 listen:{frames:90,loop:true,from:'neutral',to:'neutral',inFrames:6,outFrames:6,label:'Слушает · внимательный наклон',fn:u=>{const a=beat(u,0,.25,1);return {look:-.55*a,tilt:-.50*a,brow:.24*a,bob:.14*sin(u,2),blink:blink(u,.62,.65,.69)}}},
 unsure:{frames:66,loop:false,from:'neutral',to:'neutral',inFrames:7,outFrames:9,label:'Не уверен · качание головой',fn:u=>{const a=beat(u,0,.25,1);return {tilt:a*.76*sin(u,2),look:a*.65*sin(u,2),brow:-.24*a,gesture:-.36*a,blink:blink(u,.55,.57,.60)}}},
 exit:{frames:54,loop:false,from:'neutral',to:'offscreen-right',inFrames:8,outFrames:0,label:'Выход · пролет вправо (без ног)',fn:u=>({dx:1.15*smooth(u),bob:.32*sin(u,3),tilt:.25*beat(u,0,.48,1),gesture:.15*beat(u,0,.5,1)})},
 settle:{frames:24,loop:false,from:'previous-pose',to:'neutral',inFrames:0,outFrames:3,label:'Переход · мягкий возврат в нейтраль',fn:(u,o)=>Object.fromEntries(channels.map(k=>[k,mix(Number.isFinite(o.fromPose?.[k])?o.fromPose[k]:0,0,smooth(u))]))}
}
function actionOf(id){if(typeof id!=='string'||!id.startsWith('chatik.'))throw Error('Unknown Chatik motion id: '+id);const a=id.slice(7);if(!Object.hasOwn(profile,a))throw Error('Unknown Chatik clip: '+id);return a}
function sample(id,frame,o={}){
 const a=actionOf(id),c=profile[a];if(!Number.isFinite(frame))throw Error('frame must be finite')
 const f=c.loop?((Math.floor(frame)%c.frames)+c.frames)%c.frames:clamp(Math.floor(frame),0,c.frames-1)
 // Loop samples use N (no doubled endpoint). One-shots hit exact declared end.
 const u=f/(c.loop?c.frames:c.frames-1)
 let raw=pose(c.fn(u,o))
 if(a==='talk'&&o.speech===undefined)raw.talk=0 // no invented dialogue
 let result=Object.fromEntries(channels.map(k=>[k,clamp(raw[k],['blink','talk','lift'].includes(k)?0:-1,1)]))
 if(o.blendFrom){const t=smooth(f/Math.max(1,o.blendFrames??c.inFrames));for(const k of channels)result[k]=mix(clamp(o.blendFrom[k],['blink','talk','lift'].includes(k)?0:-1,1),result[k],t)}
 const dx=Number.isFinite(raw.dx)?raw.dx||0:0,dy=Number.isFinite(raw.dy)?raw.dy||0:0
 return {characterId:'chatik',clipId:id,frame:f,pose:result,dx,dy}
}
function loadCast(options={}){
 if(options.cast)return options.cast
 const studio=options.studioRoot||process.env.NEUROOFFICE_STUDIO
 if(!studio)throw Error('Pass {cast} or {studioRoot} (original NeuroOffice studio)')
 return require(path.resolve(studio,'src/cast/index.cjs'))
}
function draw(ctx,id,frame,o={}){
 const state=sample(id,frame,o),cast=loadCast(o),size=Number.isFinite(o.size)?o.size:230
 cast.draw(ctx,'chatik',{x:(o.x??0)+state.dx*size,y:(o.y??0)+state.dy*size,size,flip:o.flip===true,palette:o.palette,...state.pose})
 return state
}
function svg(id,frame,o={}){
 const state=sample(id,frame,o),cast=loadCast(o)
 return {state,svg:cast.svg('chatik',{size:o.size??230,flip:o.flip===true,palette:o.palette,...state.pose})}
}
module.exports={FPS,profile,sample,draw,svg}
