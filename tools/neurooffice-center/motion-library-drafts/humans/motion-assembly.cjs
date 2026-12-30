'use strict'
// Reusable, frame-locked native Motion Studio assembly; no audio asset or scene edits.
const M=require('./human-motions.cjs'),FPS=M.FPS,DURATION=300
const TRACKS={
 vera:[{start:0,end:60,clip:'vera.idle'},{start:60,end:96,clip:'vera.nod'},{start:96,end:156,clip:'vera.talk'},{start:156,end:216,clip:'vera.think',label:'слушает'},{start:216,end:258,clip:'vera.react'},{start:258,end:300,clip:'vera.idle'}],
 pasha:[{start:0,end:60,clip:'pasha.idle'},{start:60,end:96,clip:'pasha.greeting'},{start:96,end:156,clip:'pasha.think',label:'слушает'},{start:156,end:216,clip:'pasha.talk'},{start:216,end:258,clip:'pasha.nod'},{start:258,end:300,clip:'pasha.idle'}]}
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)}
function segmentPose(seg,local){return M.sample(seg.clip,local)}
function pose(actor,frame){
 if(!TRACKS[actor]||!Number.isInteger(frame)||frame<0||frame>=DURATION)throw Error('Invalid assembly frame/actor')
 const timeline=TRACKS[actor],i=timeline.findIndex(s=>frame>=s.start&&frame<s.end),seg=timeline[i],local=frame-seg.start,current=segmentPose(seg,local),blendFrames=8
 if(i&&local<blendFrames){
  const prev=timeline[i-1],last=segmentPose(prev,prev.end-prev.start-1),w=ease(local/(blendFrames-1))
  for(const k of Object.keys(current))current[k]=local===0?last[k]:last[k]+(current[k]-last[k])*w
 }
 return {clip:seg.clip,label:seg.label||seg.clip.split('.')[1],pose:current}
}
function draw(ctx,actor,frame,options={}){
 const p=pose(actor,frame)
 return M.draw(ctx,p.clip,0,{...options,pose:p.pose})
}
module.exports={FPS,DURATION,TRACKS,pose,draw}
