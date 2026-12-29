const {g,cv,start,at,end,alpha,rect,grad,path,line,poly,oval,glow,star,gem,background,C,S,E,mix,rnd,TAU,PI,sin,cos,abs,pow,exp,max,min,sqrt}=require('../stage.cjs')
const {joint}=require('../rig.cjs')
const ink='#241a30', cream='#fff8e6',rose='#ff765d',yellow='#ffbd30',mint='#55f6d2',petrol='#123549'
const skin='#ffc497',shadow='#e78768',tan='#eca476',black='#302336',coffee='#632f34'
function box(x,y,w,h,r,c,o=ink,l=4){
 g.beginPath();g.roundRect(x,y,w,h,r)
 if(c){g.fillStyle=c;g.fill()}if(o){g.lineWidth=l;g.strokeStyle=o;g.stroke()}}
function p(d,c,w=4){path(d,c,ink,w)}
function k(d,c=ink,w=3){path(d,null,c,w)}
function fill(d,c){path(d,c,null)}
function dot(x,y,w,h,c){oval(x,y,w,h,c,ink,4)}
function text(s,x,y,size,color=ink,weight=800){g.textAlign='center';g.fillStyle=color;g.font=weight+' '+size+'px "Segoe UI", Arial, sans-serif';g.fillText(s,x,y)}
function blink(t,i){let a=(t+i*.38)%2.61;return .065+.935*min(1,abs(a-.26)*13,abs(a-1.85)*14)}
function arm(A,B,c,hand,bend=1,w=34){
 const j=joint(A,B,68,67,bend)
 line([A,j,B],ink,w+9);line([A,j,B],c,w)
 const a=Math.atan2(B[1]-j[1],B[0]-j[0])
 at(...B,1,a);box(-32,-w*.58,23,w*1.16,6,c,ink,3);dot(0,0,20,19,hand);end()
}
function hand(x,y,s,c,pose='point',a=0){
 at(x,y,s,a,abs(s))
 if(pose==='point'){
 p('M-16 12 Q-24 -8 -9 -12 L-12 -40 Q-12 -56 0 -49 Q4 -47 5 -40 L8 -15 Q28 -16 22 3 Q21 19 3 19Z',c)
 k('M8 -14 Q0 -11 4 -4 L12 -2 M14 6 L21 6',ink,2.4)
 }else if(pose==='palm'){
 p('M-16 13 Q-34 2 -31 -16 Q-29 -22 -23 -17 L-15 -8 -18 -37 Q-15 -45 -9 -40 L-6 -25 -4 -46 Q2 -53 7 -44 L8 -26 13 -39 Q22 -43 23 -34 L20 -13 26 -20 Q35 -23 33 -13 Q26 20 9 21Z',c)
 k('M-15 -8 Q2 -9 3 5 M-6 -24 L-5 -16 M8 -24 L8 -15',ink,2.3)
 }else{box(-20,-14,40,34,13,c);for(let y of [-4,5])line([[-14,y],[-4,y]],ink,2.2)}
 end()
}
function talk(x,y,t,m,feel='smile',big=1){
 const h=feel==='shock'?max(.58,m):m
 at(x,y,big)
 if(h<.085){
 if(feel==='tired')k('M-14 3 Q-4 -1 12 1')
 else k('M-15 -3 Q-3 10 14 -5',ink,3.8)
 }else{
 let w=feel==='shock'?7:13+5*sin(t*24)
 at(0,0,w/17,0,.34+h)
 if(feel==='shock'){dot(0,0,13,12,'#582333');end();end();return}
 p('M-16 -5 Q-2 -3 16 -7 Q19 12 0 13 Q-13 13 -16 -5Z','#52182a',3)
 fill('M-13 -4 Q-3 -1 14 -5 L12 0 Q1 3 -12 0Z',cream)
 fill('M-8 9 Q-2 2 11 6 Q3 14 -8 9Z','#ff776c')
 end()}
 end()
}
function eyes(t,look,raise,alarm,isV,drop=0){
 for(let side of [-1,1]){
 let x=side*34+7,ang=side*(.04+raise*.12)
 at(x,1,1,ang)
 let b=blink(t,isV?1:2)
 at(0,0,1,0,b*(alarm?1.18:1))
 dot(0,0,21,isV?24:21,cream)
 let px=look*8,py=drop*6
 oval(px,py,alarm?5:9,alarm?9:15,black);oval(px-2,py-6,2.8,3,cream)
 if(!isV&&!alarm){fill('M-22 -3 Q-19 -25 0 -23 Q20 -23 22 -6Z','#d68361');k('M-22 -4 L22 -6',ink,4)}
 if(isV)k('M-21 -4 Q-16 -30 11 -22 L22 -26',ink,3.6)
 end()
 at(0,-32-raise*9-(side===1?4:0),1,-side*(alarm?.17:-.04))
 k(isV?'M-14 0 Q-3 -8 14 -1':'M-14 0 Q0 -5 16 -1',isV?'#7b2c26':black,isV?5:8)
 end();end()
 }}
function vera(t,o={}){
 let {m=0,look=1,raise=0,alarm=0,gest=0,cup=0,tilt=0,exit=0}=o
 let b=sin(4*t)*2.1-3*m
 // coat and rolled sleeves
 at(0,b*.5)
 p('M-105 271 L-83 127 Q-81 101 -33 90 L0 79 44 93 Q82 98 88 135 L101 280Z','#176973',5)
 p('M-40 92 L-8 229 43 90Z',cream)
 p('M-25 64 L-26 99 Q0 132 26 97 L25 57Z',shadow)
 p('M-37 90 L-62 123 -43 132 -57 144 -8 234Z','#218b91')
 p('M35 88 L61 116 46 131 55 146 -8 234Z','#3baaa6')
 line([[-65,197],[-42,194]],'#94d4c6',4);dot(4,238,5,5,yellow)
 arm([-70,130],[-91,211-53*cup],'#187984',skin,-1)
 let hx=107+gest*11,hy=200-137*gest+sin(t*6)*4
 arm([70,124],[hx,hy],'#278e90',skin,1)
 at(0,b,1,tilt+sin(3*t)*.018)
 // Bob silhouette
 p('M-88 65 Q-119 57 -107 14 Q-123 -97 -41 -112 Q-12 -129 23 -110 Q93 -114 96 -29 Q95 21 112 53 Q81 85 47 71 L-23 84 Q-62 86 -99 76Z',grad(-96,85,'#e85628','#a92927','#611c35'),5)
 fill('M-100 -22 Q-96 40 -56 72 L-76 73 Q-107 43 -100 -22','#ea5725')
 p('M-69 -20 Q-67 -92 10 -85 Q80 -78 79 -22 L80 23 Q77 61 38 78 Q9 90 -21 73 Q-61 61 -70 27Z',skin,4.6)
 fill('M-69 -19 Q-36 32 -49 48 Q-12 77 25 78 Q-7 89 -41 63 Q-70 40 -69 -19','#e99072')
 dot(-65,23,17,20,skin);k('M-72 24 Q-68 13 -61 24',shadow,3)
 oval(-63,45,7,10,yellow,ink,3);oval(-63,42,3,3,cream)
 for(let x of [-35,60]){oval(x,35,15,7,'#ff9779');for(let j of [-1,0,1])oval(x+j*6,34+cos(j*3),1.6,1.6,'#a64330')}
 eyes(t,look,raise,alarm,true,exit)
 for(let side of [-1,1]){
 let x=side*35+7
 at(x,1,1,side*.02)
 box(-30,-28,61,57,20,'#ffffff14',ink,5.4)
 k('M-21 -14 L-14 -20 M-16 -8 L-5 -19','#fff9ecae',3)
 end()}
 k('M2 -5 Q7 -11 12 -5 M-58 -9 L-71 -13',ink,5)
 p('M10 15 Q26 20 19 24 L12 25','#ffac7a',2.5)
 talk(15,48,t,m,alarm?'shock':'smile')
 // sweeping bangs
 p('M-68 13 Q-94 -24 -81 -63 Q-64 -112 10 -105 Q73 -107 86 -46 Q48 -49 22 -78 Q4 -46 -37 -40 L-18 -57 Q-59 -47 -68 13Z',grad(-99,5,'#ff7b32','#df3822','#a72927'),4)
 fill('M-79 -53 Q-56 -106 3 -98 L-13 -92 Q-44 -95 -79 -53','#ffb254')
 k('M-43 -72 Q-19 -86 0 -87 M43 -85 Q64 -78 69 -65','#ff9843',5)
 k('M-90 -28 L-78 -33 M-90 -18 L-80 -23',yellow,5)
 if(alarm){path('M-78 -8 Q-95 12 -81 15 Q-71 13 -78 -8','#9ef1ff',ink,2)}
 end()
 if(gest>.3)hand(hx,hy,1,skin,gest>.88?'point':'palm',.31)
 if(cup>.02){at(-85,190-63*cup,1,-.12+alarm*.51);mug(0,0,.99);hand(-25,7,-.85,skin,'grip');end()}
 end()
}
function mug(x,y,s=1){
 at(x,y,s)
 oval(-30,1,16,15,null,ink,12);oval(-30,1,16,15,null,'#ec6144',6)
 box(-31,-22,62,54,10,'#e94736');fill('M-26 -20 H-15 V26 H-20 Q-26 25 -26 16Z','#ff9360')
 oval(0,-21,31,7,cream,ink,4);oval(0,-20,23,4,'#602331')
 star(4,5,10,cream);end()
}
function chatik(t,o={}){
 const {m=0,look=0,raise=0,alarm=0,gest=0,tilt=0,tag='chatik',head=0}=o
 const pal={chatik:['#45dbc5','#a0fff0','#128889'],plum:['#a985ff','#e1baff','#7452bb'],lemon:['#ffb232','#fff571','#ef7232']}[tag]
 let [c,hi,lo]=pal,b=sin(4.3*t)*6-6*m
 at(0,b,1,tilt*.3)
 // floating, scarf collar, bot hands
 box(-53,46,106,108,38,lo);box(-49,43,98,98,30,cream)
 if(!o.noTie)p('M-11 88 H11 L6 105 13 130 0 142 -13 130 -6 105Z','#ff6349',3)
 for(let side of [-1,1]){
 if(o.customArms)continue
 let up=side===1?gest:raise*.39
 let x=side*(79+up*30),y=121-116*up+sin(t*5+side)*7
 line([[side*47,90],[x,y]],ink,15);line([[side*47,90],[x,y]],lo,8)
 hand(x,y,side*.87,c,up>.68?'palm':'grip',side*(.28+up*.25))
 }
 at(0,0,1,tilt+sin(t*4)*.03)
 let dx=sin(t*5)*9
 k(`M0 -63 Q-6 -91 ${dx} -101`,ink,6)
 dot(dx,-102,11,11,'#ff604c');oval(dx-3,-105,3,3,cream)
 box(-115,-21,230,51,19,lo)
 p('M-95 17 L-95 -32 Q-95 -77 -46 -77 H48 Q95 -77 95 -31 V22 Q95 67 51 68 H-3 L-45 92 -44 68 Q-95 68 -95 17Z',c,5)
 fill('M-90 -23 Q-91 -72 -48 -72 H48 Q84 -73 89 -40 Q80 -59 44 -58 H-47 Q-86 -58 -90 -23',hi)
 box(-78,-50,156,98,33,petrol,ink,4)
 k('M-68 7 L-68 -20 Q-66 -39 -46 -40 H-27','#376379',4)
 for(let side of [-1,1]){
 let x=side*34+look*9,y=-6-raise*6+head*6
 at(x,y,1,0,blink(t,3+side*.04))
 if(gest>.7&&tag!=='chatik'||raise>.9&&!alarm)k('M-12 1 Q0 -20 12 1',hi,7)
 else{glow(0,0,28,c,.23);oval(0,0,alarm?12:8,alarm?18:14,hi);oval(-2,-6,3,4,cream)}
 end()
 for(let n=0;n<3;n++)line([[side*(45+n*5),15],[side*(43+n*5),21]],'#ff7e80',2.3)}
 // soft cap, animated wool pom
 at(3,-62,1,.083+.035*sin(4*t))
 const sway=sin(6*t)*6-12*tilt
 p(`M-71 -4 Q-58 -87 16 -89 Q67 -97 ${88+sway} -39 L57 -48 L68 -2Z`,'#d51637',4.6)
 fill('M-64 -18 Q-43 -91 24 -85 Q52 -82 65 -61 Q19 -77 8 -33 L0 -14Z','#ff4146')
 k('M-43 -45 Q-28 -73 3 -76','#ff9480',6)
 k('M58 -45 Q49 -58 36 -55','#931539',4)
 p('M-82 2 Q-92 -18 -72 -24 Q-67 -30 -56 -28 Q-40 -35 -26 -30 Q-14 -36 2 -30 Q12 -35 29 -29 Q40 -32 51 -26 Q66 -27 73 -18 Q92 -12 78 5 Q76 12 60 8 Q48 12 34 6 Q17 10 5 5 Q-11 9 -23 5 Q-41 10 -55 6 Q-77 12 -82 2Z',cream,4)
 k('M-72 -2 Q-38 -9 0 -7 Q42 -9 70 0','#ffe2d1',6)
 at(83+sway,-38+4*sin(7*t))
 p('M-20 1 Q-26 -11 -15 -15 Q-8 -27 3 -20 Q18 -23 19 -10 Q30 -1 19 9 Q17 22 3 19 Q-11 26 -15 13 Q-26 13 -20 1Z',cream,4)
 oval(4,-7,8,7,'#fff');end();end()
 at(look*6,19)
 if(m>.12||alarm){oval(0,1,alarm?8:14,4+10*max(m,alarm*.6),hi);oval(0,-1,7,2+4*m,petrol)}
 else if(head>.4)line([[-11,1],[9,1]],hi,4)
 else k('M-12 -2 Q0 12 12 -2',hi,4)
 end();end();end()
}
function pizza(x,y,a=0){
 at(x,y,1,a)
 for(let j=1;j>=0;j--){
 at(0,j*32)
 p('M-133 -10 H130 V22 H-133Z','#cf6631')
 p('M-132 -10 L-96 -57 91 -57 130 -10Z','#ffe3aa')
 rect(-129,-5,255,12,'#fff0c1')
 for(let j=-5;j<6;j+=2)rect(j*22,-5,16,12,'#dc452f')
 oval(0,14,10,3,ink)
 oval(0,-33,45,14,'#dc452f',ink,2);oval(0,-33,38,10,'#ffad40')
 for(let j=-1;j<2;j++)oval(j*18,-34+sin(j*3)*11,6,3,'#da352b')
 end()}
 end()
}
function pasha(t,o={}){
 let {m=0,look=-1,raise=0,boss=0,tilt=0,alarm=0,gest=0}=o
 const b=2*sin(t*3)-m*3
 at(0,b,1,tilt*.24)
 if(!boss){box(-138,73,262,200,23,'#f97530',ink,6);box(-129,80,234,32,12,'#ffbd30')}
 p('M-117 282 L-106 139 Q-101 89 -41 86 H38 Q105 92 109 141 L119 281Z',grad(83,250,'#ffda46','#ffaa11'),5)
 p('M-34 83 L-6 153 38 82Z','#6c375c')
 p('M-53 76 L-5 138 -37 156 -76 86Z',yellow)
 p('M46 76 L-7 138 23 153 75 82Z','#ffe17b')
 line([[-5,136],[-5,270]],ink,5)
 for(let s of [-1,1]){line([[s*71,100],[s*59,197]],black,18);line([[s*71,106],[s*61,184]],'#635070',6)}
 if(boss){p('M-21 118 L11 118 3 143 16 214 -6 231 -24 213 -14 141Z','#8d59cd')}
 at(0,0,1,tilt+sin(t*2)*.02)
 p('M-82 -39 Q-70 -86 4 -82 Q78 -78 80 -21 L72 53 Q63 96 10 97 Q-38 101 -70 71 Q-87 48 -82 -39Z',tan,5)
 dot(70,13,20,24,tan);k('M72 10 Q84 0 80 20','#ab4c3a',4)
 fill('M-78 27 Q-48 38 -34 26 Q-18 17 9 30 L43 33 63 13 70 35 Q70 93 13 94 Q-66 96 -78 27','#ba7457')
 for(let i=0;i<18;i++){let x=rnd(i+5)*103-50,y=65+rnd(i+33)*15-abs(x)*.25;if(abs(x)>30||y>68)line([[x,y],[x+2,y+4]],'#7e4c44',2)}
 at(-19,0);eyes(t,look,raise,alarm,false);end()
 p('M-22 4 Q-53 19 -29 25 L-9 23','#f28b62',3)
 talk(-17,48,t,m,alarm?'shock':boss?'tired':'smile',1.05)
 p('M54 -28 L69 14 82 -8 91 -1 86 -40Z',black)
 p('M-84 -41 Q-89 -116 -5 -121 Q91 -125 88 -29 Q53 -40 -22 -33Z','#754cbd',5)
 fill('M-8 -116 Q45 -101 41 -36 L80 -36 Q78 -119 -8 -116','#533587')
 k('M-72 -57 Q-55 -114 -16 -112','#bc8bfb',5)
 dot(-2,-121,11,6,'#9573ee')
 p('M-123 -43 Q-96 -65 -12 -55 Q30 -52 63 -33 Q-32 -36 -90 -23 Q-126 -19 -123 -43Z','#533782')
 k('M-116 -42 Q-75 -59 -18 -50','#ab79ed',4)
 p('M-27 -70 L-37 -92 Q-17 -101 2 -89 L-27 -70Z','#ffce50',3);oval(-22,-86,4,4,'#e94832')
 end()
 if(!boss){
 arm([-89,137],[-84,223],yellow,tan,-1);arm([92,139],[95,228],yellow,tan,1)
 pizza(-10,176+3*cos(t*4)-gest*17,tilt*.4)
 for(let s of [-1,1])hand(96*s-9,213-gest*17,s,tan,'grip',.1*s)
 }else{
 arm([-81,138],[-108,200-gest*87],yellow,tan,-1);hand(-108,197-gest*87,-1,tan,gest>.58?'point':'grip',-.27)
 arm([90,133],[108,186],yellow,tan,1);mug(86,177);hand(109,196,1,tan,'grip')
 }
 end()
}
module.exports={vera,pasha,chatik,text,box,p,k,fill,mug,pizza,hand,ink,cream,rose,yellow,mint,petrol,skin}
