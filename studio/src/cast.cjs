const {leg,joint,ribbon}=require('./rig.cjs')
const {cv,g,pen,start,at,end,alpha,rect,grad,path,line,poly,oval,glow,star,gem,world,C,S,E,mix,fxBurst,ink,gold,sun,ice,red,rnd,TAU,PI,sin,cos,abs,pow,exp,max,min,sqrt,W,H}=require('./stage.cjs')
const {crown}=require('./forma.cjs')
function blade(angle,q,t){
 at(0,0,1,angle)
 glow(151,0,124,'#04eeff',.27+q*.5,.53)
 path('M-29 -6 H41 V6 H-29Z','#86452a',ink,5);gem(-29,0,8,gold)
 path('M28 -13 L55 -22 180 -13 225 0 180 13 55 22 28 13Z','#1fc8f5',ink,6)
 path('M34 0 L54 -18 181 -10 221 0Z','#f0ffff',null)
 path('M42 0 L60 11 180 6 214 0Z','#3969b9',null)
 path('M30 -13 L22 -40 47 -28 40 -10 48 0 40 10 47 28 22 40 30 13 17 0Z',gold,ink,4)
 gem(34,0,10,'#ed3c26')
 for(let j=0;j<3;j++)poly([[63+j*22,0],[71+j*22,-6],[79+j*22,0],[71+j*22,6]],ice,'#23709d',1.5)
 if(q>0){glow(150,0,133,'#a2ffff',q*.8,.52);star(204,0,q*17,'white',t*3)}
 end()
}
function hero(t,walk,wind,hit,recover,jump,loot,charge){
 let phase=t*14,lean=wind*-.29+.51*hit+.12*walk-.18*jump
 let bob=-abs(sin(phase))*14*walk+sin(t*5)*3+wind*17+hit*19+charge*15
 let face= S((t-9.5)/.83),happy=S((t-10.08)/.25),cover=S((t-13.48)/.25)
 for(let m of [-1,1]){
 let {hip,knee,foot,angle}=leg(m,t,walk,bob,wind,hit,jump,charge)
 pen.line([hip,knee,foot],'#353450',20);oval(...knee,12,11,'#677999',ink,3)
 at(...foot,1,angle)
 path('M-14 -20 H13 L12 -8 Q32 -8 29 10 H-15Z','#463049',ink,5)
 line([[-10,-15],[11,-15]],'#e4953f',5);line([[-11,5],[24,5]],'#95717a',3);end()}
 at(0,-71+bob,1,lean)
 let tail=ribbon(t,walk,wind,jump)
 pen.line(tail,'#b81e39',31);line(tail.map(([x,y])=>[x,y-9]),'#fc543e',7)
 const [rx,ry]=tail.at(-1);path(`M${rx} ${ry-16} l-37 -11 17 20 -23 15 45 7`,'#d3233e',ink,4)
 path('M-34 -80 Q-50 -26 -70 27 L-21 7 0 18 42 3 35 -77Z','#871d3c',ink,5)
 path('M-41 -84 L40 -83 33 -5 0 8 -38 -3Z','#283055',ink,5)
 path('M-33 -68 L-7 -74 40 -67 34 -35 5 -19 -30 -35Z','#55658c',ink,4)
 path('M-20 -55 L8 -43 35 -56 31 -48 8 -35Z','#abcbd9',null)
 path('M-41 -24 Q0 -13 36 -22 L36 -4 Q0 5 -42 -7Z','#854134',ink,4);gem(7,-12,10,gold)
 let handX=-56-32*hit+15*wind,handY=-18-22*walk*cos(phase)-41*jump-30*happy
 if(t<14.02){pen.line([[-32,-61],joint([-32,-61],[handX,handY],32,29),[handX,handY]],'#593457',20)
 oval(handX,handY,16,17,'#483750',ink,5)}
 path('M-67 -47 Q-69 -94 -24 -81 L-14 -56 -47 -39Z','#636889',ink,5)
 line([[-61,-62],[-43,-52],[-22,-62]],gold,5)
 // Hood, lining and mask
 at(2,-139+sin(t*5)*1.8,1,-lean*.42-.15*face+cover*(.18+.16*sin((t-13.59)*8)))
 path('M-68 40 Q-105 8 -78 -49 L-108 -87 Q-58 -72 -17 -87 C50 -103 99 -53 86 13 Q83 48 45 67 L-39 64Z',grad(-78,65,'#fe5338','#d62936','#7d123b'),ink,6)
 path('M-71 28 Q-95 -7 -66 -49 L-97 -79 Q-61 -59 -14 -79 Q40 -96 70 -45 C21 -81 -54 -53 -71 28Z','#ff7a42',null)
 path('M-62 31 Q-56 -27 13 -56 Q78 -34 82 20 Q73 62 15 68 Q-38 65 -62 31Z','#ffb146',ink,5)
 path('M-54 32 Q-44 -15 14 -44 Q74 -22 77 19 Q68 57 15 61 Q-33 56 -54 32Z',grad(-35,58,'#100e24','#291935','#4a2240'),ink,4)
 path('M-94 -79 Q-62 -59 -14 -79 Q40 -96 70 -45',null,loot>.15?'#ffde72':'#ffd192',3)
 for(let j=0;j<5;j++)line([[-69+j*3,-19-j*6],[-62+j*3,-18-j*6]],'#86203b',2.4)
 gem(12,-54,9,gold);line([[-74,-27],[-63,-44]],'#ffa55d',4)
 let blink=[.63,2.2,3.98,5.62,6.51,7.99,9.79,11.44,12.83,13.69].reduce((a,v)=>min(a,C(abs(t-v)*13)),1)
 for(let m of [-1,1]){
 let x=22+25*m-face*9,y=10-6*happy
 at(x,y,1,-m*.38*(1-happy),max(.055,blink))
 glow(0,0,27,'#ffc844',.45)
 if(t>5.86&&t<7.2){oval(0,-5,12,17,'#ffffcd');oval(4,-11,5,8,ink)}
 else if(t>14.1){line([[-7,6],[1,1],[9,6]],sun,3)}
 else if(happy>.7)star(0,0,15+2*sin(9*t),sun)
 else oval(0,0,8+happy*5,16,sun)
 end()}
 if(t>5.86&&t<7.2)oval(17,35,6,8,ink,'#fc7b52',2);if(t>13.65&&t<14.55)oval(19,45,7,5,'#ffb476',ink,2);else if(happy>.3)path('M4 31 Q14 39 25 29 Q18 53 4 31Z','#ff9b6e',ink,2)
 if(t>=11.9){let u=C((t-11.9)/.98)
 crown(0,-66-116*(1-u*u)+cover*98-46*S((t-14.24)/.36)+sin(PI*C((t-12.88)/.32))*-26,1.09,-.08*(1-u)+.06*sin(17*t)+cover*.07,t)}
 end()
 path('M-65 -96 Q-9 -68 61 -93 L47 -64 Q3 -38 -53 -68Z','#df2832',ink,5)
 path('M-57 -90 Q-3 -63 54 -87 Q33 -62 -57 -90Z','#ff7841',null);gem(-31,-69,11,gold)
 end()
 if(t>13.86){
  let reach=S((t-13.86)/.38),lift=S((t-14.24)/.36)
  let shoulder=[-38,-122+bob],hand=[-56-20*reach,-119+bob-48*reach-47*lift]
  at(0,0);alpha(reach)
  pen.line([shoulder,joint(shoulder,hand,55,49,1),hand],'#49384f',20)
  oval(...hand,18,18,'#653c4a',ink,4)
  for(let k=0;k<3;k++)line([[hand[0]-10+8*k,hand[1]-8],[hand[0]-10+8*k,hand[1]+1]],'#be7555',3)
  end()
 }
 let ax=53+44*wind+43*hit+18*recover+12*charge,ay=-117+bob-31*wind+11*hit-16*jump
 pen.line([[29,-134+bob],joint([29,-134+bob],[ax,ay],36,32),[ax,ay]],'#644051',18)
 let angle=-.73+.10*sin(t*8)-.8*wind+1.23*hit+.96*recover+.22*charge
 if(t>9)angle+=1.46*S((t-9)/.6)
 bladeAt(ax,ay,angle,charge,t)
 oval(ax,ay,17,18,'#402840',ink,5);line([[ax-10,ay-8],[ax-2,ay-12],[ax+7,ay-9]],'#aa7660',4)
}
function bladeAt(x,y,a,q,t){at(x,y);blade(a,q,t);end()}
function demon(t,i,boss=false,roar=0){
 let k=t*14+i,sw=sin(k),hot=boss?'#ff4b32':'#96ff6b',shade=boss?'#552445':'#4a3971'
 for(let m of [-1,1]){
 let x=m*(25+sw*(boss?2:23)),y=-9-(boss?0:26*max(0,m*cos(k)))
 pen.line([[m*14,-57],[x-11,-38],[x,y]],'#d5b9aa',13)
 oval(x-6,y,18,10,shade,ink,5)}
 at(0,-47-abs(cos(k))*(boss?2:10),1,-.08+.04*sw)
 path('M-41 -63 L40 -64 34 -36 57 16 24 6 18 19 1 4 -28 17 -24 2 -49 10 -32 -28Z',shade,ink,5)
 for(let m of [-1,1]){
 let x=m*55-19,y=-25+m*sw*19-roar*57
 pen.line([[m*30,-46],[m*52,-29],[x,y]],'#e2ceac',11)
 at(x,y,1,m*.42);path('M-15 0 L-23 -22 -12 -15 -7 -32 1 -16 12 -23 15 -2 Q4 16 -15 0Z','#e7d4be',ink,4);end()
 if(boss){at(41*m,-60,m,0,1);path('M-12 -4 L12 -44 20 -23 49 -46 43 -21 65 -26 58 11 28 26Z','#6e3045',ink,4);line([[12,4],[32,15],[53,3]],'#eb7251',4);end()}}
 for(let j=0;j<3;j++)line([[-22,-39+11*j],[-6,-32+11*j],[17,-40+11*j]],'#c5abae',5)
 at(-7,-95+sw*3,1,.08*sw+roar*.15)
 for(let m of [-1,1]){
 at(m*43,-20,m,0,1)
 path(boss?'M-10 -8 C12 -15 39 -24 26 -90 Q82 -22 17 21Z':'M-12 -9 Q13 -5 20 -43 Q44 12 3 18Z',boss?'#e34236':'#ac84cd',ink,5)
 if(boss)path('M5 -4 Q45 -22 30 -79 Q61 -20 5 -4Z','#ffae5e',null);end()}
 path('M-62 6 C-65 -38 -35 -60 8 -56 Q67 -54 64 1 Q62 27 35 27 L29 46 -37 46 -43 28 Q-67 25 -62 6Z',grad(-56,43,'#fff1c8','#ddc3ab','#ad8798'),ink,5)
 path('M40 -39 Q77 16 25 23 L23 42 31 42 34 25 Q84 21 55 -25Z','#997e99',null)
 for(let m of [-1,1]){
 at(-8+26*m,3,1,-m*.35)
 oval(0,0,20,17,ink);glow(0,0,26,hot,.6);oval(-3,1,8,11,hot);oval(-5,0,3,7,sun);end()}
 path('M-10 14 L-16 24 -5 24Z',ink,ink,2)
 let y=37+roar*25
 path(`M-37 29 Q-6 34 26 27 V${y} Q-9 ${y+15} -36 ${y}Z`,ink,ink,3)
 for(let m of [-1,1])poly([[-6+m*22-6,30],[-6+m*22+5,29],[-6+m*21,43+roar*6]],sun)
 if(boss){
 path('M-49 -27 L-59 -70 -31 -52 -12 -80 1 -58 36 -77 33 -39 7 -29 -5 -20Z','#441827',ink,4)
 line([[-45,-42],[-12,-34],[24,-48]],'#f38c3b',4)
 glow(-4,39,49,'#ff5a14',roar*.78)
 gem(-6,-34,11,hot);glow(-6,-34,23,hot,.6)}
 else line([[7,-54],[1,-43],[9,-38],[2,-29]],'#795661',3)
 end();end()
}
module.exports={hero,demon,crown}
