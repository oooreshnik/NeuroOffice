const {g,cv,start,at,end,alpha,rect,grad,path,line,poly,oval,glow,star,gem,background,C,S,E,mix,rnd,TAU,PI,sin,cos,abs,pow,exp,max,min,sqrt}=require('../stage.cjs')
const {vera,pasha,chatik,text,box,p,k,fill,mug,pizza,hand,ink,cream,rose,yellow,mint,petrol,skin}=require('./office-cast.cjs')
const lips=require('../../media/mouth.json')
const {createCanvas}=require('@napi-rs/canvas')
let env
function prepare(){
 env=createCanvas(2134,1200)
 const c=env.getContext('2d');c.filter='blur(3px)';c.drawImage(background(),-9,-9,2152,1218)
}
const between=(f,a,b,c,d)=>S((f-a)/(b-a))*(1-S((f-c)/(d-c)))
const pop=u=>u<=0?0:1-Math.exp(-7*u)*Math.cos(10*u)
function set(f,shift,zoom=1){
 rect(-600,-700,1920,2000,'#ffd7a1')
 at(270+shift,-32,zoom)
 g.drawImage(env,-925,0,1850,1041)
 end()
 rect(-600,-220,1900,1210,grad(0,920,'#ffeeb511','#fff1d515','#3c294222'))
 for(let i=0;i<32;i++){
 let x=840*rnd(i)-112+20*sin(i+f*.02),y=((rnd(i+55)*1050+f*.38)%1050)-50
 oval(x,y,1.8,1.8,'#ffffcd8c')}
}
function chair(x,y,w=246){
 box(x-w/2,y,w,410,58,'#21475c',ink,6)
 box(x-w/2+14,y+11,w-28,374,47,'#346173',ink,3)
 for(let j=0;j<4;j++)line([[x-w/2+16,y+70+j*68],[x+w/2-16,y+70+j*68]],'#204357',3)
}
function desk(y=683){
 rect(-500,y,1550,850,grad(y,y+356,'#ffd490','#ed9c5e','#b8563b'))
 line([[-500,y],[1100,y]],'#5d3340',5)
 for(let j=0;j<14;j++){
 let x=rnd(j+1)*960-180,Y=y+rnd(j)*320
 line([[x,Y],[x+40+rnd(j+99)*112,Y]],'#95403545',2)}
 rect(-600,y+153,1850,360,grad(y+150,y+370,'#ab5032','#823b39'))
 rect(-600,y+148,1850,13,'#6a3030')
 line([[-440,y+140],[1050,y+140]],'#ffdd94',6)
}
function paperwork(x,y,s){
 at(x,y,s,-.05)
 for(let i=0;i<3;i++){at(i*4,-i*6,1,i*.074);p('M-51 -19 H46 L55 28 H-62Z',i===2?cream:'#e3c9b2',2);end()}
 for(let j=0;j<4;j++)line([[-32,-21+j*6],[22,-17+j*6]],'#948398',1.8)
 at(25,1,1,-.24);box(0,-29,7,53,2,'#4779bb',ink,1.7);end();end()
}
function laptop(x,y,s=1){
 at(x,y,s)
 oval(-11,12,134,13,'#61293955');box(-143,-8,236,16,6,'#717999')
 at(0,0);g.transform(1,0,.16,1,0,0)
 box(-100,-135,199,136,10,'#4a5374',ink,5);box(-96,-131,191,126,8,grad(-126,-4,'#adb9d6','#757ba3'),null)
 k('M-84 -125 H84','#d5e0ee',3)
 at(-64,-94,1,-.1);box(-20,-20,42,41,2,'#ffe05c',null)
 oval(-7,-5,2,3,ink);oval(6,-5,2,3,ink);k('M-9 5 Q0 14 9 5',ink,2);end()
 star(0,-61,18,'#dcdafa');end();end()
}
function mood(x,y,s=1){
 at(x,y,s,-.22)
 for(let i=-1;i<2;i++){
 at(0,0,1,i*.47);p('M-4 -9 L-9 -44 8 -44 4 -9Z','#ffcb30',3);end()}
 end()
}
function coffeeSign(){
 at(263,271,1,.05);box(-189,-96,378,193,10,'#fffae5','#386176',7)
 for(let m of [-1,1]){
 at(79*m,0,.75);mug(0,0,1);k('M-7 -40 Q6 -48 -4 -60',ink,3);text(m<0?'А':'Б',0,72,24);end()}
 text('?',0,-7,42,'#e55838')
 end()
}
function guest(tag,f,x,y,s,extras={}){
 let t=f/30
 at(x,y,s);chatik(t+(tag==='plum'?.34:tag==='lemon'?.73:0),{tag,m:lips[tag][Math.floor(f)]||0,...extras});end()
}
function scene(f){
 let t=f/30,m=name=>lips[name][Math.floor(f)]||0,q=(a,b)=>S((f-a)/(b-a))
 if(f<169){
  set(f,375-f*.23)
  chair(151,350,236)
  let lift=between(f,22,44,85,101)
  at(150+6*sin(3*t),409+4*cos(6*t),1.25)
  vera(t,{m:m('vera'),gest:lift,look:1,raise:between(f,55,66,79,98),tilt:-.065+.16*q(37,71)-.085*q(86,102)});end()
  let u=q(96,116),bob=sin(t*5)*11
  oval(403,678,72,10,'#30243a40')
  guest('chatik',f,410-u*24+78*between(f,40,48,92,102),453+bob-u*30,.88+u*.14,{look:-.8,tilt:.12-.22*u+.14*q(145,161),raise:between(f,9,15,20,29),gest:between(f,111,135,150,165)*.67,alarm:between(f,9,15,24,30)})
  desk(657);paperwork(58,740,1.2);mug(441,704,1.18);laptop(230,715,1.13)
  if(f>115){at(466,285-9*q(126,149),pop((f-115)/15),.19);text('?',0,20,72,ink);end()}
 }else if(f<271){
  set(f,-266-f*.14)
  let x=214-285*q(245,271)
  at(x,415+6*sin(t*5)+10*sin(t*17)*q(243,252),1.31)
  vera(t,{m:m('vera'),look:1,gest:between(f,168,181,201,214),tilt:-.08+.12*sin(t*4),raise:between(f,174,189,207,228),cup:1});end()
  if(f>=215)guest('chatik',f,474,477,.91,{look:-1,tilt:sin(t*13)*.11,raise:1})
  desk(709);laptop(448,750,1);paperwork(92,783,.91)
 }else if(f<362){
  set(f,-327+20*q(276,339))
  coffeeSign()
  chair(268,384,215)
  guest('chatik',f,270,427+16*sin(t*4),1.21,{look:sin(t*4),gest:between(f,314,331,344,358)*.59,tilt:sin(t*4)*.105,head:1})
  for(let n of [-1,1]){chair(270+n*196,463,175)
    guest(n===1?'plum':'lemon',f,270+n*197,528+4*n,.85,{look:-n,tilt:.07*n,head:1})}
  desk(642)
  mug(129,702,.85);mug(392,710,.94);paperwork(267,667,.81)
  for(let n of [-1,1]){at(272+n*259,722,1.03,n*.15)
    box(-96,-59,192,145,45,n<0?'#b882cb':'#64b5c7',ink,6)
    box(-77,-41,153,103,30,'#203c55');line([[-37,0],[37,0]],'#64919c',4)
    line([[0,-59],[8,-95]],ink,8);dot2(8,-97,11,rose);end()}
 }else if(f<453){
  set(f,40+13*sin(t*.4))
  // Glass conference-room door slides past the delivery.
  rect(-340,0,1280,950,'#dff6ff3d')
  for(let n of [-1,1]){rect(253+212*n,-180,30,1370,petrol);rect(262+212*n,-180,6,1370,'#53909a')}
  let u=E((f-361)/31)
  at(333-70*u,457-41*u+sin(t*12)*3,1.03+.29*u,-.09*(1-u))
  pasha(t,{m:m('pasha'),raise:between(f,368,380,405,417),gest:between(f,395,422,441,459),tilt:.09*sin(t*3),look:-.65});end()
  at(-17+531*E((f-361)/17),0)
  rect(0,-77,688,1260,'#143453d6');rect(0,-80,19,1260,'#347180');box(40,444,26,172,13,'#dbad6c')
  end()
  desk(731);mug(87,803,1.3);paperwork(417,781,1.21)
 }else if(f<480){
  set(f,-160)
  let u=pop((f-453)/13)
  at(0,0);alpha(.74*u);rect(-360,-70,1270,1240,'#ffc540')
  for(let j=0;j<25;j++){at(270,418,1,j*TAU/25+t*.5);poly([[0,152],[42,710],[-42,710]],'#fffcd0aa');end()}
  end()
  guest('chatik',f,261,477-44*u,1.18+.28*u,{alarm:1,raise:1,gest:u,look:.72})
  if(u>0)mood(175,245,u)
 }else if(f<557){
  set(f,-421)
  at(140,391+3*sin(t*5),1.1);pasha(t,{look:1,tilt:-.12*q(504,535),raise:1,alarm:q(509,522)});end()
  let vote=q(513,539)
  guest('chatik',f,395,449+12*sin(5*t),.98+.09*vote,{look:-1+vote,raise:1,gest:vote,tilt:.16*sin(t*4)})
  desk(660);mug(301,720,.87);paperwork(80,742,1.1);laptop(547,748,.88)
  if(f>505&&f<536){at(144,178,pop((f-505)/14),-.19);text('?!',0,24,62);end()}
 }else if(f<620){
  const n=f<578?0:f<597?1:2,L=f-[557,578,597][n],u=pop(L/10)
  set(f,350-n*385)
  let accent=['#bda3ff','#ffc451','#66e4ca'][n]
  rect(-200,-50,950,1250,accent+'b8')
  chair(270,346,322)
  guest(['plum','lemon','chatik'][n],f,253,484-63*u,1.52,{gest:u,raise:.81,tilt:(1-u)*-.21,look:0})
  desk(695);paperwork(274,749,1.1);mug(465,735,1.05)
  if(L>1)mood(420,265,1.1*u)
 }else if(f<646){
  set(f,0)
  desk(216)
  at(268,462,1,-.12)
  p('M-185 -198 H159 L200 187 -168 199Z',cream)
  for(let j=0;j<10;j++)line([[-126,j*27-93],[j%3===2?70:132,j*27-93]],'#b2b1ad',4)
  text('ПРОТОКОЛ',-10,-131,29)
  let u=pop((f-623)/10)
  if(u>0){at(-10,22,1+.3*(1-u),.23);alpha(u);box(-181,-56,362,113,8,'#fffaeaeb','#dd402c',7);text('ЕДИНОГЛАСНО',0,16,41,'#cd351d',900);end()}
  end()
 }else if(f<724||f>=866){
  let final=f>=866,u=final?pop((f-866)/12):E((f-646)/24)
  set(f,356)
  at(final?234:92+127*u,final?412-18*u:416+sin(t*12)*6*(1-u),final?1.39:1.26)
  vera(t,{m:m('vera'),cup:1,look:1,alarm:final?u:0,tilt:final?-.14*u:.04+.075*sin(t*4),raise:final?u:between(f,667,680,709,720),gest:final?0:between(f,671,686,710,723)*.63});end()
  guest('chatik',f,457,486+sin(t*4)*5,.76,{look:-1,head:1,tilt:-.12,alarm:final?.7:0})
  desk(698);laptop(439,727,1);paperwork(51,766,1.08)
  if(final){
    mood(337,259,u)
    for(let i=0;i<11;i++){let dt=(f-867-i*.57)/30
    if(dt>0&&dt<.91){oval(149+(40+94*rnd(i))*dt,553-(235+rnd(i+5)*170)*dt+580*dt*dt,4+i%3,6+i%3,'#773d2c',ink,1.8)}}
  }
 }else{
  set(f,32)
  chair(275,217,442)
  box(111,250,329,56,20,'#153343',ink,4)
  for(let j=0;j<6;j++)dot2(162+j*45,278,5,'#eeb552')
  let u=between(f,808,828,859,873)
  at(265,417+sin(t*4)*2,1.26)
  pasha(t,{m:m('pasha'),boss:1,gest:u,look:-.9,raise:q(801,826)*.93,tilt:.04-.13*u});end()
  desk(679);pizza(-12,720,-.08);paperwork(502,731,.95)
  at(279,727,1,-.018)
  p('M-142 30 L-132 -29 H127 L143 30Z','#ffd466')
  box(-125,-23,246,46,3,'#251d34',null);text('ДИРЕКТОР',0,11,26,'#ffda80');end()
 }
}
function dot2(x,y,r,c){oval(x,y,r,r,c,ink,3)}
function frame(f,[zoom,x,y,a]){
 at(270,480,zoom,a);g.translate(-x,-y);scene(f);end()
 // Window reflections, warm edge falloff
 glow(-61,167,376,'#fff6b8',.22)
 let rim=g.createRadialGradient(270,423,273,270,422,631)
 rim.addColorStop(0,'#21163500');rim.addColorStop(1,'#29172970');rect(0,0,540,960,rim)
 if(f<49){at(270,112-60*S((f-36)/13),.96);alpha(1-S((f-36)/13));box(-152,-33,304,66,16,ink,null);text('НЕЙРООФИС',0,13,39,cream,900);end()}
 if(f>260&&f<282){let u=S((f-260)/22)
 at(-470+1490*u,480,1,-.18);rect(-230,-670,460,1340,petrol);rect(166,-670,11,1340,'#318b89');end()}
}
module.exports={frame,prepare}
