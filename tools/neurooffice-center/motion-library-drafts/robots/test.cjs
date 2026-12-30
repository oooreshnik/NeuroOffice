'use strict'
const assert=require('node:assert/strict'),path=require('node:path'),m=require('./chatik-motion.cjs')
const root=process.argv[2]||process.env.NEUROOFFICE_ROOT
const studio=path.join(root,'studio'),cast=require(path.join(studio,'src/cast/index.cjs'))
const {createCanvas}=require(require.resolve('@napi-rs/canvas',{paths:[studio]}))
const manifest=require('./manifest.json'),ids=new Set(),neutral=m.sample('chatik.settle',23).pose
assert.equal(manifest.characters.length,9)
for(const c of manifest.characters){
 assert.equal(c.canonStatus,'canon')
 for(const v of c.clips){
  assert.ok(!ids.has(v.id));ids.add(v.id);assert.equal(v.fps,30)
  assert.ok(Number.isInteger(v.frames)&&v.frames>0)
  if(c.id!=='chatik'){assert.ok(['proposed','prototype'].includes(v.status));if(v.status==='proposed')assert.equal(v.module,null);else assert.equal(v.module,'card-motion.cjs');continue}
  assert.equal(v.status,'ready')
  let previous
  for(let f=0;f<v.frames;f++){
   const p=m.sample(v.id,f),p2=m.sample(v.id,f)
   assert.deepEqual(p,p2)
   for(const [k,val] of Object.entries(p.pose))assert.ok(Number.isFinite(val)&&val<=1&&val>=(['talk','blink','lift'].includes(k)?0:-1))
   assert.ok(Number.isFinite(p.dx))
   if(previous){for(const k of Object.keys(p.pose))assert.ok(Math.abs(p.pose[k]-previous.pose[k])<.9,'discontinuity '+v.id+' '+k)}
   previous=p
  }
  if(v.loop){assert.deepEqual(m.sample(v.id,v.frames).pose,m.sample(v.id,0).pose);assert.ok(Object.keys(previous.pose).every(k=>Math.abs(previous.pose[k]-m.sample(v.id,0).pose[k])<.25))}
  if(!v.loop){assert.ok(Object.keys(neutral).every(k=>Math.abs(m.sample(v.id,v.frames-1).pose[k])<1e-8));assert.deepEqual(m.sample(v.id,9999),m.sample(v.id,v.frames-1))}
  for(const f of [0,Math.floor(v.frames*.3),Math.floor(v.frames*.6),v.frames-1]){
   const canvas=createCanvas(540,320),ctx=canvas.getContext('2d')
   const st=m.draw(ctx,v.id,f,{cast,x:155,y:45,size:220,speech:v.action==='talk'?.6:undefined})
   assert.equal(st.frame,f)
   const {svg}=m.svg(v.id,f,{cast,size:220,speech:v.action==='talk'?.6:undefined})
   assert.ok(svg.includes('<svg')&&!/NaN|Infinity|undefined/.test(svg))
   if(st.dx===0){const img=ctx.getImageData(0,0,540,320).data;let count=0;for(let i=3;i<img.length;i+=4)if(img[i])count++;assert.ok(count>1000,'native Canvas empty '+v.id)}
  }
 }
}
assert.equal(m.sample('chatik.talk',10,{speech:.73}).pose.talk,.73)
assert.equal(m.sample('chatik.talk',10).pose.talk,0)
assert.equal(m.sample('chatik.settle',0,{fromPose:{tilt:-.5}}).pose.tilt,-.5)
assert.equal(m.sample('chatik.enter',0).dx,-1.15)
assert.equal(m.sample('chatik.enter',59).dx,0)
assert.equal(m.sample('chatik.exit',53).dx,1.15)
assert.throws(()=>m.sample('fact.idle',0))
console.log('PASS',ids.size,'unique clips; all frames deterministic/range/seam, Canvas+SVG representative frames, speech, transitions, unsupported actor protection.')
