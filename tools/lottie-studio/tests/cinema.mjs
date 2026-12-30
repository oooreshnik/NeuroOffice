// Run from tools/lottie-studio. Private profile, temporary store, actual editor and offline codecs.
import {chromium} from '../engine/chromium.mjs'
import {createServer} from '../server.mjs'
import {once} from 'node:events'
import path from 'node:path'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import os from 'node:os'
const temp=fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'studio-movie-'))
const server=createServer({dataDir:path.join(temp,'projects')})
const out=path.resolve(process.argv[2]||temp)
const pause=ms=>new Promise(r=>setTimeout(r,ms))
server.listen(0,'127.0.0.1')
await once(server,'listening')
const host='http://127.0.0.1:'+server.address().port
const scene=JSON.parse(fs.readFileSync(process.argv[3]||'public/library/ready.json'))
const saved=await fetch(host+'/api/projects',{method:'POST',headers:{origin:host,'content-type':'application/json'},body:JSON.stringify({name:'Lottie Engine',animation:scene})})
const {id}=await saved.json()
try{
 assert.ok(id,'Create')
 await chromium(async(call,ev)=>{
   const wait=async exp=>{
     for(let i=0;i<240;i++){await pause(100);if(await ev(exp))return}
     throw Error(exp+' timeout: '+await ev("document.querySelector('#filmStatus')?.textContent"))
   }
   await call('Emulation.setDeviceMetricsOverride',{width:1366,height:850,deviceScaleFactor:1,mobile:false})
   await call('Page.navigate',{url:host+'/#project='+id})
   await wait("!!document.querySelector('#canvasHost svg path')")
   await ev("var get=id=>document.getElementById(id);get('openCinema').click()")
   await wait("!!document.querySelector('#filmScreen svg path')")
   await ev("var testBlob;const create=URL.createObjectURL;URL.createObjectURL=b=>{if(b.type==='video/mp4')testBlob=b;return create.call(URL,b)};document.addEventListener('click',e=>{if(e.target.download)e.preventDefault()});true")
   if(process.argv[4]){
     const data=fs.readFileSync(process.argv[4]).toString('base64')
     await ev("var dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob('"+data+"'),s=>s.charCodeAt(0))],'mix.wav',{type:'audio/wav'}));get('filmFile').files=dt.files;get('filmFile').dispatchEvent(new Event('change'))")
     await wait("get('filmAudio').textContent.includes('mix.wav')")
   }
   const snap=async name=>fs.writeFileSync(path.join(out,name+'.png'),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))
   await ev("get('filmScrub').value=String(Math.round(get('filmScrub').max*.73));get('filmScrub').dispatchEvent(new Event('input'))")
   await snap('cinema')
   await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false})
   await snap('narrow')
   await ev("get('filmOut').value=String("+String(scene.fr-1)+");get('filmSize').value='0.5';get('filmRate').value='30';get('filmOut').dispatchEvent(new Event('change'));get('filmExport').click()")
   await wait("get('filmExport').textContent.includes('MP4')")
   const msg=await ev("get('filmStatus').textContent")
   assert.ok(msg.includes('готов'),msg)
   const result=await ev("new Promise(r=>{let fr=new FileReader();fr.onload=()=>r(fr.result.split(',')[1]);fr.readAsDataURL(testBlob)})")
   fs.writeFileSync(path.join(out,'smoke.mp4'),Buffer.from(result,'base64'))
   await ev("get('closeFilm').click()")
   await wait("!get('cinema').open")
   console.log(msg)
 })
}finally{server.close();fs.rmSync(temp,{recursive:true,force:true})}
