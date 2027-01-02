import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {repo,data,frames} from './stage.mjs'
import {chromium} from './offscreen.mjs'
const [tmp,W,...list]=process.argv.slice(2)
const read=x=>fs.readFileSync(x,'utf8')
const inputs=JSON.parse(read('qa/roundtrip.json'))
const art={}
for(let [n,v] of Object.entries(inputs)){
 const file=fs.readFileSync(v.file)
 if(createHash('sha256').update(file).digest('hex')!==v.studio.sha256)throw Error('Studio revision mismatch')
 art[n]=JSON.parse(file)
}
const {getHyperframeRuntimeScript}=await import(pathToFileURL(path.resolve(tmp,'hf/package/dist/generated/runtime-inline.js')))
const doc=read('source/composition.html'),native=read(new URL('tools/lottie-studio/public/vendor/lottie_light.min.js',repo))
const gs=read(path.join(tmp,'g/package/dist/gsap.min.js'))
const timeline=list.length?list.map(Number):Array.from({length:660},(_,i)=>i)
const width=+W
await chromium(async(call,ev)=>{
 console.error('Offscreen renderer ready')
 await call('Emulation.setDeviceMetricsOverride',{width:1080,height:1920,deviceScaleFactor:width/1080,mobile:false})
 await ev('document.open();document.write('+JSON.stringify(doc)+');document.close();true')
 for(const js of [native,gs])await ev(js+'\n;true')
 await ev("var errors=[],players={};true")
 for(let [n,d] of Object.entries(art)){
  await ev(`{let n="${n}",p=lottie.loadAnimation({container:document.getElementById(n),renderer:'svg',loop:false,autoplay:false,animationData:${JSON.stringify(d)}})
  p.setSubframe(false);p.addEventListener('error',e=>errors.push(String(e.nativeError?.stack||e)));players[n]=p};true`)
  console.error('Plate ready',n)
 }
 await ev(`compose(${JSON.stringify(data('cues'))},${JSON.stringify(frames)});true`)
 await ev(getHyperframeRuntimeScript()+'\n;true')
 await ev('document.fonts.ready.then(()=>true)')
 for(let i=0;i<80;i++){if(await ev('!!window.__playerReady&&Object.values(players).every(p=>p.isLoaded)'))break;await new Promise(r=>setTimeout(r,45))}
 if(Math.abs(await ev('window.__player.getDuration()')-22)>.01)throw Error('HF duration')
 await ev(`window.go=async f=>{
   let t=f/30
   await window.__player.renderSeek(t)
   const aud=seekArt(f)
   for(let id of aud?['hall']:['theatre','leads']){
    players[id].goToAndStop(f,true)
    if(!document.querySelector('#'+id+' svg'))throw Error('No SVG '+id)
   }
   if(errors.length)throw Error(errors.at(-1))
   if(Math.abs(window.__timelines.words.time()-t)>.034)throw Error('Wrong time '+t)
   return true
 };true`)
 console.error('Start',timeline.length)
 for(let f of timeline){
  await ev('go('+f+')')
  const {data}=await call('Page.captureScreenshot',{format:'jpeg',quality:98,fromSurface:true,optimizeForSpeed:true})
  if(!process.stdout.write(Buffer.from(data,'base64')))await once(process.stdout,'drain')
  if(f%60===0)console.error('Frame',f)
 }
})
