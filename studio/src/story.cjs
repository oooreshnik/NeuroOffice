const {cv,g,pen,start,at,end,alpha,rect,grad,path,line,poly,oval,glow,star,gem,world,C,S,E,mix,fxBurst,ink,gold,sun,ice,red,rnd,TAU,PI,sin,cos,abs,pow,exp,max,min,sqrt,W,H}=require('./stage.cjs')
const {hero,demon,crown}=require('./cast.cjs')
function burst(x,y,d,boss){
 if(d<0||d>1.3)return
 let s=boss?1.7:1,u=C(d/.38)
 at(x,y,s);glow(0,0,234,'#37ffff',.95*(1-u))
 if(u<1){at(-250,-250);alpha((1-u)*.52);fxBurst(pen,u,'#fffac9',13,39,212);end()}
 for(let j=0;j<(boss?62:28);j++){
 let a=rnd(j)*TAU,v=(110+290*rnd(j+153)),l=d*(1.06+rnd(j+6)*.6)
 let X=cos(a)*v*l+54*l,Y=sin(a)*v*l-174*l+510*l*l
 at(X,Y,.42+.7*rnd(j+362),j+d*(j%2?7:-9));alpha(1-S((d-.29)/.58))
 if(j%4===0)path('M-16 -5 Q-22 -15 -25 -5 Q-30 4 -19 6 H15 Q25 16 24 3 Q28 -9 16 -5Z','#fff2c7',ink,3)
 else if(j%4===2)poly([[0,-10],[8,3],[-6,13],[-9,-5]],j%3?'#834273':'#ed5462',ink,2)
 else star(0,0,3+rnd(j)*9,j%3?ice:gold)
 end()}
 end()
}
function slash(x,y,d,big){
 if(d<-.105||d>.3)return
 let u=C((d+.105)/.405)
 at(x,y,big?1.53:1,-1.34+2.25*E(u),big?1.39:.93);alpha(1-S((u-.35)/.65))
 path('M-42 -188 C214 -212 333 -31 194 147 Q229 15 134 -45 Q84 -99 -42 -188','#19b8ff88',null)
 path('M-76 -179 C171 -239 329 -40 179 158 C274 -46 130 -184 -76 -179',ice,null)
 path('M-12 -182 C198 -195 288 1 199 128 C265 -46 140 -182 -12 -182','white',null)
 path('M89 -189 Q290 -139 232 107',null,'#baffff',3);end()
}
function frame(f,cam,project){
 const hits=project.hits
 let t=f/30,ds=hits.map(n=>(f-n)/30),d=ds.reduce((a,b)=>abs(a)<abs(b)?a:b)
 let big=f>=175,walk=1-S((f-154)/28),charge=S((f-187)/50)*(1-S((f-241)/11)),loot=S((f-291)/28)
 let travel=min(f,157)*6.5+150*S((f-148)/60)+max(0,f-205)*.35
 let wind=S((d+(big?.46:.29))/(big?.33:.19))*(1-S((d+.1)/.11)),hit=S((d+.1)/.15)*(1-S((d-.07)/.21)),recover=S((d-.07)/.21)*(1-S((d-.28)/.19))
 let jump=sin(PI*C((f-219)/32)),hx=144+13*sin(t*4)*walk+hit*34+recover*32+58*jump+128*S((f-307)/57),hy=697-199*jump
 let [zoom,tx,ty,roll]=cam
 let kick=d>=0?max(0,1-30*d/8)*(Math.floor(f)%2?1:-1)*(big?1.5:1):0
 if(f>=410)kick=exp(-(f-410)/3)*(f%2?1:-1)*.52
 at(270+kick*7,480+kick*10,zoom,roll+.018*kick);g.translate(-tx,-ty)
 world(t,travel,loot)
 if(f<168){
 for(let j=0;j<20;j++){let x=(rnd(j)*1750-travel*1.6+2250)%910-145,y=478+rnd(j+35)*270
 line([[x,y],[x+40*rnd(j),y]],'#b5faff48',1.45)}
 }
 // Anticipation: broken seal rises behind the boss.
 if(f>169&&f<248){
 let u=S((f-169)/17)*(1-S((f-240)/8));at(336,411,1,.43*t);alpha(u)
 glow(0,0,320,'#ff4321',.56)
 for(let r of [169,181,190])oval(0,0,r,r,null,'#fc9261',1.6)
 for(let i=0;i<32;i++){at(0,0,1,TAU*i/32);poly([[-5,-173],[0,i%4?-187:-219],[5,-173]],'#ffc977');end()}
 end()}
 // Reflected magic across the stone
 glow(hx+76,691,181,'#16dfff',.2+.65*charge,.18)
 for(let j=0;j<16;j++){let x=hx+41+sin(t*3+j)*46,y=703+7*j
 line([[x,y],[x+20+sin(t*3+j)*16,y]],'#9eefff40',1.6)}
 
 for(let i=0;i<60;i++){
 let x=((rnd(i)*2200-travel*.83+t*9+1540)%1100)-255,y=800-((rnd(i+752)*900+t*32)%920)
 oval(x+sin(i+t)*7,y,1+rnd(i),1.2+rnd(i)*1.5,i%3?'#f7fdc18a':'#ffa24c')}
 // skeleton packs
 for(let j=0;j<4;j++){
 let dt=ds[j],x=362-max(-360,min(0,dt*261)),y=676+(j%2)*18
 if(dt<0&&x<740){
 if(j===0||j===3){oval(x+63,y-42,69,11,'#18132b99');at(x+63,y-42,.91);demon(t+.3,j+29);end()}
 oval(x,y,79,14,'#140f29bb');at(x,y,1.08+.065*sin(j*91),-.04);demon(t,j);end()}
 }
 let rise=E((f-173)/28),roar=S((f-177)/10)*(1-S((f-211)/20))
 if(f>173&&f<243){
 let x=353-38*S((f-215)/27),y=642
 glow(x,630,245,'#ed1546',rise*.88,.36);oval(x,y,156*rise,25*rise,'#150c24cc')
 at(x,y,rise*(2.08+.09*sin(t*8)),.035*sin(t*12));demon(t,112,true,roar);end()
 for(let j=0;j<21;j++){let v=((f-173)*.027+rnd(j))%1;glow(x+sin(j*128)*167,622-v*323,7+12*rnd(j+1),'#ff3e29',rise*(1-v))}
 }
 if(f>175&&f<209){
 for(let j=0;j<3;j++){let u=C((f-178-j*5)/18)
 if(u>0&&u<1){at(0,0);alpha((1-u)*.8);oval(335,431,213*u,131*u,null,'#fff2bb',4*(1-u));end()}}
 }
 if(charge>0){glow(hx,hy-138,246,'#00e7ff',charge)
 for(let j=0;j<22;j++){let a=j*7+t*4,r=60+((j*71+t*251)%174);line([[hx+cos(a)*r,hy-126+sin(a)*r],[hx+cos(a-.21)*(r+9),hy-126+sin(a-.21)*(r+9)]],ice,charge*3)}}
 oval(hx,700,110-50*jump,17,'#171025b0');oval(hx,700,67-36*jump,8,'#0e0c25bb')
 // A glint catches the hood before the reveal
 if(f>266&&f<316){
 let u=C((f-266)/35)
 glow(349,658,38+u*94,'#ffb92a',u,.44)
 star(349,644-16*u,3+u*18,sun,t*4)
 for(let i=0;i<14;i++){let a=t*3+i*8,r=(1-u)*90
 star(349+cos(a)*r,643-18*u+sin(a)*r,rnd(i)*4*u,sun,a)}
 }
 // rare drop
 if(f>=297&&f<357){
 let u=C((f-297)/43),y=643-320*E(u)-87*sin(PI*u)+8*sin(t*6),x=345-78*S(u),s=E((f-297)/28)
 at(x,653);alpha(s*(1-S((f-349)/13)))
 glow(0,-150,170,'#ffb121',.75,3.8)
 for(let j=-4;j<=4;j++){let a=j*.05+.04*sin(t*2+j);poly([[-4,0],[a*1140-34,-1150],[a*1140+29,-1150],[6,0]],j%2?'#ffbf3229':'#fff69639')}
 glow(0,0,171,'#ffe646',.91,.15);oval(0,0,79+sin(t*8)*7,11,null,sun,2);end()
 at(x,y-48,s,t*.5);alpha(.74);for(let i=0;i<16;i++){
 at(0,0,1,i*PI/8);poly([[-5,-96],[0,-149-18*cos(t*4+i)],[5,-96]],gold);end()}
 oval(0,0,111,111,null,gold,2);end()
 crown(x,y,1.05*s,cos(t*6)*.12+(1-u)**3*6,t)
 }
 at(hx,hy,1+.046*wind+.073*hit,0,1-.076*wind-.08*hit+.04*jump);hero(t,walk,wind,hit,recover,jump,loot,charge);end()
 if(charge>0||loot>0){
 at(0,0);g.globalCompositeOperation='screen'
 glow(hx+55,hy-259,156,loot>0?'#ff8b16':'#12cfff',.44*max(charge,loot))
 end()}
 if(f>234&&f<247){
 for(let j=0;j<31;j++){
 let a=j*TAU/31, r=180+110*rnd(j)
 line([[300+r*cos(a),430+r*sin(a)],[300+700*cos(a),430+700*sin(a)]],'#befcff88',1+3*rnd(j))}
 }
 slash(hx+22,hy-116,d,big)
 ds.forEach((v,i)=>burst(i===4?323:362,i===4?442:572,v,i===4))
 if(f>296)for(let i=0;i<46;i++){
 let u=((f-297)/63+rnd(i))%1
 let x=274+(rnd(i+11)-.5)*519+sin(t*3+i)*8,y=720-u*544
 at(x,y);alpha(sin(u*PI)*S((f-297)/15));star(0,0,3+6*rnd(i+91),i%3?gold:sun,t+i);end()}
 if(f<162){ // foreground pillars cross only at editorial boundaries
 let x=270+(66-f)*95
 if(x>-130&&x<770){at(x,0,1,.04);rect(-68,-180,136,1490,'#0c1020');rect(-56,-180,8,1490,'#374055');rect(50,-180,4,1490,'#212840');end()}}
 end()
 let vign=g.createRadialGradient(270,475,214,270,475,589);vign.addColorStop(0,'#09051900');vign.addColorStop(1,'#080423aa');rect(0,0,540,960,vign)
 if(d>=0&&d<.11){at(0,0);alpha((big?.74:.38)*(1-d/.11));rect(0,0,540,960,'#d7ffff');end()}
 if(f>242&&f<263){let u=C((f-243)/20);at(0,0);alpha(1-u);oval(311,495,22+E(u)*431,11+E(u)*248,null,ice,9*(1-u));end()}
 if(f>=300&&f<=311)glow(327,515,529,'#fff6b8',.86*sin(PI*(f-300)/11))
 return cv
}
module.exports={frame}
