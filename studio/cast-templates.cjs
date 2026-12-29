// Run from studio: node cast-templates.cjs
// Canonical static artwork only. No video, TTS, external services or original bitmap needed.
const {createCanvas,loadImage}=require('@napi-rs/canvas')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const cast=require('./src/cast/index.cjs')
const base=path.join(__dirname,'../universe/humans/templates')
const people=require('../tools/tembr/src/data/humans.json')
const bg=['#ffaf9e','#9be6e2','#d1b3ff','#ffcd9b','#9fe8f3','#ffabb3','#a3efcf','#bcbffc']
const out=(file,data)=>fs.writeFileSync(path.join(base,file),data)
const make=(w,h=w)=>createCanvas(w,h)
const rgba=canvas=>canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
async function render(){
 fs.mkdirSync(base,{recursive:true})
 const sheet=make(1840,920), ctx=sheet.getContext('2d')
 for(const [index,id] of cast.staticIds.entries()){
   const info=people.find(c=>c.id===id)
   assert(info&&info.num===String(index+9).padStart(2,'0'))
   const layers=cast.parts(id)
   assert.equal(layers.length,new Set(layers).size)
   for(const name of ['eyes','brows','mouth','head'])assert(layers.includes(name))
   const x=index%4*460,y=Math.floor(index/4)*460
   ctx.fillStyle=bg[index];ctx.fillRect(x,y,460,460)
   cast.draw(ctx,id,{x,y,size:460})
   const png=make(920),g=png.getContext('2d')
   cast.draw(g,id,{size:920})
   const svg=cast.svg(id)
   assert(!/<image|data:|script|href=/.test(svg))
   const other=make(920)
   other.getContext('2d').drawImage(await loadImage(Buffer.from(svg)),0,0)
   const a=rgba(png),b=rgba(other)
   let diff=0,pixels=0
   for(let k=0;k<a.length;k++){diff+=Math.abs(a[k]-b[k]);if(k%4===3&&a[k]>127)pixels++}
   assert.equal(a[3],0)
   assert(pixels>920*920*.32 && pixels<920*920*.87)
   assert(diff/a.length<4,id+' SVG and Canvas disagree')
   const test=make(230)
   cast.draw(test.getContext('2d'),id,{only:['mouth'],flip:true})
   assert(rgba(test).some(x=>x>0))
   out(id+'.svg',svg)
   out(id+'.png',png.toBuffer('image/png'))
   console.log(id,layers.length,'layers, SVG/Canvas MAE',(diff/a.length).toFixed(3))
 }
 out('cast.png',sheet.toBuffer('image/png'))
 const comparison=make(920,920),g=comparison.getContext('2d')
 const ref=path.join(__dirname,'../universe/humans/cast-09-16.png')
 if(fs.existsSync(ref)){
    g.drawImage(await loadImage(ref),0,0,920,460)
    g.drawImage(sheet,0,460,920,460)
    out('comparison.png',comparison.toBuffer('image/png'))
 }
}
render().catch(e=>{console.error(e);process.exitCode=1})
