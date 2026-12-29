const {g,cv,start,at,end,alpha,rect,grad,path,line,poly,oval,glow,star,C,S,E,mix,rnd,TAU,PI,sin,cos,abs,pow,exp,max,min,sqrt,W,H}=require('../src/stage.cjs')
const {vera,chatik,text,box,p,k,fill,hand,ink,cream,rose,yellow,mint,petrol,skin}=require('../src/scenes/holiday-cast.cjs')
const cast=require('../src/cast/index.cjs'),keys=require('./keys.json'),fs=require('fs')
const red='#e93041',gold='#ffd164',cyan='#79ffff'
const pal=[red,gold,'#70fff2','#ff8848',cream]
function bulb(x,y,r,i,t){
 let c=pal[i%5];glow(x,y,r*5,c,.55+.32*sin(4*t+i));oval(x,y,r,r*1.14,c);oval(x-r*.25,y-r*.3,r*.48,r*.57,'#fffada')
}
function ornament(x,y,r,i){
 at(x,y,r/22)
 box(-7,-28,14,12,3,gold,ink,2)
 oval(0,0,22,22,['#aa183d','#f19018','#087f84'][i%3],ink,2.4)
 oval(1,-4,19,17,[red,gold,mint][i%3])
 oval(-7,-9,6,4,cream)
 if(i%2==0)star(8,4,7,cream)
 end()
}
function pine(x,y,s,t){
 at(x,y,s)
 for(let j=0;j<6;j++){
 let r=68+j*24
 at(0,j*77)
 for(let i=0;i<2;i++){
 at(0,-12*i,r/100,0,1)
 path('M0 -88 Q-43 -17 -103 22 Q-88 30 -68 25 L-78 40 Q-53 40 -32 32 L-43 50 Q-21 50 0 42 Q21 53 44 49 L35 35 Q56 42 79 39 L70 23 Q95 29 104 22 Q39 -17 0 -88Z',i?'#136559':'#083b40',i?null:ink,3)
 fill('M0 -88 Q-38 -19 -94 19 Q-32 4 -11 -21 L-20 -1 Q21 -25 0 -88','#28816a')
 end()}
 for(let i=0;i<11;i++){let x=r*(i/5-1),y=8+25*cos(x/r*1.66)
 if(i<10)line([[x,y],[x+r/5,8+25*cos((x+r/5)/r*1.66)]],'#e8ae55',2)
 bulb(x,y,4.2,i+j,t)}
 for(let i=0;i<3;i++){let x=(i-1)*r*.58+sin(j*3+i)*8;ornament(x, -6+14*cos(i*3+j),11+r*.038,i+2*j)}
 end()}
 glow(0,-86,71,gold,.9);star(0,-85,32,gold);star(0,-85,17,cream)
 end()
}
function room(t){
 rect(-500,-600,1600,2200,grad(0,900,'#402039','#a43b3b','#572132'))
 for(let i=-1;i<=1;i++){
 let x=270+i*231
 box(x-110,35,220,652,86,'#361c3c','#e79147',5)
 box(x-99,46,198,584,85,grad(45,590,'#151a54','#29509b','#a278a4'),'#402743',4)
 for(let j=0;j<7;j++){
 let h=rnd(i*77+j)*156+112
 rect(x-98+j*28,605-h,28, h,'#252459')
 for(let u=0;u<8;u++)for(let v=0;v<2;v++)if(rnd(j*9+v*113+u)>.48)rect(x-94+j*28+v*12,611-h+u*13,5,7,'#ffb762')}
 for(let j=0;j<80;j++){
 let a=x-90+180*rnd(81*i+j)+4*sin(t+j),b=131+(rnd(6+j*17)*480+t*(12+12*rnd(j)))%480
 oval(a,b,1+j%3,1+j%3,'#fff8e4ae')}
 rect(x-4,56,8,563,'#54273e');rect(x-100,263,200,11,'#54273e')
 }
 for(let i=-1;i<4;i++){let x=i*168
 for(let j=0;j<7;j++){
 let a=x+24*j,y=75+51*sin(j/7*PI)
 line([[a,y],[a+24,75+51*sin((j+1)/7*PI)]],ink,4)
 bulb(a,y+7,6,j+i+3,t)}}
 for(let i=0;i<6;i++){let x=18+100*i,y=[222,164,203,177,150,215][i]
 rect(x-1,0,2,y,gold);ornament(x,y,12+5*(i%3),i)}
 for(let j=0;j<7;j++){let x=j*93-10
 glow(x,311+80*cos(j),37,'#fff189',.24)}
}
function banner(t){
 at(273,225,1,-.047)
 box(-175,-36,350,68,17,'#9b203d',ink,5);box(-168,-29,336,54,13,'#c12841',gold,2)
 text('КОРПОРАТИВ',0,12,35,cream,900)
 for(let i of [-1,1])star(149*i,-1,10,gold)
 end()
}
function cup(x,y,a=0){
 at(x,y,1,a)
 box(-2,-3,4,42,2,cream,ink,2)
 oval(0,38,16,4,cream,ink,2)
 p('M-16 -57 H16 L13 -18 Q12 0 0 0 Q-13 0 -14 -18Z','#ffeeb997',2)
 fill('M-13 -40 H13 L10 -17 Q9 -4 0 -4 Q-10 -5 -11 -18Z','#ffb427')
 k('M-9 -52 L-8 -23',cream,3);oval(5,-26,2,2,cream)
 end()
}
function edge(t){
 for(let side of [-1,1]){
 at(270+side*229,856,side,.04,1)
 oval(-9,33,88,21,'#7516328a')
 oval(-7,25,76,15,cream,ink,3)
 for(let j=0;j<4;j++){
 at(23-j*23,8-8*sin(j),1,.1*j)
 box(-20,-14,38,27,6,'#a04536',ink,3);box(-19,-18,36,14,4,'#ffe999',ink,2)
 oval(0,-18,17,5,'#ee6346',ink,2);oval(0,-22,9,5,'#62a356',ink,2)
 end()}
 end()}
 for(let j=0;j<3;j++){
 let x=233+j*36,y=880+sin(j)*9,h=44+20*cos(j*3)
 box(x-11,y-h,22,h,6,j==1?cream:red,ink,3);rect(x-6,y-h+5,3,h-10,gold)
 glow(x,y-h-10,52,gold,.78)
 oval(x,y-h-9,5,11+3*sin(t*9+j),gold);oval(x,y-h-6,3,7,cream)
 }
 for(let i=0;i<34;i++){
 let x=i*18-14,y=921+14*cos(i*.39)
 for(let j=0;j<4;j++){at(x,y+6*j,1,j*.35+sin(i));oval(0,0,45,11,['#074448','#166257','#1b7a62','#064043'][j],ink,1.8);end()}
 if(i%5==1)ornament(x,y,18,i)
 bulb(x,y+16,5,i,t)}
}
function table(t){
 oval(270,894,664,327,'#8e1739',ink,6)
 oval(270,751,506,185,grad(561,898,'#f87250','#ba2143'),ink,5)
 for(let j=-4;j<=4;j++){let x=270+j*104,y=605+sin(j*13)*15
 oval(x,y+15,55,12,'#8e2738')
 oval(x,y+10,52,10,cream,ink,2);oval(x,y+9,37,6,'#ffd7a3')
 if(j%2)cup(x-10,y-34)}
 for(let j=0;j<3;j++){at(60+j*208,695+36*sin(j*5),.9)
 oval(0,23,82,17,'#8a173480')
 if(j===1){
 oval(0,-10,64,28,'#ffdf95',ink,4)
 for(let n=0;n<65;n++){let x=(rnd(n)-.5)*105,y=-12+sin(n*157)*16;oval(x,y,6,6,['#7daa43','#fff8de','#ff9544','#ffd4b1'][n%4],null)}
 p('M-66 -10 Q0 25 66 -10 Q51 41 0 39 Q-57 39 -66 -10', '#53b5ae',3)
 k('M-53 7 Q0 34 49 8',cream,4)
 }else{
 oval(0,18,81,18,cream,ink,3)
 for(let i=0;i<6;i++){
 let x=35*(i%3)-35+sin(i)*10,y=16*(i/3|0)-12
 oval(x,y,21,19,'#ff9023',ink,3);oval(x-5,y-7,10,5,'#ffce64');oval(x+7,y-16,9,4,'#279c66',ink,2)}}
 end()}
}
function guests(t,final){
 // Stagger the back row and anchor shoulders behind the banquette.
 box(-25,420,590,173,35,'#632043',ink,5)
 for(let j=0;j<12;j++)box(j*53-33,442,52,141,17,'#97324b','#441834',3)
 for(let [i,id] of ['grisha','liza','misha','kira','nina','artem'].entries()){
 let x=270+[-201,-102,108,211,-210,210][i], y=(i<4?282:406)+5*sin(t*4+i)
 let size=i<4?162:222
 at(x,y+size,1,.062*sin(t*3+i));cast.draw(g,id,{x:-size/2,y:-size,size,flip:i%2==1});end()
 }
}
function scarf(){
 p('M-58 94 Q-13 120 50 92 L59 125 Q0 155 -62 127Z','#c82746',4)
 p('M-45 126 L-16 131 L-28 218 L-66 207Z',red,4)
 k('M-57 184 L-28 193 M-60 194 L-30 203 M-43 106 L-48 127 M-29 111 L-34 132 M35 102 L40 130',cream,5)
}
function flecks(t){
 for(let i=0;i<38;i++){
 let x=rnd(i+5)*560+sin(i+t*2)*22,y=((rnd(i)*1050+t*(32+i%8*8))%1080)-60
 at(x,y,1,i+t*2);rect(-2,-5,4,10*cos(t*4+i),pal[i%5]);end()}
}
const words=[
 [0,.67,'ЧАТИК!'],[.67,1.31,'сделай ТАК,'],[1.31,1.99,'чтобы НИКТО'],[1.99,2.7,'не ЗАМЕТИЛ,'],[2.7,3.39,'что я УШЛА'],[3.39,4.42,'с КОРПОРАТИВА'],[4.48,5.32,'КОПИРУЮ!'],[6.55,7.66,'ГЕНИАЛЬНО!']]
function captions(t){
 for(let [a,b,str] of words){
 if(t<a||t>=b)continue
 let u=t-a,sz=str.length>=12?41:49
 g.font=sz+'px "Arial Black"'
 let scale=min(1,438/g.measureText(str).width)
 at(263,772+10*(1-E(u/.16)),scale*(1+.07*sin(PI*C(u/.19))-.15*(1-E(u/.09))),-.022)
 g.textAlign='left';g.textBaseline='middle'
 let x=-g.measureText(str).width/2
 for(let word of str.split(' ')){
 let cap=word==word.toUpperCase()
 let w=g.measureText(word).width
 g.strokeStyle=ink;g.lineWidth=12;g.strokeText(word,x,4);g.strokeText(word,x,0)
 g.fillStyle=cap?(a==4.48?mint:gold):cream;g.fillText(word,x,0)
 x+=w+g.measureText(' ').width}
 end()
 }}
function woman(t,x,y,size,opts,angle=0){
 at(x,y,size,angle)
 // extend winter coat below the pilot's bust
 p('M-100 244 L96 244 L125 551 H-125Z','#176973')
 vera(t,opts);scarf()
 end()
}
function bot(t,x,y,s,opts){at(x,y,s);chatik(t,opts);end()}
function opening(f){
 let t=f/30,[m,fly,scan,beam,toast]=keys[max(0,f)]
 if(f<0)m=0
 start()
 let last=t>=6.55&&t<7.7
 let close=t>=1.68&&t<3.05
 let wide=t>=5.4&&!last
 let zoom=wide?(t>7.69?1.29-.16*E((t-7.69)/.55):1.06-.065*S((t-5.4)/.86)):1+.038*sin(2*t)+.18*(1-S((t-3.05)/1.15))*(t>=3.05&&t<4.2?1:0)
 at(270,460,zoom);g.translate(-270,-460)
 room(t);banner(t)
 if(wide){
 pine(1,239,.91,t);pine(548,250,.9,t)
 guests(t,true)
 let z=E((t-5.42)/.73),u=1-z
 let x=272,y=407+6*sin(5*t)
 at(x,y,1-.16*u)
 glow(0,20,216,cyan,.6,.98)
 g.save();g.beginPath();g.rect(-170,201-370*z,340,400);g.clip()
 alpha(.95)
 vera(t,{look:-.3,raise:.5,tilt:.1*sin(6*t),gest:0})
 let h=125-122*toast
 line([[77,139],[113,170],[117,h+29]],ink,46);line([[77,139],[113,170],[117,h+29]],'#218b91',37)
 cup(117,h,.08);hand(117,h+20,.88,skin,'grip')
 g.restore()
 if(t<6.4 && z>.25){
 for(let j=0;j<36;j++){let h=-120+((j*9+t*57)%324)
 if(h>201-370*z)rect(-112,h,224,1.8,'#9bffff6a')}
 for(let a of [-1,1]){star(108*a,-70+40*a,15,cyan,t);glow(104*a,-65+40*a,31,cyan,.85)}
 }
 if(u>.02){glow(0,180-z*333,187,cyan,1,.2);rect(-126,180-z*333,252,4,cream)}
 for(let i=0;i<30;i++){
 let a=rnd(i)*310-155,b=192-((rnd(i+50)*380+t*137)%383)
 if(b>200-z*370){star(a,b,1.5+3*(1+sin(t*8+i)),cyan)}}
 end()
 table(t);edge(t)
 if(t<6.56)bot(t,78-175*S((t-6.04)/.5),537,.67,{gest:.93,raise:.78,look:1,tilt:-.14})
 }else{
 guests(t);table(t);edge(t)
 rect(-100,-100,750,1280,'#2c103344')
 if(close||last){
 let x=last?294:247
 woman(t,x,414,1.81+.09*sin(t*5),{gest:last?.09:.12,look:1,m,raise:last?.94:.5,tilt:last?-.07:.11},-.06)
 if(close){at(455,587,.73,.26);chatik(t,{look:-1,head:-1});end()}
 if(last)for(let i=0;i<3;i++){star(454+i*24,243+i*52,11+6*sin(i+15*t),gold,.15)}
 pine(-219,281,1.68,t)
 }else{
 let entry=E(t/.44),turn=S((t-3.03)/.49),ready=S((t-4.18)/.29)
 let x=183-105*(1-entry)+18*turn,y=436+18*(1-entry)+7*sin(t*6)
 woman(t,x,y,1.22,{gest:.15+.79*S((t-.53)/.38)-.74*turn,look:1,raise:.36+.4*sin(t*4),m:t<4.46?m:0,tilt:.1*sin(t*5)},.1*(1-turn))
 bot(t,412+260*(1-fly)-17*ready,411+19*sin(t*4)+92*turn-86*ready,.81+.13*ready,{look:-1,raise:.6+.4*ready,gest:.45*turn,m:t>=4.46?m:0,tilt:-.11+.18*sin(t*6)})
 if(t>4.51){
 let y1=257+411*scan
 path('M365 406 L35 '+(y1-23)+' L335 '+y1+'Z','#57fff655',null)
 glow(182,y1,189,cyan,1,.23);rect(32,y1,304,4,cyan)
 for(let i of [-1,1])for(let j of [-1,1]){
 let a=182+i*144,b=466+j*188
 line([[a-22*i,b],[a,b],[a,b-22*j]],cyan,4)}
 }
 pine(-159-40*entry,193,1.6,t)
 if(t<1.68){let e=1-E(t/.5);pine(-149+149*e-140*S((t-.9)/.78),330,1.2,t)}
 }
 }
 end()
 flecks(t)
 for(let a of [1.68,3.05,5.4,6.55,7.7]){
 let u=(t-a)/.103
 if(abs(u)<1){
 if(a===5.4)rect(0,0,540,960,'rgba(173,255,255,'+.8*(1-abs(u))+')')
 else {let x=270+u*680;at(x,480,1,.28);rect(-54,-670,108,1400,'#ffb631');rect(-104,-670,28,1400,cream);rect(69,-670,23,1400,red);end()}
 }}
 captions(t)

}
function frame(f){
 if(f<240) opening(f)
 else finale(f)
}
if(process.argv[2]==='pipe'){
 for(let f=Number(process.argv[3]);f<Number(process.argv[4]);f++){
 frame(f)
 const b=cv.data()
 for(let n=0;n<b.length;)n+=fs.writeSync(1,b,n,b.length-n)
 }
}else{
 fs.mkdirSync('checks',{recursive:true})
 for(let f of process.argv.slice(2).map(Number)){
 frame(f);fs.writeFileSync('checks/'+f+'.png',cv.toBuffer('image/png'))
 }
}
function cable(x,y,bx,by,hx,hy){
 line([[x,y],[bx,by],[hx,hy]],ink,19);line([[x,y],[bx,by],[hx,hy]],'#138884',11)
}
function gathering(t){
 const nod=sin(PI*C((t-9.83)/.52)),up=S((t-10.38)/.43)+.13*sin(PI*C((t-10.38)/.57))
 const off=S((t-13.29)/.29)
 if(off>=1)return
 at(270+sin(t*160)*off*20,442,1+.12*off,0,1-off)
 g.translate(-270,-442)
 if(off>.02)alpha(1-off*.7)
 const ids=['grisha','liza','misha','kira','nina','artem']
 for(let [i,id] of ids.entries()){
 let x=270+[-201,-102,108,211,-210,210][i], y=(i<4?282:406)
 let size=i<4?162:222
 let s=size/230
 let facing=[1,-1,1,-1,1,-1][i]
 at(x,y+size,s,.035*sin(t*3+i)*(1-S(t-8))+.1*nod, s*(1-.085*nod))
 cast.draw(g,id,{x:-115,y:-230,size:230,flip:i%2==1,hide:['grip','hands','hand','lan','notes','sleeves','stylus-hand','clipboard','fist','keys','mug','steam','phone','tablet','left-hand','left-arm','sleeve']})
 let color=['#353353','#eba1ba','#588bcb','#cd3265','#7ea64f','#9957aa'][i]
 let hx=82*facing,hy=-41-93*up
 let a=[[37*facing,-68],[57*facing,-16],[hx,hy]]
 line(a,ink,33);line(a,color,26)
 at(hx,hy-19,.95,.18*facing*up);cup(0,0);hand(0,19,.78,i===3?'#b96740':skin,'grip')
 if(up>.8)star(8,-49,7+5*cos(16*t),cream)
 end();end()
 }
 at(272,407+6*sin(5*t)+14*nod,1,.1*nod)
 vera(t,{look:-.3,raise:.5,tilt:.1*sin(6*t),gest:0})
 let h=3+113*S((t-8.1)/.61)-113*up
 line([[77,139],[113,170],[117,h+29]],ink,46);line([[77,139],[113,170],[117,h+29]],'#218b91',37)
 cup(117,h,.08);hand(117,h+20,.88,skin,'grip')
 end();end()
 if(t>11.06&&t<11.63||off>0){
 for(let j=0;j<20;j++){
 let y=274+(j*16+t*95)%313
 rect(0,y,540,2,'#83fff971')
 if(j%4==0)rect(rnd(j)*400,y,108,4,'#cfffff94')}
 glow(270,442,348,cyan,.2+off*.8,.58)
 }
}
function emptySet(t){
 room(t);banner(t)
 pine(1,239,.91,t);pine(548,250,.9,t)
 box(-25,420,590,173,35,'#632043',ink,5)
 for(let j=0;j<12;j++)box(j*53-33,442,52,141,17,'#97324b','#441834',3)
}
function toastScene(t){
 let zoom=1.13-.13*S((t-8)/.45)+.11*S((t-10.35)/.48)
 if(t>13)zoom=1.06-.075*S((t-13.25)/.55)
 at(270,460,zoom);g.translate(-270,-460)
 emptySet(t);gathering(t);table(t);edge(t)
 end()
 if(t<9.78){
 let pass=S((t-8.03)/.94),peek=S((t-8.92)/.3)-S((t-9.47)/.3)
 let dx=620-197*S((t-8.09)/.73)
 box(dx,-20,300,1050,5,'#4e2342',ink,7)
 box(dx+8,0,16,975,6,'#a94446',gold,2)
 box(dx+42,30,200,880,14,'#71304c','#a6474e',6)
 box(dx+36,611,43,105,14,'#f89130',ink,4);oval(dx+53,638,19,19,gold,ink,3)
 if(t<8.95){
 let x=-205+945*pass
 woman(t,x,578-100*pass+14*sin(23*t),1.37,{gest:.13,look:1,tilt:.08},.18)
 }
 if(peek>0){at(733-312*peek,449+11*sin(10*t),-1.25,-.16,1.25);woman(t,0,0,1,{look:1,raise:.6},0);end()}
 }
 if(t>=13){
 let enter=E((t-13.34)/.79)
 bot(t,645-390*enter,438+36*cos(7*t),.91+.2*enter,{look:-1,gest:.25,head:.7,tilt:.06*sin(t*6)})
 if(t>13.28&&t<13.68){
 let u=S((t-13.28)/.4)
 glow(264,437,294,cyan,1-u,max(.02,1-u*1.35))
 for(let i=0;i<36;i++)star(rnd(12+i)*540,434+u*345*(rnd(i)-.5),12*(1-u),cyan)}
 }
}
function controller(t){
 room(t);rect(0,0,540,960,'#2b103866')
 const pressed=S((t-12.85)/.19)
 let a=S((t-12.15)/.39)
 let scale=1.43+.08*pressed
 at(272,369,scale)
 chatik(t,{head:.85,look:-1+2*a,tilt:-.14+.26*a,customArms:true})
 cable(-49,104,-127,157,-86,119+18*a)
 hand(-86,119+18*a,1.08,mint,'grip')
 at(-99,116+16*a,1,-.3)
 box(-32,-12,64,26,6,ink)
 box(-24,-23,48,46,12,cream,ink,4)
 oval(0,0,17,17,petrol);k('M0 -12 V0 L-8 -3',cream,3)
 end()
 cable(40,105,114,180,102,137)
 at(93,106,1,-.16)
 box(-40,-20,80,113,15,'#413558',ink,5)
 box(-32,-12,64,95,11,petrol,ink,3)
 oval(0,22,23,23,'#8e1739',ink,3)
 oval(0,14+7*pressed,22,22,red,ink,3)
 at(0,14+7*pressed,1)
 k('M-6 -7 A10 10 0 1 0 6 -7 M0 -11 L0 -1',cream,3);end()
 for(let i=-1;i<=1;i++)oval(12*i,62,3,3,pressed?red:mint)
 hand(29-28*pressed,40-14*pressed,1,mint,'grip',-.6)
 end()
 end()
 if(t>12.98)glow(408,541,109,red,.65*sin(PI*C((t-12.98)/.25)))
}
function finale(f){
 const t=f/30
 start()
 if(t<11.83||t>=13.2&&t<14.76)toastScene(t)
 else if(t<13.2)controller(t)
 else if(f<559)buffet(t)
 else {
  opening(f-569)
  if(f<569) captions(0)
 }
 if(t>=18.29&&f<569)curtain(t)
 if(t<18.6)flecks(t)
 for(let a of [9.78,11.83,13.2,14.76]){
 let u=(t-a)/.1
 if(abs(u)<1){
 if(a===13.2)rect(0,0,540,960,'rgba(173,255,255,'+.65*(1-abs(u))+')')
 else {let x=270+u*680;at(x,480,1,.28);rect(-54,-670,108,1400,'#ffb631');rect(-104,-670,28,1400,cream);rect(69,-670,23,1400,red);end()}
 }}
}

function salad(x,y,r,num){
 if(num<=0)return
 for(let j=0;j<num;j++){
 let a=rnd(13+j)*2-1,b=rnd(j*7+156),f=1-abs(a)
 let yy=y+(b-.46)*f*r*.7
 oval(x+a*r,yy,7,6,['#72ae44','#f7de8c','#ffd8bd','#ff8141','#fff7cd'][j%5],'#be8049',.7)
 }
}
function buffet(t){const mix=(a,b,x)=>a+(b-a)*x;
 const toss=S((t-14.99)/.46),pull=S((t-15.31)/.53)
 let cycle=C((t-15.94)/2.37)*3,step=min(2,Math.floor(cycle)),u=cycle-step
 let scrape=S(u/.34),pour=S((u-.34)/.35),reset=S((u-.73)/.27)
 let dip=S((t-15.58)/.36)
 let drop=step+S((u-.62)/.12)
 const tx=141,ty=899-223*pull, bx=403,by=680
 let sx=447-97*scrape-217*pour+314*reset,sy=641+30*sin(PI*scrape)-99*sin(PI*pour)-60*pour-102*sin(PI*reset)+60*reset
 let X=271+15*sin(TAU*cycle),Y=336+6*sin(8*t)+9*sin(2*PI*u)
 let zoom=1+.088*S((t-16.5)/1.8)
 at(270,474,zoom);g.translate(-270,-474)
 room(t);rect(-10,-10,565,1000,'#2c163876')
 pine(-31,300,.96,t);pine(566,267,.99,t)
 oval(270,910,723,348,grad(567,952,'#f87250','#ba2143'),ink,5)
 bot(t,X,Y,1.58,{look:1-2*pour+2*reset,head:.76,tilt:.06-.17*pour+.17*reset,customArms:true,noTie:true})
 let ax=X+135*toss+80*toss*toss,ay=Y+140-132*sin(PI*toss)+149*toss
 if(toss<1){
 at(ax,ay,1.56,6*toss);p('M-11 0 H11 L6 17 13 42 0 54 -13 42 -6 17Z','#ff6349',3);end()}
 let scoopX=sx+40, scoopY=sy-123
 let reach=S((t-14.76)/.22)
 let hx=mix(mix(413,ax,reach),scoopX,dip),hy=mix(mix(524,ay+29,reach),scoopY,dip)
 if(toss===1){hx=mix(511,scoopX,dip);hy=mix(591,scoopY,dip)}
 cable(X+74,Y+152,min(512,hx+96),hy-18,hx,hy)
 let leftY=548+92*S((t-15.1)/.27)+S((t-15.31)/.13)*(ty-640)
 cable(X-72,Y+149,45,474+max(0,leftY-640)*.5,65,leftY)
 oval(bx,735,111,17,'#67183b66')
 oval(bx,by-17,106,38,'#ffeaca',ink,5)
 oval(bx,by-15,95,28,'#b0d7b8')
 salad(bx,by-26+5*step,90,Math.round(230*(1-(step+scrape)/3)))
 if(dip>0){
 at(sx,sy,1,.31-.23*pour+.23*reset)
 box(-7,-139,14,144,6,'#a2cde1',ink,3);oval(0,0,24,32,'#d7f0ff',ink,4)
 oval(1,-1,16,24,'#7f9ec4')
 end()
 salad(sx,sy-7,35,Math.round(62*scrape*(1-S((u-.61)/.12))))
 }
 at(bx,by)
 p('M-106 -16 Q0 32 106 -16 Q87 62 0 65 Q-81 62 -106 -16Z','#3da79e',5)
 k('M-89 4 Q0 42 91 4',cream,5);star(-36,33,10,gold);star(0,40,9,gold);star(36,33,10,gold)
 end()
 hand(hx,hy,1.3,mint,'grip',-.25)
 if(pull>0){
 at(tx,ty,1,-.05)
 oval(0,102,127,17,'#77193466')
 box(-105,0,210,106,17,'#b9dbe5',ink,5)
 box(-112,-10,224,31,9,'#41c3c0',ink,5)
 oval(0,0,109,26,'#7291af',ink,4)
 salad(0,7-9*drop,96,Math.round(60*drop))
 box(-92,28,184,64,10,'#ecfbfc',ink,3)
 text('НА ЗАВТРА',0,69,26,ink,900)
 end()}
 hand(65,leftY,1.24,mint,'grip',.43)
 if(u>.61&&u<.79){
 let h=(u-.61)/.18
 salad(138,572+88*h*h,28,22)
 }
 edge(t);end()
}
function curtain(t){
 const x=855-1198*S((t-18.29)/.69)
 at(x,465,1.96,.07,1.2)
 for(let i=0;i<8;i++){
 at(0,i*139-510,1,(i%2?1:-1)*.07)
 p('M-202 -74 Q-150 -36 -50 -96 L160 -121 L124 -35 L238 -5 L165 26 L204 90 L22 67 L-208 84 L-181 6Z','#0a4040',4)
 fill('M-183 -55 Q-28 -29 150 -83 L83 -30 L136 -23 L5 31 L-176 58 L-132 18Z','#16735e')
 for(let j=0;j<6;j++)bulb(-162+60*j,31*sin(j+i),9,j,t)
 ornament(i%2?-85:61,19,53,i)
 end()}
 end()
}
