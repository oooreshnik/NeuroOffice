process.env.WIDTH=1800
const {createCanvas}=require('@napi-rs/canvas'),fs=require('fs')
const {cv,g,at,end,rect,oval,star,grad,glow}=require('./src/stage.cjs')
const {vera,pasha,chatik,text,box,ink,cream,petrol}=require('./src/scenes/office-cast.cjs')
g.lineJoin=g.lineCap='round';g.scale(1.5,1.5)
const cards=[
 ['Вера','Руководитель','#ff9573','#ffd9aa',vera,{gest:1,tilt:-.08,raise:.5},1.26],
 ['Чатик','ИИ-ассистент','#63daca','#d0ffe1',chatik,{gest:.96,look:-.22,raise:.6,tilt:.06},1.38],
 ['Паша','Курьер','#b5a2ff','#f4ddff',pasha,{look:-.55,raise:.4,tilt:.04},1.17]]
rect(0,0,1200,650,'#1d192c')
g.textAlign='left';g.font='900 57px "Segoe UI", Arial';g.fillStyle=cream;g.fillText('НЕЙРООФИС',31,74)
g.textAlign='right';g.font='600 21px "Segoe UI", Arial';g.fillStyle='#b8afc9';g.fillText('01    /    «Я ЗА!»',1164,66)
for(let [i,[name,job,c,a,draw,o,s]] of cards.entries()){
 at(30+i*386,104)
 box(0,0,366,513,25,grad(0,410,c,a),null);g.clip()
 for(let j=0;j<20;j++)rect(-5,15+j*23,385,1,'#ffffff2e')
 oval(182,238,157,157,'#ffffff42');star(42,98,13,'#fff6de');star(327,57,6,cream)
 at([162,161,188][i],i===1?197:174,s*[.94,.92,1][i]);draw(1.22,o);end()
 rect(0,405,366,113,'#fff8eb')
 text(name,183,456,41,ink,800);text(job,183,489,21,'#594e64',500)
 end()
}
const out=createCanvas(1800,975);out.getContext('2d').drawImage(cv,0,0)
fs.writeFileSync('out/office-cast.png',out.toBuffer('image/png'))
