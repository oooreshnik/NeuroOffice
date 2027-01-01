import fs from 'node:fs'
import path from 'node:path'
import {pathToFileURL} from 'node:url'
import {once} from 'node:events'
import {createHash} from 'node:crypto'
import {chromium} from '../../../../tools/lottie-studio/engine/chromium.mjs'
const [tmp,W,...list]=process.argv.slice(2)
const inputs=JSON.parse(fs.readFileSync('qa/roundtrip.json'))
const file=fs.readFileSync(inputs.file)
if(createHash('sha256').update(file).digest('hex')!==inputs.studio.sha256)throw Error('Studio revision mismatch')
const {getHyperframeRuntimeScript}=await import(pathToFileURL(path.resolve(tmp,'hf/package/dist/generated/runtime-inline.js')))
const read=x=>fs.readFileSync(x,'utf8')
const doc=read('source/composition.html')
const native=read('../../../tools/lottie-studio/public/vendor/lottie_light.min.js')
const gs=read(path.join(tmp,'g/package/dist/gsap.min.js'))
const frames=list.length?list.map(Number):Array.from({length:720},(_,i)=>i)
const width=+W
await chromium(async(call,ev)=>{
 await call('Emulation.setDeviceMetricsOverride',{width:1080,height:1920,deviceScaleFactor:width/1080,mobile:false})
 await ev('document.open();document.write('+JSON.stringify(doc)+');document.close();true')
 for(const js of [native,gs])await ev(js+'\n;true')
 await ev("var errors=[],player=lottie.loadAnimation({container:document.getElementById('movie'),renderer:'svg',loop:false,autoplay:false,animationData:"+file+"});player.setSubframe(false);player.addEventListener('error',e=>errors.push(String(e.nativeError?.stack||e)));compose("+read('source/cues.json')+");true")
 await ev(getHyperframeRuntimeScript()+'\n;true')
 await ev("document.fonts.ready.then(()=>true)")
 for(let i=0;i<80;i++){if(await ev('!!window.__playerReady&&player.isLoaded'))break;await new Promise(r=>setTimeout(r,45))}
 console.error('HF runtime seconds',await ev('window.__player.getDuration()'))
 await ev(`window.go=async f=>{
   let t=f/30
   await window.__player.renderSeek(t)
   updateQueue(f)
   player.goToAndStop(f,true)
   if(errors.length)throw Error(errors.at(-1))
   if(Math.abs(window.__timelines.cold.time()-t)>.034)throw Error('Wrong time '+t)
   const svg=document.querySelector('#movie svg')
   if(!svg)throw Error('No SVG')
   for(const c of document.querySelectorAll('.clip')){
    const yes=f>=Math.round(+c.dataset.start*30)&&f<Math.round((+c.dataset.start+ +c.dataset.duration)*30)
    c.hidden=!yes
   }
   return true
 };true`)
 for(let f of frames){
  await ev('go('+f+')')
  const {data}=await call('Page.captureScreenshot',{format:'jpeg',quality:97,fromSurface:true,optimizeForSpeed:true})
  if(!process.stdout.write(Buffer.from(data,'base64')))await once(process.stdout,'drain')
  if(f%60===0)console.error('Frame',f)
 }
})
