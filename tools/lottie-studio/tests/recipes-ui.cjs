const {app,BrowserWindow,session}=require('electron'),fs=require('fs'),os=require('os'),path=require('path'),assert=require('node:assert/strict')
const temp=fs.mkdtempSync(path.join(os.tmpdir(),'chatik-motion-'))
const dir=process.env.MOTION_QA||temp
app.setPath('userData',temp)
app.commandLine.appendSwitch('disable-background-networking')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
app.whenReady().then(async()=>{
 const w=new BrowserWindow({width:1366,height:840,show:false,webPreferences:{backgroundThrottling:false,contextIsolation:true,nodeIntegration:false,sandbox:true}})
 const origin='http://127.0.0.1:8786/'
 session.defaultSession.webRequest.onBeforeRequest((d,cb)=>cb({cancel:!(d.url.startsWith(origin)||d.url.startsWith('data:')||d.url.startsWith('blob:'))}))
 w.webContents.on('console-message',(_,level,s)=>{if(level>=2)console.log(s.slice(0,120))})
 const js=s=>w.webContents.executeJavaScript(s)
 const shot=async n=>{await wait(400);const pic=await w.webContents.capturePage();fs.writeFileSync(path.join(dir,n+'.png'),pic.toPNG());fs.writeFileSync(path.join(dir,n+'.jpg'),pic.resize({width:720}).toJPEG(94))}
 await w.loadURL(origin+'#chatik');await wait(1200)
 await js("document.querySelector('#motionPlay').click()")
 for(const name of ['hello','focus','voice','done','game','code','draw']){
  await js("document.querySelector('[data-preset="+name+"]').click(); constFrame=>0")
  await js("document.querySelector('#motionFrame').value=95;document.querySelector('#motionFrame').dispatchEvent(new Event('input'))")
  assert.ok(await js("document.querySelectorAll('#motionPlayer svg path').length>50&&!document.querySelector('#composeUse').disabled"))
  if(name==='game'||name==='done')await shot('studio-'+name)
 }
 await js("document.querySelector('#motionEnergy').value=80;document.querySelector('#motionSeconds').value=5;document.querySelector('#composeUse').click()")
 await wait(600);assert.ok(await js("!document.querySelector('#composer').open&&document.querySelector('#canvasHost svg')!==null"))
 await shot('studio-editor')
 await w.loadURL(origin+'#chatik');w.setSize(520,730);await wait(900);await shot('studio-compact')
 assert.ok(await js("document.querySelector('#composer').scrollWidth<=document.querySelector('#composer').clientWidth+1"))
 console.log('PASS 7 previews, apply to editable scene, compact layout');app.exit(0)
}).catch(e=>{console.error(e);app.exit(1)})
