// HyperFrames' local runtime seeks a 60 Hz caption composition. No network or browser session.
import {chromium} from '../../tools/lottie-studio/engine/chromium.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const root=path.dirname(fileURLToPath(import.meta.url))
const work=path.join(root,'..','work','ny-budget','overlay')
const cues=JSON.parse(fs.readFileSync(path.join(root,'cues.json'),'utf8'))
const hf=process.env.HF_PATH
if(!hf)throw Error('Set HF_PATH to the HyperFrames package folder')
const vendor=path.join(hf,'dist')
const runtime=fs.readFileSync(path.join(vendor,'hyperframe.runtime.iife.js'),'utf8')
const gsap=fs.readFileSync(path.join(vendor,'vendor/npm/gsap@3.15.0/dist/gsap.min.js'),'utf8')
const template=fs.readFileSync(path.join(root,'captions.html'),'utf8')
const tags=cues.map(([a,b,id,line],i)=>{
 if((i&&a<cues[i-1][1])||b<=a||a<0||b>1020||!['vera','chatik'].includes(id)||/[<>]/.test(line))throw Error('Caption '+i)
 return '<aside class="clip '+id+'" data-start="'+a/60+'" data-duration="'+(b-a)/60+'" id="caption-'+i+'" data-track-index="0" data-track-kind="captions"><span>'+line+'</span></aside>'
}).join('\n')
fs.mkdirSync(work,{recursive:true})
const html=template.replace('<!-- captions -->',tags)
fs.writeFileSync(path.join(work,'index.html'),html)
const output=[]
await chromium(async(call,ev)=>{
 await call('Emulation.setDeviceMetricsOverride',{width:1080,height:240,deviceScaleFactor:1,mobile:false})
 await call('Emulation.setDefaultBackgroundColorOverride',{color:{r:0,g:0,b:0,a:0}})
 await ev('document.open();document.write('+JSON.stringify(html.split('<script>')[0])+');document.close();true')
 await ev(gsap+'\n;true')
 await ev(html.split('<script>')[1].split('</script>')[0]+'\n;true')
 await ev(runtime+'\n;true')
 for(let tries=0;tries<100&&!await ev('!!window.__playerReady');tries++)await new Promise(r=>setTimeout(r,45))
 if(!await ev('!!window.__playerReady'))throw Error('HyperFrames runtime missing')
 const duration=await ev('window.__player.getDuration()')
 console.log('HyperFrames duration',duration)
 if(Math.abs(duration-17)>.001)throw Error('Unexpected length')
 await ev('document.fonts.ready.then(()=>true)')
 const states=new Map()
 for(let n=0;n<1020;n++){
   const j=cues.findIndex(([a,b])=>n>=a&&n<b)
   const phase=j<0?0:Math.min(8,n-cues[j][0])
   const id=j+'_'+phase+'.png'
   output.push(id)
   if(states.has(id))continue
   const vis=await ev('window.__player.seek('+(n+.01)/60+');window.__timelines.budget.time('+(n+.01)/60+',true);Array.from(document.querySelectorAll("aside")).filter(a=>getComputedStyle(a).visibility!=="hidden"&&getComputedStyle(a).opacity>0&&getComputedStyle(a).display!=="none").map(a=>{let b=a.firstChild.getBoundingClientRect();return [a.id,b.left,b.right,b.top,b.bottom]})')
   if(j===-1?vis.length:vis.length!==1||vis[0][0]!=='caption-'+j||vis[0][1]<112||vis[0][2]>909||vis[0][3]<10||vis[0][4]>232)throw Error(n+' '+JSON.stringify(vis))
   const shot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false})
   fs.writeFileSync(path.join(work,id),Buffer.from(shot.data,'base64'))
   states.set(id,vis)
 }
 fs.writeFileSync(path.join(work,'index.json'),JSON.stringify(output))
 fs.writeFileSync(path.join(work,'bounds.json'),JSON.stringify(Object.fromEntries(states)))
 console.log(states.size,'verified caption states')
})
