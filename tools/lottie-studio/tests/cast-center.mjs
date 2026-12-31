// Local integration test. Start Center on 8808 and Lottie Studio on 8809 first.
import {chromium} from '../engine/chromium.mjs'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {validateAnimation} from '../lib/exports.mjs'
import {perform} from '../public/perform.mjs'
const out=new URL('../../../studio/work/vibro/',import.meta.url)
fs.mkdirSync(out,{recursive:true})
const library=new URL('../public/library/',import.meta.url)
const read=name=>JSON.parse(fs.readFileSync(new URL(name,library)))
const center=process.env.QA_CENTER||'http://127.0.0.1:8808'
const studio=process.env.QA_STUDIO||'http://127.0.0.1:8809'
const cast=read('office-cast.json').characters
assert.equal(cast.length,11)
for(const c of cast){
 for(const action of Object.keys(c.actions)){
   const a=read('office-'+c.id+(c.native?'-'+action:'')+'.json')
   if(!c.native)perform(a.layers[0],c.id,{action,first:0,last:a.op,fps:a.fr})
   validateAnimation(a)
   if(c.native)assert.ok(a.layers.some(l=>l.ty===4))
 }
}
await chromium(async(call,ev)=>{
 const pause=ms=>new Promise(r=>setTimeout(r,ms))
 const wait=async exp=>{
   for(let f=0;f<80;f++){await pause(100);if(await ev(exp))return}
   throw Error(exp+' timeout: '+await ev('document.body.innerText.slice(-400)'))
 }
 const snap=async name=>fs.writeFileSync(new URL(name+'.png',out),Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'))
 const size=width=>call('Emulation.setDeviceMetricsOverride',{width,height:940,deviceScaleFactor:1,mobile:false})
 await size(1366)
 await call('Page.navigate',{url:center+'/#lottie'})
 await wait("document.querySelectorAll('.lt-canvas svg').length==="+cast.length)
 for(const c of cast){
   const actual=await ev(`document.querySelector('.lt-card.${c.id} svg').getAttribute('viewBox')`)
   assert.equal(actual,(c.previewViewBox||[0,0,724,724]).join(' '),'Preview frame '+c.id)
 }
 await ev("document.querySelector('.chatik [data-action=surprise]').click()")
 const url=await ev("document.querySelector('.chatik .lt-open').href")
 assert.equal(url,studio+'/#cast=chatik.surprise')
 await pause(850);await snap('center')
 await size(390);await snap('center-mobile')
 assert.ok(await ev('document.body.scrollWidth<=innerWidth'))
 await size(1366)
 assert.ok(await ev("!!document.querySelector('.lt-profile-library .lt-profile-frame')"))
 // Legacy clip no longer occupies the Center page, but remains available in Studio.
 const clip=studio+'/#clip=vera-v1-gesture-nod'
 await call('Page.navigate',{url:clip})
 await wait("!!document.querySelector('#canvasHost svg path')&&document.querySelector('#castAction')?.value==='nod'")
 assert.deepEqual(JSON.parse(await ev("document.querySelector('#jsonEditor').value")),read('vera-v1-gesture-nod.json'))
 // The clip is an unsaved copy in a disposable profile. Avoid the leave-page prompt.
 await ev("window.addEventListener('beforeunload',event=>event.stopImmediatePropagation(),{capture:true,once:true});true")
 await call('Page.navigate',{url:'about:blank'})
 await wait("location.href==='about:blank'")
 await call('Page.navigate',{url})
 await wait("!!document.querySelector('#canvasHost svg path')&&!!document.querySelector('#castAction')")
 await ev("document.querySelector('#addLayerType').value='vera';document.querySelector('#addLayer').click()")
 await wait("document.querySelectorAll('#layerList .layer-row').length===2")
 await ev("document.querySelector('#castAction').value='nod'")
 const audio=fs.readFileSync(new URL('../../../studio/vibro/audio/vera.wav',import.meta.url)).toString('base64')
 await ev("var dt=new DataTransfer();dt.items.add(new File([Uint8Array.from(atob('"+audio+"'),c=>c.charCodeAt(0))],'line.wav'));var input=document.querySelector('#castVoice');input.files=dt.files;input.dispatchEvent(new Event('change'))")
 await wait("document.querySelector('#statusMessage').textContent.includes('изменения')")
 await pause(400)
 const doc=JSON.parse(await ev("document.querySelector('#jsonEditor').value"))
 assert.ok(doc.layers[0].mn==='neurooffice.vera'&&doc.layers[1].mn==='neurooffice.chatik')
 assert.ok(JSON.stringify(doc.layers[0]).includes('"speech"'))
 assert.equal(doc.layers[0].studioAction,'nod');assert.equal(doc.layers[1].studioAction,'surprise');assert.equal(doc.layers[1].ks.s.k[0],49);validateAnimation(doc)
 await snap('cast-editor')
 console.log('33 moves validated, mobile, editor handoff, legacy insertion and voice, two-layer validation OK')
})
