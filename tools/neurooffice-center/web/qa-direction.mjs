import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {spawn} from 'node:child_process';
const base=new URL(process.env.DIRECTION_QA_URL||'http://127.0.0.1:8899/').href;
if(new URL(base).protocol!=='http:'||new URL(base).hostname!=='127.0.0.1')throw Error('Use an isolated local QA server on 127.0.0.1');
const chromePath=process.env.CHROME_PATH||path.join(process.env.ProgramFiles||'C:\\Program Files','Google','Chrome','Application','chrome.exe');
const profile=await fs.mkdtemp(path.join(os.tmpdir(),'direction-lab-qa-chrome-'));
const chrome=spawn(chromePath,['--headless=new','--disable-gpu','--no-first-run','--no-default-browser-check','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1440,1000',base+'#direction'],{windowsHide:true,stdio:'ignore'});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
let ws;
try{
 let port;
 for(let i=0;i<80;i++){try{port=Number((await fs.readFile(path.join(profile,'DevToolsActivePort'),'utf8')).split(/\r?\n/)[0]);if(port)break}catch{}await wait(250)}
 if(!port)throw Error('test chrome did not start');
 const list=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json();
 const tab=list.find(p=>p.type==='page' && p.url.startsWith(base));if(!tab)throw Error('dedicated test page missing');
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((ok,no)=>{ws.onopen=ok;ws.onerror=no});
 let id=0,pending=new Map(),errors=[];
 ws.onmessage=e=>{const x=JSON.parse(e.data);if(x.id){pending.get(x.id)?.(x);pending.delete(x.id)}else if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.exception?.description||x.params.exceptionDetails.text)};
 const call=(method,params={})=>new Promise((resolve,reject)=>{let n=++id;pending.set(n,x=>x.error?reject(x.error):resolve(x.result));ws.send(JSON.stringify({id:n,method,params}))});
 const js=async expression=>{const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value};
 await call('Runtime.enable');await call('Page.enable');
 for(let i=0;i<60;i++){if(await js("Boolean(document.querySelector('.dir-lab'))"))break;await wait(200)}
 const summary=await js("({heading:document.querySelector('#view h1')?.textContent,tab:document.querySelector('[data-page=direction]')?.getAttribute('aria-current'),profileCount:document.querySelectorAll('.dir-profile').length,segments:[...document.querySelectorAll('.dir-track')].map(e=>e.childElementCount),range:document.querySelector('.dir-range')?.max,sourceCount:document.querySelectorAll('.dir-source a').length,overflow:document.documentElement.scrollWidth>innerWidth})");
 if(summary.heading!=='NeuroOffice Direction Lab'||summary.profileCount!==2||summary.segments.join(',')!=='7,12'||summary.range!=='719'||summary.tab!=='page'||summary.overflow)throw Error('bad initial summary '+JSON.stringify(summary));
 const frames=await js("(()=>{const a=[];for(const f of [0,48,96,330,420,600,719]){const r=document.querySelector('.dir-range');r.value=f;r.dispatchEvent(new Event('input',{bubbles:true}));a.push({f,time:document.querySelector('.dir-time').textContent,vo:document.querySelector('.dir-vo strong').textContent,shots:[...document.querySelectorAll('.dir-panel h3')].map(x=>x.textContent),selected:[...document.querySelectorAll('.dir-track')].map(e=>e.querySelectorAll('.current').length)})}return a})()");
 if(frames.some(f=>f.selected.some(x=>x!==1))||frames[5].shots[0]===frames[5].shots[1])throw Error('A/B state incorrect');
 const seek=await js("(()=>{document.querySelectorAll('.dir-track')[1].children[3].click();return document.querySelector('.dir-range').value})()");
 if(seek!=='135')throw Error('timeline seek mismatch '+seek);
 const play=await js("(()=>{document.querySelector('.dir-control button').click();return document.querySelector('.dir-range').value})()");
 await wait(150);
 const later=await js("(()=>{const v=document.querySelector('.dir-range').value;document.querySelector('.dir-control button').click();return v})()");
 if(Number(later)<=Number(play))throw Error('playback no progression');
 const qa=await js("(()=>{document.querySelector('.dir-qa input').click();return document.querySelector('.dir-qa [role=status]').textContent})()");
 const prompts=await js("DIRECTION_PROFILES.map(p=>({length:directionPrompt(p).length,containsName:directionPrompt(p).includes(p.name)}))");
 if(!qa.startsWith('1/6')||prompts.some(p=>!p.containsName||p.length<500))throw Error('QA or instruction error');
 const other=await js("(()=>{document.querySelector('[data-page=stories]').click();const h=document.querySelector('#view h1').textContent;document.querySelector('[data-page=direction]').click();return {other:h,returned:document.querySelector('#view h1').textContent}})()");
 if(other.returned!=='NeuroOffice Direction Lab')throw Error('router regression');
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await wait(250);
 const mobile=await js("({innerWidth,scrollWidth:document.documentElement.scrollWidth,columns:getComputedStyle(document.querySelector('.dir-profiles')).gridTemplateColumns,tab:document.querySelector('[data-page=direction]').getAttribute('aria-current')})");
 if(mobile.scrollWidth>mobile.innerWidth)throw Error('mobile overflow '+JSON.stringify(mobile));
 if(errors.length)throw Error('runtime exceptions '+JSON.stringify(errors));
 console.log(JSON.stringify({summary,frames,seek,play,later,qa,prompts,other,mobile,errors}));
 await call('Browser.close').catch(()=>{});
} finally {try{ws?.close()}catch{};if(chrome.exitCode===null)chrome.kill()}
