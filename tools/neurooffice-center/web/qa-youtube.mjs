import fs from 'node:fs';
const p=(await (await fetch('http://127.0.0.1:9231/json')).json()).find(x=>x.url.includes('8799'));
const ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);let id=0,pending=new Map(),errors=[];
ws.onmessage=e=>{let x=JSON.parse(e.data);if(x.id){pending.get(x.id)?.(x);pending.delete(x.id)}else if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.text)};
const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,x=>x.error?reject(x.error):resolve(x.result));ws.send(JSON.stringify({id:n,method,params}))});
const j=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.value;
await call('Runtime.enable');await call('Page.enable');
await j("new Promise(r=>setTimeout(r,500))");
const desktop=await j("({title:document.querySelector('#view h1')?.textContent,metrics:[...document.querySelectorAll('.yt-shell .metric strong')].map(x=>x.textContent),graphs:document.querySelectorAll('.yt-chart svg').length,videos:document.querySelectorAll('.yt-shell .grid .card').length,overflow:document.documentElement.scrollWidth>innerWidth,rows:document.querySelectorAll('.yt-run').length})");
await j("document.querySelectorAll('[data-days]')[1].click()");
const filter=await j("document.querySelectorAll('[data-days]')[1].classList.contains('active')");
await j("document.querySelectorAll('[data-days]')[2].click()");await j("document.querySelector('#refresh').click();new Promise(r=>setTimeout(r,500))");
const refresh=await j("document.querySelectorAll('[data-days]')[2].classList.contains('active')&&document.querySelectorAll('.yt-chart svg').length===2");
fs.writeFileSync('youtube-desktop.png',Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
await j("new Promise(r=>setTimeout(r,300))");const mobile=await j("({width:innerWidth,scroll:document.documentElement.scrollWidth,graphs:document.querySelectorAll('.yt-chart svg').length})");
fs.writeFileSync('youtube-mobile.png',Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
await j("document.querySelector('[data-page=stories]').click()");const old=await j("document.querySelectorAll('#view .card').length");
console.log(JSON.stringify({desktop,filter,refresh,mobile,old,errors},null,2));await call('Browser.close').catch(()=>{});process.exit(0)
