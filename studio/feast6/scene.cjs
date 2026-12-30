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
function tangerine(x,y,s){
 at(x,y,s)
 oval(5,28,40,12,'#72244466')
 oval(0,0,38,34,grad(-28,31,'#fff08c','#ff9217','#e44619'),deep,4)
 k('M-28 -5Q-25 -17 -16 -18','#fffdb6',4)
 p('M-4 -28Q-9 -53 26 -49Q15 -26 -4 -28Z','#52b758',3)
 k('M-6 -26L7 -34','#38654b',3)
 for(let i=0;i<10;i++)oval(-9+33*rnd(i),-3+24*rnd(i+5),1.4,1.3,'#ec7a1b')
 end()
}
function wood(){
 rect(-400,687,1400,600,grad(687,960,'#ffcb7c','#dc7050','#713145'))
 k('M-300 687H920',deep,8)
 for(let i=-4;i<=4;i++)line([[270+i*121,689],[270+i*208,960]],'#7b344666',3)
 for(let i=0;i<52;i++)oval(rnd(i)*540,695+rnd(i*5)*300,2+rnd(i+5)*27,1.3,'#ffdf9566')
}
function bot(t,x,y,s,a=0,mode=0){
 at(x,y+6*sin(5*t),s,a)
 g.translate(-341,-306)
 cast.draw(g,'chatik',{size:724,hide:mode?['thumb','thumb-arm','wave','waving-arm','mouth']:['mouth'],gesture:sin(6*t),lift:S((t-1.6)/.6),blink:pulse(t,1.12,.06)+pulse(t,3.12,.06)+pulse(t,5.51,.05)+pulse(t,7.23,.06),look:-1+1.6*pulse(t,4.71,.62),tilt:.4*sin(5*t),bob:sin(5*t)})
 if(mode){arm([449,510],[550,519],[536,625],[508,612]);grip(509,607,-1,-.35)}
 if(t>13.78||t<1.78||(t>5.85&&t<12.28))oval(344,359,16,19,deep,cream,6)
 else k('M307 349Q346 393 384 346',cream,8)
 end()
}
function top(x,y,r,a){
 at(x,y,r/50,a)
 let pts=Array.from({length:10},(_,i)=>[sin(i*PI/5)*(i%2?25:51),-cos(i*PI/5)*(i%2?25:51)])
 glow(0,0,110,gold,.78)
 poly(pts,'#ffb91e',deep,5)
 for(let j=0;j<10;j++)poly([[0,0],pts[j],pts[(j+1)%10]],j%2?'#ff8b18':'#fff696')
 star(-8,-9,11,snow);end()
}
function touch(t,x,y,tx,ty,s){
 if(y!==543)arm([x,y],[x-76,y+121],[tx-71,ty+139],[tx-19,ty+59])
 at(tx,ty,s,.18)
 p('M-42 71Q-65 45 -44 36L-29 31L-16 8Q-12 -7 2 -4Q17 -1 11 15L5 30Q23 27 26 39Q42 40 39 56Q38 77 19 88Q-25 100 -42 71Z',grad(0,89,'#b3ffed','#3be8c5','#069092'),5)
 k('M5 30L1 44M26 39L22 51M-44 36Q-25 34 -21 44',deep,4)
 k('M-6 10L-12 22',cream,5);end()
}
function press(t){
 let tap=pulse(t,3.10,.077),u=E((t-2.46)/.51)
 rect(-50,-50,640,1060,'#24133462')
 bot(t,259,362+17*tap,.96+.038*sin(7*t),.062-.13*u,1)
 arm([170,542],[46,647],[101,770],[326-93*u-19,800-125*u-25*tap])
 at(270,580+77*(1-u),.8+.2*u-.077*tap,-.026)
 glow(0,0,281,cyan,.52,.52)
 box(-229,-51,458,119,32,'#12777e',deep,7)
 box(-229,-55,458,107,30,grad(-54,50,'#cffff0',mint,'#19cebb'),deep,6)
 k('M-199 -39H200',cream,5)
 label('Извлечь всё',0,-2,49,petrol,408)
 end()
 touch(t,165,543,326-93*u,741-125*u-25*tap,.94)
 if(t>3.1){let z=C((t-3.1)/.29);at(233,590);alpha(1-z);oval(0,0,9+136*z,7+85*z,null,snow,7);end()}
}
function zip(x,y,s,a,open=0,old=0){
 at(x,y,s,a)
 glow(0,0,207,mint,.7)
 p('M-93 -99Q-94 -119 -74 -119H28L93 -54V97Q93 117 74 117H-74Q-93 117 -93 97Z',grad(-120,120,'#fffada','#ffcd46','#ff872d'),7)
 p('M28 -119V-71Q28 -54 46 -54H93Z','#ff9835',5)
 box(-41,-118,29,111,3,deep,null)
 for(let i=0;i<8;i++)rect(-40+12*(i%2),-113+i*12,15,8,cream)
 if(open>0){
 at(-27,-72,open,0,1)
 oval(0,0,43,42,deep)
 k('M0 -43Q-74 -8 0 42M0 -43Q74 -8 0 42',cream,5);end()}
 box(-48,-34-83*open,44,55,10,mint,deep,5);box(-35,-15-83*open,17,20,4,deep,null)
 box(-148,9,296,119,21,petrol,deep,6)
 box(-142,15,284,107,17,null,mint,2)
 if(old>.5){
 label('Праздничный стол',0,40,32,cream,269)
 label('2026.zip',0,89,52,'#ff8368',250)
 }else{label('Праздничный',0,43,38,cream,260);label('стол.zip',0,91,49,gold,230)}
 end()
}
const lerp=(a,b,u)=>a+(b-a)*u
function pinch(v){
 // One moving forearm joins the shoulder, cuff and closed hand.
 at(511,502,1,1.52*(1-v));g.translate(-511,-502)
 p('M487 467Q541 452 565 519Q592 595 566 621Q547 638 516 618L488 542',grad(470,622,'#22c1b6','#026174'),8)
 p('M530 604Q498 559 487 475L469 402L546 376Q586 458 584 556Q586 599 556 618',grad(405,611,'#38d3bd','#079a9d','#03536f'),9)
 k('M534 428Q559 484 553 517M505 493L528 553','#57e4c9',6)
 p('M489 409L468 351Q441 352 426 344Q410 333 426 324L449 321L417 318Q392 325 387 309Q383 294 408 286L441 283Q478 285 492 302L518 338L529 394Z',grad(288,411,'#ffdea9','#f59365'),7)
 k('M447 321Q466 324 477 335M407 302Q427 293 452 299','#dc7553',5)
 p('M464 402L532 376L549 421L480 448Z','#40c9b2',7)
 k('M484 412L524 397','#acffdd',4)
 end()
}
function woman(t,x,y,size,react=false){
 const r=react?S((t-5.8)/.26):0, recoil=pulse(t,6.08,.16)
 const v=S((t-5.84)/.39)
 const side=S((t-13.82)/.12)
 const blink=pulse(t,12.41,.066)+pulse(t,13.815,.04)+pulse(t,.98,.061)+pulse(t,2.1,.053)+pulse(t,4.87,.06)+pulse(t,6.05,.11)+pulse(t,7.23,.063)
 const m=t<8?keys[round(t*30)]?.m||0:0
 let j=pulse(t,.93,.144)+pulse(t,1.94,.148)+pulse(t,2.4,.15)+pulse(t,6.55,.14)
 at(x-r*27-recoil*16,y-r*32-recoil*16+3*sin(t*6)-j*6,size,-.035*j-.105*r-.05*recoil+.116*side+.019*sin(t*4))
 g.translate(-330,-282)
 let hide=['left-sleeve','folder','grip','mouth','raised-sleeve','point','eyes','glasses']
 if(react||side>.4)hide.push('brows')
 cast.draw(g,'vera',{size:724,hide})
 let down=S((t-3.54)/.49)*(1-S((t-6.46)/.33))
 if(t>11)down=1-side
 at(0,7*down);cast.draw(g,'vera',{size:724,only:['eyes'],blink,look:1-1.6*down});end()
 cast.draw(g,'vera',{size:724,only:['glasses']})
 if(react||side>.4){
 k('M251 179Q270 176 317 199M412 180Q449 147 468 151','#612036',12)
 for(let i=0;i<3;i++)k('M'+(284+11*i)+' 345l-4 9','#c0574c',4)
 }
 if(m>.065){
 at(395,366,1,-.12,.29+.83*m)
 g.scale(1-.48*pulse(t,6.16,.22),1)
 oval(0,0,30,30,'#621933',deep,7);oval(2,15,17,9,'#ff6d7f')
 if(t<6||t>6.36)k('M-16 -16L13 -16',cream,8)
 end()
 }else if(react||side>.4)k('M367 376Q391 349 429 366',deep,8)
 else k('M361 352Q399 390 433 349',deep,8)
 if(react)pinch(v)
 end()
}
const round=Math.round
function flake(x,y,r,c){
 at(x,y,r/15)
 for(let i=0;i<3;i++){g.rotate(PI/3);k('M0 -15V15M-5 -11L0 -6L5 -11M-5 11L0 6L5 11',c,2)}
 end()
}
function linen(t){
 let u=E((t-3.41)/.83)
 if(!u)return
 at(271,560,1,0,u)
 let a=351*u,b=31*sin(u*PI)
 g.beginPath();g.rect(-a,-90,2*a,590);g.clip()
 rect(-400,0,800,510,grad(0,490,'#ff7760','#c91e41','#8a1435','#490e32'))
 for(let i=-5;i<=5;i++){
 let X=i*67;line([[X,1],[X*1.63,412]],'#ffc08933',15)
 line([[X+13,1],[X*1.63+21,412]],'#ffebb12c',3)
 }
 for(let i=0;i<8;i++){let y=i*34+i*i*2;rect(-400,y,800,8,'#570f3023')}
 rect(-400,287,800,6,gold);rect(-400,298,800,3,cream)
 for(let i=-5;i<6;i++)flake(i*59,333,17,i%2?gold:cream)
 rect(-400,364,800,5,gold)
 k('M-350 0H350',deep,6)
 for(let i of [-1,1]){at(a*i,0,1,-i*.25);oval(0,171,b,212,'#ffdb98');end()}
 end()
}
function plate(x,y,s){
 at(x,y,s)
 oval(1,20,114,42,'#50102486')
 oval(0,6,109,42,'#a8adc9',deep,5)
 oval(0,-2,111,41,cream,deep,5)
 oval(0,-4,102,35,null,'#df9430',4)
 oval(0,-2,83,27,'#f1d9bf','#ddac85',2)
 oval(0,0,79,22,'#fff5dc');end()
}
function salad(){
 oval(0,32,132,39,'#5d112b88')
 p('M-133 -17Q-115 70 0 62Q113 70 133 -17Z',grad(-17,68,'#77f1dd','#18a8af','#0a5468'),6)
 k('M-113 5Q-69 45 12 38',cream,6)
 for(let j=-2;j<=2;j++)flake(36*j,27-j*j*3,11,gold)
 oval(0,-19,133,44,'#e3ffff',deep,6)
 oval(0,-17,124,36,'#65aac1')
 p('M-116 -17Q-98 -70 -56 -64Q-8 -103 39 -71Q91 -80 116 -19Q87 13 0 11Q-78 13 -116 -17Z',grad(-80,10,'#fffac9','#efcf74'),5)
 for(let i=0;i<78;i++){
 let a=i*2.39,r=sqrt(rnd(i+43)),x=105*r*cos(a),y=-33+r*sin(a)*34
 at(x,y,.76+rnd(i*3)*.52,a)
 let c=['#70a627','#fff9d6','#f78538','#f89783','#fff8b6','#299553'][i%6]
 if(i%3===0)oval(0,0,7,7,c,'#6f552c',1.8)
 else box(-8,-6,16,12,3,c,'#84472e',1.5)
 k('M-4 -3H1','#ffffffa8',2);end()
 }
 for(let i=-1;i<=1;i++){at(i*14,-77,1,.8*i);p('M0 10Q-28 -9 0 -29Q24 -11 0 10Z','#64b838',3);k('M0 11V-11','#286e3a',3);end()}
 oval(-28,-65,13,12,'#fc4837',deep,3);oval(-32,-69,4,4,cream)
}
function cake(){
 plate(0,0,1)
 for(let j=0;j<4;j++){
 let y=-9-14*j
 box(-81,y-18,162,28,12,['#ffd596','#a33267','#fff4c2','#c92a64'][j],deep,3)
 oval(0,y-15,81,20,j===3?'#fb6390':'#df983a',deep,3)
 }
 for(let i=0;i<18;i++)oval(59*cos(i*.35),-66+13*sin(i*.35),6,4,cream)
 for(let i=0;i<3;i++)oval(12*i-14,-73,10,7,'#6aaf34',deep,2)
}
function toast(){
 plate(0,0,1)
 for(let j=0;j<3;j++){
 at((j-1)*52,-29+16*(j%2),.9,j*.08)
 box(-31,-8,64,33,12,'#e69848',deep,4)
 box(-31,-14,64,28,10,cream,deep,3)
 for(let i=0;i<14;i++){let x=i%5*11-21,y=-15+Math.floor(i/5)*8+3*cos(i);oval(x,y,6,6,'#fa4a19','#8d301b',1.5);oval(x-2,y-2,2,2,cream)}
 end()}
}
function citrus(){
 plate(0,0,1);tangerine(-42,-22,.94);tangerine(38,-24,1);tangerine(-2,-66,.86);tangerine(0,-10,.79)
}
function flute(){
 oval(0,0,28,8,'#d7f9ff',deep,3)
 box(-4,-79,8,79,4,'#e2feff',deep,3)
 p('M-33 -155H33Q30 -68 0 -68Q-30 -68 -33 -155Z','#fff2c7ee',5)
 fill('M-26 -128H26Q23 -79 0 -76Q-22 -79 -26 -128','#ffb424')
 oval(0,-155,33,7,'#efffff',deep,4);k('M-19 -142L-15 -104',snow,5)
 for(let i=0;i<7;i++)oval(rnd(i)*24-12,-85-rnd(i*5)*40,2.4,2.4,snow)
}
function fly(x,y,s,t,side){
 at(x,y,s*side,.22*sin(t*21),s)
 for(let i of [-1,1]){at(-3,-8,1,i*(.5+.33*sin(t*121)));oval(0,-8,7,17,'#d4ffffdc',deep,2.7);end()}
 oval(-3,0,14,10,'#433253',deep,3);k('M-6 -7L-10 5','#9eb3bd',3)
 oval(9,-3,8,9,cream,deep,3);oval(12,-2,4,5,deep)
 k('M-8 9L-13 14M3 9L6 15',deep,3);end()
}
function banquet(t){
 const list=[[54,648,.74,flute],[485,638,.81,flute],[145,634,.74,cake],[391,650,.73,toast],[71,780,.93,citrus],[472,803,.81,cake],[266,735,1.05,salad]]
 for(let [i,[x,y,s,fn]] of list.entries()){
 let u=C((t-3.47-i*.095)/.69)
 if(u<=0)continue
 let a=u*TAU*(i%2?1:-1)+i,b=sin(u*PI),h=S(u)
 let X=lerp(269,x,h)+b*cos(a)*117,Y=lerp(473,y,h)-191*b+48*b*sin(a)
 let j=pulse(t,4.24+i*.095,.074)
 at(X,Y-14*j,s*(h+.17*b),.29*b*sin(a),s*(h+.17*b+.09*j))
 fn();end()
 }
 if(t>4.78)for(let i=0;i<13;i++){
 let sparkle=pulse(t,4.86+.25*rnd(i+5),.11)
 star(31+480*rnd(32+i),516+251*rnd(i+5),sparkle*19,cream,t*2)
 }
}
function vortex(t){
 let u=C((t-3.33)/1.44)
 if(u<=0||u>=1)return
 at(270,508,1,-.116)
 alpha(sin(u*PI))
 glow(0,-34,364,cyan,.52)
 for(let i=0;i<5;i++){
 let a=t*10+1.4*i,r=(48+i*46)*(.22+.89*sin(u*PI))
 at(0,81-38*i,1,.04*i,.28)
 g.beginPath();g.arc(0,0,r,a,a+3.2);g.strokeStyle=[gold,mint,cream][i%3];g.lineWidth=7;g.stroke();end()
 }
 for(let i=0;i<32;i++){
 let a=i*11+u*7.9,r=(i%7)*43*u
 at(cos(a)*r,sin(a)*r*.58-i*2.7,.45+rnd(i),a)
 box(-7,-7,14,14,4,[mint,cream,gold][i%3],null);end()
 }end()
}
function yuck(t,close){
 let u=S((t-5.09)/.62)
 if(!u)return
 at(close?280:266,close?695:667,close?1.13:1)
 alpha(u)
 for(let i=0;i<3;i++){
 let f=(t*1.28+i/3)%1
 at(-19+59*sin(f*4+t*3),-214*f*u, .7+f*.42,.16*sin(8*t+i))
 alpha(.74*(1-S((f-.65)/.35)))
 p('M-65 9Q-95 -12 -68 -39Q-69 -78 -20 -69Q16 -112 49 -68Q93 -68 82 -31Q117 -5 76 16Q33 40 -17 22Q-65 37 -65 9Z',grad(-96,30,'#d7ff4b','#8cd343','#439c53'),'#367144',3)
 k('M-51 -37Q-50 -54 -29 -52M45 -49Q59 -47 57 -36','#f1ff99',6)
 end()
 }
 for(let i=0;i<3;i++){
 at(-71+i*67,-28,1,.14*sin(t*9+i),u)
 k('M0 0C43 -49 -45 -61 5 -118','#275934',10)
 k('M0 0C43 -49 -45 -61 5 -118','#bcff47',5);end()
 }
 end()
 for(let i of [1,-1]){
 let a=t*7+i*2.5
 let x=263+i*(134+61*sin(a)),y=(close?540:503)+52*cos(a*1.35)+i*35
 let v=E((t-5.12-.14*i)/.54)
 if(v>0){at(lerp(251,x,v),lerp(653,y,v),v,0);k('M-17 8q-8 9 -21 3',cream,2.4);fly(0,0,1.16,t,i);end()}
 }
}
function backdrop(t){
 room(t)
 pine(441,224,.8,t)
 top(441,148,34,.09)
}
function establishing(t){
 let enter=E((t-.35)/.48)
 woman(t,168,325,.701)
 bot(t,407,402-21*pulse(t,2.27,.23),.42,-.09+.085*sin(t*4))
 at(0,-128);wood();end()
 if(t<2.5){
 let u=S((t-.17)/.54)
 at(270,431,1);alpha(1-u)
 rect(-440,-550,1420,1700,grad(-420,519,'#123354','#125670','#07233e'))
 for(let i=0;i<28;i++){
 at(0,0,1,i*TAU/28);poly([[-1,-125],[1,-125],[33,-846],[-33,-846]],'#77ffdf1e');end()}
 for(let i=0;i<32;i++)star(1020*rnd(i)-510,1040*rnd(i+91)-480,3+9*rnd(2+i),cream)
 end()
 if(u>0){
 at(312,546);alpha(u);poly([[82,-105],[140,-94],[101,147],[-144,133]],'#4fffff33')
 end()}
 let x=lerp(270,295,u),y=lerp(434,561,u)+6*sin(5*t)*u
 zip(x,y,lerp(1.59,.77,u),-.06+.055*u+.046*sin(t*4))
 if(t<.49)fly(199+231*S(t/.4),338-496*S(t/.39),.97,t,1)
 }
}
function spread(t){
 woman(t,170,325,.65)
 bot(t,412,379,.41,.035+.13*sin(t*4))
 at(0,-128);wood();end()
 linen(t);vortex(t);banquet(t);yuck(t,false)
}
function reaction(t){
 woman(t,223,362,.99,true)
 at(0,-36);wood();end()
 at(0,91);linen(t);end()
 at(248,760,1.21,.025);salad();end()
 at(24,804,.86);citrus();end()
 at(518,771,.84);cake();end()
 let notice=S((t-7.5)/.43)
 bot(t,460-31*notice,522-43*notice,.335+.058*notice,-.12+.31*notice)
 yuck(t,true)
}
// The filename stays on the same baseline as the year flips.
function dateCard(t,x,y,size,year,tilt=0){
 const fresh=year===2027,c=fresh?mint:'#ff725e'
 at(x,y,size,tilt)
 glow(0,0,290,c,.45,.66)
 box(-222,-86,444,180,26,deep,deep,5)
 box(-220,-89,440,173,25,grad(-87,83,'#2d4d69','#0c2747'),c,5)
 label('Праздничный стол',0,-50,37,cream,400)
 box(-182,-18,364,83,16,fresh?'#134d4e':'#67223c',null)
 label(year.toString(),-56,18,75,c,203)
 label('.zip',99,17,51,snow,111)
 end()
}
function trouble(t){
 let shock=pulse(t,8.35,.17)+.52*pulse(t,9.1,.18),u=S((t-8.05)/.2),b=pulse(t,8.68,.06)
 let m=keys[round(t*30)].m
 rect(-10,-10,560,980,'#31143177')
 at(271+4*shock*sin(65*t),322-28*shock+6*sin(8*t),.88+.06*shock,.106-.19*u+.052*sin(t*8))
 g.translate(-341,-306)
 cast.draw(g,'chatik',{size:724,hide:['waving-arm','thumb-arm','wave','thumb','eyes','mouth']})
 for(let i of [-1,1]){
 let x=342+i*75-18*(1-u),y=283-12*shock
 glow(x,y,62,cyan,.38)
 oval(x,y,25+8*shock,(39+12*shock)*(1-b),cyan)
 if(b<.6)oval(x-6,y-16,7,10,snow)
 at(x,y-58,1,i*.38);k('M-25 -1Q0 -7 25 0',cyan,9);end()}
 if(m>.065){
 at(344,359,.69+.26*S((t-8.6)/.2),0,.24+.79*m)
 oval(0,0,31,34,deep,cream,7);oval(0,16,19,10,'#ff746f');end()
 }else k('M311 363Q340 339 372 362',cyan,8)
 if(t>8.38){
 at(484,264+76*S((t-8.38)/1.62),E((t-8.38)/.18),-.16)
 p('M0 -33Q30 2 17 16Q0 34 -17 14Q-23 0 0 -33Z','#5adeff',4)
 k('M-8 0L-9 7',snow,4);end()}
 end()
 dateCard(t,269,563+18*(1-u),.92+.08*u+.07*shock,2026,-.044+.023*sin(6*t))
 for(let i of [-1,1]){
 at(270+208*i,564,1,i*.085)
 oval(0,0,26,47,'#10a7a5',deep,5)
 for(let j=-1;j<2;j++)box(-26,22*j-12,50,24,12,grad(22*j-12,22*j+12,'#a8ffe9','#23d8bf'),deep,4)
 end()}
}
function rewind(t){
 let q=S((t-10.19)/.67),flip=S((t-11.34)/.23),rev=4.91-1.6*q
 woman(t,170,325,.65,true)
 bot(t,412,379,.41,-.09+.13*sin(t*5))
 at(0,-128);wood();end()
 linen(rev);banquet(rev);vortex(rev)
 let s=.5+.24*S((t-10.6)/.52)+.18*flip
 let y=476+48*flip
 if(flip<.5)dateCard(t,269,y,s,2026,-.035)
 else dateCard(t,269,y,s,2027,.014)
 for(let i of [-1,1]){
 let a=S((t-10.76-.094*i)/.46),r=1-a
 if(r>0){
 let x=269+i*(174+39*sin(t*12))*r,h=477+(208+45*cos(t*16+i))*r-86*sin(a*PI)
 at(x,h,1.52*r,.17*sin(34*t))
 k('M-31 -5L-63 7M-22 11L-42 23',cream,4)
 fly(0,0,1.27,t,-i)
 end()
 }}
 for(let j=0;j<2;j++){
 let p=pulse(t,11.12+j*.19,.067)
 star(255+j*34,494,p*49,snow,.24)}
 glow(270,500,482,mint,pulse(t,11.455,.073)*.91)
}
function freshTable(t){
 let pop=S((t-11.84)/.88),action=3.36+1.66*pop
 let concern=S((t-13.76)/.15)
 let y=327-10*pulse(t,12.76,.18)
 woman(t,168,y,.681)
 bot(t,413+12*concern,377-28*pulse(t,13.11,.26)-31*concern,.433,-.05+.08*sin(4*t)+.18*concern)
 at(0,-128);wood();end()
 linen(action);vortex(action);banquet(action)
 glow(270,722,410,'#ffb235',.145*pop)
 for(let i=0;i<16;i++){
 let x=31+477*rnd(i+5),y=505+298*rnd(i+45)
 star(x,y,16*pulse(t,12.68+.46*rnd(i+8),.12),cream,t*.3)}
 if(t<12.25){
 let z=S((t-11.89)/.36)
 dateCard(t,269,524-60*z,.92*(1-z),2027,.014+.08*z)}
 if(t>=13.02)archiveWipe(t)
}
function archiveWipe(t){
 let u=S((t-14.42)/.546666667)
 let grow=E((t-13.02)/.37)
 let open=S((t-13.4)/.19)*(1-S((t-14.1)/.2))
 let wriggle=sin(59*t)*pulse(t,13.46,.17)
 let x=lerp(266+6*wriggle,270,u)
 let y=lerp(557-14*grow+4*sin(6*t),434,u)
 let size=lerp(.749*grow,1.59,u)
 let tilt=lerp(.03+.06*wriggle,-.06,u)
 at(0,0);alpha(S((u-.34)/.66))
 at(270,431);rect(-440,-550,1420,1700,grad(-420,519,'#123354','#125670','#07233e'))
 for(let i=0;i<28;i++){
 at(0,0,1,i*TAU/28);poly([[-1,-125],[1,-125],[33,-846],[-33,-846]],'#77ffdf1e');end()}
 for(let i=0;i<32;i++)star(1020*rnd(i)-510,1040*rnd(i+91)-480,3+9*rnd(2+i),cream)
 end();end()
 if(size>0)zip(x,y,size,tilt,open,1-u)
 if(t>13.51){
 let out=E((t-13.51)/.28),jump=S((t-13.6)/.28)*(1-S((t-14.13)/.37))
 let fx=lerp(x-27*size+47*jump+8*sin(t*34)*jump,199,u)
 let fy=lerp(y-69*size-83*jump+7*sin(t*28)*jump,338,u)
 at(fx,fy,out*(1.55-.58*u),.10*sin(t*23)*(1-u))
 fly(0,0,1,t-449/30,1)
 end()
 if(t>13.75&&t<14.24){
 let glare=pulse(t,13.95,.16)
 for(let j=0;j<3;j++){
 at(308,234,glare,.37+.41*j);k('M0 -10V-38',ink,13);k('M0 -10V-38',gold,7);end()}
 }
 }
}
const words=[[.11,.65,'Чатик,',0],[.65,1.14,'я видела',0],[1.14,1.94,'обновление.',2],[1.94,2.56,'Распакуй',0],[2.56,3.19,'ПРАЗДНИЧНЫЙ',1],[3.19,3.56,'СТОЛ!',1],[5.82,6.5,'ФУ!',2],[6.5,6.94,'Почему',0],[6.94,7.58,'ВОНЯЕТ?!',1],[8.17,8.75,'Ой!',1],[8.75,9.78,'Прошлогодний',0],[9.78,10.36,'АРХИВ!',1]]
function frame(f){
 let t=f/30
 backdrop(t)
 if(f<75)establishing(t)
 else if(f<102)press(t)
 else if(f<174)spread(t)
 else if(f<240)reaction(t)
 else if(f<306)trouble(t)
 else if(f<348)rewind(t)
 else freshTable(t)

 for(let c of [2.5,3.4,5.8])glow(262,475,631,c===5.8?'#d7ff5b':cyan,.46*pulse(t,c,.05))
 for(let [a,b,s,j] of words)if(t>=a&&t<b){
 at(263,t<3.6?742:751,1+.074*sin(PI*C((t-a)/.15)),-.02)
 label(s,0,0,51,[cream,gold,mint][j],422,13);end()}

}
module.exports={frame,words}
