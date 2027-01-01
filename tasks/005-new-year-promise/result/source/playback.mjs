// Playback check on an isolated local page in the engine's bundled Chromium harness.
import {chromium} from '../../../../tools/lottie-studio/engine/chromium.mjs'
import fs from 'node:fs'
import http from 'node:http'
const files={'/film':'final.mp4','/join':'qa/loop.mp4'}
const server=http.createServer((req,res)=>{
 if(!files[req.url]){res.setHeader('Content-Type','text/html');res.end('<body style="margin:0"><video id="v" playsinline width="360" height="640"></video></body>');return}
 const p=files[req.url],size=fs.statSync(p).size, r=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
 const start=r?Number(r[1]):0,end=r&&r[2]?Math.min(+r[2],size-1):size-1
 res.writeHead(r?206:200,{'Content-Type':'video/mp4','Accept-Ranges':'bytes','Content-Length':end-start+1,...(r?{'Content-Range':'bytes '+start+'-'+end+'/'+size}:{})})
 fs.createReadStream(p,{start,end}).pipe(res)
})
await new Promise(r=>server.listen(0,'127.0.0.1',r))
const results=[]
try{
await chromium(async(call,ev)=>{
 await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'})
 await new Promise(r=>setTimeout(r,450))
 for (const [file,muted] of [['film',true],['film',false],['join',false]]){
 await call('Runtime.evaluate',{expression:'var v=document.getElementById("v");v.src="/'+file+'";v.muted='+muted+';v.volume=0.1;window.err="";v.play().catch(e=>window.err=String(e));true',userGesture:true})
 for(let i=0;i<165;i++){
 await new Promise(r=>setTimeout(r,240))
 const s=await ev('({ended:v.ended,t:v.currentTime,err:window.err||v.error?.message,wh:[v.videoWidth,v.videoHeight],muted:v.muted,bytes:v.webkitAudioDecodedByteCount,frames:v.getVideoPlaybackQuality().totalVideoFrames})')
 if(s.err)throw Error(s.err)
 if(s.ended){results.push({file,...s});console.log(s);break}
 if(i===164)throw Error('Playback timeout')
 }
 }
})
fs.writeFileSync('qa/playback.json',JSON.stringify(results,null,2))
}finally{server.closeAllConnections();server.close()}
