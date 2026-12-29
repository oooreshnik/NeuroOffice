// Motion Studio • A-005. Story clock in seconds, motion loop has no duplicate endpoint.
const {g,at,end,alpha,rect,grad,line,poly,oval,glow,star,path,C,S,E,mix,rnd,TAU,PI,sin,cos,abs,min,max}=require('../stage.cjs')
const {box,p,k,fill,ink,cream,rose,yellow,mint,petrol}=require('./duo-cast.cjs')
const {H,P,L,color,white,sky,pink,clip,txt,rad,pop,bell,q,span,ease,dot,sparks,shadow,room,prepare,finish,heart,plane,bot,backPhone}=require('./watch-art.cjs')
const {dancer,medal}=require('./watch-show.cjs')
const {feed,replay,share,icon}=require('./watch-phone.cjs')
const lips=require('../../media/watch-mouth.json')
const {Path2D}=require('@napi-rs/canvas')
const near=(t,seq,w=.084)=>Math.max(0,...seq.map(a=>bell(t,a,w)))
// Hand-directed phoneme accents above the measured syllable envelope.
const labial={
 plum:[1.19,2.52,6.97,7.88,9.96,10.64,11.86,20.03],
 chatik:[13.77,14.61,15.92,16.58,17.24,18.55],
 lemon:[4.33,4.62,5.13,5.99,6.3]
}
const vowels={
 plum:[.98,2.03,2.34,2.78,3.37,6.73,7.24,7.77,10.14,10.41,10.81,11.53,20.99],
 chatik:[13.85,14.52,15.41,15.65,15.97,17.31,17.75,18.32,18.57],
 lemon:[4.42,5.51,6.07,6.24]
}
function actor(t,tag,x,y,s,o){
 let f=Math.floor(t*30+.00001),m=lips[tag][f]||0
 m*=1-.8*near(t,labial[tag],.023)
 bot(t,tag,x,y,s,{m,round:near(t,vowels[tag],.084),teeth:near(t,[1.06,2.71,3.72,4.64,5.84,7.2,9.47,11.03,12.25,14.1,15.32,16.34,17.01,18.03,20.55,21.43]),...o})
}
function flashLines(x,y,a,s,col=white){
 if(s<.01)return
 at(x,y,s,a)
 for(let i=0;i<3;i++){at(0,0,1,(i-1)*.52);path('M0 -7 L-4 -46 7 -47 3 -8 Z',col,ink,2.7);end()}
 end()
}
function shadowFloor(t){
 shadow(272,693,202,.51)
 shadow(85,680,91,.38);shadow(437,694,83,.4)
}
function faceOff(t){
 // Two sharp beats. He looks away from the screen, then looks back.
 let a=q(t,1.86,2.16),b=q(t,2.39,2.7),d=q(t,3.38,3.75),h=bell(t,3.66,.135),ex=bell(t,1.94,.09)
 room(t,18-28*a,20+6*b,1.42,true)
 shadow(258,751,160,.52)
 let tilt=.09-.27*a+.26*b-.19*d
 let x=258-25*a+30*b
 const groove=span(t,1.72,1.94,3.8,4.12)*sin(t*TAU*2)
 actor(t,P,x,418+48*ex-32*a+45*b-17*h,1.82+.14*d,{
  look:.72-1.6*a+1.49*b,down:.96-.93*a+.84*b-.42*d,tilt,
  brow:.77+.38*b,asym:1.04-.83*a+.62*b,squint:.64-.52*a+.31*b,head:1,
  stretch:.109*ex-.055*h,lag:-.69*ex+.83*h,glint:q(t,1.65,2.43),
  closed:near(t,[1.87,3.27],.063),sad:1,
  right:[74-9*a,122-16*b-13*h+7*groove,'phone',.16-.24*b+.07*groove],
  left:[-73-15*a,122-65*a+20*b-28*d,'palm',-.22-.69*a+.44*b]})
 flashLines(78,251,-.55,ex+.71*h,yellow)
 glow(410,592,184,'#b9ffc4',.16+.11*sin(t*12))
}
function counter(t){
 let rise=ease(t,4.13,4.48),j=bell(t,4.53,.1),em=q(t,4.83,5.26),r=q(t,5.67,6.19)
 room(t,-32+12*r,8,1.236)
 shadowFloor(t)
 actor(t,P,107,533-29*em+4*sin(8*t),1.04,{look:.82,down:.85-em,tilt:-.12+.33*em,brow:.8-.3*em,asym:.8,closed:near(t,[4.96,6.28],.059),right:[54,120,'phone',-.19],flat:1,shock:em*.48})
 actor(t,L,605-250*rise-8*j,446-20*em+18*r,1.33+.045*r,{brow:-.33+.81*r,squint:.5-.35*r,look:-.87+.34*em,tilt:-.1+.19*r,lag:-.53+.89*rise,
   left:[-83-19*em,94-107*em+39*r,'point',-.4-.4*r],
   right:[78,105-22*em,'grip',.32],closed:near(t,[4.57],.075),smirk:.74,glint:q(t,4.92,5.9)})
 let s=pop((t-4.89)/.55)
 if(s>0){
 at(204,258,s,-.083+.045*r)
 box(-129,-45,266,96,44,ink,ink,4)
 box(-132,-49,264,92,42,cream,ink,4)
 path('M-110 -4 Q-83 -36 -55 -4 Q-83 23 -110 -4Z',white,ink,3)
 dot(-82,-4,12,petrol);dot(-79,-7,4,white,null)
 txt('18 млн',29,12,43,ink,900,165)
 end();sparks(93,243,(t-4.94)/.57,cream,.55,6)
 }
}
function verdict(t){
 let a=span(t,6.57,6.8,7.08,7.61),b=q(t,7.59,8.16),fl=bell(t,7.87,.11)
 room(t,6,56,1.46,true)
 const follow=span(t,7.44,7.58,8,8.21),sync=sin(t*TAU*2-.5)*follow
 actor(t,L,515,563,1.12,{look:-1,asym:.77,smirk:.94,closed:near(t,[7.54])})
 actor(t,P,214+22*b,415+10*a+41*b+8*sync,1.73+.16*b,{look:.81-.62*a+.27*b,down:-.82*a+1.04*b,tilt:.08+.13*a-.22*b-.047*sync,brow:.85-.68*b,asym:.43,
  left:[-69-12*follow,118-82*a-42*follow+12*sync,follow>.66?'point':'palm',-.39-1.12*a-.23*sync],right:[83-23*b,122-17*b,'phone',-.13+.19*b],
  closed:near(t,[7.35],.08),squint:.68-.52*b,sad:1-b,flat:.3,lag:fl*.74+b*.72*sin(4*PI*t),stretch:-.065*fl})
 glow(330,552,165,'#80f5fe',.28*b)
}
function gossip(t){
 let race=ease(t,9.12,9.6),bend=span(t,9.92,10.52,11.44,11.92),swing=q(t,11.36,11.82),poke=bell(t,11.81,.1)
 room(t,67-36*race,-29,1.34)
 shadowFloor(t)
 actor(t,H,89+13*race-7*bend,554-17*race,.78,{look:.85,down:.37-.97*race,tilt:.18-.34*race,brow:-.45,closed:near(t,[9.58,11.62],.067),right:[73,113-60*race,'grip',-.23],smile:.3})
 // Tilt into the listener. Kodich is already enjoying himself.
 actor(t,P,361-30*bend-43*swing,401+40*bend+19*poke,1.37+.17*swing,{look:-1+1.64*swing,down:.5+.45*swing,brow:-.74+.42*bend,
  tilt:-.21+.18*race-.12*bend+.17*swing,smirk:.8,smile:.53,closed:near(t,[10.22,11.44],.052),
  glint:q(t,10.08,10.84),squint:.39*bend,lag:-.67*poke,
  left:[-77+34*swing+11*poke,79+47*swing,'point',-.51+1.59*swing,.96],
  right:[55-40*swing,126+6*bend,'phone',.12-.29*swing]})
 if(t>11.78){at(0,0);alpha(q(t,11.78,12.02));glow(246,561,285,'#dcfff4',.82);end()}
}
function congratulate(t){
 let app=ease(t,13.69,14.13),bob=bell(t,14.34,.16),a=q(t,14.4,14.84),b=q(t,15.36,15.76),z=bell(t,15.73,.125)
 room(t,-39,65,1.53,true)
 actor(t,H,238+10*app,517-115*app-29*bob,1.64+.055*b,{
  look:-.67+.88*app-.75*a,down:.83-.94*app-.18*a,tilt:-.12+.19*a-.17*b,brow:-.81,smile:.8+.22*bob,
  right:[78+13*app,107-131*app+64*a-81*b,b>.5?'point':'palm',.3+.23*a-.34*b],
  left:[-77,124-21*app+12*a,'phone',-.17],
  stretch:.11*bob-.06*z,lag:.94*bob-.5*z,closed:near(t,[14.32,15.14],.08),glint:q(t,13.79,14.48)})
 if(t<13.97){
  let j=q(t,13.68,13.95);plane(280+870*j,446-156*j,22*(1-.83*j),white,-.32)
 }
 sparks(441,256,(t-14.28)/.46,yellow,.66,9)
}
function confetti(t){
 if(t<=0||t>3.1)return
 at(0,0);alpha(1-q(t,2.2,3))
 for(let i=0;i<53;i++){
 let h=rnd(i+23),a=(rnd(i)*2-1)*1.31
 let x=270+(75+385*h)*sin(a)*t,y=497-(378+258*h)*cos(a)*t+278*t*t
 if(y<410&&x>135&&x<407||Math.hypot(x-270,y-580)<100)continue
 at(x,y,1,t*6+i,cos(i+t*8)*.8)
 box(-4,-9,8,18,1,[cream,pink,mint,yellow,'#978cff'][i%5],null)
 end()}
 end()
}
function award(t){
 let b=q(t,16.2,16.55),j=bell(t,16.47,.109),sm=q(t,17.02,17.76),gig=span(t,17.04,17.35,18.65,18.94)
 room(t,0,13,1.13)
 shadowFloor(t)
 actor(t,P,270,407-52*b-34*j+9*sm,1.37+.14*b,{
  look:.8-1.52*b+.78*sm,down:.82*b,tilt:-.12+.19*b-.07*sm,brow:.5-1.33*b,shock:b,stretch:.09*j,lag:j,sad:1,
  closed:near(t,[16.39,17.85],.053),flush:.2+.5*sm,
  left:[-79-16*j,109-20*b,'grip',-.41],right:[74+12*b,122-11*b,'phone',.23+.36*b]})
 actor(t,H,419,537-25*b,.75,{look:-.9,down:-.28,brow:-.52,tilt:-.18,smile:.72,left:[-80,95,'palm',-.63],right:[73,108-36*b,'grip',-.36],closed:near(t,[17.6],.09)})
 actor(t,L,96,558-27*sm-9*gig*sin(26*t),.81,{look:1,down:-.47,brow:.31,tilt:.16+.03*sin(31*t)*gig,smile:.44+.55*sm,closed:near(t,[16.6],.09),right:[68-44*sm,100-65*sm,'grip',-.45]})
 let r=pop((t-16.24)/.54)
 if(r>0){
  let y=603-132*j-19*b
  glow(269,y,233,'#ffd262',.57)
  medal(270,y,r*1.04,.23*sin((t-16.28)*9)*Math.exp(-1.6*(t-16.28)),t)
  sparks(270,y,(t-16.35)/.48,yellow,1.4,14)
 }
 confetti(t-16.37)
}
function busted(t){
 let v=q(t,19.1,19.63),a=q(t,19.66,20.24),b=span(t,20.26,20.51,21.43,21.84),trail=q(t,21.49,21.98)
 room(t,6,-11,1.67,true)
 let s=2.09+.18*v-.08*trail
 let m=1-q(t,19.28,19.74)
 actor(t,P,270,420+18*v-12*b,s,{look:.03-.91*v+1.81*a-.32*trail,down:.84-.9*v+.88*trail,tilt:.023+.05*v-.13*a+.2*trail,
  right:[67,124-10*trail,'phone',-.13],left:[-82,99+10*a,'grip',-.25],
  badge:(x,y,r)=>{if(t>20.12){let v=pop((t-20.12)/.43);medal(x,y,.173*v,r-.1,t)}},brow:-.67+1.43*a-.23*b,asym:.43+.62*b,squint:.12+.5*b,shock:m*.89,closed:near(t,[19.39,21.58],.065),sad:1,
  drop:q(t,19.03,19.36)*(1-trail),flush:.81,lag:-.5*trail,glint:q(t,20.86,21.49),
  reflect:()=>{if(m>0){at(-4,1,-.31,0,.31);alpha(.77*m);dancer(t,.5,true);end()}}
 })
 glow(408,647,203,'#c7ffce',.21+.18*trail)
}
function scene(t){
 if(t<1.7||t>=22){room(t>=22?t-24:t,0,0,1.3,true);feed(t)}
 else if(t<4.13333)faceOff(t)
 else if(t<6.53333)counter(t)
 else if(t<8.06666)verdict(t)
 else if(t<9.13333){room(t,0,0,1.3,true);replay(t)}
 else if(t<11.93333)gossip(t)
 else if(t<13.7){room(t,0,0,1.3,true);share(t)}
 else if(t<16.1)congratulate(t)
 else if(t<18.86666)award(t)
 else busted(t)
}
function frame(f,[zoom,x,y,a],project){
 let t=f/30
 at(270,480,zoom,a);g.translate(-x,-y);scene(t);end()
 finish()
 if(project.captions){
 let cue=project.captions.find(s=>t>=s[0]&&t<s[1])
 if(cue){
  let label=cue[2].split('|'),anchor=cue[3]||769
  at(270,anchor-3*bell(t,cue[0]+.095,.055))
  let size=label.length===2?28:30
  g.font='900 '+size+'px "Segoe UI", "Arial",sans-serif'
  let w=Math.min(442,Math.max(...label.map(s=>g.measureText(s).width))+40)
  let h=label.length*34+22
  box(-w/2,-h/2+3,w,h,19,'#11091c96',null)
  box(-w/2,-h/2,w,h,19,'#1c1028f8','#fff5dc',1.7)
  label.forEach((s,i)=>txt(s,0,9+(i-(label.length-1)/2)*33,size,i===1||cue[0]===11.32||cue[0]===13.77?'#ffe15a':white,900,w-27))
  end()
 }
 }
}
module.exports={frame,prepare}

