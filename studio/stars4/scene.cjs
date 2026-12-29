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
const {loadImage}=require('@napi-rs/canvas')
const tau=2*Math.PI
let city,home=[],portrait
async function prepare(){
 city=await loadImage(require('path').join(__dirname,'sunset.png'))
 portrait=createCanvas(384,384)
 cast.draw(portrait.getContext('2d'),'vera',{size:384,hide:['raised-sleeve','point','folder','grip','left-sleeve']})
}
function clip(x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r);g.clip()}
function present(x,y,s,c){
 at(x,y,s)
 box(-33,-39,66,48,6,c,deep,3);box(-36,-49,72,16,4,c,deep,3)
 box(-6,-49,13,57,1,gold,deep,2)
 p('M0 -49C-50 -54 -14 -79 0 -52C17 -83 44 -52 0 -49Z',gold,3)
 end()
}
function cozy(t,other=0){
 if(!home[other]){
  g.save();start()
  rect(0,0,540,960,grad(0,780,other?'#2d2c61':'#49224b',other?'#447383':'#bb484a','#893a45'))
  for(let j=0;j<20;j++)rect(j*32,0,3,640,'#ffb76415')
  at(other?90:346,219)
  box(-153,-194,306,365,31,'#633247',deep,6)
  box(-144,-185,288,348,24,grad(-180,165,'#1d1953','#4a54ac','#f285a6'),'#f7a458',5)
  oval(-67,-102,31,31,'#ffefd2');glow(-67,-102,75,'#fff6bb',.51)
  for(let j=0;j<118;j++)oval(-136+270*rnd(j),-161+290*rnd(j+99),.7+1.6*rnd(j+878),1.6,'#fff6e3bc')
  for(let j=0;j<10;j++){
   let x=-139+28*j,h=88+82*rnd(j+5)
   rect(x,149-h,28,h,'#332659')
   for(let z=0;z<5;z++)for(let v=0;v<2;v++)rect(x+5+12*v,159-h+z*14,5,7,rnd(41*z+v+j)>.5?'#ffbf72':'#463d8a')
  }
  rect(-7,-185,14,350,'#743348');rect(-144,-45,288,13,'#743348')
  box(-173,152,346,26,6,'#ffad62',deep,5);end()
  // Separate homes, with the tree and lights on opposite sides.
  let tx=other?438:85
  pine(tx,145,.7,0)
  for(let i=0;i<4;i++)present(tx-75+51*i,431-21*rnd(i),.83+i*.11,[red,'#198c91','#8a55ac','#ed7244'][i])
  let lx=other?0:499
  k('M'+lx+' 0v178',deep,6)
  at(lx,139);p('M-25 -22L-62 42H62L28 -22Z',grad(-22,42,'#ed5f36',gold),5)
  oval(0,40,58,8,cream,deep,3);glow(0,45,144,'#ffbb51',.7);end()
  for(let i=0;i<19;i++){let x=i*31,y=23+48*abs(sin(i*.34))
   line([[x,y],[x+31,23+48*abs(sin((i+1)*.34))]],deep,3)
   bulb(x,y+5,5,i,0)}
  // Quilted two-seat sofa.
  for(let i=0;i<2;i++){
   let x=-32+295*i
   box(x,351,306,362,59,grad(366,643,other?'#ecd593':'#e55764',other?'#c16b57':'#9e2e51','#551b42'),deep,7)
   box(x+11,363,282,312,51,null,'#ffbf9377',3)
   for(let j=0;j<2;j++)for(let n=0;n<2;n++){
    let a=x+84+j*119,b=430+n*106
    oval(a,b,10,9,'#902243');oval(a-3,b-3,6,6,'#ffc091')
   }
  }
  box(-50,623,660,208,55,grad(635,800,'#fc7564','#ac3355'),ink,6)
  let cv2=createCanvas(W,H),b=cv2.getContext('2d')
  b.filter='blur('+(W*.002)+ 'px)';b.drawImage(cv,0,0);home[other]=cv2
  g.restore()
 }
 g.drawImage(home[other],-5,-4,550,969)
 for(let i=0;i<43;i++){
   let x=(other?-26:218)+260*rnd(51*i),y=78+(rnd(72*i)*271+t*16.9375)%271
   oval(x+cos(t*PI/4+i)*3,y,1+rnd(i),2,'#fff7e2bb')
 }
 for(let i=0;i<13;i++)glow(i*46,41+31*abs(sin(i*.54)),26,'#ffdb86',.31+.22*sin(t*PI+i))
 glow(18,255,194,'#ff9823',.32);glow(529,241,247,'#ffc844',.28)
}
function controller(x,y,s,a=0,wired=false){
 at(x,y,s,a)
 p('M-88 -42Q-136 -31 -141 74Q-140 104 -112 101L-49 57L47 57L111 100Q146 108 142 68Q134 -31 89 -42Z','#292644',6)
 p('M-90 -59Q-139 -43 -142 60Q-145 103 -109 85L-53 34H51L106 84Q140 104 141 66Q132 -45 92 -58L34 -54H-35Z',grad(-60,85,'#fffdf2','#d1d8ed','#937db4'),6)
 box(-49,-45,98,54,10,'#252141',deep,4)
 k('M-34 -34H32','#908abc',4);k('M-29 1H29',cyan,4)
 for(let i of [-1,1]){
  oval(i*43,29,25,24,'#171428',deep,3)
  oval(i*43,23,17,16,'#514866',deep,3);k('M'+(i*43-11)+' 21q9 -13 21 -4','#918fac',3)
 }
 box(-111,-22,46,15,4,deep,null);box(-96,-38,15,46,4,deep,null)
 for(let i=0;i<4;i++)oval(87+20*cos(i*PI/2),-16+20*sin(i*PI/2),9,9,[rose,cyan,gold,'#70edac'][i],deep,3)
 oval(0,29,9,9,wired?mint:'#5d507c',deep,3);end()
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
function mug(x,y,s,t){
 at(x,y,s)
 oval(2,56,59,15,'#85344278')
 oval(-42,2,28,32,null,deep,20);oval(-42,2,28,32,null,cream,11)
 p('M-47 -40H48L41 40Q35 65 -34 51Q-49 45 -47 -40Z',grad(-44,60,'#ff876d','#c82b42','#852043'),5)
 oval(0,-39,47,19,cream,deep,5);oval(0,-35,39,12,'#752d35')
 for(let j=0;j<3;j++){at(-18+j*16,-37+3*sin(j),1,j*.53);box(-7,-6,14,11,3,cream,null);end()}
 star(0,13,16,cream)
 for(let i=0;i<2;i++)k('M'+(11-20*i)+' -69q'+(20*sin(t*PI+i))+' -18 3 -31t6 -31','#fff6da99',4)
 end()
}
function wood(){
 rect(-300,573,1200,560,grad(587,950,'#ffbd77','#d97b53','#98424c'))
 k('M-300 571H940',ink,8)
 for(let j=-4;j<=4;j++)line([[270+j*85,579],[270+j*220,987]],'#74293e62',3)
 for(let i=0;i<42;i++)oval(rnd(12*i)*540,601+rnd(i+1)*368,25*rnd(i+7)+1,1.7,'#ffd77f58')
}
function phone(x,y,s,a,display=true){
 at(x,y,s,a)
 box(-104,-179,211,372,31,'#483356',deep,7)
 box(-105,-187,210,367,32,display?'#121028':grad(-180,180,'#99f7eb','#40bdb3','#12627b'),deep,6)
 if(display){
  box(-95,-176,190,344,23,grad(-177,171,'#2d2d65','#123754','#0b1c3e'),null)
  box(-27,-169,54,9,5,deep,null)
  label('ВЕРА',0,-117,48,cream,166)
  oval(0,-15,75,75,'#ffb76b',cream,4)
  at(0,-15);g.beginPath();g.arc(0,0,74,0,tau);g.clip();g.drawImage(portrait,-96,-85,192,192);end()
  for(let j of [-1,1]){
   at(j*48,110,1,j===1?-.7:.75)
   oval(0,0,31,31,j>0?'#29db89':'#f44359')
   k('M-14 -1Q0 -14 14 -1',cream,8)
   k('M-14 -4L-14 3M14 -4V3',cream,7)
   end()
  }
 }else{
  box(-89,-166,88,87,18,'#155874',deep,6)
  for(let i of [-1,1])oval(-45+i*18,-126,15,15,deep,mint,4)
  star(0,21,30,cream)
 }
 end()
}

function pals(t,q){
 cozy(t)
 let speaking=t>5&&t<7.7,ring=t<1.6||t>15.37
 let shock=pulse(t,1.26,.28),reply=pulse(t,5.63,.37)
 let exchange=S((t-12.86)/.44)*(1-S((t-14.48)/.7))
 let drop=S((t-13.59)/.53)*(1-S((t-14.74)/.77))
 let d=sin(t*PI)*.035
 let P=pulse(t,6.85,.56),still=S((t-.85)/.53)-S((t-15)/.56)
 at(403,388+6*sin(PI*t)*(1-still)-13*shock+8*drop, .515,-.042+P*.04-.069*exchange)
 g.translate(-356,-342)
 let lift=.66+.15*sin(t*16)*(1-still)-.61*drop
 cast.draw(g,'pasha',{size:724,hide:['backpack','pizza','hands','mouth'],lift,look:1-2*still,blink:pulse(t,.88,.067)+pulse(t,5.92,.066)+pulse(t,13.71,.067),tilt:-.45*still-.5*exchange,brow:.75*exchange+P})
 if(exchange>.18)oval(315,370,15,12,'#58213a',deep,6)
 else k('M290 367Q319 '+(384-23*still)+' 350 359',deep,7)
 at(327,623-46*lift+20*drop,1,.04+.045*sin(t*11)*(1-still)+.16*drop)
 controller(0,0,1.36,0,true)
 for(let j of [-1,1]){
  at(173*j,19,j,.03+sin(t*19+j)*.04*(1-still),1)
  p('M-54 8Q-89 -38 -57 -54Q-45 -61 -20 -37L14 -19Q51 2 44 31Q56 74 9 81Q-55 82 -59 47Q-71 36 -54 8Z',grad(-60,79,'#ffdea6','#f3915d'),8)
  k('M-54 8Q-23 23 1 11M-59 46Q-22 60 -3 48M-47 -40L-29 -25',deep,5)
  end()
 }
 end();end()
 let hand=S((t-1.42)/.51)*(1-S((t-14.58)/.44))
 let X=132+5*sin(PI*t),Y=357+6*sin(PI*t)-24*shock-16*reply+15*drop
 at(X+11*exchange,Y,.529,-.042+exchange*.17+.12*shock+d)
 g.translate(-340,-304)
 let blink=pulse(t,1.17,.071)+pulse(t,6.1,.063)+pulse(t,13.04,.05)
 cast.draw(g,'chatik',{size:724,hide:['waving-arm','wave','thumb','thumb-arm','mouth','antenna','eyes']})
 for(let i of [-1,1]){
  let xx=347+72*i+9*hand+41*exchange,yy=276+3*i-7*shock-10*exchange+15*hand
  glow(xx,yy,53,cyan,.36)
  oval(xx,yy,20+shock*7, (35+shock*7)*(1-.96*blink),cyan)
  if(blink<.5)oval(xx-6,yy-14,6,9,cream)
  if(exchange>.08){at(xx,yy-50,exchange,-i*.35);k('M-25 0Q0 -7 25 0',cyan,8);end()}
 }
 cap(t)
 if(speaking&&q.m>.045){
  at(348,358,1,0,.32+.77*q.m)
  p('M-32 -11Q-16 -5 34 -15Q24 28 1 27Q-24 26 -32 -11Z','#1b1634',6)
  k('M-32 -11Q-16 -5 34 -15Q24 28 1 27Q-24 26 -32 -11Z',cream,6)
  fill('M-18 12Q0 3 19 12Q4 36 -18 12','#ff6f80');end()
 }else if(t>12.5&&t<15.23)k('M327 368L362 364',cream,8)
 else k('M316 351Q349 381 375 350',cream,8)
 end()
 arm([X-63,Y+112],[14,Y+140],[34,552],[74,527])
 grip(74,522,1,.24)
 if(hand>=.7){
  at(249,441,.8+.2*hand,.13+.07*sin(8*t))
  phone(0,0,.384,0,false);end()
  arm([X+69,Y+115],[X+104,541],[295,526],[280,472])
  grip(277,476,-.87,-.26)
 }else if(q.lift<.03&&ring){
  arm([X+52,Y+104],[228,475],[223,544],[202,535]);grip(198,528,-.95,.28)
 }
 wood()
 let carry=S((t-1.13)/.72)-S((t-14.6)/.72)
 let vibe=(pulse(t,.07,.17)+pulse(t,.56,.17)+pulse(t,1.05,.17)+pulse(t,15.92,.15))
 let bx=218+4*cos(125*t)*vibe+19*carry,by=689-263*carry
 let wave=.2*sin(PI*t)
 mug(74,633,.8,t)
 controller(449,678,.777,.29)
 tangerine(68,786,1.1);tangerine(437,826,.85)
 tangerine(365,857,.63)
 box(-3,881,550,93,15,'#752747',ink,4)
 for(let j=0;j<14;j++){let x=40*j;at(x,903,1,.785);box(-8,-8,16,16,1,cream,null);end()}
 if(hand<.7){
  let s=1-.63*carry
  oval(239,828,127*(1-carry),38*(1-carry),'#4e153656')
  if(carry>.002){
   arm([X+55,Y+124],[X+110,544],[bx+115,by+106],[bx+s*93,by+26])
  }
  phone(bx,by,s,-.15+.04*sin(t*140)*vibe+.2*carry)
  if(carry>.002)grip(bx+s*93,by+26,-E(carry*4),-.32)
  else if(vibe>.2)for(let j of [-1,1]){
   at(bx+118*j,by-97,j*.7,.03,.7)
   k('M3 -21Q20 4 3 26M20 -38Q49 3 22 40',gold,9);end()
  }
 }
 if(reply>.18){
  for(let i=0;i<5;i++){
   let a=3.64+i*.53
   badge(X+156*cos(a),Y+152*sin(a),14*reply)
  }
 }
}
function vera(t,q){
 cozy(t,1)
 at(0,0);clip(17,21,506,913,37)
 let pivot=S((t-8.98)/.33)
 let panic=pulse(t,2.77,.25)+pulse(t,4.35,.27)+pulse(t,8.66,.35)
 at(263+8*sin(10*t)-170*pivot,395+6*sin(17*t),.98+.07*panic,-.05+.048*sin(t*7)-.16*pivot)
 g.translate(-340,-328)
 cast.draw(g,'vera',{size:724,hide:['point','raised-sleeve','folder','grip','left-sleeve','mouth'],look:-.68+.26*sin(t*9),brow:.85,blink:pulse(t,2.49,.065)+pulse(t,3.54,.063)+pulse(t,8.04,.057)})
 p('M125 703L111 928H571L534 703','#065563',6)
 fill('M358 680L385 920L484 922L438 684','#f7ddbc')
 k('M200 718Q189 589 168 560M516 585L485 644',ink,6)
 // Knitted collar, pattern and rim light in the video call.
 p('M215 443Q300 481 467 432L479 475Q470 524 286 537Q207 517 215 443Z',grad(437,540,'#fa5c4d','#a60f42'),7)
 k('M228 469Q301 510 462 458',cream,7)
 for(let i=0;i<6;i++)star(249+38*i,499+16*sin(i*.88),8,cream,.17)
 if(q.m<.04)k('M358 376Q387 346 430 363',deep,8)
 else{
  at(395,368,1,-.143,.4+.85*q.m)
  oval(0,0,31-8*panic,32,'#551736',deep,6)
  oval(1,14,14,8,'#fc6f75')
  end()
 }
 for(let i=0;i<2;i++){
  at(295+i*150,273-i*19,1,-.25)
  let a=.5+.38*sin(11*t+PI*i)
  alpha(a);glow(0,0,78,i?'#4c94ff':'#fe2957',.38)
  k('M-39 -8L-11 -39M-26 1L4 -35',i?'#86e5ff':'#ff797b',7);end()
 }
 end()
 for(let i=0;i<2;i++)glow(540*i,471,412,i?'#1460ff':'#fc0d49',.17+.16*sin(11*t+PI*i))
 end()
 box(-12,-37,564,1010,56,null,deep,52)
 // The controller stays below the phone camera until the reveal.
 box(13,17,514,925,42,null,deep,13)
 box(34,70,162,49,22,'#251637e5',null);oval(56,95,6,6,mint);label('ВЕРА',123,92,27,snow,104)
 box(419,71,82,45,19,'#2d1846c9',null)
 for(let i=0;i<4;i++)box(436+i*12,98-i*5,7,9+i*5,2,cream,null)
 box(18,782,504,169,27,'#151430',null)
 oval(115,854,33,33,'#564c69')
 box(94,840,31,26,6,cream,null);p('M127 849L140 840V866L127 859Z',cream,0)
 oval(425,854,33,33,pivot>.31?mint:'#564c69')
 k('M407 854Q417 825 443 850L441 839M443 854Q431 880 407 859L408 870',cream,4)
 if(pivot>.002){
  at(553-128*pivot,973-129*pivot,1,-.38)
  p('M-13 141L-18 17C-22 -13 14 -14 17 14L21 48Q40 38 53 58Q76 56 85 85Q111 96 87 176Z',grad(0,124,'#ffdea4','#f19374'),5)
  k('M-7 12L-7 23',cream,4);end()
 }
 oval(270,854,38,38,red,deep,4);k('M251 856Q270 842 289 856',white,9)
}
function badge(x,y,r){
 at(x,y,r)
 let a=[]
 for(let i=0;i<10;i++){let b=i*PI/5-PI/2,s=i%2?.49:1;a.push([s*cos(b),s*sin(b)])}
 g.lineJoin='round';poly(a,grad(-1,1,'#ffffbf','#ffdb49','#ff7b08'),deep,.145)
 k('M-.51 -.21L-.17 -.25L0 -.67',cream,.077);end()
}
const white='#fffef4'

function sport(t){
 // Rear bumper, rear glass, louvres and independent exhaust/headlight passes.
 let light=.5+.5*sin(14*t)
 for(let j of [-1,1]){
  glow(128*j,138,121,'#ff1757',.47,.38)
  box(j*154-29,30,58,108,15,'#151326',deep,6)
  for(let i=0;i<5;i++)k('M'+(j*154-19+9*i)+' 114v17','#352040',2)
 }
 at(0,1.8*sin(41*t)+4*pulse(t,10,.23))
 for(let i of [1,-1]){
  at(0,0,i,0,1)
  p('M125 -14L167 -38L194 -35Q202 -29 190 -16L151 -12L138 -2Z','#a40040',3)
  k('M159 -32H191','#ff8651',4)
  end()
 }
 p('M-181 89L-194 39L-185 9L-146 -19L-117 -65Q-100 -84 0 -86Q101 -85 119 -65L148 -20L187 8L196 39L181 90L142 108H-147Z',grad(-86,110,'#ff9b44','#f9365e','#96123a','#431643'),5)
 p('M-129 -13L-103 -60Q-58 -75 3 -74Q68 -74 102 -60L128 -13Z',grad(-76,-11,'#211736','#472961','#ff797c'),4)
 fill('M-105 -23L-80 -56Q-72 -63 -24 -62L-43 -17Z','#f39ad860')
 fill('M-34 -21L-9 -63H13L-14 -21Z','#f0819944')
 for(let j of [-1,1]){at(0,0,j,0,1)
  p('M-4 -9L99 -12L168 17H-4Z','#251436',3)
  for(let i=0;i<4;i++)k('M10 '+(-6+6*i)+'H'+(103+12*i),'#7a4271',3)
  fill('M187 11L139 -19L109 -61L125 -33L154 16Z','#ff845b')
  k('M188 29L185 12L152 -11',j<0?'#84caff':'#ffb588',4)
  k('M173 51L161 84L83 95','#ff385f',5)
  end()}
 p('M-191 25L-166 15L162 15L193 25L173 76L51 84L-65 83L-174 75Z','#19122b',4)
 for(let i=0;i<8;i++)k('M-147 '+(34+i*5)+'h292','#3b233f',1.8)
 p('M-184 81L-143 89L-107 80L-56 91H56L107 80L143 89L184 81L177 107L119 126H-118L-177 107Z','#181123',4)
 for(let j of [-1,1]){
  at(0,0,j,0,1)
  k('M174 31L167 54L81 53L64 32H174','#ff063f',9);k('M174 31L167 54L81 53L64 32H174','#ffd7a3',3)
  for(let i=0;i<3;i++)k('M'+(100+22*i)+' 36l-9 12','#ff4261',5)
  glow(131,43,88,'#ff1433',.75,.4)
  for(let i of [99,132]){
   oval(i,102,13,11,'#0e0719','#93637c',3)
   glow(i,103,23,'#f32936',.48)
  }
  for(let j=0;j<4;j++)k('M'+(11+j*16)+' 99v18','#57324c',4)
  end()
 }
 box(-42,45,84,38,5,'#fff1c8',deep,4)
 label('VERA',0,62,20,ink,65)
 k('M-170 11Q0 24 171 11','#ff747d',5)
 k('M-110 -69Q-28 -94 102 -71','#ffc677',3)
 // Light from the moving police strobes on the player's car.
 g.globalCompositeOperation='screen'
 glow(-124,19,108,'#1266ff',.63*light);glow(116,8,121,'#ff1249',.64*(1-light))
 end()
}
function television(t){
 let enter=S((t-9.71)/.53)
 if(enter<1){
  cozy(t,1)
  box(-10,554,560,253,18,grad(555,789,'#ffb170','#913955'),deep,7)
  for(let i=0;i<3;i++)present(128*i+50,722+24*cos(i),1.2,[mint,gold,red][i])
  tangerine(436,739,1.2)
  k('M148 512L112 563M381 522L412 563',deep,14)
  glow(273,410,394,'#4366fc',.67)
  box(14-46*enter,216-296*enter,512+92*enter,336+516*enter,20,'#13112b',deep,7)
 }
 let x=26*(1-enter),y=228*(1-enter),w=540-x*2,h=310+650*enter
 at(0,0);clip(x,y,w,h,11*(1-enter))
 at(270,385+95*enter,.92+.08*enter)
 g.translate(-270,-(501-21*enter))
 game(t,enter)
 end();end()
}
function game(t,enter){
 let u=S((t-9.61)/1.07),move=1+.09*u+.016*sin(5*t)
 let redpulse=.52+.47*sin(14*t),blue=1-redpulse
 at(270+2*sin(32*t),455+1.6*cos(39*t),move)
 g.translate(-270,-455)
 g.drawImage(city,-3,-5,546,970)
 g.save();g.globalCompositeOperation='screen'
 for(let [x,y] of [[61,397],[270,396],[477,397]]){
  glow(x-22,y,99,'#115afa',blue);glow(x+24,y,106,'#ff1836',redpulse)
  glow(x-24,y,74,'#027bff',blue,.08);glow(x+24,y,74,'#f42c4d',redpulse,.08)
  glow(x+31,568,60,'#ff1739',redpulse*.58,2.1);glow(x-26,599,42,'#236cff',blue*.55,3.8)
 }
 for(let x of [115,197,344,425])glow(x,452,56,'#cdf7ff',.32+.25*u,.44)
 let beam=218+70*sin(2*t)
 poly([[334,166],[beam-70,536],[beam+92,536]],'#fffcd022')
 glow(beam,536,89,'#ffedaa',.32,.21)
 g.restore();end()
 let y=628-51*u
 oval(270,y+97,218,49,'#170c2cb8')
 at(270+17*cos(4*t)*(1-u),y,.92+.058*sin(3*t),.041*sin(3*t)*(1-u))
 sport(t);end()
 for(let j=0;j<12;j++){
  const u=(t*1.6+rnd(j))%1
  oval(270+(j%2?1:-1)*(110+u*93),y+105+52*u,8+u*21,2+9*u,'#f6d4ff31')
 }
 // Original portrait HUD. Five stars and a schematic map with patrol blips.
 at(272,370-264*enter,1+.046*pulse(t,10.22,.14))
 box(-242,-37,484,77,18,'#190f31e8',deep,4)
 label('GTA',-189,0,38,snow,81)
 label('VI',-122,0,43,'#ff76aa',44)
 k('M-89 -22V22','#af7a99',2)
 for(let i=0;i<5;i++)badge(-53+63*i,0,29+4*pulse(t,9.82+i*.08,.05))
 end()
 at(89,846,1,-.068)
 box(-66,-64,132,128,24,'#1c1c39',cream,4)
 at(0,0);clip(-63,-61,126,122,20)
 poly([[-70,44],[-11,15],[9,-34],[70,-58],[70,72],[-70,72]],'#19849e')
 for(let i=-1;i<=1;i++){k('M'+(27*i-4)+' -69l-17 141','#c29bb9',5);k('M-76 '+(i*26)+'l149 24','#ad9fbc',5)}
 k('M-43 64L-18 17L0 4L5 -32L54 -52',gold,6)
 for(let j=0;j<3;j++)oval(32*(j-1),-26+4*sin(6*t+j),6,6,j%2?red:cyan,deep,2)
 p('M0 -13L-10 15L0 9L10 15Z',cream,2);end();end()
 box(29,917,122,8,4,'#1ce890',deep,2)
}
const words=[[1.86,2.53,'Чатик,',0],[2.53,3.15,'СРОЧНО!',1],[3.17,3.82,'У меня',0],[3.82,4.87,'ПЯТЬ ЗВЁЗД!',1],[5.19,6.18,'Поздравляю!',2],[6.26,7.53,'Отзывы клиентов?',0],[8.14,9.49,'Какие отзывы?!',1],[9.67,10.05,'Меня',0],[10.05,10.69,'ПОЛИЦИЯ',1],[10.69,11.58,'окружила!',0]]
function frame(f,cam=[1,270,480,0]){
 f=min(479,Math.round(f))
 let t=f===479?0:f/30,q=keys[f]
 // During each cut the object in the centre of attention stays on the vertical axis.
 let two=t>=4.89&&t<7.68||t>=12.57&&t<14.77
 let ringing=t<1.88||t>=14.77
 let zoom=(two?1.15+.035*sin(4*t):1)*cam[0]
 if(t<1.88||t>=14.77)zoom=1+.045*cos(t*PI)+q.lift*.3
 if(two||ringing){
  at(270,480,zoom)
  g.translate(-cam[1],-cam[2]+(two?84:0))
  pals(t,q);end()
 }else if(t<9.5)vera(t,q)
 else television(t)
 if(t>9.25&&t<9.75){
  at(995-1450*q.pan,478,1,.08)
  for(let i=-8;i<=8;i++)rect(i*47,-700,49,1400,['#fce2a4','#b13d58','#802a48','#292050','#164c9f','#413765'][(i+12)%6])
  end()
 }
 if(t>=1.71&&t<2.10){
  let b=S((t-1.71)/.39)
  at(270,450,1-.93*abs(2*b-1));alpha(1-abs(2*b-1));glow(0,0,703,'#75fbff',.64);end()
 }
 if(t>12.54&&t<12.83)glow(494,353,490,'#2464ff',.51*(1-S((t-12.54)/.29)))
 for(const [a,b,s,j] of words)if(t>=a&&t<b){
  at(265,t<9.54?741:764,1+.061*sin(PI*C((t-a)/.19)),-.014)
  label(s,0,0,48,[cream,gold,mint][j],418,12);end()
 }
}
module.exports={frame,prepare,words}
