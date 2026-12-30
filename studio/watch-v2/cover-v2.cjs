process.env.WIDTH=1440
const fs=require('fs')
const st=require('./src/stage.cjs')
const {start,cv,g,at,end,grad,rect,star,glow,oval,path,line}=st
const {box,ink}=require('./src/scenes/duo-cast.cjs')
const art=require('./src/scenes/watch-art.cjs'),{H,P,bot,txt,room,finish,shadow}=art
const {phoneBody,icon}=require('./src/scenes/watch-phone.cjs'),{show,dancer}=require('./src/scenes/watch-show.cjs')
function letter(s,y,h,w,a){
 at(270,y,1,a);g.font='900 '+h+'px "Segoe UI Black", "Segoe UI", Arial'
 g.textAlign='center';g.textBaseline='alphabetic'
 g.scale(w/g.measureText(s).width,1)
 for(let [dy,lw,c] of [[6,30,'#ffb991'],[7,27,'#33052a'],[0,25,'#36032d'],[3,6,'#eb8411'],[0,4,'#ffef58']]){
  g.strokeStyle=c;g.lineWidth=lw;g.strokeText(s,0,dy)
 }
 g.fillStyle=grad(-h*.68,2,'#ffff74','#ffe72c','#ffbe00');g.fillText(s,0,0);end()
}

;(async()=>{
 await st.prepare('media/watch-room.png');art.prepare();start()
 room(1,0,0,1.08,true)
 glow(334,582,478,'#c021c1',.84);glow(103,510,265,'#ffb04e',.7)
 for(let i=0;i<17;i++){
  const x=i*36-12,y=252+90*Math.sin(i/5)
  glow(x,y,30,'#ff9b35',.86);oval(x,y,5,5,'#fff6b8')
 }
 at(361,566,.938,.13)
 phoneBody(0,0,1,0,.2,()=>{show(2.23,.84)},false)
 end()
 bot(.31,P,138,594,1.37,{brow:-.38,asym:1,shock:1,down:-.54,tilt:-.14,look:.97,drop:1,m:.46,round:.96,glint:.34,left:[-64,71,'palm',.09],right:[83,75,'point',.41]})
 bot(1.38,H,307,814,.925,{tilt:.13,look:-.9,smile:1,gesture:.8,lift:.88})
 glow(242,164,304,'#f99328',.76,.81)
 letter('КТО ЭТО',106,105,407,-.042)
 letter('СМОТРИТ?',204,106,482,-.042)
 at(270,253,1,-.042)
 box(-158,-26,316,52,25,'#37072d','#ffbf9d',3)
 g.font='900 30px "Segoe UI Black", "Segoe UI"';g.fillStyle='#fff9e4';g.textAlign='center';g.fillText('НЕЙРООФИС',0,10)
 for(let s of [-1,1]){at(173*s,0,s,0,1);path('M0 0L42 -7V5ZM0 -9L32 -26L35 -19ZM0 10L32 27L35 20Z','#ffec35',null);end()}
 end()
 for(let [x,y,r] of [[43,70,19],[485,56,18],[105,350,18],[449,360,14],[464,792,11],[153,881,17]]){
 glow(x,y,r*3,'#ffbc17',.9);star(x,y,r,'#ffffa2',.2)}
 at(152,401,1,-.45);for(let i=-1;i<=1;i++){at(0,0,1,i*.49);path('M-3 -17L-8 -55H8L3 -17Z','#ffed47','#5e2644',2.8);end()}end()
 fs.writeFileSync('out/cover.png',cv.toBuffer('image/png'))
})()
