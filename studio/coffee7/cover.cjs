// Standalone social cover, rendered from the approved scene and character art.
const fs=require('node:fs')
const {cv,g,start}=require('./src/stage.cjs')
const {frame,art}=require('./src/scenes/coffee.cjs')
const {bg,bar,machine,mug,bot,kira,star,txt,b,sky}=art
start()
frame(252)
bg()
g.fillStyle=sky(0,600,'#280f32f5','#3f153a30')
g.fillRect(0,0,540,960)
machine(364,623,.94,0)
kira(-103,327,500,true)
bar(808)
bot(387,329,292,1)
mug(177,840,201,'#ffca30')
star(87,670,20)
star(269,740,13)
function title(s,y,h,color,limit){
 g.save()
 g.textAlign='center';g.textBaseline='middle'
 g.font='900 '+h+'px "Segoe UI"'
 g.translate(270,y)
 g.scale(Math.min(1,limit/g.measureText(s).width),1)
 g.strokeStyle='#25132c';g.lineWidth=17
 g.strokeText(s,0,6);g.strokeText(s,0,0)
 g.fillStyle=color;g.fillText(s,0,0);g.restore()
}
b(107,51,326,50,24,'#1c1730','#5bffe2',3)
txt('НЕЙРООФИС  ·  07',270,76,26,'#7cffe1','Segoe UI',285)
title('УМНЫЙ',166,88,'#fff3d4',406)
title('КОФЕЙНЫЙ',247,89,'#ffda45',462)
title('АВТОМАТ',329,89,'#ffda45',432)
star(49,153,16,'#ffda45');star(484,137,19,'#ffda45')
fs.writeFileSync('out/cover.png',cv.toBuffer('image/png'))
