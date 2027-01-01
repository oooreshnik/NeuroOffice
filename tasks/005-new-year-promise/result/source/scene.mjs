import fs from 'node:fs'
import {actor,actorCapabilities} from '../../../../studio/lottie/adapter.mjs'
import {vector,paths,fixed,keys,transform} from '../../../../studio/lottie/vector.mjs'
import {validateAnimation} from '../../../../tools/lottie-studio/lib/exports.mjs'
import {createRequire} from 'node:module'
const req=createRequire(import.meta.url), letters=req('./letters.json')
const fps=60,duration=18.4,N=1104,w=1080,h=1920,ink='#26152e',blue='#252646',red='#e43a3e',white='#fffcf0'
const at=t=>Math.round(t*fps), K=(r,lin=false)=>keys(r.map(([t,...v])=>[at(t),...v]),lin), Z=r=>K(r.map(([t,x])=>[t,x,x]))
const hide=(a,b)=>K([[0,0],[a-.02,0],[a,100],[b-.02,100],[b,0]])
const L=[], doc=(nm,layers)=>({v:'5.12.2',nm,w,h,fr:fps,ip:0,op:N,ddd:0,assets:[],layers})
function layer(nm,art,k={},parent=1,ip=0,op=N){
 const ind=L.length+1, shapes=typeof art==='function'?vector(art).shapes:art
 L.unshift({nm,ind,ty:shapes?4:3,ks:transform(k),ip,op,st:0,sr:1,...(parent?{parent}:{}),...(shapes?{shapes}:{})})
 return ind
}
const lineText=(api,str,x,y,maxW,sz,col,center=false)=>{
 const d=letters[str];if(!d)throw Error(str)
 const coords=paths(d).flatMap(q=>q.ks.k.v.map(v=>v[0]))
 const a=Math.min(...coords),b=Math.max(...coords),s=Math.min(maxW/(b-a),sz/77)
 api.group(str,{a:[center?(a+b)/2:a,0],p:[x,y],s:[100*s,100*s]},()=>api.f(d,col))
}
const star='M0 -24Q3 -3 20 0Q3 4 0 24Q-3 3 -20 0Q-3 -3 0 -24Z'
const camera=layer('01 · Камера / Вторая копия',null,{a:[540,950],p:K([[0,540,950],[.48,540,950],[2.12,532,960],[2.8,540,950],[8.1,540,950],[9.2,521,1030],[9.5,827,1320],[12.15,827,1320],[12.4,386,865],[12.85,328,840],[15.9,318,845],[16.95,540,950],[18.4,540,950]]),s:Z([[0,100],[.48,100],[2.12,105],[2.8,100],[8.1,100],[9.2,110],[9.5,151],[12.15,151],[12.4,149],[12.85,143],[15.9,147],[16.95,100],[18.4,100]])},null)
// The page closes the edit. The blank reverse passes the lens while the year resets.
const sheet=layer('02 · Лист / общий якорь',null,{a:[287,356],p:K([[0,409,600],[.27,350,717],[.39,331,698],[.55,341,706],[.72,340,705],[16.76,340,705],[17.17,354,720],[17.45,403,706],[17.85,531,890],[18.11,477,863],[18.4,409,600]]),s:Z([[0,119],[.26,108],[.38,98],[.52,102],[.68,100],[16.8,100],[17.39,110],[17.84,220],[18.12,196],[18.4,119]]),r:K([[0,-5],[.38,1.8],[.53,-1.7],[.78,-1.2],[16.8,-1.2],[17.4,5],[17.95,-9],[18.4,-5]])})
layer('03 · Мягкая тень',({box})=>{box(9,17,581,724,22,'#40122b');box(5,11,571,716,15,'#471328')},{o:25},sheet)
layer('04 · Бумага / три задачи',api=>{
 const {p,f,l,e,box}=api
 p('M0 12Q0 0 12 0H558Q574 0 574 12V633L503 712H14Q0 712 0 700Z',[0,0,320,720,'#fffced','#fff7dc','#ffe8b7'],ink,8)
 f('M4 668Q278 697 516 651L503 708H8Z','#ffdfab')
 p('M574 633Q510 656 495 629Q521 680 503 712Z','#f4ac70',ink,6)
 box(29,36,515,116,22,[40,0,532,150,'#ba2141','#ee4d40'],ink,5)
 lineText(api,'ПЛАНЫ НА',287,118,433,61,white,true)
 lineText(api,'2027',54,259,244,79,blue)
 l('M328 268H529','#e6bd90',4)
l('M43 291H532','#dfb790',4)
 ;[['СПОРТ',378],['АНГЛИЙСКИЙ',483],['СВОЙ ПРОЕКТ',588]].forEach(([s,y],i)=>{
 box(47,y-47,53,53,10,'#fffdfa',blue,7)
 lineText(api,s,121,y,420,45,blue)
 l('M44 '+(y+28)+'H535','#edc796',3)
 })
 for(const [x,y,t]of [[67,656,-11],[109,657,9],[148,660,-5]])api.turn(x,y,t,()=>box(x-12,y-4,24,8,4,['#fea14a','#f47155','#31cbb4'][Math.round((x-67)/40)]))
}, {},sheet)
layer('05 · Скотч',({p,l})=>{
 p('M188 -29L382 -31L375 -20L382 -10L376 1L384 13L376 26L186 28L193 16L185 5L192 -8L185 -17Z','#ffcc7b','#8b493a',3)
 l('M215 -20L286 -21M305 -21L323 -22','#fff3bd',6)
},{a:[285,0],p:[285,0],s:K([[0,20,85],[.25,20,85],[.39,110,103],[.52,100,100],[16.8,100,100],[17.47,20,85]]),o:K([[0,0],[.26,0],[.35,88],[16.85,88],[17.3,0]])},sheet)
layer('06 · Целый год / заломы и пыль',({l,f,e})=>{
 l('M8 618L80 648L174 634M571 300L536 327L551 352M250 711L304 680L399 675','#be825d',4)
 l('M10 613L81 644L177 631M251 707L304 676L401 671',white,5)
 for(let i=0;i<18;i++)e(12+(i*193)%532,15+(i*117)%20,3+i%3,2,'#946351')
},{o:K([[0,0],[3.08,0],[7.88,56],[17.0,56],[17.7,0]])},sheet)
// Marker nib and trim-path use the very same arc-length samples.
const mark=[], strokes=[
 [9.75,10.14,'M43 246L303 206',14],
 [10.22,10.48,'M326 210C330 165 398 191 358 221L322 255L371 253',11],
 [10.51,10.75,'M404 185C372 182 369 257 399 255C430 255 434 184 404 185',11],
 [10.78,11.04,'M438 207C443 166 506 189 469 222L434 254L484 253',11],
 [11.07,11.42,'M515 217C564 192 498 168 498 199C498 218 550 226 535 247C522 267 487 251 500 231Q503 223 515 217',11]]
function sample(d){
 const {v,i,o}=paths(d)[0].ks.k,pts=[[...v[0],0]]
 for(let j=1;j<v.length;j++)for(let q=1;q<=24;q++){
 const a=q/24,b=1-a,u=v[j-1].map((x,z)=>b*b*b*x+3*a*b*b*(x+o[j-1][z])+3*a*a*b*(v[j][z]+i[j][z])+a*a*a*v[j][z]),last=pts.at(-1)
 pts.push([...u,last[2]+Math.hypot(u[0]-last[0],u[1]-last[1])])
 }
 return pts
}
for(const [a,b,d,size] of strokes){
 const pts=sample(d)
 for(let j=at(a);j<=at(b);j++){
 const s=pts.find(q=>q[2]>=pts.at(-1)[2]*(j-at(a))/(at(b)-at(a)))||pts.at(-1)
 mark.push([j,s[0]+53,s[1]+349])
 }
 const sh=vector(({l})=>l(d,'#d72a39',size)).shapes
 sh[0].it.splice(1,0,{ty:'tm',s:fixed(0),e:K([[a,0],[b,100]],true),o:fixed(0),m:1})
 layer('07 · Маркер '+a,sh,{},sheet,at(a),at(17.92))
}

const raw=fs.existsSync('audio/mouth.json')?JSON.parse(fs.readFileSync('audio/mouth.json','utf8')):Array(N).fill(0)
const schedule=rows=>rows.map(([t,...v])=>[at(t),...v])
const blinks=[[0,100]]
for(const t of [.5,1.77,2.52,3.33,4.4,5.46,6.53,7.58,8.84,9.58,11.75,12.81,14.12,15.94,17.06,17.9])blinks.push([t-.076,100],[t,6],[t+.079,104],[t+.13,100])
// Three 32-frame errands per season. Linger in the centre of each arc.
const sprint={tilt:[],look:[],tie:[],raise:[],gesture:[],pos:[],scales:[],rolls:[]}
const pass=(j,k=0)=>(168+j*32+k)/fps
for(let j=0;j<9;j++){
 const d=j%2?1:-1, t=k=>pass(j,k), y=[1220,1280,1170,1210,1320,1165,1260,1325,1220][j]
 const z=[87,72,93,84,95,74,87,74,91][j], lift=[-40,-66,48,54,-38,-34,-48,-58,30][j]
 const x=590+(j%3===0?36:0)
 sprint.pos.push([t(0),540-1100*d,1220],[t(9),x-230*d,y],[t(23),x+206*d,y+lift])
 sprint.scales.push([t(0),z-6],[t(10),z],[t(23),z+2])
 sprint.rolls.push([t(0),16*d],[t(12),6*d],[t(22),2*d],[t(28),13*d])
 sprint.tilt.push([t(0),10*d],[t(12),-6*d],[t(22),j%3===2?-10:5*d])
 sprint.tie.push([t(2),31*d],[t(14),19*d],[t(28),38*d])
 sprint.look.push([t(2),d*18,-4],[t(12),d*15,j%3===2?-9:3],[t(22),j===8?-12:d*21,j===8?-12:2])
 sprint.raise.push([t(0),59],[t(12),[36,4,66,21,59,15,53,28,64][j]],[t(26),46])
 sprint.gesture.push([t(0),-12],[t(14),26],[t(27),-5])
}
sprint.pos.push([7.6,-560,1220])
sprint.scales.push([7.6,82])
sprint.rolls.push([7.6,-7])
const pose={
 blink:schedule(blinks),tilt:schedule([[0,-10],[.44,-17],[.8,2],[1.32,-8],[1.9,-4],[2.12,9],[2.4,-5],...sprint.tilt,[7.6,-8],[8.43,-4],[9.05,9],[9.5,-11],[10.2,-7],[10.88,-2],[11.37,5],[11.65,8],[12.32,8],[12.6,-2],[13.04,4],[13.71,7],[14.49,-7],[15.12,0],[15.91,7],[16.45,-3],[16.87,1],[17.3,-13],[17.82,-4],[18.4,-10]]),
 look:schedule([[0,-10,5],[.4,-21,-8],[.71,-1,0],[1.55,0,0],[2.09,-16,-7],[2.33,-16,-7],[2.49,10,-16],[2.77,18,-2],...sprint.look,[8.09,-15,-6],[8.98,-16,-9],[9.9,-21,-8],[11.48,-8,-11],[11.71,-17,2],[11.88,-17,2],[12.03,-20,12],[12.44,-20,12],[12.62,0,0],[13.59,0,0],[13.78,-12,6],[14.11,0,0],[15.43,0,1],[15.61,-16,-7],[15.91,0,0],[16.86,0,0],[17.12,-18,-9],[18.4,-10,5]]),
 tie:schedule([[0,-5],[.43,10],[.68,-9],[1.65,4],[2.5,-7],...sprint.tie,[8.4,6],[8.85,-12],[9.4,0],[11.4,4],[11.64,-5],[12.4,3],[12.9,-2],[14.6,8],[16.5,-4],[17.5,8],[18.4,-5]]),
 raise:schedule([[0,-2],[.49,8],[.82,-14],[1.16,-5],[1.47,12],[2.12,-6],[2.38,-9],[2.63,-12],...sprint.raise,[8.15,57],[8.94,64],[9.67,53],[11.6,67],[12.7,58],[13.58,38],[14.2,-6],[14.57,8],[15.2,47],[16.4,64],[17.06,50],[18.4,-2]]),
 gesture:schedule([[0,5],[.53,-9],[.93,15],[1.18,-19],[1.43,6],[2.52,-6],...sprint.gesture,[7.9,28],[9.2,4],[12.45,-8],[14.3,12],[14.65,-16],[15.23,20],[16.88,6],[18.4,5]]),
 thumb:schedule([[0,7],[.56,4],[1.16,19],[1.84,2],[2.14,22],[2.8,8],[5.1,18],[8.2,-5],[13.0,-8],[13.92,6],[14.95,22],[15.7,1],[16.62,-20],[17.47,8],[18.4,7]]),
 surprise:schedule([[0,0],[4.4,0],[4.53,100],[4.87,100],[4.93,0],[6.54,0],[6.66,100],[6.97,100],[7.04,0],[7.17,100],[7.53,100],[7.6,0],[11.5,0],[11.68,100],[12.68,100],[12.78,0],[18.4,0]])
}
const hero=actor('chatik',pose,raw)
function find(o,name){if(o.nm===name)return o;for(const c of (Array.isArray(o)?o:o.it||[])){const r=find(c,name);if(r)return r}}
const ctrl=n=>find(hero,n).it.at(-1)
for(const n of ['mouth'])ctrl(n).s=keys(ctrl(n).s.k.filter((k,i)=>i%2===0||i===ctrl(n).s.k.length-1).map(k=>[k.t,...k.s]),true)
const head=find(hero,'turn 348 343')
const hat=vector(({p,l,f,e,box,ink,white,group})=>{
 group('Колпак · зима',{a:[341,133],p:[341,133],r:K([[0,1],[.39,-7],[.67,3],[1.8,0],[2.24,8],[2.57,-7],[2.74,0],[8.2,10],[8.81,-6],[9.62,3],[11.7,4],[12.64,-3],[13.6,0],[14.9,3],[16.7,-1],[17.55,4],[18.4,1]]),o:K([[0,100],[2.77,100],[2.8,0],[7.78,0],[7.83,100]])},()=>{
 p('M150 154Q172 12 274 -53Q360 -111 489 -60Q586 -24 609 107Q554 65 487 63L526 158Z',[166,-75,405,132,'#ff8368','#fa3a43','#b8173c'],ink,10)
 f('M351 102Q443 83 465 15Q525 6 567 59Q509 39 482 46L516 122Z','#9c1539')
 l('M203 74Q237 2 317 -27','#ffab76',13)
 p('M142 123Q288 75 521 119Q565 124 548 175Q544 188 510 183Q323 144 157 185Q124 187 119 155Q117 131 142 123Z',[335,97,335,184,'#ffffff','#fff6db','#e4c2b9'],ink,9)
 l('M149 140Q293 96 506 137',white,11)
 group('Помпон',{a:[564,22],p:[564,22],r:K([[0,5],[.38,24],[.69,-13],[1.33,9],[2.3,-4],[2.48,26],[2.87,-7],[8.2,16],[8.97,-9],[9.53,5],[11.81,12],[12.9,-1],[14.7,14],[16.16,-1],[17.32,17],[18.4,5]])},()=>{
 e(602,112,49,49,[610,69,610,156,'#fffdf2','#ffe8d9','#d6afbb'],ink,9);e(585,99,15,11,white)
 })
 })
}).shapes
head.it.unshift(...hat)
head.it.unshift(...vector(({p,l,f,e,group})=>{
 group('Солнцезащитные очки',{o:hide(pass(4),pass(5))},()=>{
  l('M145 245L546 258',ink,18)
  for(const x of [198,358]){
   group('Стекло',{p:[x,x===198?237:242]},()=>{
    p('M0 0H142Q145 91 73 91Q3 91 0 0Z',[0,0,50,91,'#5e446f','#24173a','#0d0e25'],ink,9)
    l('M24 46L49 17M47 58L80 20','#9fefff',10)
   })
  }
 })
 group('Капля пота',{o:hide(pass(8),pass(9)),p:K([[pass(8),0,-28],[pass(8,30),12,35]])},()=>{
  p('M520 158Q455 232 521 235Q574 234 520 158Z','#77f7ff',ink,7)
  l('M512 200L508 213',white,6)
 })
}).shapes)
head.it.unshift(...vector(({group,l,e})=>{
 group('Пойман с поличным',{o:K([[11.7,0],[12.43,100],[13.71,86],[14.6,0],[16.3,0],[16.55,100],[16.98,0]])},()=>{
 l('M240 229Q259 230 280 211M402 218Q428 239 449 235','#7ff7eb',8)
 })
}).shapes)
for(const n of ['thumb','thumb-arm'])ctrl(n).o=K([[0,0],[.583333,0],[.60,100],[2.77,100],[2.8,0],[12.63333,0],[12.65,100],[16.78333,100],[16.8,0],[18.4,0]])
const pos=[[0,787,1257],[.36,775,1160],[.58,766,1184],[.88,774,1138],[1.54,770,1156],[2.10,776,1100],[2.37,774,1136],[2.55,748,1150],...sprint.pos,[7.76,-466,1170],[8.58,763,1160],[8.88,796,1135],[9.22,772,961],[9.51,977,892],[10.16,974,880],[11.03,977,896],[11.42,977,882],[11.74,977,867],[12.2,977,867],[12.47,690,951],[12.73,650,1023],[13.18,646,994],[13.6,638,1016],[13.96,649,1030],[14.45,645,995],[15.07,654,1026],[15.68,633,1015],[16.43,649,986],[17.06,782,1160],[17.6,789,1190],[18.4,787,1257]]
const scales=[[0,90],[.38,83],[1,82],[2.51,82],...sprint.scales,[8.87,86],[9.52,75],[12.15,75],[12.68,97],[16.48,97],[17.07,86],[18.4,90]]
const rolls=[[0,-3],[.4,-7],[.68,1],[2,3],[2.42,-8],...sprint.rolls,[7.83,12],[8.89,-6],[9.35,0],[11.75,0],[12.56,-4],[13.6,0],[14.46,3],[16.54,-2],[17.15,-10],[18.4,-3]]
// Keep momentum at the prop reveal. Only reverse direction outside the frame.
const track=K(pos)
for(const k of track.k){
 if(k.t<168 || k.t>=456)continue
 const n=(k.t-168)%32
 if(n===0)k.i.y=[.89]
 if(n===9){k.o.y=[.34];k.i.y=[.66]}
 if(n===23)k.o.y=[.11]
}
const anchor=layer('08 · Чатик / траектория',null,{a:[345,350],p:track,s:Z(scales),r:K(rolls)})
layer('Линии скорости',({group,l})=>{
 for(let j=0;j<2;j++){
  const opacity=[[0,0]]
  for(let i=j;i<9;i+=2)opacity.push([pass(i),0],[pass(i,7),82],[pass(i,15),34],[pass(i,24),65],[pass(i,31),0])
  group('Шлейф '+j,{o:K(opacity),a:[345,350],p:[345,350],s:[j?-100:100,100]},()=>{
   l('M655 310H1015M713 339H942M700 425H888M790 458H1080M595 545H807',white,9)
   l('M767 379H1120M680 499H978','#68ffea',7)
  })
 }
},{},anchor)
layer('09 · Чатик / портрет, губы и жесты',hero,{},anchor)
function glove(api,cx,cy,angle){
 const {turn,p,l,e,shift}=api
 shift(cx,cy,()=>turn(0,0,angle,()=>{
 e(13,10,53,51,[0,-33,0,53,'#94fff3','#35e6c6','#019292'],ink,9)
 p('M-28 37Q-62 36 -56 8Q-76 -13 -50 -28Q-53 -55 -13 -49L19 -44Q37 -27 17 -16Q37 0 15 13Q23 34 -2 38Z',[0,-50,0,39,'#9bfff2','#31dec4','#0ea49f'],ink,8)
 l('M-48 -27L15 -16M-54 7L13 13',ink,6)
 l('M-36 -39L-15 -36','#e9fff7',6)
 }))
}
layer('10 · Быстрые дела',api=>{
 const {p,f,box,e,l,group}=api
 const item=(j,name,art)=>group(name,{o:hide(pass(j),pass(j+1))},art)
 group('Рука / на ходу',{o:hide(2.8,7.6)},()=>{
 l('M244 553Q113 651 93 508',ink,59);l('M244 553Q113 651 93 508','#176f80',40);l('M125 589L147 556M165 598L169 558M202 587L191 554',ink,6)
 })
 item(0,'Весна / латте',()=>{
 box(-40,387,130,165,33,[0,430,122,501,'#ffd43b','#ff9b26','#ff6248'],ink,9);box(-49,391,149,25,11,'#fffce6',ink,7)
 e(27,479,28,34,'#7f3128');l('M35 453Q15 462 27 480Q31 496 20 503','#ffda75',6)
 group('Пар',{p:K([[2.8,0,8],[3.05,10,-11],[3.33,-9,-28]]),o:78},()=>l('M6 365Q33 335 13 311Q-8 285 13 264M50 351Q66 330 52 312',white,10))
 })
 item(1,'Весна / рассада',()=>{
 p('M26 443Q18 365 7 321Q20 391 -78 345Q-91 404 19 402Q102 427 102 358Q51 360 26 396Z','#78c73e',ink,8)
 p('M-12 265C-6 194 83 234 52 274C132 259 123 362 55 331C81 400 -14 385 -7 341C-76 387 -99 290 -52 304C-103 259 -31 217 -12 265Z','#ff5585',ink,9)
 e(3,299,36,36,'#ffde49',ink,8)
 p('M-80 427H124L90 576H-52Z','#ef672e',ink,10)
 box(-95,414,229,44,13,'#ffad38',ink,10)
 })
 item(2,'Весна / почта',()=>{
 api.turn(19,462,-12,()=>{
 box(-108,384,262,172,13,'#ffed93',ink,10)
 p('M-101 393L12 490Q24 501 36 489L147 393Z','#fffcde',ink,8)
 e(21,479,23,23,'#f84849',ink,6)
 })
 })
 item(3,'Лето / вентилятор',()=>{
 box(40,388,52,174,15,'#fe8c4c',ink,8)
 e(64,330,116,116,'#e7fcf9',ink,10)
 e(64,330,98,98,'#9ee3d5',ink,5)
 group('Вращение',{p:[64,330],r:K([[4.4,0],[4.94,735]],true)},()=>{
 for(let j=0;j<3;j++)api.turn(0,0,j*120,()=>p('M0 0C-72 -33 -58 -87 -13 -89Q40 -90 0 0Z','#198699',ink,6))
 })
 e(64,330,25,25,'#ffc056',ink,8)
 l('M202 303L257 288M208 339H288M198 366L249 382',white,8)
 })
 item(4,'Лето / арбуз',()=>{
 p('M-117 474L20 277L178 463Q52 613 -117 474Z','#37b565',ink,10)
 p('M-93 443L20 277L153 433Q51 565 -93 443Z','#fff3b3',ink,5)
 f('M-81 424L20 286L139 420Q29 535 -81 424Z','#ff4359')
 l('M13 344L19 358M-33 403L-27 416M58 389L65 402M17 429L26 442',ink,12)
 })
 item(5,'Лето / эскимо',()=>{
 box(40,373,43,207,18,'#ffca74',ink,9)
 p('M-31 283C-31 152 156 152 156 274V414Q156 439 127 439H-13Q-31 439 -31 416Z',[0,200,75,440,'#f5768f','#ff4b80','#de2861'],ink,10)
 l('M9 306V275Q9 236 47 231',white,13)
 l('M-24 347H147','#ffdda8',48)
 })
 item(6,'Осень / отчёт',()=>{
 api.turn(75,502,-15,()=>{
 box(-73,344,224,234,15,'#dc5c42',ink,9)
 box(-60,359,237,192,9,white,ink,7)
 p('M-69 589L-52 397H51L72 420H190L171 594Z','#ffc545',ink,9);box(47,458,101,36,7,'#fff2c4')
 })
 })
 item(7,'Осень / дождь',()=>api.turn(44,493,-21,()=>{
 l('M44 554V154',ink,22)
 l('M44 538V168','#ffeab7',9)
 p('M-195 311Q-175 156 41 147Q236 147 285 311Q213 268 159 313Q52 265 -62 314Q-118 263 -195 311Z','#f43c45',ink,10)
 p('M-62 313Q-58 209 41 147Q142 185 159 313Q52 265 -62 313Z','#ff963c',ink,8)
 l('M-116 237Q-96 214 -56 203',white,11)
 }))
 item(8,'Осень / аврал',()=>group('Шаткая башня',{a:[63,501],p:[63,501],r:K([[pass(8),-17],[pass(8,8),12],[pass(8,18),-6],[pass(8,29),9]])},()=>{
 for(const [x,y,a,c] of [[5,513,6,'#fa6448'],[12,439,-3,'#25bdaf'],[-3,366,4,'#ffbc31'],[13,289,-6,'#d265ac']]){
  api.turn(x,y,a,()=>{
   box(x-134,y-35,260,76,15,c,ink,8)
   box(x-116,y-19,242,43,6,'#fff7dd',ink,6)
  })
 }
 }))
 group('Рука / хват',{o:hide(2.8,7.6)},()=>glove(api,87,501,-7))
},{},anchor)

// Sample the arm in world space so the hand stays registered to the nib.
function tween(rows,t){
 let n=1;while(n<rows.length-1&&t>rows[n][0])n++
 const a=rows[n-1],b=rows[n],x=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0])))
 const r=x*x*(3-2*x)
 return b.slice(1).map((v,i)=>a[i+1]+(v-a[i+1])*r)
}
function shoulder(t){
 const [x,y]=tween(pos,t),s=tween(scales,t)[0]/100,r=tween(rolls,t)[0]*Math.PI/180
 return [x+s*(-100*Math.cos(r)-176*Math.sin(r)),y+s*(-100*Math.sin(r)+176*Math.cos(r))]
}
// Match the centre of the canonical thumb at each change of grip.
function palm(t,pen=false){
 const [x,y]=tween(pos,t),s=tween(scales,t)[0]/100,r=tween(rolls,t)[0]*Math.PI/180
 const a=tween(pose.thumb,t*fps)[0]*Math.PI/180
 const u=-110-114*Math.cos(a)+26*Math.sin(a),v=200-114*Math.sin(a)-26*Math.cos(a)
 return [x+s*(u*Math.cos(r)-v*Math.sin(r))-(pen?133:0),y+s*(u*Math.sin(r)+v*Math.cos(r))-(pen?81:0)]
}
function grip(rows,pen){
 const near=rows[0][0],far=rows.at(-1)[0],arm=[]
 const k=rows.map(([t,x,y])=>{
 const [a,b]=shoulder(t/fps),X=x+(pen?132:0),Y=y+(pen?87:0)
 const q=paths('M'+a+' '+b+'C'+(a-114)+' '+(b+95)+' '+(X-15)+' '+(Y+153)+' '+X+' '+Y)[0].ks.k
 arm.push({t,s:[q],i:{x:.67,y:.67},o:{x:.33,y:.33}})
 return [t,x,y]
 })
 const hose=vector(({l})=>{l('M0 0L10 10',ink,53);l('M0 0L10 10','#177888',35)}).shapes
 hose.forEach(g=>g.it[0].ks={a:1,k:arm})
 layer('Рука / гибкий шланг',hose,{},1,near,far)
 const part=L.shift(),idx=L.findIndex(q=>q.nm.startsWith('09 ·'))
 L.splice(idx+1,0,part)
 layer(pen?'Маркер / наконечник':'Кисть / крепление',api=>{
 const {p,f,box,l,e}=api
 if(pen){
 // Release on the downstroke. The nib traces the same path until the last digit.
 api.group('Маркер / выход из кадра',{a:[133,81],p:K([[12.31,133,81],[12.38,154,124],[12.46,181,245],[12.55,210,518],[12.65,254,877]],true),r:K([[12.31,0],[12.4,8],[12.65,98]],true)},()=>api.turn(0,0,32,()=>{
 p('M0 0L25 -15L52 -16L52 16L25 14Z',red,ink,6)
 box(38,-24,208,48,13,[0,-24,0,24,'#fffdfa','#fffbdb','#d5c6bf'],ink,6)
 box(199,-26,68,52,10,red,ink,6);l('M211 -14H249','#ffa084',6)
 box(48,-23,34,46,2,'#ee4935')
 }))
 api.group('Кисть / разворот',{a:[133,81],p:[133,81],r:K([[12.25,0],[12.61,-37]])},()=>glove(api,133,81,39))
 }else glove(api,0,0,17)
 },{p:keys(k,true)},1,near,far)
}
grip(schedule([[0,487,1020],[.19,474,1092],[.35,495,1054],[.42,488,1053],[.50,503,1091],[.55,548,1246],[.60,...palm(.60)]]),false)
grip([...schedule([[7.76,-587,1108],[8.05,-276,1089],[8.34,238,936],[8.58,365,956],[8.81,378,951],[9.03,389,950],[9.23,350,792],[9.47,221,639],[9.64,126,619]]),...mark.map(([t,x,y])=>[t,x+(.02*(y-705)),y-(x-340)*.021]),...schedule([[11.57,618,680],[11.88,724,861],[12.17,724,861],[12.24,620,945],[12.31,433,1125],[12.38,368,1201],[12.45,328,1194],[12.54,312,1150],[12.62,...palm(12.62,true)],[12.65,...palm(12.65,true)]])],true)
grip(schedule([[16.8,...palm(16.8)],[16.90,484,1190],[16.99,477,1095],[17.16,491,1082],[17.45,488,1111],[17.73,446,1280],[17.9,443,1320],[18.12,450,1112],[18.4,487,1020]]),false)
layer('Блики / энтузиазм',({group,f})=>{
 for(const [x,y]of [[664,538],[737,619],[846,508],[900,543]]){
 group('Искра',{p:[x,y],s:Z([[0,0],[.44,0],[.61,149],[.94,0],[1.99,0],[2.14,118],[2.4,0]])},()=>f(star,'#ffe465'))
 }
})
// Motivated paper wipe: white underside fills the lens before the next January.
layer('Q · Оборот листа',({p,l})=>{
 p('M-100 -120L1250 -200L1230 2280L-160 2180Z',[0,0,1200,120,'#f1c79f','#fffcdf','#fff9da'],'#d39362',8)
 l('M1110 -125L1103 2150','#fffefa',27)
 l('M-80 704L658 998L1202 864M197 2240L553 1371L1168 1213','#f3d9ac',10)
 l('M-80 688L658 982L1202 848M181 2240L537 1355L1168 1197','#fffdf1',12)
 p('M878 -87L1230 203L1248 -180Z','#ffd790','#d38f4f',13)
 for(const y of [435,855,1275]){l('M194 '+y+'h166v166H194Z','#ecd2ae',21);l('M467 '+(y+124)+'H1100','#edd5b3',26)}
},{p:K([[17.58,-1460,52],[17.905,-18,0],[17.97,0,0],[18.38,1500,-168]],true),r:-3},null,at(17.58),at(18.39))
const cues=[[6,59,'Ну всё.'],[59,159,'В этом году точно!'],[768,829,'Друг мой,'],[839,896,'давай в этот раз'],[896,998,'не только цифру поменяем.']]
for(const [a,b,t]of cues){
 const max=Math.min(815,t.length*33+48)
 layer('Титр / '+t,api=>{
 api.box(-max/2-27,-62,max+54,124,48,'#281938','#854348',4)
 lineText(api,t,0,18,max,51,t==='Друг мой,'||t==='Ну всё.'?'#ffdc62':'#fff9e6',true)
 },{p:[513,1494],s:keys([[a,88,88],[a+5,104,104],[a+10,100,100],[b-4,100,100],[b,94,94]]),o:keys([[a,86],[a+2,100],[b-3,100],[b,0]])},null,a,b)
}
const room=req('./room.cjs')({fps,duration,w,h})
for(const layer of room)if(!layer.parent)layer.parent=camera
const all=doc('С нового года · J / По глазам',[...L,...room])
const save=(name,obj)=>{console.log(name,validateAnimation(obj));fs.writeFileSync(name+'.json',JSON.stringify(obj))}
try{save('Promise',all)}catch(err){
 console.error(err.message)
 fs.writeFileSync('qa/stats.tmp',JSON.stringify(all))
 throw err
}
