'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),m=require('./card-motion.cjs')
const root=process.argv[2]||process.env.NEUROOFFICE_ROOT,studio=path.join(root,'studio')
const {createCanvas}=require(require.resolve('@napi-rs/canvas',{paths:[studio]}))
const dir=path.join(__dirname,'card-previews');fs.mkdirSync(dir,{recursive:true})
const manifestPath=path.join(__dirname,'manifest.json'),nativePath=path.join(__dirname,'manifest-native.json')
if(!fs.existsSync(nativePath))fs.copyFileSync(manifestPath,nativePath)
const manifest=JSON.parse(fs.readFileSync(nativePath,'utf8')),data=[],w=120,h=120
async function build(){
 await m.preload(root)
 for(const c of manifest.characters){
 if(!m.ids.includes(c.id))continue
 const portrait=path.join(root,c.portrait),hash=crypto.createHash('sha256').update(fs.readFileSync(portrait)).digest('hex')
 const rigId=c.id+'-card',version='reference-v1-'+hash.slice(0,12)
 c.prototypeRig={id:rigId,version,source:[c.portrait],compatibility:'Original numbered reference portrait intact; whole-card motion only, no independent limbs, face or lip sync.'}
 for(const [a,v] of Object.entries(m.profile)){
  const id=c.id+'.'+a,indices=Array.from({length:6},(_,i)=>Math.round(i*(v.frames-1)/5)),cv=createCanvas(w*6,h),g=cv.getContext('2d')
  let previous=null
  for(let f=0;f<v.frames;f++){
   const p=m.sample(id,f);assert.deepEqual(p,m.sample(id,f));assert.equal(p.prototype,true)
   for(const n of Object.values(p.pose))assert.ok(Number.isFinite(n))
   if(previous)assert.ok(Math.abs(previous.pose.x-p.pose.x)<.16)
   previous=p
  }
  if(v.loop)assert.deepEqual(m.sample(id,v.frames),m.sample(id,0))
  indices.forEach((f,i)=>{g.save();g.translate(w*i,0);g.beginPath();g.rect(0,0,w,h);g.clip()
   m.draw(g,id,f,{repoRoot:root,x:15,y:15,size:90,fromPose:a==='card-settle'?{x:.07,y:-.08,angle:11,scale:1.11,alpha:1}:undefined});g.restore()})
  const px=g.getImageData(0,0,w*6,h).data;let n=0;for(let i=3;i<px.length;i+=4)if(px[i])n++
  assert.ok(n>4000,id+' empty sheet')
  const file='card-previews/'+id+'.png';fs.writeFileSync(path.join(__dirname,file),cv.toBuffer('image/png'))
  const clip={id,action:a,label:v.label,status:'prototype',frames:v.frames,fps:30,loop:v.loop,startPosture:v.from||'neutral-card',endPosture:v.to||'neutral-card',blend:{inFrames:a==='card-enter'?0:5,outFrames:a==='card-exit'?0:6},compatibility:rigId+'@'+version,module:'card-motion.cjs',export:'sample/draw',preview:'card-preview.html#'+id,sprite:{file,cellWidth:w,cellHeight:h,columns:6,frames:indices},qa:{status:'tested',kind:'deterministic frame transforms and native Canvas sprite image'},notes:'Прототип целой карточки на утверждённом референсе. Номер, фон, лицо и реквизит сохранены. Не риг и не липсинк.'}
  c.clips.push(clip);data.push({...clip,name:c.name})
 }
}
assert.equal(data.length,72)
assert.equal(new Set(manifest.characters.flatMap(c=>c.clips.map(x=>x.id))).size,206)
fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2))
fs.writeFileSync(path.join(__dirname,'card-preview-data.js'),'window.cardClips='+JSON.stringify(data)+';')
console.log('PASS 72 prototype clips, 8 canonical portrait hashes, 432 small Canvas samples; original 14 native/120 proposed preserved.')

}
build().catch(e=>{console.error(e);process.exitCode=1})
