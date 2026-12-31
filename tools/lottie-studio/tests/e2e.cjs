'use strict'
// Actual browser-engine E2E against the project's real HTTP server, isolated
// temporary settings/project data. Uses an existing Electron executable (no install).
const {app,BrowserWindow,session}=require('electron'),fs=require('node:fs'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url'),{execFile}=require('node:child_process'),{promisify}=require('node:util'),{gunzipSync}=require('node:zlib')
const root=path.resolve(__dirname,'..'),temp=fs.mkdtempSync(path.join(fs.realpathSync.native(os.tmpdir()),'lottie-browser-fixture-')),qa=path.join(root,'docs','qa')
fs.mkdirSync(qa,{recursive:true});fs.mkdirSync(path.join(temp,'profile'));fs.mkdirSync(path.join(temp,'downloads'));app.setPath('userData',path.join(temp,'profile'))
app.commandLine.appendSwitch('disable-background-networking');app.commandLine.appendSwitch('disable-gpu');app.commandLine.appendSwitch('disable-renderer-backgrounding')
const result={passed:false,checks:[],screenshots:[],externalRequests:[],consoleErrors:[],progress:''}
const flush=()=>fs.writeFileSync(path.join(qa,'e2e-progress.json'),JSON.stringify(result,null,2))
const phase=x=>{result.progress=x;flush()}
const bounded=(p,label,ms=12000)=>Promise.race([p,new Promise((_,no)=>{const t=setTimeout(()=>no(Error('Timeout '+label)),ms);t.unref?.()})])
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),exec=promisify(execFile)
const check=(v,name)=>{assert.ok(v,name);result.checks.push(name);flush();console.log('PASS '+name)}
async function until(fn,label,timeout=10000){const end=Date.now()+timeout;let err;while(Date.now()<end){try{if(await fn())return}catch(e){err=e}await sleep(100)}throw Error('Timeout '+label+(err?' · '+err.message:''))}
let server,win,lastPaint
async function run(){
 phase('starting server');const {createServer}=await import(pathToFileURL(path.join(root,'server.mjs')).href)
 server=createServer({dataDir:path.join(temp,'projects'),publicDir:path.join(root,'public')});await new Promise((ok,no)=>{server.once('error',no);server.listen(0,'127.0.0.1',ok)})
 const port=server.address().port,origin='http://127.0.0.1:'+port
 const ses=session.defaultSession
 ses.setPermissionRequestHandler((_wc,_permission,callback)=>callback(false))
 ses.webRequest.onBeforeRequest((details,cb)=>{const u=details.url;if(u.startsWith(origin+'/')||u.startsWith('data:')||u.startsWith('blob:'))return cb({cancel:false});result.externalRequests.push(u.split('?')[0].slice(0,120));cb({cancel:true})})
 const downloads=[]
 ses.on('will-download',(_e,item)=>{const name=path.basename(item.getFilename()),save=path.join(temp,'downloads',name);item.setSavePath(save);item.once('done',(_event,status)=>downloads.push({name,save,status}))})
 phase('creating offscreen browser');win=new BrowserWindow({width:1440,height:900,useContentSize:true,show:false,paintWhenInitiallyHidden:true,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false,offscreen:true}});win.webContents.on('paint',(_e,_dirty,image)=>{lastPaint=image});win.webContents.setFrameRate(30)
 win.webContents.on('console-message',(_e,level,msg)=>{if(level>=2)result.consoleErrors.push(String(msg).slice(0,200))})
 win.webContents.on('render-process-gone',(_e,d)=>{result.consoleErrors.push('render-process-gone:'+d.reason)})
 const js=body=>bounded(win.webContents.executeJavaScript(body,true),'renderer JS',10000)
 const click=async selector=>{const ok=await js("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");if(!e||e.disabled)return false;e.click();return true})()");assert(ok,'Actual control unavailable: '+selector)}
 const value=async(selector,v,event='change')=>{const ok=await js("(()=>{const e=document.querySelector("+JSON.stringify(selector)+");if(!e||e.disabled)return false;e.value="+JSON.stringify(v)+";e.dispatchEvent(new Event("+JSON.stringify(event)+",{bubbles:true}));return true})()");assert(ok,'Actual input unavailable: '+selector)}
 const btnText=(sel,text)=>js("(()=>{const e=[...document.querySelectorAll("+JSON.stringify(sel)+")].find(x=>x.textContent.includes("+JSON.stringify(text)+"));if(!e||e.disabled)return false;e.click();return true})()")
 const req=async route=>{const r=await fetch(origin+route);assert.ok(r.ok,route);return r.json()}
 const status=()=>js("document.querySelector('#statusMessage').textContent")
 const save=async(name)=>{await value('#projectTitle',name);await click('#saveProject');await until(async()=>String(await status()).includes('Сохранено'),'project save');const rows=(await req('/api/projects')).projects;return rows.find(p=>p.name===name)}
 const capture=async name=>{await sleep(250);let image;try{image=await bounded(win.webContents.capturePage(),'capture',5000)}catch{image=lastPaint}if(!image||image.isEmpty())image=lastPaint;assert(image&&!image.isEmpty(),'No actual browser screenshot');const b=image.toPNG();assert(b.length>10000,'blank screenshot');const f=path.join(qa,name+'.png');fs.writeFileSync(f,b);result.screenshots.push('docs/qa/'+name+'.png');flush()}
 const exportFormat=async fmt=>{const n=downloads.length;await value('#exportFormat',fmt);await click('#exportProject');await until(()=>downloads.length>n,'browser download '+fmt);const d=downloads.at(-1);assert.equal(d.status,'completed');return fs.readFileSync(d.save)}
 phase('loading actual page');await bounded(win.loadURL(origin+'/'),'load local page',15000);phase('waiting UI controls')
 await until(()=>js("!document.querySelector('#newProject').disabled&&document.querySelectorAll('#libraryList .library-item').length>=6"),'actual app + 6 library samples')
 check(await js("document.title.includes('Lottie Studio')&&document.querySelector('#apiInfo').disabled===false"),'actual local UI entry and API control')
 check(await js("typeof window.lottie==='object'||typeof window.bodymovin==='object'"),'real local Lottie renderer loaded')
 // Exact visible original-reference rail, separate from editable sample library.
 await until(()=>js("document.querySelectorAll('#referenceList .reference-item').length===4"),'four reference entries')
 await js("[...document.querySelectorAll('#referenceList .reference-item')].find(x=>x.textContent.includes('Дизайн')).click()")
 await until(()=>js("document.querySelector('#referenceDialog').open&&document.querySelector('#referenceImage').naturalWidth>0"),'actual design reference modal')
 check(true,'real design reference visual modal');await click('#referenceClose')
 await js("[...document.querySelectorAll('#referenceList .reference-item')].find(x=>x.textContent.includes('не TGS')).click()")
 await until(()=>js("!!document.querySelector('#canvasHost svg')&&Number(document.querySelector('#sceneWidth').value)===600"),'original Chatik actual SVG')
 check(await js("Number(document.querySelector('#sceneHeight').value)===480&&Number(document.querySelector('#sceneFps').value)===120&&Number(document.querySelector('#frameScrubber').max)>=719"),'original exact dimensions fps duration preserved')
 await value('#frameScrubber','350','input');check(await js("Number(document.querySelector('#frameScrubber').value)===350"),'frame scrub actual original')
 await capture('original-chatik-desktop')
 await click('#playPause');await sleep(400);const moving=await js("Number(document.querySelector('#frameScrubber').value)");await click('#playPause');check(moving!==350,'real playback advances frames')
 const original=await save('E2E original benchmark');assert(original)
 check(original.revision===1,'original saved as separate project revision 1')
 await value('#exportFormat','tgs');await click('#exportProject')
 await until(async()=>String(await status()).includes('Экспорт не выполнен'),'original TGS accurately rejected')
 check(downloads.length===0,'incompatible original not exported as false TGS')
 // Actual browser file import uses a local sample copy; no user picker or real data.
 await js("(async()=>{const r=await fetch('/library/ready.json');const b=await r.blob();const f=new File([b],'ready.json',{type:'application/json'});const d=new DataTransfer();d.items.add(f);const input=document.querySelector('#fileInput');input.files=d.files;input.dispatchEvent(new Event('change',{bubbles:true}))})()");await until(()=>js("!!document.querySelector('#canvasHost svg')&&Number(document.querySelector('#sceneWidth').value)===512"),'actual JSON file import');check(true,'browser file import parses and renders JSON');assert(await save('E2E imported sample'))
 // Library sample should be an actual selectable vector project with exact TGS profile.
 assert(await btnText('#libraryList .library-item','супергерой'),'superhero sample button')
 await until(()=>js("!!document.querySelector('#canvasHost svg')&&Number(document.querySelector('#sceneWidth').value)===512"),'sample SVG')
 check(await js("Number(document.querySelector('#sceneHeight').value)===512&&Number(document.querySelector('#sceneFps').value)===60&&Number(document.querySelector('#frameScrubber').max)===179"),'library sample 512×512 60fps 180 frames')
 await value('#frameScrubber','83','input');await capture('superhero-desktop')
 const sample=await save('E2E superhero sample');assert(sample)
 const json=await exportFormat('json');check(JSON.parse(json.toString()).w===512,'actual UI JSON download')
 const tgs=await exportFormat('tgs');check(JSON.parse(gunzipSync(tgs)).fr===60,'actual UI TGS download valid gzip JSON')
 const lottie=await exportFormat('lottie');check(lottie.subarray(0,2).toString()==='PK','actual UI dotLottie download ZIP')
 // Responsive real viewport while clean: no horizontal page overflow and working canvas.
 win.setContentSize(390,844);await sleep(400)
 const mobile=await js("({w:innerWidth,scroll:document.documentElement.scrollWidth,canvas:document.querySelector('#canvasHost').getBoundingClientRect().width,button:document.querySelector('#playPause').getBoundingClientRect().width})")
 result.mobile=mobile;check(mobile.w===390&&mobile.scroll<=392&&mobile.canvas>0&&mobile.canvas<=392&&mobile.button>0,'mobile 390px no horizontal overflow, real canvas/transport retained')
 await js("document.querySelector('#canvasViewport').scrollIntoView({block:'center'})");await capture('superhero-mobile')
 win.setContentSize(1440,900);await sleep(250);await js("window.scrollTo(0,0)")
 // Create, editable layer transform, undo and save.
 await click('#newProject');await until(()=>js("!!document.querySelector('#canvasHost svg')&&Number(document.querySelector('#sceneWidth').value)>0"),'new project SVG')
 check(await js("!document.querySelector('#projectTitle').disabled&&!document.querySelector('#jsonEditor').disabled&&!document.querySelector('#exportFormat').disabled"),'real title/JSON/export controls enabled')
 await value('#addLayerType','rectangle');await click('#addLayer');await value('#addLayerType','ellipse');await click('#addLayer')
 await until(()=>js(`!!document.querySelector('[aria-label="Позиция X"]')`),'layer inspector')
 const selectedX=await js(`Number(document.querySelector('[aria-label="Позиция X"]').value)`)
 await value('[aria-label="Позиция X"]',String(selectedX+17))
 let edited=await js("JSON.parse(document.querySelector('#jsonEditor').value)")
 check(edited.layers.length>=2&&edited.layers.some(l=>Array.isArray(l.ks?.p?.k)&&l.ks.p.k[0]===selectedX+17),'real added ellipse and position transform applied to JSON')
 await click('#undo');let undone=await js("JSON.parse(document.querySelector('#jsonEditor').value)");check(!undone.layers.some(l=>Array.isArray(l.ks?.p?.k)&&l.ks.p.k[0]===selectedX+17),'undo reverts transformation')
 await click('#redo');edited=await js("JSON.parse(document.querySelector('#jsonEditor').value)");check(edited.layers.some(l=>Array.isArray(l.ks?.p?.k)&&l.ks.p.k[0]===selectedX+17),'redo restores transformation')
 const work=await save('E2E editable scene');assert(work)
 const saved=await req('/api/projects/'+work.id);check(saved.revision===1&&saved.animation.layers.some(l=>l.ks?.p?.k?.[0]===selectedX+17),'saved exact transform via real API')
 // Actual CLI modifies same saved project. UI must observe revision or give a
 // visible refresh path, without requiring the user to close unsaved work.
 const local=path.join(temp,'cli-edit.json');saved.animation.nm='CLI changed scene';fs.writeFileSync(local,JSON.stringify(saved.animation))
 const cli=await exec('node',[path.join(root,'cli.mjs'),'update',work.id,'--revision',String(saved.revision),'--file',local,'--name','E2E CLI updated'],{cwd:root,env:{...process.env,LOTTIE_STUDIO_PORT:String(port)},windowsHide:true,timeout:30000})
 assert.equal(JSON.parse(cli.stdout).revision,2)
 await until(()=>js("document.querySelector('#projectList').textContent.includes('E2E CLI updated')"),'direct CLI update visible in project list',12000)
 if(!await js("document.querySelector('#projectTitle').value==='E2E CLI updated'"))assert(await btnText('#projectList .project-item','E2E CLI updated'))
 await until(()=>js("document.querySelector('#projectTitle').value==='E2E CLI updated'&&JSON.parse(document.querySelector('#jsonEditor').value).nm==='CLI changed scene'"),'browser reloads exact CLI revision')
 check(true,'direct CLI update safely refreshes actual browser project')
 await capture('editable-scene-desktop')
 check(result.externalRequests.length===0,'no external browser network requests')
 result.passed=true
}
function cleanup(){if(win&&!win.isDestroyed())win.destroy();server?.closeAllConnections?.();server?.close();try{const resolved=fs.realpathSync.native(temp);if(path.dirname(resolved)===fs.realpathSync.native(os.tmpdir())&&path.basename(resolved).startsWith('lottie-browser-fixture-'))fs.rmSync(resolved,{recursive:true,force:true})}catch{}}
const watchdog=setTimeout(()=>{result.error='Browser fixture exceeded 120 seconds';flush();cleanup();app.exit(1)},120000)
app.whenReady().then(run).catch(e=>{result.error=e.message;console.error(e.message)}).finally(()=>{clearTimeout(watchdog);fs.writeFileSync(path.join(qa,'e2e-result.json'),JSON.stringify(result,null,2));console.log(JSON.stringify(result));cleanup();app.exit(result.passed?0:1)})
