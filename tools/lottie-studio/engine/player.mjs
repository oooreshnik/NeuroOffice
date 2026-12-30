// Owned off-screen Chromium instance. No npm dependencies, port or existing browser profile.
import {once} from 'node:events'
import fs from 'node:fs'
import {validateAnimation} from '../lib/exports.mjs'
import {createServer} from '../server.mjs'
import {run} from '../cli.mjs'
const pause=ms=>new Promise(r=>setTimeout(r,ms))
import {chromium} from './chromium.mjs'
const [file,mode,...args]=process.argv.slice(2)
const a=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
console.error(validateAnimation(a))
if(mode==='studio'){
 const server=createServer()
 server.listen(0,'127.0.0.1');await once(server,'listening')
 try{
   const port=server.address().port
   const cli=(...x)=>run(x,{env:{LOTTIE_STUDIO_PORT:String(port)}})
   const doc=await cli('import','--name',a.nm||'Studio','--file',file)
   console.error(doc)
   await chromium(async(call,ev)=>{
     await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false})
     await call('Page.navigate',{url:'http://127.0.0.1:'+port+'/#project='+doc.id})
     let ready=false
     for(let i=0;i<100&&!ready;i++){await pause(100);ready=await ev("!!document.querySelector('#canvasHost svg path')")}
     if(!ready)throw Error('No SVG in editor')
     for(const frame of [0,Math.floor(a.op*.75),a.op-1]){
       await ev("var s=document.getElementById('frameScrubber'); s.value="+frame+";s.dispatchEvent(new Event('input'));true")
       await pause(120)
       const shot=await call('Page.captureScreenshot',{format:'png'})
       fs.writeFileSync('editor-'+frame+'.png',Buffer.from(shot.data,'base64'))
     }
   })
   await cli('export',doc.id,'--format','json','--out',args[0])
   if(JSON.stringify(a)!==JSON.stringify(JSON.parse(fs.readFileSync(args[0]))))throw Error('Export changed')
   fs.writeFileSync('editor.json',JSON.stringify(doc,null,2))
 }finally{server.close()}
}else {
 const width=Number(mode),height=width*a.h/a.w
 const frames=args.length?args.map(Number):Array.from({length:a.op},(_,i)=>i)
 await chromium(async(_,ev)=>{
   await ev(fs.readFileSync(new URL('../public/vendor/lottie_light.min.js',import.meta.url),'utf8')+'\n;true')
   await ev('var data='+JSON.stringify(a)+',w='+width+',h='+height+';true')
   await ev("var cv=document.createElement('canvas'),ctx=cv.getContext('2d');cv.width=w;cv.height=h;var player=lottie.loadAnimation({container:document.body,renderer:'svg',loop:false,autoplay:false,animationData:data});player.setSubframe(false);true")
   await ev("new Promise(r=>player.isLoaded?r(true):player.addEventListener('DOMLoaded',()=>r(true)))")
   // Rasterize the actual Studio SVG at output resolution. Canvas only transfers pixels to PNG.
   await ev("var grab=async f=>{player.goToAndStop(f,true);const svg=document.querySelector('svg');svg.setAttribute('width',w);svg.setAttribute('height',h);svg.style.cssText='';const xml=new XMLSerializer().serializeToString(svg);if(/NaN|Infinity/.test(xml))throw Error('Invalid SVG '+f);const image=new Image();image.src=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));await image.decode();ctx.clearRect(0,0,w,h);ctx.drawImage(image,0,0,w,h);URL.revokeObjectURL(image.src);return cv.toDataURL().split(',')[1]};true")
   for(const f of frames){
     const png=Buffer.from(await ev('grab('+f+')'),'base64')
     if(!process.stdout.write(png))await once(process.stdout,'drain')
   }
 })
}
