import fs from 'node:fs'
import {vector,keys,fixed,transform} from './lottie/vector.mjs'
import {actor,compile} from './lottie/adapter.mjs'
import {exportJson,validateAnimation} from '../tools/lottie-studio/lib/exports.mjs'
import opentype from './opentype.mjs'
import cast from './src/cast/index.cjs'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
export const ink='#20152f',cream='#fff5d9',gold='#ffd158',mint='#63f7dc',red='#ff534b',white='#fffcf0'
const font=opentype.parse(fs.readFileSync(process.env.NO_FONT||'C:/Windows/Fonts/arialbd.ttf').buffer)
export const draw=fn=>vector(fn).shapes
export function text(api,str,x,y,size,color=ink,align=.5){
 const width=font.getAdvanceWidth(str,size)
 api.f(font.getPath(str,x-align*width,y,size).toPathData(1),color)
}
export function sparkle(api,x,y,s,c=cream){api.group('блеск',{p:[x,y],s:[s*10,s*10]},()=>api.f('M0 -14Q1 -1 11 0Q1 1 0 14Q-1 1 -11 0Q-1 -1 0 -14Z',c))}
export const toF=t=>Math.round(t*60)/2
export const track=rows=>rows.map(([t,...v])=>[toF(t),...v])
export const K=rows=>keys(track(rows))
export const L=rows=>keys(track(rows),true)
export const S=rows=>K(rows.map(([t,v,y=v])=>[t,v,y]))
export const pos=(x,y,rows)=>K(rows.map(([t,u,v])=>[t,x+u,y+v]))
export const swing=(x,y,r)=>({a:[x,y],p:[x,y],r:K(r)})
export const blink=(...ts)=>[[0,100],...ts.flatMap(t=>[[t-.082,100],[t,6],[t+.053,9],[t+.16,100]])]
export const bounce=(a,b,s=100)=>S([[a,.5],[a+.16,s*1.08],[a+.26,s*.98],[a+.34,s],[b-.12,s],[b,.5]])
export const fade=(a,b,d=.16)=>K([[a,0],[a+d,100],[b-d,100],[b,0]])
export const evt=(t,n,d,fn)=>Array.from({length:n},(_,i)=>[t+i*d,...fn(i)])
function find(items,n){for(const it of items){if(it.nm===n)return it;if(it.it){let a=find(it.it,n);if(a)return a}}}
function group(n,k,shapes){let g=draw(api=>api.group(n,k,()=>{}))[0];g.it.unshift(...shapes);return g}
export function rig(id,mouth,opts={}){
 const b=id==='chatik'
 const params={blink:blink(1.63,4.52,8.1,11.8,14.4),look:[[0,0,0],[1,0,0]],...opts}
 for(const [k,v] of Object.entries(params))if(Array.isArray(v))params[k]=k==='frown'?v.map(([a,b])=>[toF(a),toF(b)]):track(v)
 const sh=actor(id,params,mouth)
 const head=find(sh,b?'turn 348 343':'turn 340 383')
 if(id==='vera'){
  let cans=draw(({p,f,l,e,box})=>{
   l('M158 305C84 -10 480 -82 530 201',ink,39);l('M158 305C84 -10 480 -82 530 201','#6357ae',23)
   l('M148 195C152 117 228 49 291 42','#c2beff',6)
   e(172,321,58,79,'#282141',ink,8);e(159,320,49,68,[118,271,190,370,'#9980ea','#6143ac'],ink,6)
   e(155,319,31,44,'#392c6e',ink,5);l('M144 319L144 329M155 303V336M166 312V325',mint,6)
  })
  head.it.unshift(...cans)
 }
 return sh
}
export function human(id,mouth,opts={}){
 const [mx,my,ex,ey]=({nina:[137,102,132,76],liza:[152,128,146,101],grisha:[134,123,128,91]})[id]
 const parts=cast.compile(id), asleep=id==='nina'
 const base=[],head=[],arms=[]
 const drawing=q=>draw(({p,box,e,turn})=>{
  const {attr:a,angle:r,tag,fill:c,stroke:k,width:w}=q
  if(tag==='path')p(a.d,c,k,w)
  else{
   const ellipse=tag==='ellipse'
   const drawItem=()=>ellipse?e(a.cx,a.cy,a.rx,a.ry,c,k,w):box(a.x,a.y,a.width,a.height,a.rx,c,k,w)
   if(r)turn(a.cx??a.x+a.width/2,a.cy??a.y+a.height/2,r,drawItem);else drawItem()
  }
 })
 let inside=false,arm=false
 for(const {name,items} of parts){
  if(name===({nina:'bob-back',grisha:'head',liza:'puff'})[id])inside=true
  if(['fist','clipboard','sleeve','sleeves'].includes(name)){inside=false;arm=true}
  if(asleep&&!inside)continue
  if(name==='accents')continue
  let c=items.flatMap(drawing).reverse()
  if(name==='lan'&&opts.phone)c=draw(({box,e,l})=>{
   box(164,117,43,66,8,'#315080',ink,3)
   box(167,119,38,61,6,[167,119,202,180,'#74acec','#3062a4'])
   box(170,121,16,19,4,'#22416b',ink,1.3);e(175,126,3,3,'#9cc7f9',ink,1.3);e(181,134,3,3,'#9cc7f9',ink,1.3)
   l('M176 145H195','#c1efff',2)
  })
  let k={}
  if(name==='eyes'){
   if(asleep)c=draw(({l,e})=>{
    l('M101 79Q113 92 126 80M139 76Q147 83 155 71M105 83L101 85M151 76L155 78',ink,2.65)
    e(112,94,10,4,'#ff987e');e(158,87,6,3,'#ff987e')
   })
   else{k={a:[ex,ey],p:[ex,ey],s:K((opts.blink||blink(1.1,3.8,7.3,11.5,15)).map(([t,v])=>[t,100,v]))}
    if(opts.look)for(const item of c.slice(0,id==='grisha'?1:2)){const tr=item.it.at(-1),[u,v]=tr.a.k;tr.p=pos(u,v,opts.look)}
   }
  }
  if(name==='brows'&&opts.brows)k.p=K(opts.brows)
  if(name==='mouth'){
   const v=mouth.map((m,i)=>[i,m>.055?100:0])
   if(id==='liza')c=draw(({l})=>l('M141 123Q152 135 164 120',ink,2.7))
   const talk=draw(({e})=>{e(mx,my,asleep?6.6:8.7,6,'#652137',ink,2);e(mx,my+2.7,4.5,2.1,'#ff8893')})
   c=[group('Гласные',{o:keys(v,true),a:[mx,my],p:[mx,my],s:keys(mouth.map((m,i)=>[i,100-19*m,28+91*m]),true)},talk),
    group('Пауза',{o:keys(v.map(([i,m])=>[i,100-m]),true)},c)]
  }
  if(name==='headphones'&&id==='grisha')inside=false
  if(name==='fist'&&opts.fist)k=swing(185,221,opts.fist)
  ;(inside?head:arm?arms:base).unshift(group(name,k,c))
 }
 return [...arms,group('Голова',opts.tilt?swing(117,136,opts.tilt):{},head),...base]
}
export function camera(layer,rows){
 return layer('Камера • мизансцены',null,{p:[270,480],a:K(rows.map(([t,x,y])=>[t,x,y])),s:S(rows.map(([t,x,y,s])=>[t,s])),r:K(rows.map(([t,x,y,s,r=0])=>[t,r]))})
}
export function captions(layer,rows,y=775){
 for(const [a,b,msg,color=cream] of rows){
  const size=Math.min(32,399/font.getAdvanceWidth(msg,1)),width=font.getAdvanceWidth(msg,size)+38
  layer('Реплика • '+msg,api=>{
   api.box(-width/2,-31,width,57,20,'#211934',ink,3)
   api.box(-width/2+6,-18,4,30,2,color)
   text(api,msg,2,8,size,color)
  },{p:K([[a,262,y+10],[a+.09,262,y-2],[a+.15,262,y],[b,262,y]]),o:K([[a,45],[a+.05,100],[b-.07,100],[b,0]])},1,a,b)
 }
}
export function movie(id,cuts,build){
 const src='c'+id+'/',brief=JSON.parse(fs.readFileSync(src+'brief.json','utf8')),mouth=JSON.parse(fs.readFileSync(src+'mouth.json','utf8'))
 const n=brief.seconds*30
 const frames=Array.from({length:n},()=>({cam:[1,270,480,0]}))
 const project={title:brief.title+' • Нейроофис',fps:30,hits:[],cuts:cuts.map(([t,name],i)=>({name,length:Math.round(((cuts[i+1]?.[0]??brief.seconds)-t)*30)}))}
 const stage=({layer:emit})=>{
  const layer=(nm,s,k={},parent=1,start=0,end=brief.seconds)=>emit(nm,typeof s==='function'?draw(s):s,k,parent,toF(start),toF(end))
  build({layer,mouth,dur:brief.seconds})
 }
 const a=compile(project,frames,frames,stage)
 const file=src+'C'+id+'.json'
 fs.writeFileSync(file,exportJson(a))
 console.log(file,validateAnimation(a))
}
