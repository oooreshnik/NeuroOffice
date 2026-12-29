// Holiday office set and palette from episode 02, shared by both shots.
const {g,cv,start,at,end,alpha,rect,grad,path,line,poly,oval,glow,star,C,S,E,mix,rnd,TAU,PI,sin,cos,abs,pow,exp,max,min,sqrt,W,H}=require('../src/stage.cjs')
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
const red='#e93041',gold='#ffd164',cyan='#79ffff'
const pal=[red,gold,'#70fff2','#ff8848',cream]
function bulb(x,y,r,i,t){
 let c=pal[i%5];glow(x,y,r*5,c,.55+.32*sin(4*t+i));oval(x,y,r,r*1.14,c);oval(x-r*.25,y-r*.3,r*.48,r*.57,'#fffada')
}
function ornament(x,y,r,i){
 at(x,y,r/22)
 box(-7,-28,14,12,3,gold,ink,2)
 oval(0,0,22,22,['#aa183d','#f19018','#087f84'][i%3],ink,2.4)
 oval(1,-4,19,17,[red,gold,mint][i%3])
 oval(-7,-9,6,4,cream)
 if(i%2==0)star(8,4,7,cream)
 end()
}
function pine(x,y,s,t){
 at(x,y,s)
 for(let j=0;j<6;j++){
 let r=68+j*24
 at(0,j*77)
 for(let i=0;i<2;i++){
 at(0,-12*i,r/100,0,1)
 path('M0 -88 Q-43 -17 -103 22 Q-88 30 -68 25 L-78 40 Q-53 40 -32 32 L-43 50 Q-21 50 0 42 Q21 53 44 49 L35 35 Q56 42 79 39 L70 23 Q95 29 104 22 Q39 -17 0 -88Z',i?'#136559':'#083b40',i?null:ink,3)
 fill('M0 -88 Q-38 -19 -94 19 Q-32 4 -11 -21 L-20 -1 Q21 -25 0 -88','#28816a')
 end()}
 for(let i=0;i<11;i++){let x=r*(i/5-1),y=8+25*cos(x/r*1.66)
 if(i<10)line([[x,y],[x+r/5,8+25*cos((x+r/5)/r*1.66)]],'#e8ae55',2)
 bulb(x,y,4.2,i+j,t)}
 for(let i=0;i<3;i++){let x=(i-1)*r*.58+sin(j*3+i)*8;ornament(x, -6+14*cos(i*3+j),11+r*.038,i+2*j)}
 end()}
 glow(0,-86,71,gold,.9);star(0,-85,32,gold);star(0,-85,17,cream)
 end()
}
function room(t){
 rect(-500,-600,1600,2200,grad(0,900,'#402039','#a43b3b','#572132'))
 for(let i=-1;i<=1;i++){
 let x=270+i*231
 box(x-110,35,220,652,86,'#361c3c','#e79147',5)
 box(x-99,46,198,584,85,grad(45,590,'#151a54','#29509b','#a278a4'),'#402743',4)
 for(let j=0;j<7;j++){
 let h=rnd(i*77+j)*156+112
 rect(x-98+j*28,605-h,28, h,'#252459')
 for(let u=0;u<8;u++)for(let v=0;v<2;v++)if(rnd(j*9+v*113+u)>.48)rect(x-94+j*28+v*12,611-h+u*13,5,7,'#ffb762')}
 for(let j=0;j<80;j++){
 let a=x-90+180*rnd(81*i+j)+4*sin(t+j),b=131+(rnd(6+j*17)*480+t*(12+12*rnd(j)))%480
 oval(a,b,1+j%3,1+j%3,'#fff8e4ae')}
 rect(x-4,56,8,563,'#54273e');rect(x-100,263,200,11,'#54273e')
 }
 for(let i=-1;i<4;i++){let x=i*168
 for(let j=0;j<7;j++){
 let a=x+24*j,y=75+51*sin(j/7*PI)
 line([[a,y],[a+24,75+51*sin((j+1)/7*PI)]],ink,4)
 bulb(a,y+7,6,j+i+3,t)}}
 for(let i=0;i<6;i++){let x=18+100*i,y=[222,164,203,177,150,215][i]
 rect(x-1,0,2,y,gold);ornament(x,y,12+5*(i%3),i)}
 for(let j=0;j<7;j++){let x=j*93-10
 glow(x,311+80*cos(j),37,'#fff189',.24)}
}
module.exports={ink,cream,rose,yellow,mint,petrol,skin,red,gold,cyan,box,p,k,fill,text,room,pine,bulb,ornament}
