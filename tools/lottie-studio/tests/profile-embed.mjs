import assert from 'node:assert/strict'
const {chromium}=await import(process.env.QA_CHROMIUM_MODULE||new URL('../engine/chromium.mjs',import.meta.url))
const base=new URL(process.argv[2]||process.env.QA_CENTER||'http://127.0.0.1:8910').origin
if(new URL(base).hostname!=='127.0.0.1')throw Error('Use an isolated loopback test server')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
async function wait(ev,expr,label,tries=120){for(let i=0;i<tries;i++){if(await ev(expr))return;await sleep(100)}throw Error('Timeout '+label)}
const d="document.querySelector('.lt-profile-frame').contentDocument",w="document.querySelector('.lt-profile-frame').contentWindow"
const report={}
await chromium(async(call,ev)=>{
 await call('Page.enable');await call('Page.addScriptToEvaluateOnNewDocument',{source:"window.qaErrors=[];addEventListener('error',e=>{if(e.message)qaErrors.push(e.message)});addEventListener('unhandledrejection',e=>qaErrors.push(String(e.reason)))"})
 await call('Emulation.setDeviceMetricsOverride',{width:1440,height:1000,deviceScaleFactor:1,mobile:false})
 await call('Page.navigate',{url:base+'/#lottie'})
 await wait(ev,"document.querySelectorAll('.lt-card svg').length===11&&document.querySelectorAll('.lt-profile-entry').length===10",'11 motion cards / 10 profiles')
 assert.equal(await ev("document.querySelectorAll('.lt-profile-rules li').length"),(await(await fetch(base+'/tests/test-01/profile-library.json')).json()).rules.length)
 assert.equal(await ev("document.querySelector('.lt-profile-toolbar a').href"),base+'/tests/test-01/index.html')
 // Browser-side clipboard stub prevents touching physical user clipboard; validates generated context.
 await ev("window.qaCopied=[];Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async v=>qaCopied.push(v)}});document.querySelector('.lt-profile-copybar button').click();document.querySelector('.lt-profile-entry button').click();true")
 await wait(ev,"qaCopied.length===2",'copy context')
 const copied=await ev('qaCopied')
 assert.ok(copied[0].includes('profile-library.json'))
 const parsed=JSON.parse(copied[1]);assert.ok(parsed.profile.id&&parsed.rules.length&&parsed.workflow)
 report.context={count:10,rules:parsed.rules.length,id:parsed.profile.id,briefLength:copied[0].length}
 await ev("document.querySelector('.lt-profile-frame').scrollIntoView({block:'start'});true")
 await wait(ev,`!!${d}?.querySelector('#players .panel video')`,'iframe loaded')
 const iframeInfo=await ev(`({embedded:${d}.body.dataset.embedded,sections:['catalog','clips','source','notes','players'].map(x=>!!${d}.getElementById(x)),catalog:${d}.querySelectorAll('#list .row').length,notes:${d}.querySelectorAll('#notes article').length,clips:${d}.querySelectorAll('#examples article').length,frame:document.querySelector('.lt-profile-frame').clientHeight,body:${d}.body.scrollHeight})`)
 assert.equal(iframeInfo.embedded,'true');assert.ok(iframeInfo.sections.every(Boolean));assert.equal(iframeInfo.catalog,10);assert.ok(iframeInfo.clips>0)
 report.iframe=iframeInfo
 await ev(`${d}.querySelector('[data-count="6"]').click();true`)
 await wait(ev,`${d}.querySelectorAll('#players video').length===6`,'six comparison windows')
 await wait(ev,`[...${d}.querySelectorAll('#players video')].every(v=>v.readyState>=2&&v.videoWidth>0)`,'six videos ready',300)
 const grid=await ev(`({count:${d}.querySelectorAll('#players video').length,columns:${w}.getComputedStyle(${d}.querySelector('#players')).gridTemplateColumns,muted:[...${d}.querySelectorAll('#players video')].map(v=>v.muted),height:document.querySelector('.lt-profile-frame').clientHeight,body:${d}.body.scrollHeight})`)
 assert.equal(grid.columns.trim().split(/\s+/).length,3);assert.equal(grid.muted.filter(x=>!x).length,1);report.six=grid
 // User-gesture CDP flag enables normal autoplay-permission semantics.
 await call('Runtime.evaluate',{expression:`${d}.querySelector('#play').click()`,userGesture:true})
 await wait(ev,`[...${d}.querySelectorAll('#players video')].every(v=>!v.paused&&v.currentTime>0.02)`,'all six playing')
 await call('Runtime.evaluate',{expression:`${d}.querySelectorAll('.panel .meta button:first-child')[2].click()`,userGesture:true})
 assert.deepEqual(await ev(`[...${d}.querySelectorAll('#players video')].map(v=>v.muted)`),[true,true,false,true,true,true])
 await ev(`${d}.querySelector('#play').click();true`)
 await wait(ev,`[...${d}.querySelectorAll('#players video')].every(v=>v.paused)`,'playback stopped')
 report.audio='only active panel unmuted and all videos played/paused'
 // Favorites + review comment and timestamp note: same-origin data layer in disposable profile only.
 await ev(`${d}.querySelector('#players [data-heart]').click();${d}.querySelector('#players [data-review]').click();true`)
 await wait(ev,`${d}.querySelector('#review').open`,'review open')
 await ev(`(()=>{const doc=${d},comment=doc.querySelector('#comment');comment.value='QA persistence comment';comment.dispatchEvent(new Event('input',{bubbles:true}));const n=doc.querySelector('#memo textarea');n.value='QA timestamp note';doc.querySelector('#memo button').click();doc.querySelector('#review').close();return true})()`)
 const state=await ev(`JSON.parse(${w}.localStorage.getItem('neurooffice.test01.v2'))`),saved=Object.values(state.cards).find(c=>c.fav)
 assert.equal(saved.comment,'QA persistence comment');assert.equal(saved.notes[0].text,'QA timestamp note')
 // Iframe height must respond and then shrink when details close.
 const h0=await ev("document.querySelector('.lt-profile-frame').clientHeight")
 await ev(`${d}.querySelector('#notes details').open=true;true`)
 await wait(ev,`document.querySelector('.lt-profile-frame').clientHeight>${h0}+20`,'expand iframe height')
 const h1=await ev("document.querySelector('.lt-profile-frame').clientHeight")
 await ev(`${d}.querySelector('#notes details').open=false;true`)
 await wait(ev,`document.querySelector('.lt-profile-frame').clientHeight<${h1}-20`,'shrink iframe height')
 report.resize={before:h0,expanded:h1,closed:await ev("document.querySelector('.lt-profile-frame').clientHeight")}
 // Standalone route loads saved state, then test navigating back and away during playback.
 await call('Page.navigate',{url:base+'/tests/test-01/index.html'})
 await wait(ev,"document.querySelectorAll('#players video').length===6",'standalone restores six')
 assert.equal(await ev("document.querySelector('#total').textContent"),'1')
 assert.ok(await ev("JSON.parse(localStorage.getItem('neurooffice.test01.v2')).cards[Object.keys(JSON.parse(localStorage.getItem('neurooffice.test01.v2')).cards).find(k=>JSON.parse(localStorage.getItem('neurooffice.test01.v2')).cards[k].fav)].notes[0].text==='QA timestamp note'"))
 await ev("document.querySelector('#players [data-review]').click();true")
 assert.equal(await ev("document.querySelector('#comment').value"),'QA persistence comment')
 report.persistence=true
 await call('Page.navigate',{url:base+'/#lottie'})
 await wait(ev,"document.querySelector('.lt-profile-frame')",'return frame')
 await ev("document.querySelector('.lt-profile-frame').scrollIntoView({block:'start'});true")
 await wait(ev,`${d}?.querySelectorAll('#players video').length===6`,'restored embed')
 await call('Runtime.evaluate',{expression:`${d}.querySelector('#play').click()`,userGesture:true})
 await wait(ev,`[...${d}.querySelectorAll('#players video')].some(v=>!v.paused)`,'embed playback')
 await ev(`window.qaOldFrame=document.querySelector('.lt-profile-frame');window.qaOldVideos=[...${d}.querySelectorAll('#players video')];location.hash='stories';true`)
 await wait(ev,"!document.querySelector('.lt-profile-frame')&&document.querySelectorAll('.story-shelf .card').length===66",'leave destroys frame')
 assert.equal(await ev('qaOldFrame.isConnected'),false)
 // Detached frame may leave old HTML video elements attached to their now-dead document; pause is browser lifecycle.
 await wait(ev,'qaOldVideos.every(v=>v.paused)','detached video playback stopped')
 assert.equal(await ev("lottie.getRegisteredAnimations().length"),0)
 report.navigation='frame removed, media paused, Lottie players destroyed'
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true})
 await ev("location.hash='lottie';true");await wait(ev,"document.querySelectorAll('.lt-card svg').length===11&&document.querySelector('.lt-profile-frame')",'mobile 11 cards')
 await ev("document.querySelector('.lt-profile-frame').scrollIntoView({block:'start'});true")
 await wait(ev,`${d}?.querySelectorAll('#players video').length===6`,'mobile frame six')
 await wait(ev,`document.querySelector('.lt-profile-frame').clientHeight>=${d}.body.scrollHeight-2`,'mobile iframe settles',200)
 const mobile=await ev(`({outer:[innerWidth,document.documentElement.scrollWidth],inner:[${w}.innerWidth,${d}.documentElement.scrollWidth],frame:document.querySelector('.lt-profile-frame').clientHeight,body:${d}.body.scrollHeight,columns:${w}.getComputedStyle(${d}.querySelector('#players')).gridTemplateColumns})`)
 assert.equal(mobile.outer[0],mobile.outer[1]);assert.equal(mobile.inner[0],mobile.inner[1]);assert.ok(mobile.frame>=mobile.body-2)
 report.mobile=mobile;report.errors=await ev('window.qaErrors||[]');assert.deepEqual(report.errors,[])
 console.log(JSON.stringify(report,null,2))
})
