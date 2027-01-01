// Real browser media element in an isolated profile. No remote URLs or profile access.
import {chromium} from '../../../tools/lottie-studio/engine/chromium.mjs'
import {pathToFileURL} from 'node:url'
import fs from 'node:fs'
import path from 'node:path'
const file=path.resolve(process.argv[2])
const dir=path.resolve(process.argv[3])
fs.mkdirSync(dir,{recursive:true})
const rate=Number(process.argv[4]??1)
if(!Number.isFinite(rate)||rate<.25||rate>1)throw Error('Playback rate must be between 0.25 and 1.')
const report=[]
await chromium(async(call,ev)=>{
 await call('Emulation.setDeviceMetricsOverride',{width:360,height:640,deviceScaleFactor:1,mobile:false})
 await call('Page.navigate',{url:pathToFileURL(file).href})
 for(let i=0;i<100&&!await ev('document.querySelector("video")?.readyState>=2');i++)await new Promise(r=>setTimeout(r,120))
 console.log(await ev('var v=document.querySelector("video");v.pause();v.style.cssText="width:360px;height:640px;position:fixed;inset:0;object-fit:contain";[v.duration,v.videoWidth,v.videoHeight]'))
 for(const [mute,start,pause] of [[true,0,17.4],[false,0,17.4],[false,14.4,5.25],[false,14.4,5.25]]){
  const init=await call('Runtime.evaluate',{userGesture:true,awaitPromise:true,returnByValue:true,expression:
   '(async()=>{v.muted='+mute+';v.loop=true;v.playbackRate='+rate+';v.currentTime='+start+';await v.play();return [v.muted,v.paused,v.loop]})()'})
  if(init.exceptionDetails)throw Error(init.exceptionDetails.text)
  const t=Date.now(),samples=[]
  while(Date.now()-t<(pause/rate+9)*1000){
   const state=await ev('[v.currentTime,v.paused,v.muted,v.readyState,v.webkitAudioDecodedByteCount,v.getVideoPlaybackQuality().totalVideoFrames,v.getVideoPlaybackQuality().droppedVideoFrames]')
   samples.push(state)
   if(samples.some(([sec],i)=>i&&sec+1<samples[i-1][0]) && state[0]>=(start?2.55:.4))break
   await new Promise(r=>setTimeout(r,125))
  }
  await ev('v.pause();true')
  report.push({rate,mute,start,samples:samples.length,wraps:samples.filter(([sec],i)=>i&&sec+1<samples[i-1][0]).length,
    error:await ev('v.error?.code||0'),duration:await ev('v.duration'),first:samples[0],last:samples.at(-1)})
  const {first,last}=report.at(-1)
  report.at(-1).dropped=last[6]-first[6]
  report.at(-1).total=last[5]-first[5]
  console.log(report.at(-1))
 }
})
fs.writeFileSync(path.join(dir,'playback.json'),JSON.stringify(report,null,2))
if(report.some(q=>q.error||q.wraps!==1||q.first[2]!==q.mute||q.last[1]))process.exitCode=1
