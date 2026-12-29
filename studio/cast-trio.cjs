/* node cast-trio.cjs [--movie]   (from studio/) */
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const cast=require('./src/cast/index.cjs')
const out=path.join(__dirname,'../universe/trio')
const names=['Вера','Чатик','Паша'],paper='#21162f'
const colors=[['#ff9b80','#ffe2ab'],['#67dcca','#baf8da'],['#ac9af9','#ead2ff']]
const size=620, pad=18, label=84
const W=size*3+4*pad,H=size+2*pad+label
function pose(i,t){
 const wave=t*Math.PI/3
 const beat=(c,w)=>Math.exp(-((t-c)**2)/(w*w))
 const blink= Math.max(beat([1.37,2.1,1.04][i],.058),beat([4.3,4.96,3.8][i],.061))
 const speak=beat(1+i*1.72,.45)
 const mouth=speak*(.6+.38*Math.sin(24*t+i))
 return {blink:blink>.88?1:blink,look:Math.sin(wave*2+i),talk:mouth>.11?mouth:0,
  bob:Math.sin(wave*3+i),tilt:.6*Math.sin(wave*2+i)+.28*Math.sin(wave*5),
  brow:.85*Math.cos(wave*3+i),gesture:Math.sin(wave*(i===0?4:9))*(i===0?1:beat(2.7,.96)),
  lift:i===2?beat(4.37,.57):.45-.43*Math.cos(wave*3)}
}
function drawBoard(canvas,t){
 const g=canvas.getContext('2d')
 g.fillStyle=paper;g.fillRect(0,0,W,H)
 for(const [i,id] of cast.animatedIds.entries()){
  g.save()
  g.translate(pad+(size+pad)*i,pad)
  g.beginPath();g.roundRect(0,0,size,size+label,22);g.clip()
  let bg=g.createLinearGradient(0,0,size*.35,size)
  colors[i].forEach((c,j)=>bg.addColorStop(j,c))
  g.fillStyle=bg;g.fillRect(0,0,size,size)
  g.fillStyle='#fffbec40';g.beginPath();g.arc(310,320,273,0,Math.PI*2);g.fill()
  g.fillStyle='#fff9e627'
  for(let j=0;j<size;j+=32){g.fillRect(j,0,1.4,size);g.fillRect(0,j,size,1.4)}
  for(const [x,y,r] of [[68,124,15],[549,73,21],[509,109,8],[42,375,10]]){
   g.save();g.translate(x,y);let s=r*(t===null?1:1+.16*Math.sin(t*Math.PI+x));g.scale(s,s*1.45)
   g.fillStyle='#fffde6';g.beginPath();g.moveTo(0,-1)
   g.quadraticCurveTo(.13,-.1,1,0);g.quadraticCurveTo(.13,.1,0,1)
   g.quadraticCurveTo(-.13,.1,-1,0);g.quadraticCurveTo(-.13,-.1,0,-1)
   g.fill();g.restore()
  }
  cast.draw(g,id,{size,...(t===null?{}:pose(i,t))})
  g.fillStyle='#fff8e9';g.fillRect(0,size,size,label)
  g.fillStyle=paper;g.textAlign='center';g.textBaseline='middle'
  g.font='900 48px "Arial Black","Segoe UI",sans-serif';g.fillText(names[i],size/2,size+label/2-2)
  g.restore()
 }
}
const pixels=c=>c.getContext('2d').getImageData(0,0,c.width,c.height).data
async function render(){
 fs.mkdirSync(out,{recursive:true})
 const sheet=createCanvas(W,H)
 if(process.argv.includes('--movie')){
  for(let f=0;f<180;f++){
   drawBoard(sheet,f/30)
   const b=sheet.data()
   for(let n=0;n<b.length;)n+=fs.writeSync(1,b,n,b.length-n)
  }
  return
 }
 assert.equal(new Set(cast.ids).size,11)
 for(const id of cast.animatedIds){
  const layers=cast.parts(id)
  assert.equal(layers.length,new Set(layers).size)
  for(const name of ['head','eyes','mouth'])assert(layers.includes(name))
  const png=createCanvas(1448,1448),g=png.getContext('2d')
  cast.draw(g,id,{size:1448})
  const svg=cast.svg(id,{size:1448})
  assert(!/<image|data:|script|href=/.test(svg))
  const other=createCanvas(1448,1448)
  other.getContext('2d').drawImage(await loadImage(Buffer.from(svg)),0,0)
  const a=pixels(png),b=pixels(other)
  let err=0
  for(let k=0;k<a.length;k++)err+=Math.abs(a[k]-b[k])
  console.log(id,layers.length,'layers, MAE',err/a.length)
  assert(err/a.length<4)
  assert.equal(a[3],0)
  for(const d of [-1,1]){
   const c=createCanvas(362,362),q=c.getContext('2d')
   cast.draw(q,id,{size:362,tilt:d,gesture:d,blink:d,look:d,bob:d,lift:1,talk:1})
   const data=pixels(c)
   for(let k=0;k<362;k++){
    for(let edge of [k,362*k,362*k+361])assert.equal(data[4*edge+3],0,id+' clipped at '+edge)
   }
   q.clearRect(0,0,362,362)
   cast.draw(q,id,{only:['mouth'],flip:true})
   assert(pixels(c).some(x=>x>0))
  }
  fs.writeFileSync(path.join(out,id+'.svg'),svg)
  fs.writeFileSync(path.join(out,id+'.png'),png.toBuffer('image/png'))
 }
 drawBoard(sheet,null)
 fs.writeFileSync(path.join(out,'trio.png'),sheet.toBuffer('image/png'))
}
render().catch(e=>{console.error(e);process.exitCode=1})
