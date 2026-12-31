// Isolated headless QA. No use of an existing profile, cookies, or public server.
import fs from 'node:fs'
import {spawn} from 'node:child_process'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {setTimeout as delay} from 'node:timers/promises'
import {once} from 'node:events'
import {profiles,read,save,createServer} from './engine.mjs'
const mode=process.argv[2]||'web'
const which=process.argv[3]||'KLMNOPQRST'
const temp=fs.mkdtempSync(resolve('.cache/qa-'))
const chrome=spawn(process.env.CHROME||'C:/Program Files/Google/Chrome/Application/chrome.exe',['--headless=new','--no-first-run','--disable-extensions','--disable-background-networking','--disable-gpu','--disable-renderer-backgrounding','--autoplay-policy=no-user-gesture-required','--remote-debugging-port=0','--user-data-dir='+temp,'about:blank'],{windowsHide:true,stdio:'ignore'})
let server,ws
try{
 const file=temp+'/DevToolsActivePort'
 for(let i=0;i<600&&!fs.existsSync(file);i++)await delay(200)
 const port=fs.readFileSync(file,'utf8').trim().split('\n')[0].trim()
 const [page]=(await (await fetch('http://127.0.0.1:'+port+'/json')).json()).filter(x=>x.type==='page')
 ws=new WebSocket(page.webSocketDebuggerUrl)
 await new Promise(r=>ws.onopen=r)
 let id=0,pending=new Map(),errors=[]
 ws.onmessage=e=>{const x=JSON.parse(e.data);if(x.id){pending.get(x.id)?.(x);pending.delete(x.id)}else if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text)}
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,x=>x.error?reject(Error(x.error.message)):resolve(x.result));ws.send(JSON.stringify({id:n,method,params}))})
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 const shot=async f=>fs.writeFileSync(f+'.jpg',Buffer.from((await call('Page.captureScreenshot',{format:'jpeg',quality:85})).data,'base64'))
 const size=async(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,mobile:false,deviceScaleFactor:1})
 const wait=async q=>{for(let i=0;i<420;i++){if(await js(q))return;await delay(250)}throw Error('timeout '+q)}
 const go=async url=>{await call('Page.navigate',{url});await delay(450);await wait('document.readyState==="complete"')}
 await call('Runtime.enable')
 await call('Page.enable')
 await size(1366,860)
 if(mode==='studio'){
  server=createServer({dataDir:resolve('.cache/editor')})
  server.listen(0,'127.0.0.1');await once(server,'listening')
  const results=[]
  for(const p of profiles.filter(p=>which.includes(p.id))){
   const doc=read(p.folder+'/source/editor.json'),t=read(p.folder+'/source/timing.json')
   await go('http://127.0.0.1:'+server.address().port+'/?take='+p.id+'#project='+doc.id)
   await wait('document.querySelector("#canvasHost svg") && document.querySelector("#frameScrubber").max==="'+(t.frames-1)+'"')
   const poses=[]
   for(const f of [0,t.events.proof+9,t.lines[5].start+12,t.frames-1,0]){
    const value=await js('(()=>{let e=document.querySelector("#frameScrubber");e.value='+f+';e.dispatchEvent(new Event("input"));return [document.querySelector("#frameDisplay").innerText,document.querySelectorAll("#canvasHost svg path").length]})()')
    poses.push(value)
    if((p.id==='C'||p.id==='G')&&f===t.events.proof+9){await delay(260);await shot('qa/editor-'+p.id)}
   }
   results.push({id:p.id,poses})
   save('qa/studio-'+which+'.json',{results,errors})
   console.log(p.id,poses[1])
  }
 }else if(mode==='play'){
  // Full sequential playback of each decoded master. Headless output has no physical speakers.
  for(const p of profiles.filter(p=>which.includes(p.id))){
   const out='qa/'+p.id
   for(let i=0;i<240&&!fs.existsSync(out+'/checks.json');i++)await delay(3000)
   if(!fs.existsSync(out+'/checks.json'))throw Error('Missing decoded QA: '+p.id)
   console.log('playing',p.id)
   await go(pathToFileURL(resolve(p.folder+'/final.mp4')).href)
   await wait('document.querySelector("video")?.readyState>=2')
   const result=[]
   for(const mute of [false,true]){
    const q=await js('(async()=>{const v=document.querySelector("video");v.pause();v.currentTime=0;v.muted='+mute+';v.playbackRate=1;const ended=new Promise((res,rej)=>{v.onended=()=>res();v.onerror=()=>rej(Error("media"));setTimeout(()=>rej(Error("timeout")),60000)});const a=v.getVideoPlaybackQuality();await v.play();await ended;const b=v.getVideoPlaybackQuality();return {muted:v.muted,ended:v.ended,time:v.currentTime,decoded:b.totalVideoFrames-a.totalVideoFrames,dropped:b.droppedVideoFrames-a.droppedVideoFrames}})()')
    result.push(q)
   }
   save(out+'/playback.json',result)
   await go(pathToFileURL(resolve(out+'/loop.mp4')).href)
   await wait('document.querySelector("video")?.readyState>=2')
   const seam=await js('(async()=>{const v=document.querySelector("video");v.currentTime=0;v.muted=false;const ended=new Promise((res,rej)=>{v.onended=res;v.onerror=()=>rej(Error("loop"));setTimeout(()=>rej(Error("timeout")),30000)});await v.play();await ended;return {ended:v.ended,duration:v.duration,dropped:v.getVideoPlaybackQuality().droppedVideoFrames}})()')
   save(out+'/loop-playback.json',seam)
   console.log(p.id,result)
  }
 }else {
  await go(pathToFileURL(resolve('index.html')).href)
  await (await import('./site-check.mjs')).default({js,shot,size,wait,delay,errors})
 }
}finally{ws?.close();server?.close();chrome.kill()}
