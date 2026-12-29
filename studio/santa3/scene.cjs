// 03 · Я не робот. 540 × 960 stage, 30 fps. Episode 03, frames [0,720).
const {g,cv,start,at,end,alpha,rect,grad,path,line,poly,oval,glow,star,C,S,E,mix,rnd,TAU,PI,sin,cos,abs,pow,exp,max,min,sqrt,W,H}=require('../src/stage.cjs')
const {ink,cream,rose,yellow,mint,petrol,skin,red,gold,cyan,box,p,k,fill,text,room,pine,bulb,ornament}=require('./winter.cjs')
const cast=require('../src/cast/index.cjs'),keys=require('./keys.json'),{createCanvas}=require('@napi-rs/canvas')
const deep='#170f28',snow='#fffdfa',sea='#16cfbc'
const pulse=(t,c,w)=>exp(-(((t-c)/w)**2))
function label(str,x,y,sz,c=ink,maxWidth=600,edge=0){
 at(x,y);g.font='900 '+sz+'px "Segoe UI"';g.textAlign='center';g.textBaseline='middle'
 let s=min(1,maxWidth/g.measureText(str).width);g.scale(s,s)
 if(edge){g.lineWidth=edge;g.strokeStyle=deep;g.strokeText(str,0,3);g.strokeText(str,0,0)}
 g.fillStyle=c;g.fillText(str,0,0);end()
}
let cache
function set(t){
 if(!cache){
  g.save();start()
  room(0);pine(443,205,.90,0);pine(-41,298,.73,0)
  rect(0,0,540,960,'#19093225')
  cache=createCanvas(W,H)
  let b=cache.getContext('2d');b.filter='blur('+W*.003+'px)';b.drawImage(cv,0,0);g.restore()
 }
 g.drawImage(cache,-5,-5,550,970)
 for(let i=0;i<34;i++){
  const x=6+530*rnd(i+3),y=8+((rnd(8*i)*570+t*(14+rnd(i)*17))%570)
  oval(x+sin(i+t)*7,y,1+rnd(i)*2,1.3+rnd(i)*2,'#fffada99')
 }
 for(let j=0;j<14;j++){
  const x=42*j-3,y=34+66*abs(sin(j*.648))
  glow(x,y,46+14*cos(j*2+t*3),j%2?'#ffbb4a':'#ffe998',.32+.14*cos(t*4+j))
 }
 glow(510,422,301,'#ffb438',.43);glow(44,360,232,'#ffa6b7',.36)
 rect(-100,632,750,530,grad(630,930,'#ffcd79','#f18b51','#bb4946'))
 box(-90,619,790,30,9,'#a64c47',ink,6)
 rect(-100,638,760,13,'#ffde8a')
 for(let j=-4;j<=4;j++)line([[267+j*133,651],[266+j*211,970]],'#7d323754',3)
 for(let i=0;i<45;i++){let x=rnd(i)*540,y=657+rnd(i+334)*332;oval(x,y,rnd(i+32)*21+1,1.6,'#a638343d')}
 oval(263,691,212,37,'#982a3f77');glow(280,600,300,'#ffd873',.48)
 for(let j=0;j<2;j++){
  at(270+277*(j?1:-1),850,j?1:-1,0,1)
  for(let i=0;i<5;i++){
   at(0,64+i*16,1,.6*i-.8)
   k('M0 0L-124 0','#153635',9)
   for(let h=0;h<8;h++)for(let d of [-1,1])k('M'+(-h*12)+' 0l-37 '+(d*(25-1.6*h)),h%2?'#107864':'#11584e',9)
   end()
  }
  ornament(-51,16,30,j);bulb(-89,44,9,j+1,t);bulb(-28,-20,7,j,t);end()
 }
}
function cap(t){
 // Character-local coordinates. The pompom trails the head.
 let wave=7*sin(t*5)+15*pulse(t,.87,.13)
 at(240,150,1,.08)
 p('M-42 2Q-53 -95 67 -144Q126 -180 181 -137Q220 -110 229 -36Q175 -80 150 -68L182 -6Z',grad(-144,7,'#ff5740','#f52932','#9c1231'),8)
 fill('M-27 -30Q-19 -102 63 -126L36 -103L59 -106Q2 -72 -27 -30','#ff8050')
 k('M120 -57Q129 -126 178 -78','#971331',7)
 at(212,-59,1,wave*.014)
 p('M-42 -23Q3 -44 43 -2Q63 16 70 52L35 59Q14 2 -49 1',red,7)
 oval(58,62,38,38,'#f1cbb0',deep,8);oval(56,54,31,30,cream);star(47,45,11,snow)
 end()
 p('M-67 -15Q13 -48 152 -39Q194 -37 205 -20Q220 7 197 29Q129 6 -45 39Q-92 45 -67 -15Z',grad(-26,35,snow,cream,'#e1b8ab'),8)
 k('M-43 0Q-12 -12 54 -14',snow,10)
 end()
}
function chat(t,q){
 let reveal=S((t-.52)/.48),worry=S((t-1.14)/.48),turn=S((t-1.86)/.38)-S((t-6.02)/.50)
 let nod=pulse(t,1.04,.21),take=pulse(t,6.65,.32)
 const joy=S((t-8.32)/.35),hug=q.hug||0
 worry*=1-joy
 nod+=.8*pulse(t,8.52,.24)+q.tap*.29
 let x=263+10*sin(t*2.7)+13*turn, y=302+7*sin(t*3.3)+28*(1-reveal)-20*nod+20*take
 let a=.032*sin(3*t)+.098*turn-.1*nod-.072*take
 y+=hug*23-12*joy+9*pulse(t,12.6,.33)
 a+=-.115*hug-.112*pulse(t,11.67,.62)+.05*q.tap
 let scale=.767+.052*nod+.03*turn
 at(x,y,scale,a);g.translate(-340,-285)
 const blink=max(...[.56,1.61,3.55,6.27,7.15,8.23,9.43,10.48,12.31,13.2,14.4].map(b=>pulse(t,b,.065)))
 let look=25*turn-18*take-22*S((t-6.99)/.35)*(1-joy)+26*pulse(t,11.73,.6)+25*pulse(t,12.61,.3)
 cast.draw(g,'chatik',{size:724,hide:['waving-arm','thumb-arm','thumb','wave','eyes','mouth','antenna'],bob:0})
 cap(t)
 for(let s of [-1,1]){
  let xx=346+78*s+look,yy=279+4*s+15*(1-turn)+9*S((t-7)/.3)
  glow(xx,yy,58,cyan,.24)
  at(xx,yy,1,.05+s*worry*.1,1-.94*blink*(1-hug))
  if(hug>.48||q.tap>.4){
   k('M-25 5Q-4 -36 24 6',cyan,11)
  }else{
   oval(0,0,21+nod*8+joy*5,35+nod*7,cyan);oval(-6,-13,6,9,snow)
   if(joy>.5)star(8,10,8+sin(t*9),snow)
  }
  end()
  if(worry>0){
   at(xx-s*2,yy-44,worry,s*.29)
   k('M-23 0Q0 -11 23 0',cyan,8);end()
  }
 }
 at(345+look*.65,364+2*sin(8*t),1,.039)
 if(q.m>.06){
  let h=6+q.m*22
  oval(0,1,25-7*q.m,h,deep,cream,5)
  oval(1,h*.49,12,h*.31,'#ff7488')
 }else if(joy>.6 && hug<.4){
   p('M-32 -12Q-5 -3 32 -12Q23 29 1 29Q-22 29 -32 -12Z',deep,5)
   k('M-32 -12Q-5 -3 32 -12Q23 29 1 29Q-22 29 -32 -12Z',cream,6)
   fill('M-16 13Q0 3 17 13Q2 36 -16 13','#ff7685')
 }else if(worry>.4)k('M-24 0Q-4 -14 22 -2',cream,7)
 else k('M-27 -7Q-5 24 26 -6',cream,7)
 end();end()
 return [x,y]
}
function arm(a,b,c,d){
 let path='M'+a+'C'+b+' '+c+' '+d
 k(path,deep,35);k(path,'#14647a',25)
 function xy(u,h){let v=1-u;return v*v*v*a[h]+3*v*v*u*b[h]+3*v*u*u*c[h]+u*u*u*d[h]}
 for(let j=1;j<=7;j++){
  let t=j/8,x=xy(t,0),y=xy(t,1)
  at(x,y,1,Math.atan2(xy(t+.01,1)-y,xy(t+.01,0)-x));k('M0 -12Q-5 0 0 12',deep,3.2);k('M3 -10L2 -4','#65c5ca',3);end()
 }
}
function grip(x,y,side,ang){
 at(x,y,side,ang,1)
 oval(-11,14,24,27,'#0d9c99',deep,4)
 p('M-19 20Q-36 -9 -13 -24Q-3 -32 18 -25Q33 -23 27 -9Q38 -3 29 9Q33 22 17 26Q-4 36 -19 20Z',grad(-25,30,'#a1fff1','#3de7cb','#09a7a4'),4.7)
 k('M27 -9Q17 -14 7 -10M29 9Q21 5 10 8',deep,4)
 k('M-16 -9Q-14 -18 -3 -20',snow,4)
 end()
}
function finger(x,y,ang,s=1){
 // The fingertip is the local origin, including in the push-in.
 at(x,y,s,ang)
 oval(-68,-46,24,23,'#0f8792',deep,5)
 p('M-77 -38Q-76 -65 -56 -72Q-45 -76 -38 -65Q-25 -70 -21 -56Q-7 -54 -14 -35L5 -12C13 0 0 13 -11 4L-37 -15Q-75 -6 -77 -38Z',grad(-69,6,'#96fff3','#28dabe','#17a6a0'),5)
 k('M-39 -64L-45 -53M-21 -56L-29 -44M-14 -35L-25 -31',deep,4)
 k('M-63 -56L-55 -61M-19 -27L0 -8','#bcfff1',4)
 end()
}
function bow(t){
 at(0,-43,1,0,1+.065*sin(t*16))
 for(let i of [1,-1]){
  at(0,0,i,0,1)
  p('M2 -1Q36 -57 79 -45C102 -37 102 7 76 16Q44 21 9 10L63 47L43 50L37 67Q14 53 1 13Z',grad(-56,44,'#fff291','#ffba28','#ea6020'),5)
  fill('M20 3C58 -35 91 -21 77 5Q64 18 20 3','#ba441d');k('M29 -19Q53 -42 74 -37',cream,5)
  end()
 }
 box(-18,-16,36,35,12,gold,deep,5);k('M-8 -7H3',cream,5);end()
}
function gift(t,q){
 let pulseIn=sin(PI*C((t-.05)/.55)),lift=q.lid
 // The controller pops free of the paper sleeve.
 at(270,598+4*sin(17*t)*(1-lift)-9*q.pop)
 let press=q.press*5
 box(-178,-64,356,152,34,'#0e5868',deep,6)
 box(-177,-78,354,148,32,grad(-76,75,'#bdffef','#52e2c7','#0eabae'),deep,5)
 box(-165,-69,330,126,24,'#0c5966',ink,4)
 box(-160,-64,320,110,19,grad(-65,58,'#fcfff8','#fff5dc','#f9d1a7'),deep,4)
 for(let i of [-1,1])for(let j of [-1,1]){oval(i*148,j*41-10,3.8,3.8,'#a7928b');k('M'+(i*148-2)+' '+(j*41-12)+'l4 4',ink,1.3)}
 box(-135,-43,67,67,11,'#ccac9e',ink,4)
 box(-128,-40+press,54,51,7,press>2?'#b9e8e4':snow,'#3c4755',3)
 if(q.ok>0){
  at(-101,-14,1);alpha(q.ok)
  glow(0,0,83,'#30ffac',.45)
  box(-27,-26,54,54,8,grad(-24,30,'#41f38f','#009a6f'),'#095c59',3)
  let r=.78+.22*q.ok+.26*pulse(t,8.42,.09)+.15*q.tap
  at(0,0,r,-.12)
  k('M-16 0L-5 12L19 -13','#075d55',12)
  k('M-16 -2L-5 10L19 -15',snow,8)
  end();end()
 }
 if(press>1)glow(-101,-10,57,'#72ffff',press*.095)
 if(q.real>5.68&&q.real<10.97){pizza(1,-8,.55);label('ЗАКАЗ',75,-25,26,deep,90);label('ПРИНЯТ',75,4,26,'#08785f',94)}else label('Я не робот',39,-10,34,deep,179)
 for(let j=0;j<4;j++)box(102+j*11,55,6,9,3,petrol,null)
 oval(-130,58,5,4,'#ffb738',deep,1.5)
 k('M-142 -73H-14',snow,4)
 if(lift<1){
  at(0,610*lift,1.02,.16*lift)
  box(-177,-77,354,169,22,grad(-82,100,'#fc4e48','#c01231','#950e31'),deep,5)
  for(let i=0;i<5;i++)for(let j=0;j<3;j++)star(-146+74*i,51*j-45,8,'#ff9383')
  box(-26,-74,52,166,2,grad(-74,86,'#fff382',gold,'#f88821'),deep,4)
  at(0,12,1,-.05)
  box(-126,-43,252,95,13,'#6c1536',deep,4);box(-126,-49,252,94,13,cream,deep,4)
  label('ЧАТИКУ',0,-19,38,ink,205);label('от Тайного Санты',0,18,22,'#bc1630',219)
  end();end()
  at(540*lift,-67-124*sin(lift*PI),1,lift*1.52+.024*sin(t*29))
  box(-192,-29,384,58,14,grad(-27,29,'#ff7563','#fd3a37','#b70d30'),deep,6)
  box(-186,-20,372,5,2,'#ffae84',null);box(-31,-28,62,55,4,gold,deep,4)
  bow(t);end()
 }
 end()
 if(t>.68&&t<1.84){
  let u=(t-.68)/1.16
  for(let j=0;j<32;j++){
   let x=270+(j%2?1:-1)*(55+rnd(j)*230)*E(u),y=532-(110+255*rnd(j+1))*E(u)+490*u*u
   at(x,y,(1-u)*(.5+rnd(2*j)),u*8+j)
   if(j%3==0)star(0,0,14,'#fffac3');else box(-4,-9,8,18,2,[gold,rose,mint,cream][j%4],null)
   end()
  }
 }
 if(t>.88&&t<1.9)for(let [x,y,a] of [[420,513,.16],[104,638,.29],[126,504,.04]]){
  let r=14*pulse(t,1.15+a,.13)
  star(x,y,r,cream,.28);glow(x,y,r*3+.01,'#ffe45a',.6)
 }
}
function above(t,q){
 set(q.real)
 let wire='M407 '+(631-103*q.hug)+'Q474 '+(625-90*q.hug)+' 462 681Q453 726 590 693';k(wire,deep,11);k(wire,'#299bd2',5)
 let reach=S((t-6.2)/.52),shy=S((t-1.6)/.49)-S((t-6.1)/.34)
 let fx=135+21*reach+25*S((t-6.62)/.42)-12*q.press
 let fy=501-22*reach-21*pulse(t,7.36,.16)+96*q.press+2*sin(23*t)
 let a=-.42+.41*reach+.03*sin(t*26)
 let hug=q.hug,swipe=q.swipe
 if(t>8){
  let retreat=S((t-8.04)/.28)
  fx+=retreat*(-46+46*q.tap)+swipe*47
  fy-=retreat*(10-10*q.tap)-swipe*104
  a-=retreat*(.45-.43*q.tap)
  fy+=79*pulse(t,10.36,.097)
 }
 let contact=1-S((q.real-3.51)/.28)+S((q.real-5.01)/.27)-S((q.real-10.68)/.25)
 if(q.real>3.51&&q.real<5.28||q.real>=10.68){
   fx+=(132-fx)*contact;fy+=(610-103*hug-fy)*contact;a*=1-contact
 }
 let wx=fx-68*cos(a)+46*sin(a),wy=fy-68*sin(a)-46*cos(a)
 let fingerOn=t>=6&& !(t>=9.27&&t<10.36)
 let by=591+9*sin(17*t)*(1-q.lid)
 by+=-103*hug+7*q.tap
 let handY=by-50*shy+12*sin(7*t)*shy,handX=446-23*shy
 if(t>8.34&&t<9.27){
  let curl=S((t-8.94)/.33)
  fx+=curl*15;fy+=curl*78
  wx=fx-68*cos(a)+46*sin(a);wy=fy-68*sin(a)-46*cos(a)
 }
 // Back halves of the segmented arms emerge from below the head.
 if(fingerOn)arm([190,466],[57,436],[2,wy+73],[wx,wy])
 else arm([190,466],[72,440],[12,570],[66,by+12])
 arm([355,481],[453,451],[525,537],[handX+14,handY+14])
 chat(t,q)
 at(0,-103*hug+7*q.tap);gift(t,q);end()
 if(fingerOn){
  let flash=pulse(q.real,4.36,.074)+q.tap
  glow(fx,fy,76,'#50ffed',flash*.68)
  finger(fx,fy,a)
  if(flash>.035){
   for(let j of [0,1,2]){
    at(fx,fy,1,.08+.57*j)
    k('M31 0L'+(31+15*flash)+' 0','#fffde4',flash*4)
    end()
   }
  }
 }else grip(87,by,1,-.11)
 grip(handX,handY,-1,.12)
 if(q.real>4.78&&q.real<7.12)celebrate(8.30+q.real-4.78,q)
 if(t>6.36&&t<7.56){
  at(fx-22,fy-68,1,-.23)
  alpha(pulse(t,6.85,.29))
  k('M-61 -20L-45 -15M-51 -45L-38 -32M-21 -51L-20 -41',gold,5)
  end()
 }
}
function under(t,q){
 rect(-100,-760,760,2230,grad(0,970,'#311533','#533356','#29253d','#121b2e'))
 for(let i=0;i<9;i++){
  box(i*93-170,162,20,571,10,'#311835',null)
  k('M'+(i*82-140)+' 151q'+(i*15-15)+' 381 135 322t180 -316',i%2?'#221632':'#2e2143',9)
 }
 glow(242,368,463,'#ff9651',.46);glow(503,670,392,'#1579ee',.55)
 for(let j=0;j<2;j++){
  at(35+j*492,540,1,0)
  box(-89,-213,178,414,13,'#1d3349',ink,6)
  for(let i=0;i<6;i++){
   box(-74,-198+65*i,148,60,6,'#312441',deep,3)
   for(let z=0;z<6;z++)box(-62+z*13,-185+65*i,6,31,2,petrol,deep,1.8)
   let x=j?-45:51,y=-165+i*65
   let c=i%2?mint:gold
   oval(x,y,5,5,c);glow(x,y,22,c,.57+.31*sin(t*9+i))
  }end()
 }

 let click=clickState(t),respond=pulse(t,16.75,.34),nod=pulse(t,18.64,.21),final=true,warm=0
 at(158+4*click,340+7*sin(t*4)+7*click-16*respond+11*nod,2.38,-.045+.08*nod)
 g.translate(-115,-91)
 let opts={size:230}
 cast.draw(g,'grisha',{...opts,only:['hood','neck','headphones']})
 at(121,132,1,.048*sin(6*t)+.06*pulse(t,5.24,.15)-.24*respond+.14*nod);g.translate(-121,-132)
 cast.draw(g,'grisha',{...opts,only:['head','hair','ear','stubble','nose']})
 let blink=pulse(t,5.25,.056)+pulse(t,16.99,.061)+pulse(t,18.42,.062)+pulse(t,21.39,.076)+pulse(t,22.64,.05),surprise=pulse(t,4.75,.23)+.88*respond+.8*warm
 at(0,-2.4*surprise);cast.draw(g,'grisha',{...opts,only:['brows']});end()
 at(119,88,1,0,1-.94*blink);g.translate(-119,-88)
 if(final&&blink>.74){
  k('M99 90Q110 94 123 89M134 85Q144 89 154 84',deep,9)
 }else if(final){
  for(const [x,y,w] of [[111,88,14],[144,83,11]]){
   at(x,y,1,-.12)
   p('M-'+w+' -2H'+w+'Q'+(w-3)+' 14 0 15Q-'+(w-2)+' 14 -'+w+' -2Z',cream,2.6)
   oval(3+click*2-respond*6,4-respond*2,4.6,6,deep)
   k('M-'+w+' -2H'+w,deep,3)
   end()
  }
 }else cast.draw(g,'grisha',{...opts,only:['eyes']})
 end()
 if(final&&warm>.5&&q.m<.06) k('M125 122Q136 128 144 118',ink,2.3)
 else if(q.m<.06)cast.draw(g,'grisha',{...opts,only:['mouth']})
 else{
  at(134,122,1,-.12,.32+q.m)
  p('M-9 -2Q1 -4 9 -2Q7 7 0 7Q-5 7 -9 -2Z','#642338',1.8)
  fill('M-4 4Q0 1 5 4Q0 8 -4 4','#ff896b')
  end()
 }
 end()

 end()
 box(-110,19,820,99,15,'#653446',ink,8)
 box(-110,27,820,70,13,grad(27,98,'#ffc471','#ce7244','#9a4040'),ink,6)
 for(let i=0;i<15;i++){
  let x=i*45,y=111+21*sin(i*.88)
  line([[x,y],[x+45,111+21*sin((i+1)*.88)]],ink,5);bulb(x,y+5,7,i,t)
 }
 desk(t,click)
}
function celebrate(t,q){
 for(let j=0;j<14;j++){
  const u=C((t-8.30)/1.07)
  if(u===0||u===1)break
  let a=j*2.399,r=50+(45+125*rnd(j))*E(u)
  at(169+cos(a)*r,575+sin(a)*r+55*u*u,1-u,a*.3)
  star(0,0,10+6*rnd(j),[cream,mint,gold][j%3]);end()
 }
 if(t>9.14&&t<10.75){
  for(let j=0;j<5;j++){
   const u=C((t-9.16-.11*j)/1.04)
   if(u===0||u===1)continue
   at(277+(j%2?1:-1)*(141+42*cos(j+4*u)),270-207*u+sin(j)*37,sin(PI*u)*(.61+.23*rnd(j)),.16*cos(4*u+j))
   p('M0 26C-52 -9 -18 -38 0 -18C19 -39 48 -10 0 26Z','#ff546b',4)
   k('M-16 -7Q-16 -13 -10 -14',cream,4);end()
  }
 }
}
function tile(type,x,y,n){
 at(x,y)
 rect(-41,-29,82,58,grad(-30,20,'#53b9d1','#fbecc7'))
 for(let i=0;i<5;i++){
  let h=8+21*rnd(34*n+i)
  rect(-41+16*i,13-h,16,h,i%2?'#7896ae':'#9bb2bf')
  rect(-38+16*i,18-h,3,4,cream)
 }
 rect(-41,13,82,16,'#63617c')
 rect(-40,22,18,3,cream);rect(14,22,18,3,cream)
 if(type===0){
  box(-4,7,8,21,2,'#262441',deep,1.5)
  box(-14,-27,28,47,6,'#282341',deep,2)
  for(let j=0;j<3;j++)oval(0,-18+j*14,6,6,['#ff5949','#ffcf4b','#40ec9d'][j],deep,1.8)
 }else if(type===1){
  for(const a of [-20,20])oval(a,14,7,8,deep)
  box(-29,-22,58,37,8,'#ffc035',deep,3)
  box(-24,-16,48,17,3,'#354365',deep,2)
  k('M-8 -14L-17 -2M-2 -13L-8 -4','#72e9ff',2)
  for(const a of [-20,20])oval(a,8,4,3,cream)
  k('M-9 8H9',deep,3)
 }else if(type===2){
  for(let a of [-18,18])oval(a,9,13,13,'#c5f3ef',deep,3)
  k('M-18 9L-8 -8L1 9L-18 9M-8 -8L11 -9L1 9M18 9L9 -16H16M-8 -8L-11 -15H-16',deep,5)
  k('M-18 9L-8 -8L1 9L-18 9M-8 -8L11 -9L1 9M18 9L9 -16H16','#ff653a',2.5)
 }else if(type===3){
  box(-3,6,6,20,1,'#694137',deep,2)
  p('M0 -25L-20 1H-13L-26 13H25L12 1H20Z','#199169',3)
  star(-4,-8,4,cream)
 }else{
  box(-19,-8,38,27,3,cream,deep,2)
  p('M-26 -5L-1 -24L26 -5Z','#f86143',2)
  box(-6,3,12,16,2,'#7b4154',deep,2)
 }
 end()
}
function grid(t){
 // Each tap by the robot has an unseen human cost.
 let r=t<13.87?0:t<14.62?1:2
 let step=t<[13.31,14.01,14.78][r]?0:min(3,clicks.slice(3*r,3*r+3).filter(c=>t>=c).length)
 let order=[[0,4,7],[1,3,8],[2,5,6]][r]
 let shift=pulse(t,13.87,.06)+pulse(t,14.62,.06)
 for(let i=2-r;i>0;i--){
  box(-148+14*i,-145-14*i,296,290,13,i===1?'#ffd453':'#ff6553',deep,4)
 }
 at(0,0,1-.054*shift,-.022*shift)
 box(-151,-150,302,300,14,cream,deep,5)
 box(-145,-144,290,77,9,grad(-144,-65,'#3870ce','#2544a5'),null)
 label('ВЫБЕРИТЕ ВСЕ',-9,-125,16,'#cce8ff',234)
 label(['СВЕТОФОРЫ','АВТОБУСЫ','ВЕЛОСИПЕДЫ'][r],0,-93,29,snow,265)
 for(let i=0;i<9;i++){
  let x=(i%3-1)*94,y=-29+Math.floor(i/3)*68
  let match=order.indexOf(i),selected=match>=0&&match<step
  at(x,y,selected?.9:1)
  box(-44,-31,88,62,3,selected?'#00ffab':'#0d284c',null)
  tile(match>=0?r:(r+1+i%4)%5,0,0,i)
  if(selected){
   box(-44,-31,88,62,4,'#46ffe53c','#00d98a',6)
   oval(-33,-23,14,14,'#00c587',deep,2)
   k('M-40 -23L-35 -18L-26 -28',snow,4)
  }
  end()
 }
 const pos=j=>[(order[j]%3-1)*94,-29+Math.floor(order[j]/3)*68]
 let events=clicks.slice(3*r,3*r+3),to=min(step,2),a=pos(max(0,to-1)),b=pos(to)
 let move=S((t-events[to]+.125)/.112)
 const mix=(l,r,s)=>l+(r-l)*s
 at(mix(a[0],b[0],move)+6,mix(a[1],b[1],move),1-.26*clickState(t),-.26)
 p('M0 0L-7 39L4 33L10 47L20 42L12 29L25 29Z',snow,3.8);end()
 end()
}
function pizza(x,y,s){
 at(x,y,s,.08);oval(0,0,49,49,'#ff912a',deep,6);oval(0,0,39,39,'#ffdb56','#bf4821',4)
 for(let i=0;i<6;i++){g.rotate(PI/3);oval(25,1,8,8,red,'#b52e31',2);k('M6 -10L13 -12','#189870',5)}
 end()
}
function desk(t,c){
 rect(-100,600,850,560,grad(600,930,'#c46c58','#6b3645','#421e40'))
 k('M-80 602H750',deep,7)
 // Reverse angle. The open lid faces Grisha. All hardware remains right of the wrist.
 box(74,627,222,102,24,'#245467',deep,5)
 box(83,635,203,85,22,'#1c344b','#458ba0',2)
 k('M214 659Q222 569 298 639L354 663',deep,7)
 poly([[303,613],[538,603],[634,688],[287,690]],'#8f91a7',deep,6)
 for(let i=0;i<4;i++)for(let j=0;j<6;j++)box(312+j*23-i*2,624+i*13,18,8,2,deep,null)
 box(287,681,359,20,8,'#46526b',deep,5)
 p('M396 663L464 382Q469 362 493 365L702 389L657 676L412 681Q389 683 396 663Z',grad(370,660,'#8b91ad','#3b4463'),7)
 k('M405 649L470 391','#7ce4ff',6)
 glow(392,497,166,'#4eadeb',.36)
 star(511,515,32,'#d7edf7')
 // One continuous sleeve, from the near shoulder to the cuff. No floating forearm.
 p('M103 506C29 437 -6 496 -9 574Q-19 692 92 692L163 685L151 605L91 594L101 541',grad(476,690,'#504664','#35324c','#28223f'),6)
 fill('M-3 582Q14 663 106 648L127 683L65 682Q3 666 -3 582','#28223f')
 k('M60 609Q76 593 98 596M85 557L92 592',deep,5)
 at(141,643,1,-.12)
 box(-27,-50,60,101,17,'#27203e',deep,6)
 for(let i=-1;i<2;i++)k('M'+(13*i)+' -35v73','#534663',3)
 end()
 at(214,663,1,.05)
 oval(8,24,61,19,'#00012270')
 box(-35,-46,82,80,31,grad(-46,34,'#d1ebfa','#5c73ae'),deep,6)
 k('M37 -19L29 9',deep,4)
 box(26,-29,12,28,5,cyan,deep,3)
 at(0,2*c)
 p('M-51 -31Q-17 -69 12 -51L38 -37Q52 -22 31 -14L-13 3Q-11 20 -29 17L-51 9Z',grad(-59,14,'#ffd9a8','#ed985d'),5)
 at(4,-41,1,c*.18)
 p('M-23 -1Q-9 -18 13 -10L39 0Q55 11 40 22L5 16L-6 28','#ffca96',5)
 k('M0 -3L15 0',cream,4);end()
 p('M-15 -13Q-7 -26 11 -18L31 -9Q44 1 32 12L17 11Q16 24 -7 18Q-28 15 -26 2','#ffbc82',5)
 k('M1 0L17 10',deep,4);end()
 if(c>.12){at(56,-32,c);k('M1 -10L17 -26M4 4L27 0',gold,6);end()}
 end()
 if(t<17) {at(301,294+18*sin(12*t));p('M0 -19C-28 14 26 24 0 -19','#70eaff',4);end()}
}
function laptop(t){
 rect(-200,-200,960,1420,grad(0,960,'#173455','#352246','#ae5453'))
 for(let i=0;i<10;i++){bulb(60*i,115+35*sin(i),10,i,t);glow(60*i,132,90,gold,.17)}
 rect(-100,562,840,560,grad(562,980,'#db8762','#742c42'))
 glow(277,355,460,'#57d6ff',.5)
 at(270,419,1.31-.08*S((t-13.2)/2),-.038)
 box(-189,-186,378,370,19,'#4e526c',deep,7)
 box(-179,-177,358,351,13,'#15203c',deep,4)
 poly([[-182,179],[182,179],[216,296],[-216,296]],'#7287a1',deep,6)
 for(let j=0;j<4;j++)for(let i=-6;i<=6;i++)box(i*25-10,187+j*16,21,11,2,ink,null)
 box(-62,253,124,30,7,'#556686',deep,3)
 box(-217,290,434,18,8,'#46506e',deep,5)
 grid(t)
 end()
}
const words=[[1.12,2.24,'Я не робот?',0],[2.28,2.92,'Но я же',0],[2.92,3.64,'РОБОТ!',1],[5.49,6.21,'Ух ты!',1],[6.26,6.89,'Я сам',0],[6.89,7.86,'заказал пиццу!',1],[8.52,9.37,'А закажу-ка я',0],[9.37,10.06,'каждому',1],[10.06,11.02,'по пицце!',1],[17.31,18.05,'Надо было',2],[18.05,19.24,'подарить кружку.',2]]
function frame(f,cam=[1,270,480,0]){
 f=Math.min(599,Math.round(f))
 let t=f/30,q={...keys[f],real:t},loop=t>19.75
 if(loop){t=0;q={...keys[0],real:t}}
 let press=max(...[11.11,11.62,12.14].map(c=>pulse(t,c,.1)))
 q.tap=press;q.press=S((t-4.1)/.23)-S((t-4.46)/.28)+press
 q.hug=S((t-5.22)/.46)-S((t-6.3)/.45)
 q.ok=S((t-4.76)/.15)-S((t-10.74)/.26)
 q.swipe=0
 for(let c of [11.38,11.96,12.46])q.ok+=S((t-c)/.07)*(1-S((t-c-.115)/.07))
 const tap=S((t-3.52)/.51)-S((t-4.96)/.34),happy=S((t-5.23)/.33)-S((t-7.9)/.43)
 let z=cam[0]*(1+.09*(1-E(t/.59))+.44*tap+.12*happy+.13*pulse(t,2.74,.65)+.042*press)
 if(t>15.18)z=1+.38*S((t-16.85)/.62)
 at(270,480,z,-.033*(1-E(t/.73)));g.translate(-cam[1]+(t>15?59*(z-1):0),-cam[2]-55*tap+54*happy+(t>15?191*(z-1):0))
 if(t<12.83){
  let virtual=t<3.51?t+2.55*S((t-3.13)/.38):t<5.28?6.06+(t-3.51)*1.61:t<6.65?9.27+(t-5.28)*.775:t<10.68?10.09+.18*sin(t*4):11+(t-10.68)*1.7
  above(virtual,q)
  if(t>11.01){
    for(let i=0;i<3;i++){let u=C((t-11.11-i*.51)/.68)
     if(u>0&&u<1)pizza(180+320*u,531-321*sin(PI*u*.81),sin(u*PI)*.99)}
  }
 }else if(t<15.2)laptop(t)
 else under(t,q)
 end()
 if(t>12.55&&t<13.11){
  at(-470+1480*S((t-12.55)/.56),480,1,-.08)
  box(-385,-707,770,1414,20,grad(-460,430,'#104050','#146477','#132b45'),deep,7)
  k('M-365 -620V673M361 -649V721',gold,6)
  for(let i=-4;i<=4;i++)bulb(-317,i*114,13,i+5,t);end()
 }
 if(f>=584&&f<599){
  let r=(f-584)/15
  at(-600+1740*S(r),480,1,.09)
  rect(-382,-754,764,1520,grad(-558,562,'#ff593d','#d71838','#8e0b26'))
  rect(-88,-750,176,1500,gold);at(0,0,3.1);bow(0);end();end()
 }
 for(let [a,b,s,j] of words)if(t>=a&&t<b){
  at(258,780+8*(1-E((t-a)/.12)),.93+.07*E((t-a)/.12)+.07*sin(PI*C((t-a)/.2)),-.02)
  label(s,0,0,49,[cream,gold,mint][j],437,12);end()
 }
}
module.exports={frame,words}

const clicks=[13.31,13.50,13.74,14.01,14.29,14.48,14.78,14.98,15.23,15.51,15.69,15.94,16.19,16.41,16.82,19.26]
function clickState(t){return max(...clicks.map(c=>pulse(t,c,.059)))}
