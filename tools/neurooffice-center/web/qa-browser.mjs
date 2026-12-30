import fs from 'node:fs';
const [p]=await (await fetch('http://127.0.0.1:9231/json')).json();
const ws=new WebSocket(p.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
let id=0, pending=new Map(),errors=[];
ws.onmessage=e=>{let x=JSON.parse(e.data);if(x.id){pending.get(x.id)?.(x);pending.delete(x.id)}else if(x.method==='Runtime.exceptionThrown')errors.push(x.params.exceptionDetails.text)};
const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,x=>x.error?reject(x.error):resolve(x.result));ws.send(JSON.stringify({id:n,method,params}))});
const js=async expression=>(await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})).result.value;
await call('Runtime.enable');await call('Page.enable');await js("new Promise(r=>setTimeout(r,500))");
const results=[];
for(const page of ['home','stories','episodes','bible','cast','motion','audio','qa','context']){let v=await js(`(()=>{document.querySelector('[data-page="${page}"]').click();return {page:'${page}',heading:document.querySelector('#view h1')?.textContent||'',cards:document.querySelectorAll('#view .card').length,images:[...document.querySelectorAll('#view img')].length,overflow:document.documentElement.scrollWidth>innerWidth}})()`);results.push(v)}
await js("document.querySelector('[data-page=stories]').click();document.querySelector('#view input').value='';document.querySelector('#view input').dispatchEvent(new Event('input'));document.querySelector('#view .card button')?.click()");
let detail=await js("document.querySelector('#detail').open");await js("document.querySelector('#close').click();document.querySelector('[data-page=home]').click();document.querySelector('#refresh').click()");
await js("new Promise(r=>setTimeout(r,500))");
let m=await js("fetch('/api/index').then(r=>r.json()).then(x=>({stories:x.stories.length,episodes:x.episodes.length,cast:x.cast.length,clips:Object.values(x.extensions).flat().filter(x=>Array.isArray(x.data.characters)).flatMap(x=>x.data.characters).flatMap(x=>x.clips||[]).reduce((a,c)=>(a[c.status]=(a[c.status]||0)+1,a),{})}))");
fs.writeFileSync('desktop.png',Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});await js("new Promise(r=>setTimeout(r,300))");let mobile=await js("({width:innerWidth,scroll:document.documentElement.scrollWidth})");
fs.writeFileSync('mobile.png',Buffer.from((await call('Page.captureScreenshot',{format:'png'})).data,'base64'));
console.log(JSON.stringify({results,detail,m,mobile,errors},null,2));
await call('Browser.close').catch(()=>{});process.exit(0);