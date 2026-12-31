// Run against the Center in an isolated Chrome profile. The author's browser stays untouched.
import assert from 'node:assert/strict'
import {spawn} from 'node:child_process'
import {mkdtemp,readFile,writeFile,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'

const base=new URL(process.env.LOTTIE_QA_URL || 'http://127.0.0.1:8808/')
assert.equal(base.hostname,'127.0.0.1')
assert.equal(base.protocol,'http:')
const count=Number(process.argv[2]||20)
const ids=Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ').slice(0,count)
const key='neurooffice.test01.v2'
const previous={order:ids.slice(0,10).reverse(),windows:['J','A'],active:1,blind:true,
 cards:{A:{scores:['5','3','4'],comment:'Прежний комментарий',notes:[{at:2,text:'Старый кадр'}],fav:true}}}
const profile=await mkdtemp(join(tmpdir(),'center-lottie-'))
const binary=process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe'
const chrome=spawn(binary,['--headless=new','--disable-gpu','--num-video-threads=2','--no-first-run','--disable-background-networking',
 '--disable-extensions','--remote-debugging-port=0','--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true})
let ws
try{
 let port
 for(let i=0;i<240&&!port;i++){
  await delay(250)
  try{port=Number((await readFile(join(profile,'DevToolsActivePort'),'utf8')).split('\n')[0])}catch{}
 }
 assert(port,'Chrome failed to start, check CHROME_PATH')
 const list=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
 ws=new WebSocket(list.find(p=>p.type==='page').webSocketDebuggerUrl)
 await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no})
 let id=0
 const pending=new Map(),errors=[]
 ws.onmessage=e=>{
  const x=JSON.parse(e.data)
  if(x.id){pending.get(x.id)?.(x);pending.delete(x.id)}
  if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text)
 }
 const call=(method,params={})=>new Promise((resolve,reject)=>{
  const n=++id
  pending.set(n,x=>x.error?reject(Error(x.error.message)):resolve(x.result))
  ws.send(JSON.stringify({id:n,method,params}))
 })
 const js=async expression=>{
  const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true})
  if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text)
  return r.result.value
 }
 const wait=async q=>{
  for(let i=0;i<160;i++){if(await js(q))return;await delay(150)}
  const media=await js('window.movies?.().map(v=>({time:v.currentTime,muted:v.muted,paused:v.paused,seeking:v.seeking,ready:v.readyState,error:v.error?.message}))')
  throw Error('timeout '+q+' '+JSON.stringify({errors,media}))
 }
 const snapshot=async name=>{
  if(process.env.LOTTIE_QA_SHOTS)await writeFile(join(process.env.LOTTIE_QA_SHOTS,name+'.jpg'),Buffer.from((await call('Page.captureScreenshot',{format:'jpeg',quality:90})).data,'base64'))
 }
 const size=async(width,height)=>call('Emulation.setDeviceMetricsOverride',{width,height,mobile:width<600,deviceScaleFactor:1})
 await call('Runtime.enable')
 await call('Page.enable')
 await size(1440,1000)
 await call('Page.navigate',{url:base+'tests/test-01/profile-library.json'})
 await wait('document.readyState==="complete" && location.pathname.endsWith(".json")')
 await js('localStorage.setItem("'+key+'",'+JSON.stringify(JSON.stringify(previous))+')')
 const open=async()=>{
  await call('Page.navigate',{url:base+'#lottie'})
  await wait('document.querySelectorAll(".lt-profile-entry").length==='+count)
  await js(`window.frame=document.querySelector('.lt-profile-frame')
   window.q=s=>document.querySelector(s)
   window.state=()=>JSON.parse(localStorage.getItem('${key}'))
   window.d=()=>frame.contentDocument
   window.f=s=>d().querySelector(s)
   window.all=s=>[...d().querySelectorAll(s)]
   window.movies=()=>all('#players video')
   window.showFrame=()=>frame.scrollIntoView({behavior:'instant'})
   window.searchProfile=query=>{const el=q('.lt-profile-search');el.value=query;el.dispatchEvent(new Event('input'))}
   showFrame()`)
  await wait('f("#players video") && frame.clientHeight>950')
  console.log('Loaded comparison',await js('frame.clientHeight'))
 }
 await open()
 assert.deepEqual(await js('state().order.slice(0,10)'),previous.order)
 assert.deepEqual(await js('state().cards.A'),previous.cards.A)
 assert.deepEqual(await js('state().windows'),previous.windows)
 assert(await js('q(".lt-profile-context").hidden && !f("#players").innerText.includes("Контроль") && f("#notes").hidden && !f("#players a")'))
 await js('f("#blind").click()')
 assert.equal(await js('all("#list .row").length'),count)
 assert.equal(await js('all("#players select:first-of-type")[0].options.length'),count)
 assert.equal(await js('document.querySelectorAll(".lt-card").length'),11)
 for(let i=0;i<3;i++){
  await js(`document.querySelectorAll(".lt-actions").forEach(row=>row.children[${i}].click())`)
  await wait(`[...document.querySelectorAll(".lt-card")].every(c=>c.querySelector(".lt-actions").children[${i}].getAttribute("aria-pressed")==="true" && c.querySelector(".lt-canvas svg path"))`)
 }
 await js('q(".lt-head button").click()')
 const versions=await js('fetch("/lottie/library/office-cast.json").then(r=>r.json()).then(db=>db.characters.map(c=>"Эталон v"+(c.artVersion||db.version)))')
 assert.deepEqual(await js('Array.from(document.querySelectorAll(".lt-card .lt-meta span:first-child"),e=>e.innerText)'),versions)
 const profiles=await js('fetch("/tests/test-01/profile-library.json").then(r=>r.json()).then(db=>db.profiles)')
 assert.deepEqual(profiles.map(p=>p.id),ids.map(id=>'test01/'+id))
 for(const p of profiles)for(const term of [p.id,p.name]){
  const found=await js(`searchProfile(${JSON.stringify(term)});Array.from(document.querySelectorAll('.lt-profile-entry:not([hidden]) h3'),n=>n.textContent)`)
  assert(found.includes(p.id+' · '+p.name),term)
 }
 const last=profiles.at(-1)
 await js('q("#direction-profiles").scrollIntoView({behavior:"instant"})')
 await snapshot('profile')
 await js(`searchProfile("${last.id}");q('.lt-profile-entry:not([hidden]) button').click()`)
 await wait('f("#active").innerText.includes('+JSON.stringify(last.name)+')')
 await js('f("[data-count=\'6\']").click();showFrame()')
 await wait('movies().length===6 && movies().every(v=>v.readyState>=2)')
 await delay(500)
 await snapshot('six')
 await js('f("[data-jump=\'5\']").click()')
 await wait('movies().every(v=>!v.seeking && v.currentTime>0)')
 const offsets=await js('movies().map((v,i)=>Math.abs(v.currentTime-parseFloat(all(".elapsed")[i].textContent.replace(",","."))))')
 assert(offsets.every(s=>s<0.08),JSON.stringify(offsets))
 await js('f("#play").click()')
 await wait('movies().every(v=>!v.paused && v.getVideoPlaybackQuality().totalVideoFrames>2)')
 await js('movies()[3].click()')
 await wait('movies().every((v,i)=>v.muted===(i!==3) && !v.paused && !v.seeking && v.currentTime>0)')
 await js(`f("#play").click()
  const selected=all('.panel').find(panel=>panel.querySelector('.index').innerText==='${last.short_id}')
  selected.querySelector('.heart').click();selected.querySelector('[data-review]').click()`)
 const dialogInView='(()=>{const box=f("#review").getBoundingClientRect(),y=frame.getBoundingClientRect().top;return box.height>100 && y+box.y>=-1 && y+box.bottom<=innerHeight+1})()'
 await wait(dialogInView)
 await js(`const set=(q,v,e)=>{f(q).value=v;f(q).dispatchEvent(new Event(e))}
   set('#ratings select','4','change');set('#comment','Склейка','input')
   f('#memo textarea').value='На реплике';f('#memo button').click()
   f('#review').close();f('#blind').click()`)
 assert(await js('q(".lt-profile-context").hidden && !f("#players a") && !f("#picks").innerText.includes("Склейка")'))
 await call('Page.navigate',{url:base+'tests/test-01/index.html'})
 await wait('location.pathname.endsWith("index.html") && document.querySelectorAll(".panel").length===6')
 await open()
 const state=await js('state()')
 assert(state.blind && state.windows.length===6 && state.active===0)
 assert.deepEqual(state.cards.A,previous.cards.A)
 const card=state.cards[last.short_id]
 assert(card.fav && card.scores[0]==='4' && card.comment==='Склейка' && card.notes[0].text==='На реплике' && card.notes[0].at>0,JSON.stringify(card))
 await js('f("#blind").click();all("#list .heart[aria-pressed=false]").forEach(b=>b.click())')
 assert.equal(await js('Number(f("#total").textContent)'),count)
 const pages=await js('Number(f("#compare").textContent.split("/")[1])')
 const covered=[]
 for(let i=0;i<pages;i++){
  const group=await js('f("#compare").click();state().windows')
  assert([2,3,4,6].includes(group.length))
  covered.push(...group)
 }
 assert.deepEqual(covered,ids)
 await js('f("[data-count=\'6\']").click();showFrame()')
 const widths=[]
 for(const width of [1440,1024,390,320]){
  await size(width,844)
  await delay(350)
  await js('showFrame()')
  await delay(200)
  const layout=await js(`[innerWidth,document.documentElement.scrollWidth,frame.clientWidth,d().documentElement.scrollWidth,all('.panel').filter(p=>p.scrollWidth>p.clientWidth+1).length]`)
  assert(layout[0]>=layout[1] && layout[2]>=layout[3] && !layout[4],JSON.stringify(layout))
  widths.push(layout)
  if(width===390){
   await snapshot('mobile')
   await js('f(".panel [data-review]").click()')
   await wait(dialogInView)
   await snapshot('dialog')
   await js('f("#review").close()')
  }
 }
 const urls=await js(`[...new Set([...document.querySelectorAll('.lt-profile-library a'),...all('a,video,img')].map(e=>e.href||e.src).filter(url=>url&&!url.includes('#')))]`)
 const linked=await js(`fetch('/tests/test-01/manifest.json').then(r=>r.json()).then(db=>{
   const cards=d().createElement('div')
   cards.innerHTML=db.profiles.map(frame.contentWindow.note).join('')
   return [...cards.querySelectorAll('a')].map(a=>a.href)
 })`)
 urls.push(...linked)
 for(const p of profiles)for(const file of Object.values(p.assets)){
  if(!file.endsWith('/'))urls.push(new URL(file,base).href)
 }
 const unique=[...new Set(urls)]
 for(let i=0;i<unique.length;i+=4)await Promise.all(unique.slice(i,i+4).map(async url=>{
  assert.equal(new URL(url).origin,base.origin)
  const r=await fetch(url,{method:'HEAD'})
  assert(r.ok&&Number(r.headers.get('content-length'))>0,url)
 }))
 assert.deepEqual(errors,[])
 console.log(JSON.stringify({profiles:count,states:33,versions,pages,covered,offsets,widths,links:unique.length,errors},null,2))
 await call('Browser.close').catch(()=>{})
}finally{
 ws?.close()
 if(chrome.exitCode===null)chrome.kill()
 await rm(profile,{recursive:true,force:true,maxRetries:4,retryDelay:250})
}
