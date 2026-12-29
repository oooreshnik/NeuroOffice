const {g,at,end,alpha,rect,grad,line,poly,oval,star,glow,path,C,S,rnd,TAU,PI,sin,cos,abs,min,max}=require('../stage.cjs')
const {box,p,k,fill,hand,ink,cream,rose,yellow,mint,petrol}=require('./duo-cast.cjs')
const {white,sky,pink,clip,txt,rad,pop,bell,q,span,ease,dot,sparks,shadow,heart,plane,P,L,H,color}=require('./watch-art.cjs')
const {show,dancer,medal}=require('./watch-show.cjs')
const lips=require('../../media/watch-mouth.json')
function icon(tag,x,y,s){
 let [c,hi,lo]=color[tag]
 at(x,y,s);box(-29,-8,58,16,6,lo,ink,2)
 dot(0,-24,3.8,rose,ink,2)
 k('M0 -23 L0 -14',ink,2)
 p('M-24 -6 Q-24 -18 -14 -18 H13 Q24 -18 24 -7 V8 Q24 18 13 18 H0 L-12 24 -12 18 Q-24 18 -24 7Z',c,2)
 box(-19,-11,38,22,7,petrol,ink,1.3)
 oval(-8,0,2.4,4.2,hi);oval(8,0,2.4,4.2,hi);k('M-3 5 Q0 8 3 5',hi,1.4);end()
}
function ui(t,open=0){
 show(t,lips.star[Math.floor(30*((t+24)%24))]||0)
 rect(-171,-320,342,125,grad(-320,-196,'#150c47b0','#18093600'))
 rect(-171,153,342,179,grad(153,330,'#20093200','#1d0d39','#0c1130'))
 // Fictional vertical network.
 box(-151,-283,73,28,12,'#170d44ae','#fcf8ff80',1.2)
 star(-136,-269,6,mint,.12);txt('ИИ',-106,-263,17,mint)
 for(let i=0;i<3;i++)dot(104+11*i,-269,2.8,cream,null)
 let v=t>20?t-24:t
 const again=t>=8.07&&t<9.15
 if(again||v<1.78){
  const u=again?q(t,8.32,8.55):1
  at(-18,217+8*(1-u),.92,-.023)
  alpha(u)
  box(-74,-15,148,31,15,'#201535ed','#fff0b0',1.8)
  k('M-54 -1A7 7 0 1 1 -47 7',yellow,2)
  poly([[-58,-4],[-54,3],[-50,-4]],yellow)
  txt(again?'9-й ПОВТОР':'НА ПОВТОРЕ',11,6,15.7,yellow)
  end()
 }
 dot(131,3,23,'#240c5966',null);heart(131,4,.83,white)
 dot(131,62,23,'#240c5966',null)
 box(117,51,28,21,9,white,null)
 poly([[120,64],[120,78],[130,69]],white)
 for(let i=-1;i<=1;i++)dot(131+i*6,62,1.8,ink,null)
 dot(131,121,23,'#240c5966',null);plane(131,120,.57)
 dot(-122,255,21,mint,white,2)
 at(-122,256,.146);dancer(.25,0,true);end()
 txt('@hrum.pa.pa',-14,262,22,cream,800,159)
 at(-66,294);alpha(.94)
 path('M-73 -7 Q-61 -19 -49 -7 Q-61 6 -73 -7Z',null,white,2)
 dot(-61,-7,3.5,white,null)
 txt('18 млн',2,0,21,cream)
 end()
 if(open){
  at(0,249-150*open);alpha(open)
  box(-136,-40,272,81,39,'#171138e8',white,2)
  k('M-104 1 A15 15 0 1 1 -93 15',cream,3.5)
  poly([[-112,-6],[-103,5],[-95,-7]],cream)
  txt('Ещё раз',22,10,30,white)
  end()
 }
}
function phoneBody(x,y,s,a,t,screen,grip=true){
 at(x,y,s,a)
 box(-191,-333,383,701,56,'#302848',ink,6)
 box(-196,-207,9,54,4,'#aaa4eb',ink,3);box(-196,-138,9,54,4,'#aaa4eb',ink,3)
 box(184,-181,13,99,4,'#aaa4eb',ink,3)
 box(-190,-349,379,707,54,grad(-350,360,'#a193ef','#615381','#342f54'),ink,5)
 box(-183,-343,365,693,51,'#17132e',ink,3)
 g.save();clip(-170,-329,340,662,40)
 screen()
 poly([[-175,-302],[-165,-352],[-97,-352],[-181,-173]],'#ffffff1c')
 k('M-163 -130 V-277 Q-163 -317 -133 -320','#ffffff3d',3)
 box(-44,-317,88,22,11,'#101026',null);dot(27,-306,5,'#31335c','#55538c',1)
 box(-51,314,102,5,3,'#fff9eecc',null)
 g.restore()
 k('M-176 -279 Q-177 -335 -121 -336 H-64 M120 341 Q166 339 172 295','#e3d6fd94',2.4)
 if(grip){
 for(let j=0;j<3;j++){
  at(-197,63+j*60,1,-.28+j*.06)
  box(-48,-24,84,54,26,grad(-24,30,'#d7adff','#a37df6','#7750b0'),ink,5)
  k('M-8 -15 Q19 -22 25 -4','#f8caff',4)
  end()
 }
 }
 end()
}
function thumb(x,y,rot,s=1){
 at(x,y,s,rot)
 p('M8 53 Q-45 3 -32 -23 Q-21 -48 7 -39 C55 -18 85 34 114 66 Q169 137 182 217 L313 510 147 510 Q111 268 46 200 Q28 159 8 53Z',grad(-32,176,'#dab8ff','#aa7ffd','#7753c1'),5)
 k('M-25 -5 Q-31 -26 -7 -31 Q3 -32 17 -18','#f5cdff',5)
 k('M10 40 Q36 50 49 32', '#7145ac',3)
 end()
}
function recommend(t){
 let slide=q(t,23.05,23.63)
 if(slide<1){
  at(0,-663*slide)
  rect(-177,-337,354,684,grad(-337,347,'#29214d','#132846'))
  glow(0,-99,193,'#ffc237',.4)
  medal(0,-120,.9,-.08,t)
  txt('СУПЕРФАН',0,40,37,yellow)
  txt('9 повторов    3 отправки',0,76,21,white,800,285)
  let s=pop((t-21.97)/.42)
  if(s>0){
   at(0,189,s)
   box(-154,-74,308,148,24,white,ink,4)
   txt('Вам может',0,-32,25,petrol)
   txt('понравиться',0,-3,25,petrol)
   box(-126,9,252,47,19,'#412277',null)
   txt('@hrum.pa.pa',0,41,23,white);end()
  }end()
 }
 if(slide>0){at(0,662*(1-slide));ui(t);end()}
}
function feed(t){
 let u=t>21?t-24:t
 let sw=span(t,22.72,23.03,23.27,23.67),zoom=q(u,.33,1.73)
 const punch=span(u,-.41,-.09,.12,.65)
 let x=265+5*sin(PI*u)+sw*9,y=469+8*cos(PI*u)-22*zoom
 phoneBody(x,y+15*punch,1.14+.09*zoom+.18*punch,-.048+.025*sin(PI*u)+.045*sw,t,()=>t>21&&t<23.63?recommend(t):ui(u))
 thumb(454-86*sw,708+6*sin(PI*u)-208*sw,-.23+.14*sw,1.35)
}
function replay(t){
 let a=q(t,8.29,8.51),tap=span(t,8.08,8.31,8.34,8.51),flash=bell(t,8.32,.08)
 phoneBody(270,447+50*a,1.19+.23*a,.044-.09*a,t,()=>{ui(t,1-a);sparks(38,106,(t-8.28)/.32)})
 if(t>8.32&&t<8.61){at(315,575);let r=q(t,8.32,8.61);alpha(1-r);oval(0,0,85*r,85*r,null,mint,5);end()}
 thumb(461-147*tap,685-111*tap,-.04,1.25-.15*flash)
}
function share(t){
 let up=ease(t,11.86,12.25),taps=[12.45,12.90,13.32]
 let tapsize=taps.reduce((s,j)=>s+bell(t,j,.067),0)
 phoneBody(263,459,1.12,-.02-.015*tapsize,t,()=>{
 ui(t)
 at(0,340-up*396)
 box(-173,-25,346,460,29,'#181832',ink,3)
 box(-37,-11,74,4,2,'#b3aacc',null)
 txt('Отправить',0,34,25,white)
 for(let j=0;j<3;j++){
 let a=taps[j],z=pop((t-a)/.33),v=t>=a
 at(0,91+j*83)
 box(-158,-33,316,68,24,v?'#284750':'#373151',null)
 if(j!==2)icon([H,L][j],-118,1,1.09)
 else{icon(H,-129,0,.7);icon(P,-114,7,.68);icon(L,-104,-5,.64)}
 txt(['Чатик','Риска','Общий чат'][j],-12,7,j===2?21:23,white,800,139)
 dot(114,0,24,v?mint:purple,null)
 if(v){
  at(114,0,z);line([[-10,-1],[-3,8],[12,-9]],ink,5);end()
  sparks(114,0,(t-a)/.3,white,.49,9)
 }else plane(113,0,.54)
 end()
 }
 end()
 })
 let step=q(t,12.5,12.82)+q(t,12.95,13.23)
 thumb(412-22*tapsize+119*(1-q(t,11.94,12.42)),504+step*93,-.33,1.2-.17*tapsize)
 for(let j=0;j<3;j++){
 let x=(t-taps[j])/.42
 if(x<=0||x>1.45)continue
 if(j<2){
  at(0,0);alpha(1-q(x,.65,1))
  plane(388+67*x,494+93*j-288*x,1+.3*x,white,-.33);end()
 }else{
  let u=q(x,0,1.12)
  plane(388-100*u,684-214*u,.6+24*u*u,white,-.1-u*.2)
 }
 }
}
const purple='#ac85ff'
module.exports={icon,feed,phoneBody,replay,share,thumb}
