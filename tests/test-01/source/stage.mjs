import fs from 'node:fs'
import {at,modules,read,save,compile,profiles,native,exportJson} from './engine.mjs'
import {vector,keys} from '../references/visual-style/lottie/vector.mjs'
import {room,desk} from '../references/visual-style/lottie/office.mjs'
import {bodies} from './acting.mjs'
import {camera} from './camera.mjs'
const {default:opentype}=await import(at(modules+'/three/examples/jsm/libs/opentype.module.js'))
const font=opentype.parse(fs.readFileSync(process.env.NO_FONT||'C:/Windows/Fonts/arialbd.ttf').buffer)
const ink='#20152f',cream='#fff5d9',gold='#ffd158',mint='#63f7dc',red='#ff534b',white='#fffcf0'
function text(a,label,x,y,size,color,limit=500){
 const s=Math.min(size,limit/font.getAdvanceWidth(label,1))
 a.f(font.getPath(label,x-font.getAdvanceWidth(label,s)/2,y,s).toPathData(1),color)
}
function sheet({p,l,box}){
 p('M-65 -43H53L71 24L61 45H-56Z',[0,-41,0,45,white,'#ffdea4'],ink,4)
 p('M51 31L71 24L61 45Z',gold,ink,2)
 box(-48,-29,32,8,2,'#ee8157')
 l('M-45 -8H39M-42 6H49M-40 20H13','#b19291',3)
}
function proof(a){
 const {p,l,e,box}=a
 p('M-111 100V-83Q-111 -99 -93 -99H87L111 -76V100Z',[-100,-97,78,100,white,cream,'#f2cd9b'],ink,6)
 p('M87 -99V-76H111Z',gold,ink,3)
 text(a,'РАСХОД БУМАГИ',-5,-66,18,ink)
 l('M-91 -54H91','#aa7378',2)
 box(-94,-33,65,57,15,mint,ink,4)
 l('M-61 -34V-44',ink,4);e(-61,-44,5,5,red,ink,2)
 box(-88,-26,53,35,10,'#0e3451',ink,2)
 for(let x of [-73,-50])e(x,-12,3,7,mint)
 l('M-68 0Q-61 7 -55 0',cream,2)
 p('M-69 15H-55L-61 31Z',red,ink,2)
 text(a,'99%',35,17,58,'#be323c',113)
 box(-90,41,180,13,6,'#cb9a81',ink,3)
 box(-89,42,174,10,5,red)
 l('M-86 68H39M-86 78H19','#aa7378',3)
}
function device(a){
 const {p,l,e,box}=a
 box(-169,-52,338,126,20,'#33254a',ink,7)
 box(-169,-65,338,90,19,[-130,-64,-130,36,'#effdf3','#95b4c9','#567698'],ink,6)
 box(-153,-49,306,39,12,'#293051',ink,5)
 box(-140,-43,280,11,5,'#0d1535')
 l('M-146 -3H145','#e9eee1',3)
 box(-140,20,280,56,16,'#4e547e',ink,4)
 box(-112,33,224,31,9,'#171733',ink,3)
 box(-94,42,187,14,4,'#0c1027')
 for(let x of [-160,147])for(let i=0;i<3;i++)box(x,37+i*8,13,4,2,'#17132f')
 box(-126,52,252,11,4,'#cdc7d0',ink,4)
 p('M-130 57H130L153 87H-153Z',[0,57,0,83,'#d7e5df','#7f92b5'],ink,5)
 l('M-144 81H144',cream,3)
 box(-103,65,206,7,3,'#9b95ad')
}
function heap(a){
 const {p,l,box}=a
 p('M-112 -10H83L110 11V135H-111Z',white,ink,5)
 for(let j=0;j<10;j++){
  const y=114-j*13,x=j%3*6-7
  box(x-113,y,225,17,4,[0,y,0,y+18,white,'#ebc397'],ink,2)
  l('M'+(x+62)+' '+(y+7)+'h37','#c7967a',2)
 }
 p('M-116 -3L-79 -37H80L114 -3Z',white,ink,4)
 l('M-55 -25H39M-57 -15H14','#be999a',4)
 p('M-51 -6H4L11 37L-44 35Z',gold,ink,2)
 l('M-38 7H-14M-34 16H-3','#a65946',3)
}
function build(t,mouth,rough){
 const {path,cuts,views}=camera(t),n=t.frames
 const [a,b,c,h,q,r,s]=t.lines.map(x=>x.start),{motor:m,proof:p,turn:v,reset:z}=t.events
 const project={title:'А можно подробнее? • '+t.id+' • '+t.name,fps:30,hits:[],cuts:cuts.map(c=>({name:c.view+' · '+c.why,length:c.end-c.start}))}
 const movie=compile(project,path,path,({layer:emit})=>{
  // Two independently timed portraits. The divider occludes the lower body in the upper panel.
  const duo=t.id==='L', splits=[[b+2,m-3],[v-3,s-8]]
  const switchAt=(base,alt)=>{
   const list=[[0,...base]]
   for(const [lo,hi] of splits)list.push([lo-1,...base],[lo,...alt],[hi-1,...alt],[hi,...base])
   const tr=keys(list)
   tr.k.forEach(k=>k.h=1)
   return tr
  }
  let front=false
  const layer=(name,art,k={},parent=1,ip=0,op=n)=>{
   if(duo&&front&&ip===0&&op===n&&name.startsWith('Зелёный')===false)k.o=switchAt([k.o??100],[0])
   if(duo&&front&&(name.startsWith('Зелёный')||name.startsWith('Улика')))k.o=switchAt([100],[0])
   return emit(name,typeof art==='function'?vector(art).shapes:art,k,parent,ip,op)
  }
  layer('Переговорная • утро',room())
  bodies(t,mouth,(name,shapes,k)=>{
   if(duo){
    const vera=name.startsWith('Вера')
    if(!vera){
     layer('Две половины разговора',({box,l})=>{
      box(-5,426,550,550,0,[0,426,0,850,'#ffb89b','#a384a1','#55466c'])
      l('M41 430V950M498 430V950','#806080',11)
      l('M0 427H540',ink,12)
      l('M0 425H540',cream,3)
     },{o:switchAt([0],[100])})
    }
    const anchor=vera?[143,366]:[405,300],pos=vera?[258,237]:[270,631],zoom=vera?153:158
    const parent=emit('Портрет • '+name,null,{a:switchAt([0,0],anchor),p:switchAt([0,0],pos),s:switchAt([100,100],[zoom,zoom])})
    return layer(name,shapes,k,parent)
   }
   return layer(name,shapes,k)
  },rough)
  front=true
  layer('Стол',desk(),{p:[0,14]})
  // Two piles bury the culprit, then disperse when he launches.
  for(let i=0;i<2;i++){
   const x=i?463:52,y=i?492:587
   layer('Стопка '+(i+1),heap,{p:keys([[0,x,y],[14,x+2,y-3],[21,x,y],[b-11,x,y],[b+4,x+(i?63:-5),y+(i?110:14)],[z-5,x+(i?63:-5),y+(i?110:14)],[n-7,x,y-4],[n,x,y]]),r:keys([[0,i?6:-9],[b-11,i?6:-9],[b+9,i?13:-12],[z-1,i?13:-12],[n-6,i?6:-9],[n,i?6:-9]])})
  }
  layer('Контактная тень',({e})=>e(273,703,192,25,'#392346'),{o:58})
  layer('Принтер • крышка и лоток',device,{p:keys([[0,270,623],[4,270,627],[8,270,623],[15,270,627],[21,270,623],[m,270,623],[m+3,270,630],[m+6,270,620],[m+10,270,623],[z,270,623],[z+5,270,629],[z+8,270,623],[n-6,270,628],[n,270,623]])})
  layer('Зелёный • пуск',({e})=>{e(0,0,9,9,mint,ink,3);e(-2,-2,3,3,white)},{p:[411,630],o:keys([[0,100],[24,100],[28,14],[m-4,14],[m,100],[p,100],[p+5,14],[z-4,14],[z,100],[n,100]])})
  const mid=Math.round((m+p)/2)
  const report=layer('Улика • кто тратит бумагу',proof,{
   a:[0,95],p:keys([[m,270,675],[mid,269,675],[p-1,285,655],[p+5,289,678],[p+10,287,671],[v,287,671],[h+3,289,662],[h+10,287,671],[z-4,287,671],[z+2,285,658],[n-9,92,833],[n-4,-105,1098]]),
   s:keys([[m,75,1],[mid,87,12],[p,102,95],[p+6,100,91],[z,100,91],[n-5,85,79]]),
   r:keys([[m,0],[p,-7],[p+6,4],[p+14,2],[h+5,5],[h+15,2],[z,2],[n-5,-80]])},1,m,n-4)
  if(t.id==='M'){
   layer('Загиб • имя пока скрыто',({p,l})=>{
    p('M-108 -50H-20V39H-108Z',[-110,0,-20,0,'#ffcf91',cream,white],ink,2)
    l('M-103 -45L-22 35','#d4a47f',2)
   },{a:[-108,0],p:[-108,0],s:keys([[m,100,100],[v-19,100,100],[v-10,2,100],[v,-6,100]])},report,m,v)
  }
  // Airborne pages use one periodic trajectory even when a page straddles the edit.
  for(let j=0;j<9;j++){
   const t0=-17+j*5
   function fly(start,side,high){
    const len=27+(j%3)*3,travel=Math.abs(side)
    if(start>=n||start+len<=0)return
    const frames=Array.from({length:len+1},(_,k)=>{
     let u=k/len
     return [k+start,270+side*(u*.79+u*u*.21),665+235*u*u-high*4*u*(1-u),64+76*u,Math.sin(u*6.28+j)*31+side*.22*u]
    })
    .filter(([f])=>(f-start)%3===0||f===n||f===0)
    layer('Копия '+(j+1),sheet,{p:keys(frames.map(([f,x,y])=>[f,x,y]),true),s:keys(frames.map(([f,x,y,k])=>[f,k,k*(.42+.59*Math.abs(Math.sin((f-start)/6)))]),true),r:keys(frames.map(([f,x,y,k,r])=>[f,r]),true)},1,Math.max(0,start),Math.min(n,start+len))
   }
   for(const base of [0,n])fly(t0+base,j%4===0?468:-(443+j%3*40),178+j%4*29)
   if((j===0||j===4)&&!['O','P','L'].includes(t.id))fly(b-12+j,430,197)
  }
  front=false
  if(t.id==='O'){
   for(const side of [-1,1]){
    const y=side<0?135:690
    layer(side<0?'Щель • верх':'Щель • низ',({box,l})=>{
     box(-10,0,560,380,0,[0,0,0,240,'#7186a1','#312948','#171833'],ink,6)
     box(3,3,534,35,16,[0,3,0,39,'#2c2142','#917995','#473352'],ink,4)
     l('M32 13H508',cream,2)
     l('M80 5V35M91 5V35M452 5V35M463 5V35',ink,4)
    },{s:[200,side*200],p:keys([[0,0,2*(y-side*63)],[a+12,0,y*2],[m-10,0,y*2],[m,0,side<0?-10:1930],[h-5,0,side<0?-10:1930],[h+3,0,y*2],[s-7,0,y*2],[s+6,0,side<0?-10:1930],[z-5,0,side<0?-10:1930],[n,0,2*(y-side*63)]])},0)
   }
  }
  if(t.id==='P'){
   for(const sign of [-1,1]){
    const x=sign<0?47:495
    layer('Парит '+sign,sheet,{p:keys([[m,272,671],[p,x,565],[v-3,x+sign*8,530],[v+6,x+sign*280,284]]),s:keys([[m,70,2],[m+9,90,56],[p,100,100]]),r:keys([[m,0],[p,sign*27],[v-3,sign*51],[v+6,sign*120]])},1,m,v+7)
   }
  }
  if(t.id==='Q'){
   const wipes=[b-6,p-7,v-3,r-4,s-6]
   layer('Лист перед объективом',sheet,{
    p:keys(wipes.flatMap(f=>[[f-7,540,2580],[f-1,540,1020],[f,540,930],[f+6,540,-1320]]),true),
    s:[2440,2540],r:-6,o:keys(wipes.flatMap(f=>[[f-7,0],[f-6,100],[f+5,100],[f+6,0]]))
   },0,wipes[0]-7,wipes.at(-1)+6)
  }
  if(t.id==='T'){
   const e=t.lines[5].end
   layer('Ложный финал • ещё один лист',sheet,{
    p:keys([[e,540,1360],[e+19,540,1260],[s-7,540,984],[s+5,-1660,2490]]),
    r:keys([[e,-5],[s-7,4],[s+5,-44]]),s:keys([[e,125,50],[e+19,1400,1600],[s-7,2230,2230],[s+5,2240,2240]])
   },0,e,s+5)
  }
  const cap=(lo,hi,label,col)=>{
   const size=Math.min(32,416/font.getAdvanceWidth(label,1)),w=font.getAdvanceWidth(label,size)+39
   layer('Речь • '+label,g=>{
    g.box(-w/2,-31,w,59,20,'#241831',ink,3)
    g.box(-w/2+6,-16,4,29,2,col)
    text(g,label,3,9,size,col)
   },{p:keys([[lo,263,806],[lo+3,263,798],[lo+5,263,800],[hi,263,800]])},0,lo,hi)
  }
  // Screen-locked captions are parented to the 2x output transform, never to the pan.
  const chunks=[['Чатик, кто у нас','тратит столько бумаги?'],['Секунду.','Распечатаю отчёт.'],['Девяносто девять процентов…','Ты?!'],['Я.'],['И что ты печатаешь?'],['Отчёты','об экономии бумаги.'],['А можно подробнее?']]
  for(const [i,l] of t.lines.entries()){
   const times=[.46,.4,0,0,0,t.id==='E'?.34:'MST'.includes(t.id)?.5:.38,0]
   const split=i===2?v-3:Math.round(l.start+(l.end-l.start)*times[i])
   const stop=Math.min(l.end+2,t.lines[i+1]?.start??z)
   const col=i%2?mint:i===6?gold:cream
   if(chunks[i].length===2){cap(l.start,split,chunks[i][0],col);cap(split,stop,chunks[i][1],col)}
   else cap(l.start,stop,chunks[i][0],col)
  }
 },30)
 for(const l of movie.layers)if(l.nm.startsWith('Речь')){
  l.ks.s.k=[200,200]
  for(const k of l.ks.p.k)k.s=k.s.map(x=>x*2)
 }
 // A semantic jump is a hard cut even in players with subframes.
 for(const prop of Object.values(movie.layers.at(-1).ks))if(prop.a)
  for(const k of prop.k)if(cuts.some(c=>c.start===k.t+1))k.h=1
 return {movie,cuts,views}
}
const [mode,which='KLMNOPQRST']=process.argv.slice(2)
for(const profile of profiles.filter(p=>which.includes(p.id))){
 const d=profile.folder,t=read(d+'/source/timing.json')
 const {movie,cuts,views}=build(t,read(d+'/source/mouth.json'),mode==='rough')
 if(mode==='rough'){
  save(d+'/source/shots.json',{cuts,views,beats:t.beats})
  fs.writeFileSync(d+'/source/board.json',exportJson(movie))
 }else if(mode==='final'){
  save(d+'/source/final-shots.json',{cuts,views,beats:t.beats})
  await native(movie,d)
 }else throw Error('rough | final')
 console.log(profile.id,cuts.length,movie.op)
}
