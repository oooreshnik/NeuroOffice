// Window, city and practical lights. Units are the studio's half-resolution stage.
import {vector,keys as K} from '../lottie/vector.mjs'
import {actor} from '../lottie/adapter.mjs'
export const draw=fn=>vector(fn).shapes
export const ink='#241631', milk='#fffae5',gold='#ffd755'
export const S=rows=>K(rows.map(([t,v])=>[t,v,v]))
export const hold=rows=>({a:1,k:rows.map(([t,...s])=>({t,s,h:1}))})
export const blink=(...frames)=>[[0,100],...frames.flatMap(t=>[[t-2,100],[t,5],[t+2,100]])]
export const find=(tree,name)=>{
 for(const it of tree){
   if(it.nm===name)return it
   if(it.it){const v=find(it.it,name);if(v)return v}
 }
}
export const last=(tree,name)=>find(tree,name).it.at(-1)

const dots=(list)=>list.map(([x,y,r])=>
 'M'+(x-r)+' '+y+'c0 '+(-1.33*r)+' '+(2*r)+' '+(-1.33*r)+' '+(2*r)+' 0c0 '+(1.33*r)+' '+(-2*r)+' '+(1.33*r)+' '+(-2*r)+' 0Z').join('')
export function room(layer,n,depth=502){
 const bg=draw(({box,e,l,f,p,group})=>{
  box(-80,-80,700,1200,0,[0,30,0,830,'#81506c','#fca47e','#f7a16b','#654165'])
  box(-10,22,560,depth,9,'#694569',ink,6)
  box(4,40,532,depth-28,8,[0,25,0,depth,'#303763','#5c6eae','#cf92ac','#ffc28f'])
  e(380,190,89,89,'#ffb48a')
  e(380,190,72,72,'#ffdd9e')
  e(380,190,62,62,'#ffebc1')
  f('M4 182Q41 160 72 169Q126 123 172 172Q208 169 245 192H4ZM314 221Q360 194 415 199Q464 159 535 169V228H310Z','#dea6bc')
  // Windows stay put across the cut, including the snow on their ledges.
  for(let i=0;i<9;i++){
   const h=[160,192,109,145,172,92,122,157,122][i],x=60*i,y=depth-h
   box(x,y,61,h,3,i%2?'#735e90':'#554d7a')
   l('M'+(x+2)+' '+y+'h56','#e5c4d2',6)
   f('M'+(x+8)+' '+(y+12)+'h9v18h-9ZM'+(x+24)+' '+(y+12)+'h9v18h-9ZM'+(x+40)+' '+(y+39)+'h9v18h-9Z',i%3?'#ffc181':'#aa93b8')
  }
  group('Свет на стекле',{o:12},()=>f('M135 40H230L32 418H0V298ZM247 40H274L45 477H28ZM492 40H540V88L338 467H275Z',milk))
  group('Снег за стеклом',{p:K([[0,0,-12],[n,16,34]],true)},()=>{
   f(dots(Array.from({length:34},(_,i)=>[9+i*133%497,59+i*71%(depth-108),1.2+(i*7%5)*.49])),milk)
  })
  for(const x of [6,170,422,533]){
   box(x-8,20,16,depth-19,2,'#633e63',ink,3)
   l('M'+(x+5)+' 27V'+(depth-2),'#de937d',3)
  }
  box(-10,depth-12,560,24,3,'#72435a',ink,6)
  box(-10,depth-14,560,9,3,'#ffa779')
  for(let y of [23,45,65]){box(-10,y,560,14,2,'#79506c',ink,3);l('M0 '+(y+2)+'H540','#ea997a',4)}
  l('M0 0H540','#452542',34)
 })
 layer('Зима · окна и город',bg)
}
export function garland(layer,n){
 const points=[...Array(15)].map((_,i)=>[11+37*i,Math.round(93+46*Math.sin(Math.PI*(i+.33)/7.5)**2)])
 layer('Гирлянда · тёплые лампы',draw(({l,e,group,f})=>{
  const cable='M-7 91L'+points.map(([x,y])=>x+' '+y).join('L')+'L554 91'
  l(cable,ink,4)
  l(points.map(([x,y])=>'M'+x+' '+y+'v8').join(''),ink,7)
  const palette=['#ff7363','#ffdb62','#50edcf']
  palette.forEach((c,j)=>{
   const a=points.filter((_,i)=>i%3===j)
   group('Свет '+j,{o:K(Array.from({length:Math.ceil(n/13)+1},(_,i)=>[i*13,[36,13,22][(i+j)%3]]))},()=>f(dots(a.map(([x,y])=>[x,y+13,17])),c))
   for(const [x,y] of a)e(x,y+13,6.6,8.5,c,ink,2.4)
  })
  f(dots(points.map(([x,y])=>[x-2,y+10,2.4])),milk)
 }))
}
export function bauble(layer,x,y,s,r){
 layer('Шар · качание',draw(({l,box,e,f})=>{
  l('M0 0V55',ink,3)
  box(-9,49,18,14,3,gold,ink,3)
  e(0,97,41,40,[-20,65,21,140,'#ff9663','#ed394a','#a0123d','#691640'],ink,4)
  l('M-28 85Q-18 68 -5 69','#fff7cb',6)
  f('M-39 97L-32 102L-24 95L-11 105L0 97L11 105L24 95L32 102L39 97V105L32 111L24 104L11 114L0 106L-11 114L-24 104L-32 111L-39 105Z',gold)
  e(0,87,4,4,milk);e(0,119,4,4,milk)
 }),{p:[x,y],s:[s,s],r:K(r)})
}
export function robot(pose,speech,prep,release){
 const rig=actor('chatik',pose,speech)
 // A variant of the canonical wave on the same wrist. Both drawings are in the wrist turn.
 const wave=find(rig,'wave'),parent=find(rig,'turn 613 376').it
 wave.it.at(-1).o=hold(prep ? [[0,100],[prep,0],[release,100]] : [[0,0],[release,100]])
 const glove=draw(({p,f,l,e,group})=>{
   const mint=[0,237,0,388,'#a2fff0','#33e1c2','#08a396']
   group('Пальцы · перед щелчком',{o:hold(prep ? [[0,0],[prep,100],[release,0]] : [[0,100],[release,0]])},()=>{
    e(612,383,30,26,'#109c9e',ink,8)
    p('M589 368Q569 349 571 313L565 272Q563 251 579 246Q596 243 604 266L611 283L616 259Q620 233 643 231Q665 233 661 255L642 302Q674 282 687 301Q691 308 686 319Q701 337 681 354Q659 390 616 380Z',mint,ink,8)
    p('M587 332Q574 312 571 284L572 267Q574 254 588 254Q601 254 604 270L608 289Q632 302 628 324Q624 343 607 352',mint,ink,7)
    l('M646 301Q629 313 641 325Q656 334 685 318M642 327Q631 345 652 350L673 343',ink,6)
    l('M641 244L636 256M581 269L582 280',milk,6)
    f('M607 368Q637 378 667 353Q649 383 607 368','#088b90')
   })
 })
 parent.unshift(...glove)
 return rig
}
