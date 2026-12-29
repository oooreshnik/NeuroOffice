// The show inside the show. Stage, dancer, kicks and light rig share one 120 BPM clock.
const {g,at,end,alpha,rect,grad,line,poly,oval,star,glow,path,C,S,rnd,TAU,PI,sin,cos,abs,min,max}=require('../stage.cjs')
const {box,p,k,fill,hand,ink,cream,rose,yellow,mint,petrol}=require('./duo-cast.cjs')
const {white,sky,pink,clip,txt,rad,pop,bell,q,span,ease,dot,sparks,shadow,heart,plane,P,L,H,color}=require('./watch-art.cjs')
function ring(x,y,r,width,c){oval(x,y,r,r,null,c,width)}
function canopy(t){
 rect(-185,-346,370,700,grad(-330,340,'#301279','#9225b0','#ff5e92','#f03c62','#270d5b'))
 glow(0,-29,221,'#ffa33e',.87)
 for(let s of [-1,1]){
 at(146*s,-309,1,.41*s+.39*sin(t*TAU/2+s*2))
 poly([[-8,10],[8,10],[154,663],[-154,663]],s===1?'#6afff642':'#fff8854c')
 box(-16,-9,32,28,8,petrol);oval(0,16,15,7,white);glow(0,15,52,sky);end()
 }
 at(-12,-34,1,t*PI/6)
 for(let i=0;i<16;i++){at(0,0,1,i*PI/8);poly([[-5,-38],[5,-38],[36,-466],[-36,-466]],i%2?'#ff8aaa49':'#ffeba427');end()}
 end()
 for(let n of [154,145])ring(-12,-24,n,n===154?11:3,n===154?'#862276':'#fff9a3')
 for(let j=0;j<40;j++){let a=TAU*j/40,b=sin(2*TAU*t+j*PI/2);dot(-12+154*cos(a),-24+154*sin(a),3.7,b>0?white:'#ffb13b',null)}
 rect(-185,151,370,211,grad(151,350,'#4e1f70','#be47a9','#511863'))
 for(let i=-6;i<=6;i++)line([[i*36,152],[i*130,365]],'#ff88ec',1.8)
 for(let i=0;i<5;i++){let y=156+11*i*i;line([[-185,y],[185,y]],'#ffa7ef',1.8)}
 oval(-12,196,160,40,'#ffb040',ink,4)
 oval(-12,187,160,40,grad(145,224,'#ff3672','#ff7e93'),white,3)
 oval(-12,187,143,32,null,'#fff37c',2)
 for(let i=0;i<34;i++){
 let u=t*TAU/2+i*4.77
 let x=342*rnd(i)-171,y=-270+rnd(i+92)*420
 star(x+4*cos(u),y+9*sin(u),1+5*(.5+.5*sin(u)),i%2?white:sky,u)
 }
}
// The crowd, marquee, and floor lights follow the same 120 BPM phase as the singer.
function audience(t){
 for(const s of [-1,1]){
  at(0,0,s,0,1)
  for(let i=0;i<4;i++){
   let x=101+23*i, z=sin(t*TAU+i*3+s)
   let h=212-18*i+7*z
   oval(x,h+16,31,31,'#461963',ink,3)
   line([[x,h+7],[x+10*z,h-32]],ink,8)
   at(x+10*z,h-33,.68,.38*z)
   glow(0,-18,36,i%2?mint:pink,.95)
   box(-4,-38,9,38,5,i%2?mint:pink,white,1.8)
   box(-5,-2,10,14,4,'#60258a',ink,2)
   end()
  }
  end()
 }
}
function boot(x,y,side,theta){
 at(x,y,side,theta,1)
 p('M-13 -30 L13 -30 L10 -15 C15 -16 29 -15 34 -5 Q40 7 28 8 H-12 Q-20 1 -13 -14Z',grad(-27,7,'#ff7146','#e72049','#ae1242'),3.5)
 box(-16,-36,31,11,5,white,ink,3)
 box(-16,1,51,9,4,white,ink,3)
 line([[11,-13],[9,-7]],white,3);line([[18,-12],[16,-6]],white,3)
 k('M24 -10 L28 -8','#ffed99',3);end()
}
function leg(hip,foot,s,bend,kick){
 let [x,y]=hip,[X,Y]=foot,lx=X-s*3,ly=Y-23
 let knee=[x+(lx-x)*.44+s*(9+19*bend),y+(ly-y)*.47-5*bend]
 let pts=[hip,knee,[lx,ly]]
 line(pts,ink,23);line(pts,'#ffb97d',16)
 line([knee,[lx,ly]],ink,19);line([knee,[lx,ly]],white,12)
 for(let f of [.18,.31]){let dx=knee[0]*(1-f)+f*lx,dy=knee[1]*(1-f)+f*ly;line([[dx-4,dy],[dx+4,dy]],rose,3.8)}
 boot(X,Y,s,kick)
}
function mic(x,y,ang){
 at(x,y,1,ang)
 p('M-7 0 H7 L5 49 H-5Z','#303055',2.6)
 box(-7,12,14,7,2,yellow,ink,1.5)
 dot(0,-4,14,'#8893ae',ink,3)
 for(let i of [-8,-3,2,7])k('M-10 '+i+' Q0 '+(i+5)+' 10 '+i,'#242f4a',1.4)
 k('M-9 -11 L-5 -14',white,2.7);end()
}
function dancer(t,v=0,tiny=false){
 let w=t*TAU, beat=(1-cos(w*2))*.5, l=sin(w), rock=sin(w*2-.5)
 let a=max(0,l)**2,b=max(0,-l)**2
 // Alternate planted heel and kick. Keep the glasses half a beat behind.
 const encore=span(t,8.35,8.52,8.82,9.12),high=span(t,-.4,-.14,.42,.67)
 let x=13*l,y=-20+10*beat+3*rock-13*encore,ang=-.17*l+.05*rock+.17*encore
 if(!tiny){
 oval(0,190,92-13*beat,14,'#77174e77')
 for(let s of [-1,1]){
 let lift=s===1?a:b
 let xx=s*32+s*(61+14*encore)*lift,yy=183-(67+27*encore)*lift
 leg([x+22*s-ang*50,y+78],[xx,yy],s,beat,-s*lift*1.03)
 }}
 at(x,y,1+beat*.035,ang,1-.045*beat)
 if(!tiny){
 let u=sin(w+1.1),yhand=-40-48*u
 let aa=[[-41,10],[-78,16],[-95,yhand]]
 line(aa,ink,16);line(aa,'#83de33',9)
 hand(-95,yhand,.82,white,encore>.42?'palm':'point',-.47-.2*u)
 }
 // Bright pickle skin, stipples, stem and leaf.
 let contour='M-47 64 C-65 19 -29 -16 -54 -66 C-74 -106 -37 -141 3 -125 C53 -105 71 -36 53 24 C46 52 64 83 19 96 Q-28 107 -47 64Z'
 p(contour,grad(-123,102,'#adff31','#75d724','#39b345','#00895a'),5)
 at(0,0);g.clip(new (require('@napi-rs/canvas').Path2D)(contour))
 fill('M-10 -133 Q61 -74 32 23 Q25 100 -29 81 L-8 113 H87 V-150Z','#03754992')
 k('M-42 -84 Q-39 -111 -16 -111 M-27 -12 Q-43 30 -28 50','#deff6c',6)
 for(let i=0;i<48;i++){
 let xx=-50+rnd(i)*104, yy=-111+rnd(i+100)*202
 if(Math.abs(xx)<34&&yy<40&&yy>-80)continue
 oval(xx,yy,2+1.75*rnd(i+3),4.4,'#247b38b8')
 oval(xx-1,yy-2,1.7,1.9,'#defc60')
 }
 end()
 k('M-17 -126 Q-17 -141 -7 -145',ink,11);k('M-17 -126 Q-17 -141 -7 -145','#7ccb36',5)
 at(-13,-132,1,.15*rock)
 p('M0 0 Q7 -29 40 -17 Q27 9 0 0Z','#81e854',3.6)
 k('M2 -1 L23 -11','#17893c',2.6);end()
 // Signature shades
 at(-1,-53+3*rock+6*encore,1.005,-.08+.055*sin(w-.4))
 for(let s of [-1,1]){
 at(s*25,0,s,0,1)
 p('M-21 -10 Q-7 -15 26 -13 Q24 17 2 17 Q-17 18 -21 -10Z','#202144',4)
 fill('M-17 -8 L-5 -10 14 9 Q10 15 1 13Z','#4274a5')
 line([[-7,-9],[10,9]],sky,3.2)
 k('M-16 -5 Q-14 16 6 13','#5f4bc3',1.8)
 let gl=sin(2*w+.75)
 if(gl>.3)star(8+8*gl,-6,5*gl,white,.4)
 k('M-19 -10 Q4 -15 26 -12','#ffce39',3);end()}
 line([[-6,-4],[6,-4]],ink,5)
 star(-39,-11,6+3*rock,cream);end()
 // Lip motion is also driven from the chant stem.
 let op=max(.12,v,.36+.28*rock)
 at(1,-15,1-.27*op,.05,1)
 p('M-27 -9 Q0 -3 27 -9 Q25 '+(14+32*op)+' 0 '+(12+16*op)+' Q-23 '+(14+14*op)+' -27 -9Z','#801b42',3.7)
 fill('M-23 -7 Q0 -3 23 -7 Q21 6 1 5 Q-17 6 -23 -7',white)
 oval(0,9+12*op,10,3+3*op,'#f77a83');end()
 for(let s of [-1,1]){at(0,36,s,.03,1);p('M0 0 Q38 -31 30 1 Q36 30 0 0Z','#ff454c',3);k('M7 1 L17 2','#a52a4e',3);end()}
 dot(0,36,8,rose,ink,3)
 k('M-26 30L-25 39 M6 35L18 29','#ffd299',2.4)
 for(let row=0;row<2;row++)dot(0,56+15*row,3.1,cream,ink,1.7)
 for(let h of [-1,1]){at(h*37,-25,1,.29*h);oval(0,0,8,3.9,'#fe8468b8');end()}
 if(!tiny){
 let r=.53+.18*rock
 let tx=30+12*l,ty=-3-7*rock
 let h=[tx+Math.sin(r)*34,ty+Math.cos(r)*34]
 let pts=[[39,25],[74,47],h]
 line(pts,ink,16);line(pts,'#79da42',9)
 mic(tx,ty,-r);hand(...h,.76,white,'grip',-r)
 }
 end()
}
function show(t,m){
 canopy(t)
 audience(t)
 let encore=t>=8.07&&t<9.15
 let u=t>22?t-24:t
 const intro=span(u,-.41,-.09,.23,.69),ch=encore?span(t,8.33,8.5,8.81,9.15):0
 let push=1.04+.255*intro+.13*ch
 at(-10,-6-12*intro-9*ch,push,0,1.04+.075*intro+.055*ch);dancer(t,m);end()
 if((u>=-.145&&u<.79)||encore){
  let dt=encore?t-8.45:u
  const phrase=dt<.28?'ХРУМ!':'ПА!'
  const z=pop((dt-(dt<.28?-.12:dt<.49?.258:.48))/.24)*(1-q(dt,.66,.79))
  if(z>.01){
   at(dt<.28?0:dt<.49?-27:28,-225,z,(dt<.49?-.11:.1)+.03*sin(dt*12));g.font='900 35px "Segoe UI Black", "Segoe UI", Arial';g.textAlign='center'
   g.lineWidth=11;g.strokeStyle=ink;g.strokeText(phrase,0,4)
   g.fillStyle=yellow;g.fillText(phrase,0,4);end()
  }
 }
}
function medal(x,y,s,a,t){
 at(x,y,s,a)
 for(let h of [-1,1]){
 at(0,0,h,0,1)
 p('M0 32 L51 138 77 103 110 107 64 10Z','#cc2456',4)
 line([[60,38],[91,99]],'#ff97a8',4);end()}
 for(let i=0;i<16;i++){at(0,0,1,i*PI/8);box(-16,-94,32,47,10,'#ed8728',ink,3);end()}
 dot(0,0,87,grad(-70,80,'#fff897','#ffda2e','#f08129'),ink,4)
 dot(0,0,74,'#b65119','#fff9bd',4)
 dot(0,2,66,grad(-55,79,'#ffbd23','#ffe577','#ee7b17'),ink,2.4)
 for(let i=0;i<20;i++)dot(80*cos(i*PI/10),80*sin(i*PI/10),2,cream,null)
 txt('ТОП',0,-15,26,'#842d23');txt('1%',0,31,54,ink)
 star(-59,-60,12+4*cos(t*9),white,t);star(72,31,8+4*sin(t*8),white,t)
 end()
}
module.exports={show,dancer,medal}
