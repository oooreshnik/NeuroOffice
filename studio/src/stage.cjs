const {createCanvas,Path2D}=require('@napi-rs/canvas')
const THREE=require('three')
const {Pen,mix,fxBurst}=require('./toon.ts')
const {clamp01:C,smooth:S,easeOut:E}=require('./motion.ts')
const {sin,cos,abs,PI,pow,exp,max,min,sqrt}=Math, TAU=2*PI
const rnd=i=>((sin(i*127.1+489.73)*43758.54)%1+1)%1
const W=+(process.env.WIDTH||1440), H=W/9*16
const cv=createCanvas(W,H),g=cv.getContext('2d'),pen=new Pen(g); pen.ol=4
const ink='#160f27',gold='#ffd46b',sun='#fff6b8',ice='#80ffff',red='#ff3e34'
function start(){g.resetTransform();g.globalAlpha=1;g.scale(W/540,W/540);g.lineCap='round';g.lineJoin='round'}
function at(x,y,s=1,a=0,sy=s){g.save();g.translate(x,y);g.rotate(a);g.scale(s,sy)}
function end(){g.restore()}
function alpha(k){g.globalAlpha*=C(k)}
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function grad(y,Y,...cols){let c=g.createLinearGradient(0,y,0,Y);cols.forEach((v,i)=>c.addColorStop(i/(cols.length-1),v));return c}
function path(d,c,o=ink,w=4){let p=new Path2D(d);if(c){g.fillStyle=c;g.fill(p)}if(o&&w){g.strokeStyle=o;g.lineWidth=w;g.stroke(p)}}
function line(pts,c,w=2){pen.stroke(pts,w,c)}
function poly(pts,c,o=null,w=1){pen.path(pts,true);if(c){g.fillStyle=c;g.fill()}if(o){g.lineWidth=w;g.strokeStyle=o;g.stroke()}}
function oval(x,y,rx,ry,c,o=null,w=3){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);if(c){g.fillStyle=c;g.fill()}if(o){g.lineWidth=w;g.strokeStyle=o;g.stroke()}}
function glow(x,y,r,c,a=.7,sy=1){at(x,y,1,0,sy);alpha(a);let q=g.createRadialGradient(0,0,0,0,0,r);q.addColorStop(0,c);q.addColorStop(.36,c+'77');q.addColorStop(1,c+'00');rect(-r,-r,2*r,2*r,q);end()}
function star(x,y,r,c,angle=0){at(x,y,r/10,angle);path('M0 -15 Q1 -1 10 0 Q1 1 0 15 Q-1 1 -10 0 Q-1 -1 0 -15',c,null);end()}
function gem(x,y,r,c=ice){at(x,y,r/10);path('M0 -14 L10 0 0 14 -10 0Z',c,ink,2);path('M0 -11 L0 0 -8 0Z','#ffffff',null);path('M0 0 L8 0 0 11Z','#1b286099',null);end()}
function fire(x,y,s,t,i){at(x,y,s);glow(0,-24,120,'#ff6326',.72);glow(0,-17,50,'#ffae22',.85)
 for(let j=0;j<3;j++){at(0,0,1-j*.25,0,1-j*.27);let a=sin(t*12+i+j)*11
 path(`M-12 0 Q-26 -12 -13 -36 Q-15 -19 -7 -23 Q-12 -40 ${a+2} ${-64+7*sin(t*16+i)} Q${a-4} -39 9 -26 L15 -40 Q24 -14 10 0Z`,['#ff622a','#ffce46','#fffdd1'][j],null);end()}
 for(let j=0;j<6;j++){let u=(t*1.1+rnd(j+i))%1;oval(16*sin(4*u+j*7),-20-u*70,1.6*(1-u),3*(1-u),gold)}end()}
// Camera projects a stone causeway and the two rows of lanterns in world units.
const camera=new THREE.PerspectiveCamera(2*Math.atan(480/850)*180/PI,9/16,1,8000)
const v=new THREE.Vector3()
function project(x,y,z){v.set(x,y,z).project(camera);return [270+270*v.x,480-480*v.y]}
const {loadImage}=require('@napi-rs/canvas')
let sky
async function prepare(file){if(file)sky=await loadImage(file)}
// Project the sides of stepped parapets separately to expose their depth in tracking shots.
function stone(x,y,z,w,h,d){
 const corners=[[x,y,z],[x+w,y,z],[x+w,y,z-d],[x,y,z-d]]
 const top=corners.map(v=>project(...v)),low=corners.map(([a,b,c])=>project(a,b-h,c))
 for(let i of [1,3,0]){
 let n=(i+1)%4
 poly([top[i],top[n],low[n],low[i]],i?'#17233b':'#29405a','#101d34',2)}
 poly(top,'#5e8294','#192537',1.8);line(top.slice(0,2),'#b2d8d6',1.7)
}
function world(t,travel,loot){
 rect(-500,-600,1600,2200,'#08132e')
 g.drawImage(sky,-358-travel*.073,0,1080,605)
 rect(-390,215,1290,345,grad(215,560,'#09417000','#5c78a444','#94bacaad'))
 for(let i=0;i<60;i++){let x=rnd(i)*1020-200-travel*.038,y=rnd(i+92)*358-80
 star(x,y,1.3+sin(i+t*2),'#befffa')}
 // Lanterns and iron chains over the abyss.
 for(let i=0;i<8;i++){
 let x=i*416+30-travel*.53
 if(x>850||x< -600)continue
 at(x,534)
 path('M0 -177 Q209 -12 416 -177',null,'#233047',5)
 for(let j=0;j<20;j++){let u=j/20;oval(416*u,-177+330*u*(1-u),8,5,null,'#14223a',2)}
 path('M-28 24 L-24 -135 -36 -151 -15 -157 -8 -220 0 -255 12 -218 17 -157 36 -151 24 -135 28 24Z','#192941','#122038',3)
 line([[-17,-133],[-13,-11]],'#41627c',5)
 path('M-17 -126 H17 L21 -14 5 -34 -13 -3Z','#87243d','#141634',3)
 gem(0,-95,8,gold);glow(0,-172,66,'#ff9944',.85);gem(0,-172,12,gold);end()
 }
 camera.position.set(travel,200,850);camera.updateMatrixWorld()
 rect(-300,552,1150,1000,grad(552,1040,'#6168a0','#363458','#15142d'))
 for(let j=-7;j<=3;j++){let z=j*190,w=180,scale=850/(850-z)
 for(let i=-12;i<13;i++){
 let x=(i+(j%2)*.5)*w+Math.floor(travel/w)*w,k=i+Math.floor(travel/w)+j*81
 let A=project(x,0,z),B=project(x+w,0,z),D=project(x,0,z-190),F=project(x+w,0,z-190)
 if(A[0]>870&&D[0]>870||B[0]<-240&&F[0]<-240)continue
 let color=mix('#19233b','#405572',rnd(k)*.82);color=mix(color,'#9894c8',C((-j-1)/18)*.9)
 poly([A,B,F,D],color,'#1a1b37',3*scale)
 line([[A[0]+3,A[1]-3*scale],[B[0]-3,B[1]-3*scale]],'#a4a8d87d',3*scale)
 for(let m=0;m<4;m++){let X=x+16+rnd(k*4+m)*112,Z=z-20-rnd(k*71+m)*140
 line([project(X,0,Z),project(X+12+23*rnd(k+m),0,Z)],'#15183340',2*scale)}
 if(rnd(k+271)>.62)line([project(x+60,0,z),project(x+87,0,z-74),project(x+81,0,z-94),project(x+119,0,z-144)],'#1518338a',2*scale)
 }}
 rect(-300,540,1150,125,grad(540,665,'#6089a4','#597fb000'))
 for(let j=-5;j<15;j++){
 let x=194*j;stone(x,65,-850,193,70,100);stone(x-3,77,-834,198,13,123)
 if(j%2===0)stone(x,119,-854,105,43,86)
 }
 glow(270,625,405,'#74faff',.21,.17)
 for(let k=0;k<32;k++){
 const x=(rnd(k)*2012-travel*1.14+2080)%1006-175,y=706+rnd(k+24)*285
 line([[x,y],[x+5+19*rnd(k+6),y]],'#71bcdd44',2)
 }
 for(let i=-2;i<=7;i++){let x=i*492+27-travel*.72;if(x< -220||x>790)continue
 at(x,600,.88);oval(0,0,85,11,'#18142e77');glow(0,0,155,'#ff7538',.52,.23)
 path('M-39 0 L-35 -14 -23 -23 -19 -86 -29 -102 H29 L19 -86 23 -23 35 -14 39 0Z','#363152',ink,4)
 rect(-14,-83,9,65,'#645977');rect(7,-83,8,65,'#211d37')
 fire(0,-128,1,t,i);path('M-46 -132 H46 L26 -96 H-26Z','#6e3750',ink,5);rect(-43,-130,86,6,'#ffb04e');gem(0,-111,10,gold);end()}
 if(loot){at(0,0);alpha(loot);rect(-200,-200,960,1420,'#270b34a8');glow(287,500,532,'#fc5427',.56);end()}
}
module.exports={background:()=>sky,prepare,cv,g,pen,start,at,end,alpha,rect,grad,path,line,poly,oval,glow,star,gem,world,C,S,E,mix,fxBurst,ink,gold,sun,ice,red,rnd,TAU,PI,sin,cos,abs,pow,exp,max,min,sqrt,W,H}
