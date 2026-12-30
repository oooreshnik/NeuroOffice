// A-005. Original series outlines in local 540 x 960 units. Pose controls are continuous.
const {g,at,end,alpha,rect,grad,path,line,poly,oval,glow,star,background,C,S,E,mix,rnd,TAU,PI,sin,cos,abs,pow,exp,max,min,sqrt}=require('../stage.cjs')
const {box,p,k,fill,hand,ink,cream,rose,yellow,mint,petrol}=require('./duo-cast.cjs')
const {createCanvas,Path2D}=require('@napi-rs/canvas')
const H='chatik',P='plum',L='lemon'
const color={
 chatik:['#45dbc5','#a0fff0','#128889','#195771'],
 plum:['#a985ff','#e1baff','#7452bb','#493681'],
 lemon:['#ffb232','#fff571','#ef7232','#a03d47']
}
const white='#fffcf1',sky='#81edff',pink='#ff6390'
const rad=(x,y,r,a,b)=>{let d=g.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,a);d.addColorStop(1,b);return d}
function clip(x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r);g.clip()}
function txt(s,x,y,size,c=white,weight=900,width=498){
 g.textAlign='center';g.fillStyle=c;g.font=weight+' '+size+'px "Segoe UI", "Arial",sans-serif'
 let w=g.measureText(s).width
 at(x,y,Math.min(width/Math.max(1,w),1),0,1);g.fillText(s,0,0);end()
}
const pop=x=>x<=0?0:1-exp(-6*x)*cos(10*x)
const bell=(t,a,w=.1)=>exp(-((t-a)**2)/(w*w))
const q=(t,a,b)=>S((t-a)/(b-a))
const span=(t,a,b,c,d)=>q(t,a,b)-q(t,c,d)
const ease=(t,a,b)=>1-(1-C((t-a)/(b-a)))**3
const dot=(x,y,r,c,o=ink,w=3)=>oval(x,y,r,r,c,o,w)
function sparks(x,y,t,col=cream,scale=1,count=10){
 if(t<=0||t>=1)return
 at(x,y,scale);alpha(1-t*t)
 for(let j=0;j<count;j++){
 let a=j*TAU/count+.21,b=(55+70*rnd(j))*ease(t,0,1),h=(1-t)*27+1
 at(cos(a)*b,sin(a)*b,1,a)
 if(j%3)line([[0,0],[h,0]],j%2?col:yellow,4)
 else star(0,0,9*(1-t*t),col,t*PI/2);end()
 }end()
}
function shadow(x,y,w,r=.3){at(x,y);alpha(r);glow(0,0,w,'#220e32',.88,.18);end()}
let near,far
function prepare(){
 const bg=background()
 function texture(n){
 const c=createCanvas(1080,1920),ctx=c.getContext('2d')
 ctx.filter='blur('+n+'px)';ctx.drawImage(bg,-10,-15,1100,1950)
 return c
 }
 near=texture(1.65);far=texture(7.7)
}
function room(t,dx=0,dy=0,z=1.14,depth=false){
 rect(-100,-100,750,1200,'#1b2449')
 at(270+dx,480+dy,z)
 g.drawImage(depth?far:near,-270,-480,540,960)
 rect(-270,-480,540,960,grad(-480,480,'#040c2836','#29153918','#290e28a8'))
 for(let i=0;i<24;i++){
 let x=-30+207*rnd(i+19),y=-439+300*rnd(3*i+27)
 let v=.5+.49*sin(TAU*t/4+i)
 if(v>.72)star(x,y,(v-.72)*6,'#ffffeaac')
 }
 glow(-218,-135,260,'#ffa942',.35+.027*cos(TAU*t/3))
 glow(148,-350,128,'#77caff',.25)
 for(let i=0;i<37;i++){
 let f=t*TAU/(i%2?8:12)+i,x=-270+540*rnd(i+8)+18*cos(f),y=-360+780*rnd(i+112)-16*sin(f)
 oval(x,y,.8+rnd(i),.8+rnd(i),'#ffe19759')
 }
 end()
}
function finish(){
 let v=g.createRadialGradient(270,431,214,270,440,596)
 v.addColorStop(0,'#23112f00');v.addColorStop(1,'#14082289')
 rect(0,0,540,960,v)
}
function heart(x,y,s,c=white){
 at(x,y,s);fill('M0 16 C-6 10 -24 -2 -15 -13 Q-8 -21 0 -12 Q9 -21 16 -13 C24 -3 8 11 0 16',c);end()
}
function plane(x,y,s,c=white,rot=0){
 at(x,y,s,rot)
 path('M-28 -10 L28 -24 L11 24 L-4 9 L-14 17 L-15 0 Z',c,ink,2.2)
 k('M-15 0 L21 -20 -4 9 M-4 9 L-13 16',ink,2);end()
}
// The shell, tie, earpieces, glass and rear panel remain separate for turns and reflections.
const outline='M-95 17 L-95 -32 Q-95 -77 -46 -77 H48 Q95 -77 95 -31 V22 Q95 67 51 68 H-3 L-45 92 -44 68 Q-95 68 -95 17Z'
function shell(tag,turn,light){
 let [c,hi,lo,deep]=color[tag]
 for(let j of [-1,1]){
  at(99*j,1,j,0,1)
  oval(0,0,18,29,grad(-30,20,hi,c,deep),ink,4)
  k('M8 -13Q16 0 7 15',hi,2.6);end()
 }
 box(-115,-21,230,51,19,lo,ink,4.7)
 for(let sign of [-1,1]){
 at(104*sign,0,sign,0,1)
 k('M-4 -14 Q7 -14 7 -3',hi,2.4)
 for(let n=0;n<3;n++)line([[-2+n*3,6],[-2+n*3,15]],deep,1.8)
 end()}
 at(-turn*4,2)
 p(outline,deep,5);end()
 at(turn*4,0)
 p(outline,grad(-77,72,c,c,c,lo),4.3)
 fill('M-91 -25 Q-90 -74 -48 -74 H48 Q87 -74 91 -37 Q83 -58 47 -59 H-46 Q-84 -58 -91 -25Z',hi)
 k('M-85 -44 Q-75 -69 -46 -69 H-32','#ffface',3)
 k('M-21 -69 H-13',cream,2.5)
 k('M89 -31 L89 12 Q89 60 51 61 H29',lo,4)
 k('M-89 16 Q-89 56 -55 61','#ffc384a6',3)
 k('M-39 74 L-39 82 -21 71',hi,2.3)
 if(light){at(0,0);alpha(light);k('M-74 55 Q-65 63 -43 63 L-42 85 -5 63 H49 Q75 63 84 47','#fffbb9',3);end()}
 end()
}
function armSeg(a,b,c,sgn,bend=1){
 const [x,y]=a,[X,Y]=b
 let mx=(x+X)/2+sgn*(15+abs(y-Y)*.125)*bend,my=(y+Y)/2+14*bend
 let pts=[a,[mx,my],b]
 line(pts,ink,17);line(pts,c,11);line(pts,'#e7e6ff55',2)
 for(let i=0;i<2;i++)for(let d of [.27,.57,.81]){
  let u=pts[i],v=pts[i+1],theta=Math.atan2(v[1]-u[1],v[0]-u[0])
  at(u[0]+d*(v[0]-u[0]),u[1]+d*(v[1]-u[1]),1,theta)
  line([[0,-5],[0,5]],'#291733c7',2);line([[2,-4],[2,1]],'#def7ff77',1.5);end()
 }
 dot(mx,my,6,c,ink,2.6)
}
function backPhone(x,y,s,rot,tag){
 at(x,y,s,rot);let [c,hi,lo]=color[tag]
 box(-32,-55,67,118,12,'#42315b',ink,4)
 box(-34,-58,65,116,11,tag===H?grad(-58,58,'#4e9daa','#167177','#183d60'):grad(-58,58,'#6e75ae','#454975','#35375b'),ink,3.8)
 k('M-31 -26 V-43 Q-31 -55 -20 -55 H12','#bbdaf1',2)
 box(-27,-51,31,34,8,'#2c2d50',ink,2.1)
 for(let [x0,y0] of [[-18,-41],[-6,-28]]){dot(x0,y0,7,'#10233a','#a7b3cd',1.8);dot(x0-1,y0-2,2.2,'#8fe3ff',null)}
 dot(-5,-42,3.4,cream,ink,1.2)
 // White lightning sticker and grip.
 at(-2,16,.68,-.08);if(tag===H)heart(0,0,1.08,rose);else path('M0 -21 L-12 3 H-2 L-5 23 14 -5 3 -5 10 -21Z',yellow,white,3);end()
 for(let n=0;n<3;n++)box(-40,16+n*10,20-n*2,12,6,c,ink,2.6)
 k('M-36 21 h9',hi,1.7)
 end()
}
function tie(t,tag,wave){
 let [c,hi,lo,deep]=color[tag]
 box(-54,46,108,109,38,lo,ink,4.5)
 box(-49,43,98,98,30,grad(62,142,'#c7c0d0',cream,cream,'#ffe0ae'),ink,3.4)
 k('M-45 110 Q-45 136 -21 136 H11','#e0a37a',2)
 k('M-26 145 H24',hi,2)
 p('M-41 71 L-23 96 0 83 21 97 41 70Z',white,2.6)
 at(0,87,1,wave+.052*sin(6*t))
 p('M-11 0 H11 L6 18 13 43 0 55 -13 43 -6 18Z',grad(0,54,'#fc462f','#ff6955','#de3b50'),3)
 line([[-6,18],[6,18]],ink,2.5);line([[-6,4],[5,4]],'#ffba86',2.2)
 k('M-7 40 L-4 25','#ffb976',2);end()
}
function eyes(t,tag,o,hi,c){
 const {look=0,down=0,brow=0,asym=0,squint=0,shock=0,smile=0,closed=0}=o
 const X=look*10,Y=down*9-1
 for(let side of [-1,1]){
 let x=side*34+X,y=-5+Y,h=14+shock*4,w=8+shock*2
 let bh=brow*5+asym*side*3,by=-26+Y*.42-asym*side*5-shock*2
 at(side*34+X*.54,by,side,0,1)
 k('M-14 '+bh+' Q-3 '+(-2-abs(asym)*4)+' 13 '+(-bh),hi,3.6)
 end()
 at(x,y)
 let a=C(closed),blink=1-a,lit=blink*(1-.74*squint)
 glow(0,0,27+shock*4,c,.22*lit)
 if(a>.89||smile>.9)k(smile>.5?'M-10 2 Q0 -11 10 2':'M-11 0 Q0 3 11 0',hi,4.4)
 else {
  at(0,0,1,0,Math.max(.09,lit))
  oval(0,0,w,h,hi)
  oval(-2.2,-h*.47,2.9,3.4,white)
  if(shock>.4)oval(2,5,1.5,2.3,white)
  end()
 }
 end()
 for(let j=0;j<3;j++)line([[side*(45+5*j),15],[side*(43+5*j),20]],'#ff8897',2)
 }
}
function voice(o,m,hi,tag){
 let {look=0,down=0,sad=0,smile=0,round=0,shock=0,teeth=0,flat=0,smirk=0}=o
 let a=max(m,shock*.36),w=(11+m*8-round*4)*(1-flat*.22),h=2+a*(8+3*round)
 at(look*6,18+down*4,1,-.15*smirk)
 if(a<.105){
 let curl=7*(1-flat)-sad*13+smile*3
 k('M-'+w+' '+(-curl*.33)+' Q0 '+curl+' '+w+' '+(-curl*.33-3*smirk),hi,3.8)
 }else if(round>.68||(shock>.22&&m<.11)){
 oval(0,1,7+m*3,h,hi);oval(0,0,4+m*2,h*.6,'#103249')
 }else if(sad>.55){
 let l=w*.89
 let d='M-'+l+' 3 Q0 '+(-h*1.76)+' '+l+' 3 Q'+(l*.68)+' '+(h+3)+' 0 '+(h*.82)+' Q-'+(l*.85)+' '+(h+.7)+' -'+l+' 3Z'
 path(d,'#151834',hi,2.9)
 at(0,0);g.clip(new Path2D(d))
 oval(0,h+1,l*.68,h*.55,'#ff7381')
 if(teeth>.32||m>.49)oval(0,-h*.7,l*.96,h*.66,white)
 end()
 }else{
 let d='M-'+w+' -2 Q0 '+(-h*.91)+' '+w+' -2 C'+w+' '+(h*1.6)+' '+(-w)+' '+(h*1.6)+' -'+w+' -2Z'
 path(d,'#13223c',hi,2.9)
 at(0,0);g.clip(new Path2D(d))
 oval(2,h+2,w*.68,h*.55,'#ff7381')
 if(teeth>.32||m>.49)oval(0,-h*.68,w*1.15,h*.66,white)
 end()
 }
 end()
}
// The studio's 13-layer v2 rig. The scene swaps only the mouth and phone grip.
// Reproduce its head pivot and torso spring for accurate lip registration.
const trio=require('../cast/trio/index.cjs')
function lead(t,x,y,s,o){
 const m=o.m||0, angle=o.tilt||0, look=o.look||0
 const speech=t>13.58&&t<16.12
 const bob=sin(4.5*t+3),tilt=C(.5+angle*2.7)*2-1
 const gesture=speech?sin((t-13.77)*12)*.76:.64*sin(8*t)
 const lift=speech?q(t,14.2,14.8):.5+.47*sin(t*7)
 const stress=bell(t,13.96,.14)+bell(t,14.58,.12)+bell(t,15.77,.16)
 const z=.421*(speech?1.005:.98)
 at(x,y+5*bob-2*m,s,angle*.39)
 glow(0,-8,152,'#32ffe4',.16)
 at(0,0,z,0,z*(1+.025*stress));g.translate(-338,-305)
 const opts={size:724,tilt,bob,gesture,lift,look,talk:m,blink:o.closed||0,brow:-(o.brow||0)}
 trio.draw(g,'chatik',{...opts,hide:speech?['thumb','thumb-arm','mouth']:['mouth']})
 at(348,343-7*bob,1,.07854*tilt);g.translate(-348,-343)
 if(o.smile>.97){
  for(const [x,y] of [[275,272],[421,279]]){
   at(x+13*look,y-6*opts.brow)
   oval(0,0,42,55,'#082e4d')
   k('M-29 3Q0 -37 29 3','#89ffff',12);end()
  }
 }
 at(344,310,2.44);voice({...o,smile:.84,look:look*.35,down:.12},m,'#fff6dc',H);end()
 if(o.glint>0&&o.glint<1){
  at(0,0);clip(175,206,327,197,54)
  let d=50+600*o.glint
  poly([[d,183],[d+75,183],[d-28,432],[d-103,432]],'#c5fcff2a')
  end()
 }
 end();end()
 if(speech){
  let dx=-84+9*stress,dy=76+14*sin(t*5)-18*lift
  armSeg([-48,102],[dx-9,dy+43],'#118987',-1)
  backPhone(dx,dy,1.08,-.13-.1*stress,H)
 }
 end()
}
function bot(t,tag,x,y,s,o={}){
 if(tag===H)return lead(t,x,y,s,o)
 const [c,hi,lo,deep]=color[tag]
 let {m=0,look=0,down=0,tilt=0,turn=look*.52,eyeTilt=0,stretch=0,light=.55,lag=0,glint=0,reflect=null}=o
 let body=(o.body??tilt*.23),bob=sin(4.5*t+(tag==P?1:tag==H?3:0))*4-3*m
 at(x,y+bob,s,body)
 tie(t,tag,-body+lag*.14)
 let left=o.left||[-78,117+sin(5*t)*5,'grip',-.25],right=o.right||[79,119+sin(t*5+1)*6,'grip',.28]
 for(let side of [-1,1]){
 let h=side<0?left:right
 if(h[2]!=='hide')armSeg([side*47,90],h.slice(0,2),lo,side,h[4]??1)
 }
 at(8*turn,2*down-3*m,1-stretch*.5,tilt+.014*sin(t*4.6),1+stretch)
 let dx=9*sin(4*t)+22*lag+6*turn
 k('M0 -63 Q-7 -91 '+dx+' -101',ink,6.6)
 k('M-1 -74 Q-4 -91 '+dx+' -101',hi,1.9)
 glow(dx,-102,28,rose,.35+.13*sin(t*7))
 dot(dx,-102,12,grad(-116,-91,'#ffb669','#ff534b','#ab1342'),ink,3.5);dot(dx-3,-106,3.5,cream,null);dot(dx+3,-110,1.4,white,null)
 shell(tag,turn,light)
 at(turn*10,0,1-abs(turn)*.05,eyeTilt,1)
 box(-78,-50,156,98,33,grad(-50,48,'#182439',petrol,'#144458'),ink,4)
 at(0,0);clip(-76,-48,152,94,31)
 glow(0,53,107,c,.14+.2*light,.7)
 if(reflect)reflect()
 glow(-64,-14,44,'#ffa156',.08)
 if(o.flush)for(let h of [-1,1])glow(51*h,19,27,'#ff5667',o.flush,.65)
 eyes(t,tag,o,hi,c);voice(o,m,hi,tag)
 if(o.drop){
 at(57,-3+23*o.drop,1.14*o.drop);path('M0 -12 Q-11 3 0 5 Q11 3 0 -12',sky,white,1.5);end()
 }
 if(glint>0&&glint<1){let u=-138+glint*272;poly([[u-27,-50],[u+18,-50],[u-32,49],[u-77,49]],'#d6ffff2d');poly([[u+25,-50],[u+33,-50],[u-17,49],[u-25,49]],'#ffffff33')}
 k('M-68 5 L-68 -20 Q-66 -39 -46 -40 H-27','#a4f6fb44',4)
 k('M24 39 H48 Q66 39 68 20','#dfffff25',2.8)
 end();end()
 end()
 for(let side of [-1,1]){
 let h=side<0?left:right
 if(h[2]==='hide')continue
 if(h[2]==='phone'){
 hand(h[0],h[1],side*.91,c,'grip',-.3)
 backPhone(h[0]+side*8,h[1]-31,1.04,h[3]||0,tag)
 if(o.badge)o.badge(h[0]+side*8-2,h[1]-15,h[3]||0)
 }else{
 hand(h[0],h[1],side*.91,c,h[2]||'grip',h[3]||0)
 }
 }
 end()
}
module.exports={H,P,L,color,white,sky,pink,clip,txt,rad,pop,bell,q,span,ease,dot,sparks,shadow,room,prepare,finish,heart,plane,bot,backPhone}
