const {cv,g,pen,start,at,end,alpha,rect,grad,path,line,poly,oval,glow,star,gem,world,C,S,E,mix,fxBurst,ink,gold,sun,ice,red,rnd,TAU,PI,sin,cos,abs,pow,exp,max,min,sqrt,W,H}=require('./stage.cjs')
const {joint}=require('./rig.cjs')
const {createCanvas}=require('@napi-rs/canvas')
function box(x,y,w,h,r,c,o=null,l=4){g.beginPath();g.roundRect(x,y,w,h,r);if(c){g.fillStyle=c;g.fill()}if(o){g.lineWidth=l;g.strokeStyle=o;g.stroke()}}
function text(str,x,y,size,c,weight=600){g.font=weight+' '+size+'px "Segoe UI", Arial, sans-serif';g.textAlign='center';g.fillStyle=c;g.fillText(str,x,y)}
function toast(x,y,r){
 at(x,y,1,r);path('M-54 42 V-19 C-95 -60 -27 -80 2 -70 C41 -76 88 -51 54 -19 V42 Q50 60 36 57 H-40 Q-54 53 -54 42Z','#ca631e',ink,5)
 path('M-44 42 V-24 C-70 -55 -24 -64 1 -60 C34 -64 68 -49 44 -24 V42Z','#ffd98c',null)
 for(let j=0;j<20;j++)oval(rnd(j)*68-34,rnd(j+99)*82-46,3,2,'#e99848')
 box(-22,-29,46,38,10,'#ffb522','#cf782b',3);box(-21,-32,45,33,8,sun);end()
}
function robot(f){
 const t=f/30,coal='#21353e',off='#fff2ca',mint='#55c6bc',a=S((f-266)/17),fall=C((f-310)/53)
 rect(-350,-400,1300,1800,grad(0,830,'#febb75','#fff2c3','#ffe4aa'))
 for(let i=-1;i<=6;i++)for(let j=-1;j<8;j++)box(i*96,j*96,94,94,5,(i+j)%2?'#f0a65e35':'#ffffff21')
 box(67,63,406,423,68,off,coal,7);box(82,79,376,392,53,grad(80,480,'#71d6e8','#ffffcd'))
 oval(353,187,59,59,'#fff8a5')
 for(let j=0;j<6;j++){let x=96+j*61;box(x,293+rnd(j)*32,55,121,7,'#88bdaf');for(let k=0;k<3;k++)rect(x+9+k*13,348,6,12,off)}
 for(let j=0;j<3;j++){let x=173+j*115+13*sin(t*.4+j);oval(x,239-j*36,58,12,'#fffdec');oval(x,232-j*36,24,17,'#fffdec')}
 rect(265,78,11,365,off);rect(80,269,378,13,off)
 rect(-350,660,1300,800,grad(660,970,'#ffb773','#cf6242'))
 for(let j=0;j<9;j++)rect(-200,714+j*60,1000,4,'#95382447')
 const shake=sin(f*3)*6*S((f-202)/60)*(1-a)
 at(270+shake,409+sin(t*5)*5-17*a+S((f-362)/6)*26,1,.05*sin(t*4)+.15*fall)
 box(-84,97,168,174,51,mint,coal,7)
 for(let m of [-1,1]){
 const root=[m*77,158],hand=[m*(153+29*a),163+sin(t*4)*16-219*a+fall*91],elbow=joint(root,hand,112,106,m)
 pen.line([root,elbow,hand],coal,29);line([root,elbow,hand],'#749d98',14)
 oval(...elbow,25,25,mint,coal,5);oval(...hand,34,32,off,coal,6);oval(...hand,16,15,'#ed5f35',coal,4)
 }
 line([[0,-95],[0,-151]],coal,9);oval(0,-153,18,18,f>224?red:gold,coal,5)
 for(let m of [-1,1])box(m*138-22,-47,44,94,19,'#ff6e36',coal,6)
 box(-139,-115,278,234,72,mint,coal,7)
 box(-135,-113,270,209,71,off,coal,4)
 box(-115,-82,230,149,50,'#113137',coal,5)
 for(let m of [-1,1]){
 let blink=min(1,...[52,103,251,362].map(k=>abs(f-k)/4))
 at(m*49,-24+11*sin(t*3)-a*14+fall*21,1,0,max(.08,blink))
 if(f>363){line([[-15,-10],[15,11]],gold,7);line([[15,-10],[-15,11]],gold,7)}
 else {oval(0,0,13+8*a,21+4*a,ice);glow(0,0,41,ice,.32)}
 end()}
 if(f>232)oval(0,29,11,12,gold);else path('M-17 20 Q0 39 17 20',null,ice,6)
 end()
 oval(270,723,195,32,'#7f332d77')
 at(270+shake,649,1+.07*sin(PI*a),0,1-.16*sin(PI*a))
 box(-143,53,286,25,11,coal)
 box(-156,-69,312,141,42,'#e24c35',coal,7);box(-151,-65,302,107,39,'#ff7840')
 box(-120,-78,240,40,18,off,coal,6);box(-104,-68,208,19,10,coal)
 box(-85,-17,170,41,15,coal)
 for(let i=0;i<7;i++)box(-71+i*21,-9,15,24,4,i<floor(f%270/37)&&f<270?gold:'#526267')
 end()
 let launch=C((f-265)/98),u=launch
 if(f<363){let y=538-307*u-282*4*u*(1-u)
 if(f<266)y=557+20*S((f-40)/74)+shake*.6
 at(0,0);if(f<267){g.beginPath();g.rect(0,0,540,590);g.clip()}
 toast(270+63*sin(u*PI),y,u*TAU*1.52);end()}
 else toast(305,240+sin(t*5)*6+24*S((f-362)/6),PI+.19)
 if(f>266)for(let j=0;j<56;j++){let u=(f-266)/111,x=270+(rnd(j)-.5)*944*u,y=580-(800+850*rnd(j+55))*u+1450*u*u
 at(x,y,.6+rnd(j),t*11);box(-4,-6,9,13,2,j%2?'#ce6923':gold,ink,1);end()}
 if(f>358)for(let i=0;i<5;i++){let a=t*3+i*1.256;star(270+161*cos(a),273+51*sin(a),14,gold,a)}
}
const floor=Math.floor
// Lit spherical surfaces with their own texture coordinates. Stored once and projected at each distance.
let spheres={}
function globe(id){
 if(spheres[id])return spheres[id]
 const n=900,c=createCanvas(n,n),d=c.getContext('2d'),im=d.createImageData(n,n)
 for(let i=0;i<n*n;i++){
 let x=i%n*2/n-1,y=floor(i/n)*2/n-1,z=Math.sqrt(1-x*x-y*y)
 if(!(z>=0))continue
 let a=Math.atan2(x,z),b=Math.asin(y),v=b+.024*sin(12*a+18*b)+.01*cos(29*a+91*b),h=sin(v*63)+.32*sin(v*174)+.18*cos(v*511)
 let rgb
 if(id===0){
 let q=sin(a*4+b*2)+sin(b*7-a*3)+cos(b*2-a*6)+sin(18*v+4*a)*.52+sin(103*b+104*a)*.15
 rgb=q>.52?[69,145,124]:[20,95+q*7,186]
 if(abs(y)>.92||sin(24*v+4*sin(3*a+5*b))+sin(43*b+a*7)+sin(v*95)>1.49)rgb=[214,236,255]
 }else if(id===1){
 let spot=((a-.25)/.29)**2+((b-.29)/.134)**2
 rgb=spot<1?[223,104+spot*33,63]:[220+25*h,165+45*h,129+45*h]
 }else if(id===2)rgb=[224+h*10,185+13*h,122+15*h]
 else rgb=[47+h*6,105+h*10,241+h*9]
 let light=.065+.99*Math.pow(max(0,-x*.75-y*.39+z*.46),.68),rim=pow(1-z,3)*max(0,.39-x-y*.33)
 for(let k=0;k<3;k++)im.data[4*i+k]=rgb[k]*light+[2,5,16][k]+rim*[118,186,230][k]
 im.data[4*i+3]=255
 }
 d.putImageData(im,0,0);spheres[id]=c;return c
}
function solar(f){
 const t=f/30
 rect(-360,-450,1300,1800,grad(0,960,'#030815','#111633','#020714'))
 glow(400,326,580,'#2c317b',.4);glow(30,666,441,'#0e6980',.25)
 for(let i=0;i<395;i++){let u=(rnd(i)+t*.11)%1,a=rnd(i+77)*TAU,r=14+u*u*701
 let x=270+r*cos(a),y=455+r*sin(a)
 if(x< -100||x>640||y< -90||y>1030)continue
 let l=(1+24*S((f-284)/58)*(1-S((f-341)/31)))*u
 line([[x,y],[x+l*cos(a),y+l*sin(a)]],i%4?'#a2bfedaa':'#fffedd',.5+u*1.25)}
 let index=[112,203,291,363,450].findIndex(x=>x>f),first=[0,112,203,291,363][index],last=[112,203,291,363,450][index],u=(f-first)/(last-first)
 let vis=S(u*7)*(index===4?1:1-S((u-.83)*6))
 if(index<4){
 let r=([327,232,138,169][index])*(1-.33*u),x=270+(index?279*(1-E(u*4)):-132+84*S(u))-330*S((u-.81)*5.35),y=433+(index?0:198*(1-E(u*1.25)))
 at(x,y,r/200,-.23+.14*u)
 glow(-80,-70,325,index===2?'#f9ca8d':'#3e94ff',.46)
 const rings=()=>{for(let k=0;k<33;k++){if(k===19||k===20)continue
 oval(0,0,226+5.2*k,59+1.23*k,null,k%4?'#e7d6acbb':'#a2998a88',4)}}
 if(index===2)rings()
 g.drawImage(globe(index),-200,-200,400,400)
 if(index===2){g.save();g.beginPath();g.rect(-420,0,840,180);g.clip();rings();g.restore()}
 end()
 }else{
 glow(266,441,268,'#04a8ff',.29)
 for(let i=0;i<31;i++){
 let a=i/31*TAU+t*.12;line([[270+154*cos(a),445+133*sin(a)],[270+182*cos(a+.1),445+161*sin(a+.1)]],'#65cfeebb',2)}
 oval(270,445,175,154,null,ice,2)
 glow(270,445,87,'#ffb441');star(270,445,25,sun)
 let x=290+208*E(u*.94),y=445-(x-290)*.62
 line([[270,445],[x,y]],'#ffd675',1.8);star(x,y,11,'white');glow(x,y,35,ice)
 }
 at(0,0);alpha(vis)
 text(['ЗЕМЛЯ','ЮПИТЕР','САТУРН','НЕПТУН','ГЕЛИОПАУЗА'][index],270,756,39,'#f6fcff',700)
 text(['1 а. е.','5,2 а. е.','9,5 а. е.','30 а. е.','≈ 122 а. е.'][index],270,177,49,'#f8f2d9',400)
 text(index===4?'ПЕРЕСЕЧЕНИЕ «ВОЯДЖЕРОМ-1»':'СРЕДНЕЕ РАССТОЯНИЕ ОТ СОЛНЦА',270,209,14,ice)
 text(index===4?'Граница солнечного ветра':'Схема без соблюдения масштаба',270,797,17,'#bdc9df',400)
 end()
}
function pulse(f){
 let t=f/30,light=S((f-55)/53),open=S((f-94)/61)*(1-S((f-170)/35)),turn=S((f-199)/100)
 rect(-400,-550,1420,2000,grad(0,960,'#0b0b0e','#232326','#101012'))
 glow(260,415,497,'#d7c7b1',.16+.1*light);glow(270,664,260,'#000000',.96,.29)
 let v=S((f-167)/46)*(1-S((f-270)/44))
 at(270+v*93,459-21*S((f-336)/56),.93+.63*(1-S(f/96))+v*1.13,-.29+.29*S(f/146)+.11*sin(t*2)*(1-turn))
 let tilt=.38+.21*light+.28*v-.1*sin(t*1.5)
 at(0,0,1,0,tilt)
 function metal(r,y,col){
 let q=g.createLinearGradient(-r,0,r,0);col.forEach((s,i)=>q.addColorStop(i/(col.length-1),s));return q}
 const alloy=['#212125','#999891','#3c3b39','#565554','#171718','#27272a','#8e8f91','#393939','#1e2022','#c9c4bd','#232425']
 function drum(y,r,height,color){
 oval(0,y+height,r,r,color);rect(-r,y,r*2,height,color);oval(0,y,r,r,'#131416','#a8aba9',2)
 }
 drum(148,185,34,metal(185,0,alloy))
 drum(128-75*open,182,32,metal(182,0,alloy))
 oval(0,123-75*open,176,175,null,'#ff5016',6+sin(t*7)*2)
 glow(0,115,266,'#ff5a22',.14+.15*open)
 drum(-98-172*open,178,205,metal(178,0,alloy))
 for(let i=-31;i<32;i++){
 let a=(i/31)*1.5,xx=176*sin(a),yy=175*cos(a)-91-172*open
 line([[xx,yy],[xx,yy+189]],'#030406ad',2.4*cos(a));line([[xx+1.6,yy],[xx+1.6,yy+189]],'#ffffff40',.82*cos(a))}
 g.translate(0,-103-172*open)
 oval(0,0,178,178,metal(178,0,alloy),'#c4c0b9',2)
 oval(0,0,165,165,grad(-160,160,'#292929','#121315'),'#0d0e0e',3)
 for(let i=0;i<56;i++){
 let a=PI*.79+i*PI*1.42/55,b=135+(i%5===0?13:6)
 line([[128*cos(a),128*sin(a)],[b*cos(a),b*sin(a)]],i<9+turn*36?'#fe6934':'#757678',i%5===0?4:2)}
 let a=PI*.79+(9+turn*36)*PI*1.42/55
 glow(cos(a)*108,sin(a)*108,28,'#ff3e05',.84);oval(cos(a)*108,sin(a)*108,7,7,'#ff7839')
 text('F / 01',0,10,25,'#ede7df',500)
 end();end()
 rect(-200,-350,970,1670,'rgba(0,0,0,'+(.36*(1-light))+')')
 let k=S((f-342)/43)
 at(0,0);alpha(k);text('FORM  /  01',270,764+21*(1-k),52,'#f5f2e9',500);end()
 at(0,0);alpha(S((f-371)/26));text('КОНТРОЛЛЕР ГРОМКОСТИ',270,812,15,'#ff8650',600);end()
 if(f<185){let u=S((f%100)/17)*(1-S((f%100-78)/19))
 at(0,0);alpha(u);text(['КАСАНИЕ','КОНСТРУКЦИЯ','ТОЧНОСТЬ','ЗВУК'][floor(f/100)],270,825,17,'#efe8df');end()}
 for(let i=0;i<42;i++)rect(104+i*8,104,4,3+abs(sin(i*.33+t*3)*cos(i*.22+t))*22,'#f45c2b')
}
function frame(f,[zoom,x,y,a],p){
 at(270,480,zoom,a);g.translate(-x,-y)
 ;({solar,robot,pulse})[p.scene](f)
 end()
}
module.exports={frame}
