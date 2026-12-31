// Owned off-screen Chromium instance. No npm dependencies, port or existing browser profile.
import {once} from 'node:events'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {validateAnimation} from '../lib/exports.mjs'
import {createServer} from '../server.mjs'
import {run} from '../cli.mjs'
const pause=ms=>new Promise(r=>setTimeout(r,ms))
import {chromium} from './chromium.mjs'
const [file,mode,...args]=process.argv.slice(2)
const a=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
console.error(validateAnimation(a))
if(mode==='studio'){
 // Production is a validated CLI import/export roundtrip. UI QA is an explicit opt-in.
 const [output,flag]=args
 if(!output||output==='-'||output.startsWith('--')||args.length>2||(flag!==undefined&&flag!=='--editor-smoke'))throw Error('Usage: player.mjs input.json studio output.json [--editor-smoke]')
 const editorSmoke=flag==='--editor-smoke'
 if(fs.lstatSync(output,{throwIfNoEntry:false}))throw Error('Output exists; choose a fresh path')
 // This owned server must never use the live Studio project store.
 const tmpRoot=fs.realpathSync.native(os.tmpdir())
 const scratch=fs.mkdtempSync(path.join(tmpRoot,'no-lottie-roundtrip-'))
 let server
 try{
   server=createServer({dataDir:path.join(scratch,'projects')})
   server.listen(0,'127.0.0.1');await once(server,'listening')
   const port=server.address().port
   const cli=(...x)=>run(x,{env:{LOTTIE_STUDIO_PORT:String(port)}})
   const doc=await cli('import','--name',a.nm||'Studio','--file',file)
   console.error(doc)
   const imported=await cli('get',doc.id)
   if(JSON.stringify(a)!==JSON.stringify(imported.animation))throw Error('Import changed')
   if(editorSmoke){
     await chromium(async(call,ev)=>{
       await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false})
       await call('Page.navigate',{url:'http://127.0.0.1:'+port+'/#project='+doc.id})
       let ready=false
       for(let i=0;i<100&&!ready;i++){await pause(100);ready=await ev("!!document.querySelector('#canvasHost svg path')")}
       if(!ready)throw Error('No SVG in editor')
       const count=Math.ceil(a.op-a.ip)
       for(const frame of new Set([0,Math.floor(count*.75),count-1])){
         await ev("var s=document.getElementById('frameScrubber'); s.value="+frame+";s.dispatchEvent(new Event('input'));true")
         await pause(120)
         const shot=await call('Page.captureScreenshot',{format:'png'})
         fs.writeFileSync('editor-'+frame+'.png',Buffer.from(shot.data,'base64'))
       }
     })
   }
   await cli('export',doc.id,'--format','json','--out',output)
   if(JSON.stringify(a)!==JSON.stringify(JSON.parse(fs.readFileSync(output,'utf8'))))throw Error('Export changed')
   // Preserve the lightweight existing report, not a persistent project or implicit UI proof.
   const reportPath=path.resolve('editor.json')===path.resolve(output)?path.resolve(output+'.roundtrip.json'):'editor.json'
   fs.writeFileSync(reportPath,JSON.stringify({...doc,roundTrip:true,editorSmoke,transient:true},null,2))
 }finally{
   if(server?.listening){server.closeAllConnections?.();await new Promise((ok,no)=>server.close(err=>err?no(err):ok()))}
   // Delete only the newly created owned scratch directory, never a caller-provided path.
   const dir=fs.realpathSync.native(scratch)
   if(path.dirname(dir)===tmpRoot&&path.basename(dir).startsWith('no-lottie-roundtrip-'))fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200})
 }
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
