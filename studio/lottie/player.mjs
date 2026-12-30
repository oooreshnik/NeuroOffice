// Owned off-screen Chromium instance. No npm dependencies, port or existing browser profile.
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {validateAnimation} from '../../tools/lottie-studio/lib/exports.mjs'
import {createServer} from '../../tools/lottie-studio/server.mjs'
import {run} from '../../tools/lottie-studio/cli.mjs'
const pause=ms=>new Promise(r=>setTimeout(r,ms))
async function chromium(fn){
 const exe=process.env.CHROME||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(fs.existsSync)
 if(!exe)throw Error('Set CHROME to Chromium executable')
 const profile=fs.mkdtempSync(path.join(os.tmpdir(),'no-vfx-'))
 const proc=spawn(exe,['--headless=new','--disable-gpu','--disable-background-networking','--disable-sync','--no-default-browser-check','--no-first-run','--disable-extensions','--remote-debugging-pipe','--user-data-dir='+profile,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe'],windowsHide:true})
 let seq=0,buf='',sessionId
 const open=new Map()
 proc.stdio[4].setEncoding('utf8').on('data',s=>{
   buf+=s
   for(let i;(i=buf.indexOf('\0'))>=0;){
     const m=JSON.parse(buf.slice(0,i));buf=buf.slice(i+1)
     open.get(m.id)?.(m);open.delete(m.id)
   }
 })
 const call=(method,params={})=>new Promise((resolve,reject)=>{
   const id=++seq,timer=setTimeout(()=>reject(Error(method+' timeout')),30000)
   open.set(id,m=>{clearTimeout(timer);m.error?reject(Error(m.error.message)):resolve(m.result)})
   proc.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0')
 })
 try{
   const {targetId}=await call('Target.createTarget',{url:'about:blank'})
   sessionId=(await call('Target.attachToTarget',{targetId,flatten:true})).sessionId
   const evaluate=async expression=>{
     const x=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
     if(x.exceptionDetails)throw Error(x.exceptionDetails.exception?.description??x.exceptionDetails.text)
     return x.result.value
   }
   await fn(call,evaluate)
 }finally{
   sessionId=undefined
   const exited=once(proc,'exit')
   await call('Browser.close').catch(()=>proc.kill())
   await exited
   fs.rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:200})
 }
}
const [file,mode,...args]=process.argv.slice(2)
const a=JSON.parse(fs.readFileSync(file,'utf8'))
console.error(validateAnimation(a))
if(mode==='studio'){
 const server=createServer()
 server.listen(0,'127.0.0.1');await once(server,'listening')
 try{
   const port=server.address().port
   const cli=(...x)=>run(x,{env:{LOTTIE_STUDIO_PORT:String(port)}})
   const doc=await cli('import','--name',a.nm,'--file',file)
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
   await ev(fs.readFileSync(new URL('../../tools/lottie-studio/public/vendor/lottie_light.min.js',import.meta.url),'utf8')+'\n;true')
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
