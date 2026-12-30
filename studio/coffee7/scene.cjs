const {g,at,end,grad,rect,path,line,oval,rnd,PI,sin,cos,C,abs}=require('../stage.cjs'),cast=require('../cast/index.cjs')
const I='#281529',W='#fffbec',Y='#ffcf39',R='#ff5355',B='#315ca1',M='#43e5cb',D='#102d51'
const lip=require('../../media/lip.json')
let t
function paint(c,o,w){if(c){g.fillStyle=c;g.fill()}if(o){g.lineWidth=w;g.strokeStyle=o;g.stroke()}}
function b(x,y,w,h,r,c,o=null,z=4){g.beginPath();g.roundRect(x,y,w,h,r);paint(c,o,z)}
function e(x,y,r,h,c,o=null,z=4){g.beginPath();g.ellipse(x,y,r,h,0,0,2*PI);paint(c,o,z)}
function p(d,c,o=I,w=4){path(d,c,o,w)}
function l(x,y,a,d,c=I,w=4){g.beginPath();g.moveTo(x,y);g.lineTo(a,d);paint(null,c,w)}
function txt(a,x,y,h,c=W,f='Arial',max=510){g.save();g.textAlign='center';g.textBaseline='middle';g.font='900 '+h+'px "'+f+'"';g.fillStyle=c;g.fillText(a,x,y,max);g.restore()}
function sky(y,z,c,d){let h=g.createLinearGradient(0,y,0,z);h.addColorStop(0,c);h.addColorStop(1,d);return h}
function u(a,d){let v=C((t-a)/(d-a));return v*v*(3-2*v)}

const coral='#ed5340',honey='#ffb348',teal='#167c80',cream='#ffefc6',coffee='#603225'
const pi=PI
function z(a,b){return C((t-a)/(b-a))}
function pulse(t0,w=.13){return Math.exp(-(((t-t0)/w)**2))}
function star(x,y,r,c=W,a=0){at(x,y,r/12,a);p('M0 -16Q1 -2 12 0Q1 2 0 16Q-2 2 -12 0Q-1 -2 0 -16',c,null);end()}
function bean(x,y,s,c=coffee,a=-.6){
 at(x,y,s,a);e(0,0,9,13,c);p('M0 -12C-8 -1 7 0 0 12',null,cream,2);end()
}
function bg(){
 b(-60,-80,680,1130,0,sky(0,940,'#914451','#ffd093'))
 b(-78,90,436,555,20,'#60364a',I,6)
 b(-68,102,414,508,11,sky(110,563,'#7292d2','#ffce97'),'#f7a16d',5)
 e(102,248,67,67,'#ffb86955');e(102,248,50,50,'#ffe097')
 for(let j=0;j<2;j++)for(let i=0;i<8;i++){
 let x=i*56-40,y=325+rnd(i+5+j*15)*85+j*68
 b(x,y,55,604-y,2,j?'#78608b':'#aa7f9d')
 for(let n=0;n<12;n++)b(x+6+16*(n%3),y+9+26*Math.floor(n/3),8,13,1,n%4?'#f7ae89':'#ffd89c')
 }
 p('M125 106L-24 331V395L171 106ZM213 106L-20 458V477L225 106Z','#fffaca39',null)
 b(196,101,15,511,2,'#63384a');b(-50,316,397,15,2,'#63384a')
 b(365,95,215,477,12,'#603047',I)
 for(let row=0;row<3;row++){
 for(let i=0;i<4;i++){let x=380+51*i,y=165+131*row+8*sin(i)
 b(x,y,42,243+131*row-y,6,i%2?'#dea370':'#69beb3',I,3);b(x-1,y-6,44,12,4,coffee,I,3);b(x+5,y+18,32,28,5,cream);bean(x+21,y+32,.8)}
 b(348,243+131*row,246,20,4,'#e68860',I)
 }
 for(let i=0;i<11;i++){let x=24+i*50,y=51+29*sin(i*.36)
 l(x,y,x+50,51+29*sin((i+1)*.36),I,3);e(x,y+10,23,23,'#ffe18633');e(x,y+10,9,13,'#fff2a1',I,2);b(x-6,y-5,12,8,2,I)}
 b(-30,604,620,450,0,'#2d565b')
 for(let i=0;i<9;i++)b(i*70-12,618,64,230,4,'#387172',I,2)
 for(let i=0;i<8;i++){at(34,591,1,-1.2+i*.32);e(0,-62-rnd(i)*24,18,66,i%2?'#388574':'#66b47e',I,3);l(0,-116,0,0,'#214956',2);end()}
 b(-18,560,109,66,14,'#dc5c42',I)
}
function bar(y=684){
 b(-50,y,660,390,0,sky(y,950,'#a94e3d','#682f40'))
 for(let i=0;i<14;i++)l(i*46,y+74,i*46,1000,'#783543',5)
 b(-45,y-12,634,85,11,'#aa5841',I,5);b(-45,y-15,635,65,10,sky(y-12,y+50,'#ffc386','#ea9059'),I,4)
 l(0,y+42,540,y+42,'#ffe7a4',5)
 for(let i=0;i<16;i++)l(545*rnd(i),y+31*rnd(i+2),545*rnd(i)+33,y+31*rnd(i+2),'#a942342b',3)
}
function mug(x,y,size,col,full=0,num=0,rot=0){
 at(x,y,size/100,rot)
 if(!(t>=2.5&&t<5.13))e(1,-1,50,8,'#26112f44')
 g.save();if((!num||num===1)&&col===colors[0]&&t>=2.5&&t<17.2)g.scale(-1,1)
 p('M31 -62C93 -84 84 -13 35 -17L33 -30C62 -26 76 -63 33 -48Z',col,I,4)
 g.restore()
 p('M-43 -72L-38 -18Q-37 0 0 0Q37 0 38 -18L43 -72Z',col,I,4)
 p('M-39 -64L-34 -21Q-31 -8 -9 -6L-14 -64Z','#49112b28',null)
 l(29,-55,26,-26,'#ffffff88',5)
 e(0,-71,43,11,cream,I,4);e(0,-71,36,7,full?'#713326':'#e6b889');if(!full)e(0,-68,27,3,'#ffe9c9')
 if(full){e(0,-71,29,5,'#c37946');e(4,-71,18,4,cream)}
 if(num){e(0,-36,23,23,I);txt(''+num,0,-35,26,W)}
 else{e(0,-35,19,19,cream);bean(0,-35,1.07)}
 end()
}
function steam(x,y,v){
 g.save();g.globalAlpha=v*.8
 for(let i=0;i<3;i++){let h=sin(5*t+i)*11;at(x+23*i-23,y,1-.13*(i%2));p('M0 0 Q'+(-16+h)+' -20 0 -39 T'+h+' -83',null,'#fff5d5',6);end()}g.restore()
}
function price(s,y,c=W,fs=47,w=270){txt(s,0,y,fs,c,'Segoe UI',w)}
function machine(x,y,s,mode=0){
 at(x,y,s)
 e(0,222,198,23,'#30173366')
 for(let j of [-1,1])b(j*118-22,184,44,39,9,I)
 b(-166,-233,332,438,44,'#892d3d',I,7)
 b(-164,-240,328,423,41,sky(-238,140,'#ff9360','#db3d39'),I,6)
 b(-150,-228,300,378,35,null,'#ffc989',4)
 b(-155,-214,310,108,22,cream,I,5);b(-146,-206,292,91,16,'#123145',I,4)
 for(let i=0;i<4;i++)e(-125+12*i,-191,3,3,i==3?Y:M)
 if(mode===0)price('КОФЕ  100 ₽',-156,W,37,230)
 if(mode===1){price('СВОЯ КРУЖКА',-180,W,21);price('−10 ₽',-143,M,42)}
 if(mode===2){price('КРУЖЕК',-180,W,22);price(String(count()),-143,M,43)}
 if(mode===3){price('СДАЧА',-182,W,21);price('10 ₽',-144,Y,44)}
 b(-126,-82,252,239,23,'#643243',I,5);b(-111,-74,222,213,19,sky(-73,131,'#1d1b32','#654052'))
 for(let k of [-1,1]){b(k*92-4,-52,8,169,4,'#ffa96d');e(k*140,-92,8,8,k<0?M:Y,I,3)}
 b(-59,-79,118,36,10,'#c1cfd1',I);b(-28,-46,56,22,4,'#8997a3',I)
 b(-12,-27,24,16,5,I);l(-43,-69,43,-69,W,4)
 b(-128,131,256,31,9,'#dcc5ab',I)
 for(let i=-6;i<7;i++)b(i*18-4,141,8,10,3,I)
 b(-68,175,136,18,7,I);l(-53,179,53,179,'#723849',3)
 end()
}
function bot(x,y,s,excite=0){
 let q=lip.c[Math.round(30*t)]||0
 cast.draw(g,'chatik',{x:x-s*.5,y:y+sin(t*PI*2)*6,size:s,talk:q,tilt:sin(t*PI)*.5,look:-.74,blink:abs(cos(t*PI*.5+.89))>.997?1:0,gesture:.7*sin(t*PI*2)*(.15+q),lift:excite,bob:sin(PI*t),brow:q})
}
function kira(x,y,s,reach=false){
 let v=lip.k[Math.round(t*30)]||0,idea=u(7.23,7.88),beat=sin(t*5)
 at(x,y+3*beat,s/230)
 if(reach){
 cast.draw(g,'kira',{only:['blazer']})
 p('M57 145Q66 125 86 130L110 132L113 231H65L70 183Z','#cd3265',I,2.7)
 p('M112 126L97 136L93 152L111 154L94 160L112 197L108 232H114C128 191 122 169 112 126Z','#cd3265',I,2.4)
 cast.draw(g,'kira',{only:['neck']})
 }else cast.draw(g,'kira',{only:['blazer','left-arm','left-hand','neck']})
 at(114,132,1,.05*beat+.15*idea);g.translate(-114,-132)
 cast.draw(g,'kira',{only:['hair','earring-back','head','nose']})
 at(0,-6*idea-v*2);cast.draw(g,'kira',{only:['brows']});end()
 if(abs(t-3.55)<.07||abs(t-7.54)<.08){l(100,75,118,80,I,3);l(137,71,150,67,I,3)}
 else{
 e(111,77,14,11,W,I,2.4);e(143,68,9.3,12,W,I,2.4)
 for(let [a,d] of [[115,77],[146,68]]){e(a,d+3-idea*5,4.7,6.6,I);e(a+1,d-idea*5,1.7,1.7,W)}
 p('M98 73L91 66L102 70M149 59L157 53L153 65',I,null)
 }
 if(v>.08){at(133,94,1,0,.2+v);g.translate(-133,-94);cast.draw(g,'kira',{only:['mouth']});end()}
 else p(idea?'M125 97Q137 101 146 89':'M125 96Q133 101 143 94',null,I,2.4)
 if(idea){star(151,65,pulse(7.97,.16)*9,Y,t*4);if(t>7.93)cast.draw(g,'kira',{only:['accents']})}
 end();end()
}
function albina(x,y,s,a){
 at(x,y,s/230)
 cast.draw(g,'albina',{hide:['glasses','eyes','brows','mouth']})
 at(0,-a*8);cast.draw(g,'albina',{only:['brows']});end()
 if(a<.14)cast.draw(g,'albina',{only:['eyes']})
 else for(let [j,h] of [[124,95],[162,90]]){e(j,h,15,7+a*10,W,I,2.6);e(j-5,h-2,4,5,I);e(j-6,h-3,1.6,1.6,W)}
 if(a<.25)cast.draw(g,'albina',{only:['mouth']})
 else e(146,136,5,3+a*4,I)
 l(94,99,101+3*a,101+11*a,I,2.1);at(145+4*a,105+10*a,1,.06*a);g.translate(-145,-105)
 cast.draw(g,'albina',{only:['glasses']});end()
 end()
}
const colors=['#ffc438','#58ccbc','#fd7750','#a0acf1','#ffeac5','#ff8bb5','#76d1ef','#ffc438','#75d98f','#ff805c','#eb80a4']
function count(){return Math.min(11,1+Math.max(0,Math.floor((t-10.14)/.205)))}
function tower(x,y,s,N,labels=true){
 at(x,y,s)
 let index=0
 for(let row=0;row<4;row++)for(let j=0;j<4-row;j++){
 index++
 if(index>=N)continue
 let a=t-(10.14+.205*index)
 let h=labels?(1-C(a/.135))**2*83-6*pulse(.17-a,.04):0
 mug((j-1.5+row*.5)*110,-row*75-h,94,colors[index],0,labels?index+1:0)
 }
 end()
}
function coin(x,y,r,spin){
 at(x,y,r/45)
 let w=.17+.83*abs(cos(spin))
 e(0,4,w*45,45,'#bc6319',I,4);e(0,0,w*45,45,Y,I,4)
 g.scale(w,1);e(0,0,36,36,'#ffb11b','#ffee86',4);txt('10',0,1,37,'#8e3b18','Segoe UI')
 star(-24,-30,9,W,t);end()
}
function priceCard(){
 let q=count(),a=u(12.58,12.88)
 at(270,127,1)
 b(-219,-44,438,97,22,I,I);b(-219,-48,438,95,22,'#1b3c4a',I)
 if(t<12.58)price('СКИДКА   −'+(q*10)+' ₽',1,M,38,400)
 else{price('100 − 110 = −10 ₽',0,Y,42,401)}
 end()
}
function lobby(){
 bg();machine(270,510,.91);bar(712)
 bot(270,20,333,1)
 bean(270,850,3.8,honey,.46);for(let z of [-1,1]){l(270+z*58,850,270+z*162,850,'#e6915d',3);e(270+z*176,850,5,5,honey)}
 if(t>1.3)star(415,283,pulse(1.46,.18)*21,Y,t)
}
// One continuous reach. Elbow solved from shoulder and wrist in stage pixels.
function sleeve(sx,sy,wx,wy){
 const dx=wx-sx,dy=wy-sy,d=Math.hypot(dx,dy),ux=dx/d,uy=dy/d
 const a=(d*d+139*139-149*149)/(2*d),h=Math.sqrt(Math.max(0,139*139-a*a))
 const ex=sx+ux*a-uy*h,ey=sy+uy*a+ux*h
 const angle=Math.atan2(wy-ey,wx-ex)
 for(let [c,w] of [[I,82],['#cd3265',70]]){
 l(sx,sy,ex,ey,c,w)
 l(ex,ey,wx-18*cos(angle),wy-18*sin(angle),c,w-6)
 }
 at(ex,ey,1,angle)
 p('M-25 2Q-22 26 6 29L120 27L120 11Q30 25 -25 2Z','#a92057',null)
 p('M-8 -21Q11 -15 20 2M0 -25Q12 -22 22 -13',null,I,3)
 end()
 at(wx,wy,1,angle)
 b(-30,-31,33,62,7,'#a4c7ff',I,5)
 b(-46,-36,27,72,5,'#b82a57',I,5)
 e(-32,17,5,5,Y,I,2.4)
 end()
}
function hand(wx,wy,open){
 at(wx,wy,1,.05*open)
 p('M-12 -17Q5 -16 17 -24Q27 -30 42 -26Q58 -18 50 0Q49 21 32 24Q22 25 10 18L-12 18Q-25 2 -12 -17Z','#bd6945',I,4)
 // Relaxed fingertips extend while the wrist returns to the counter.
 for(let i=2;i>=0;i--){
 let yy=-13+13*i,reach=[19,23,12][i]*open
 b(27,yy,31+reach-i*3,15,7,'#cf8055',I,3.8)
 }
 p('M12 -15Q18 -32 34 -33L55 -30Q65 -24 58 -17Q53 -13 35 -17L26 -8','#d88557',I,4)
 l(44,-25,52,-24,'#f3ab7c',3)
 end()
}
function counter(){
 bg()
 machine(407,500,.82)
 kira(-94,184,511,true)
 bar(696)
 let move=u(2.69,3.48),lift=u(2.66,2.97)-u(3.08,3.48)
 let x=233+174*move,cy=705-98*move-74*lift,sz=145-32*move
 let back=u(3.64,4.36),open=u(3.52,3.87)
 let wx=x-53-sz*.57-165*back,wy=cy-sz*.4+110*back-10*sin(PI*back)
 if(move<.92)e(x,705,72*(1-move),10*(1-move),'#7138285c')
 sleeve(41,514+3*sin(t*5),wx,wy)
 mug(x,cy,sz,colors[0])
 hand(wx,wy,open)
 if(t>3.32&&t<3.86)star(x+43,524,17*pulse(3.54),Y)
}
function answer(){
 bg()
 machine(163,486,.92,t<6.025?0:1)
 mug(163,606,116,colors[0])
 bot(386,100,294,1)
 bar(696)
 if(t>6)for(let i=0;i<5;i++){let a=PI+i*PI/4;let r=170+u(6,6.6)*35;star(163+cos(a)*r,343+sin(a)*110,14*pulse(6.22,.19),Y)}
}
function close(){
 bg();kira(-180-35*u(7.19,8.36),118,730+66*u(7.19,8.36));bar(819)
}
function yes(){
 bg();machine(270,773,1.26);mug(270,934,163,colors[0]);bot(268,61,512,1)
 for(let i=0;i<3;i++)star(65+203*i,377-246*(i%2),pulse(9.64,.2)*17,Y,i+t)
}
function stack(){
 bg();b(87,462,368,320,14,'#5d3440',I,5);b(67,480,408,31,9,'#ee9860',I,5);l(82,491,457,491,cream,3);machine(271,344,.63,2);mug(271,422,78,colors[0],0,1)
 bar(796)
 tower(270,793,.955,count())
 priceCard()
 if(t>13.45&&t<14.2){
 let h=u(13.45,13.68);at(269,126,h,-.015);b(-222,-52,444,104,24,coral,I,6);price('−10 ₽',0,W,64);end()
 }
}
function pour(){
 bg();machine(191,412,1.13,3)
 let a=u(14.03,14.4)-u(15.32,15.47)
 if(a>0){l(191,398,191,461,'#411d25',12*a);l(193,397,193,462,'#bb5d28',5*a)}
 mug(191,559,151,colors[0],t>14.45)
 if(t>14.5)steam(191,433,u(14.5,15.12))
 bar(673);bot(431,81,224,1)
 let c=u(15.66,16.42)
 if(c>0){let x=189+220*c,y=619-142*sin(c*PI)+5*c-26*pulse(16.55,.089)
 e(x,691,56*c,8,'#3b162951');coin(x,y,15+49*c,2*PI*c);if(c===1)star(x+48,y-48,20*pulse(16.74,.19),W)}
}
function audit(){
 bg()
 let a=u(17.65,18.48)
 albina(-188-54*a,110-15*a,707+78*a,a)
 bar(799)
 if(t>17.78){at(105,241,u(17.78,18.02),-.22);txt('?!',0,0,87,Y,'Segoe UI');end()}
}
function queue(){
 bg();let h=u(19.05,20.87)
 at(270,500,1.28-.28*h);g.translate(-270,-500)
 for(let [j,x,y,w] of [['grisha',296,169,221],['liza',98,206,250],['misha',-19,304,285]]){
 at(x,y+5*sin(5*t+x));cast.draw(g,j,{size:w,hide:['sleeve','lan','hand','clipboard','grip','fist','accents','hands']})
 let cloth={grisha:'#34324a',liza:'#ad8ed1',misha:'#6eafe9'}[j],skin={grisha:'#f1ae7b',liza:'#b76647',misha:'#ffbe8e'}[j]
 for(let side of [-1,1]){
 let sx=w*(.5+.30*side),sy=.72*w,hx=side<0?21:w-15,hy=.88*w
 for(let [c,sw] of [[I,33],[cloth,25]])l(sx,sy,hx,hy,c,sw)
 e(hx,hy,14,16,skin,I,3)
 }
 b(13,w*.87,w-10,403,5,'#ce804a',I,4);b(14,w*.88,w-12,31,5,'#fac083',I,4)
 for(let i=0;i<4;i++)mug(40+i*(w-62)/4,w*.91,46,colors[(i+2+Math.floor(w))%11]);for(let xx of [21,w-15]){for(let k=-1;k<=1;k++)b(xx+8*k-5,w*.87-5,10,19-4*abs(k),5,skin,I,2.4)}
 b(w*.49,w*.88+32,36,64,2,'#f8c286');l(31,w*.88+57,70,w*.88+57,'#9b5036',4)
 end()}
 albina(153,344,397,1);bar(735)
 e(249,849,232,41,'#20122d55')
 b(42,798,456,89,15,'#cb8048',I,5)
 tower(171,816,.54,11,false);tower(378,816,.4,11,false)
 b(42,817,455,71,7,'#df9756',I)
 txt('СВОИ КРУЖКИ',270,853,33,I,'Segoe UI',412);bean(89,852,1.3);bean(452,852,1.3)
 end()
}
const cues=[[0.13,0.91,"Теперь я",0],[0.91,1.58,"управляю",0],[1.58,2.4,"ПРОДАЖАМИ!",2],[2.67,3.8,"А за свою кружку",0],[3.8,5.04,"скидка есть?",1],[5.19,6,"Конечно!",2],[6.06,7.17,"Десять рублей.",1],[8.04,9.13,"За КАЖДУЮ?",1],[9.41,10.06,"ДА!",2],[14.23,15.2,"Ваш кофе.",0],[15.39,16.33,"И десять рублей",0],[16.33,17.13,"СДАЧИ!",1]]
function frame(f){
 t=f/30
 let zoom=1+.026*(u(2.5,4.99)-u(5.1,5.13))+.065*(u(10.17,14.06)-u(14.06,14.1))+.045*(u(14.11,17.15)-u(17.15,17.2))+.04*(u(17.22,19.06)-u(19.06,19.1))
 at(270,460,zoom);g.translate(-270,-460)
 if(t<2.5||t>=21.57){if(t>=21.57)t-=22;lobby();if(t<0)t+=22}
 else if(t<5.13)counter()
 else if(t<7.2)answer()
 else if(t<9.3)close()
 else if(t<10.15)yes()
 else if(t<14.1)stack()
 else if(t<17.2)pour()
 else if(t<19.1)audit()
 else queue()
 end()
 for(let n=0;n<16;n++){let h=2*PI*t/22+n*11.41; e(540*rnd(n)+16*sin(h*5),960*rnd(n+37)+25*cos(h*3),2,2,'#fff6b456')}
 let i=cues.findIndex(([a,d])=>t>=a&&t<d)

 if(i>=0){let [a,b,s,j]=cues[i]
 at(265,t<10?741:764,1+.061*sin(PI*C((t-a)/.19)),-.014)
 g.font='900 48px "Segoe UI"';g.textAlign='center';g.textBaseline='middle'
 let k=Math.min(1,418/g.measureText(s).width);g.scale(k,k)
 g.lineWidth=12;g.strokeStyle='#170f28';g.strokeText(s,0,3);g.strokeText(s,0,0)
 g.fillStyle=['#fff8e6','#ffd164','#55f6d2'][j];g.fillText(s,0,0);end()}

 if(t>=21.04){
 let v=z(21.04,22)
 mug(1450-2930*v,1250,1890,colors[0],0,0,-.045)
 }
}
module.exports={frame,art:{bg,bar,machine,mug,bot,kira,star,bean,txt,b,e,sky,price}}
