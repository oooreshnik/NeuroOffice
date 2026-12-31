import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const options=Object.fromEntries(process.argv.slice(2).filter(x=>x.startsWith('--')).map(x=>{const [key,...v]=x.slice(2).split('=');return [key,v.join('=')||true]}));
const root=path.resolve(options.public||'.'), sourceRoot=path.resolve(options['source-root']||'.');
const humans=['vera','pasha','albina','artem','grisha','kira','liza','misha','nina','semyon'];
const states=['gesture','nod','surprise'];
const issues=[], checks=[], seen=new Set(), hashes=new Map();
const check=(condition,label)=>{if(!condition)issues.push(label);return !!condition;};
const sha=v=>createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
const readJSON=async p=>JSON.parse(await fs.readFile(p,'utf8'));
const get=async p=>{const r=await fetch(p,{signal:AbortSignal.timeout(10000)});assert.equal(r.status,200,p);return r;};
const getKeys=(x,lo,hi,label,out=[],at='root')=>{
 if(!x||typeof x!=='object')return out;
 if(x.a===1&&Array.isArray(x.k)){
   const k=x.k;
   if(!check(k.length>=2,label+' '+at+' needs >=2 keyframes'))return out;
   check(k.every((v,i)=>Number.isFinite(v.t)&&v.t>=lo-0.01&&v.t<=hi+0.01&&(!i||v.t>k[i-1].t)),label+' '+at+' unordered/out-of-bounds frame');
   const values=k.flatMap(v=>[v.s,v.e]).filter(v=>v!==undefined);
   if(new Set(values.map(v=>JSON.stringify(v))).size>1)out.push({at,t:k.map(v=>v.t),values});
 }
 for(const [key,value] of Object.entries(x))if(typeof value==='object')getKeys(value,lo,hi,label,out,at+'.'+key);
 return out;
};
const native=(a,label)=>{
 check(typeof a.v==='string'&&Number.isFinite(a.fr)&&a.fr>0&&Number.isFinite(a.ip)&&a.op>a.ip&&a.w>0&&a.h>0,label+' invalid composition bounds');
 check(Array.isArray(a.layers)&&a.layers.length>0,label+' empty layers');
 check((a.layers||[]).some(l=>l.ty===4&&l.shapes?.length),label+' missing editable shape layer');
 check(!(a.assets||[]).some(x=>x.p||x.u)&&!(a.layers||[]).some(l=>l.ty===2),label+' raster asset/layer present');
 const inds=(a.layers||[]).map(l=>l.ind).filter(x=>x!==undefined);
 check(new Set(inds).size===inds.length,label+' duplicate layer ind');
 for(const l of a.layers||[]){check(Number.isFinite(l.ip)&&Number.isFinite(l.op)&&l.op>l.ip,label+' invalid layer duration');}
};
// Ignore animated channels for drawing identity; compare shape path/color fingerprints.
// A clip may add mouth/prop variants, but cannot substitute a different character.
const drawing=(x,out=[])=>{
 if(!x||typeof x!=='object')return out;
 if(x.ty==='sh'&&x.ks?.a===0)out.push(sha(x.ks.k));
 if((x.ty==='fl'||x.ty==='st')&&x.c?.a===0)out.push(sha([x.ty,x.c.k]));
 for(const v of Object.values(x))if(typeof v==='object')drawing(v,out);
 return out;
};
const similarity=(a,b)=>{
 const A=drawing(a),B=drawing(b),remaining=new Map();
 for(const h of B)remaining.set(h,(remaining.get(h)||0)+1);
 let n=0;for(const h of A){const count=remaining.get(h)||0;if(count){n++;remaining.set(h,count-1)}}
 return n/Math.max(1,A.length);
};
const manifest=await readJSON(path.join(root,'library','office-cast.json'));
const index=await readJSON(path.join(root,'library','index.json'));
const {perform}=await import(pathToFileURL(path.join(root,'perform.mjs')).href);
const editorApp=await fs.readFile(path.join(root,'app.mjs'),'utf8');
const rows=manifest.characters||[];
const samples=index.samples||[];
check(new Set(samples.map(x=>x.id)).size===samples.length,'duplicate index ID');
for(const id of humans)check(options['allow-partial']||rows.some(r=>r.id===id),'missing human '+id);
for(const row of rows){
 const id=row.id;
 if(!check(typeof id==='string'&&/^[a-z][a-z0-9-]*$/.test(id)&&!seen.has(id),'invalid or duplicate cast ID '+id))continue;
 seen.add(id);
 if(!check(row.actions&&states.every(a=>typeof row.actions[a]==='string'&&row.actions[a].length),'missing state label '+id))continue;
 try{
   const expected='studio/src/cast/'+(['vera','pasha','chatik'].includes(id)?'trio/':'')+id+'.cjs';
   check(row.source===expected,id+' unexpected canonical source '+row.source);
   const canonical=path.join(sourceRoot,...expected.split('/'));
   check((await fs.stat(canonical)).isFile(),id+' no canonical source');
   const sourceDigest=sha(await fs.readFile(canonical,'utf8'));
   if(row.sourceSha256)check(row.sourceSha256===sourceDigest,id+' source hash differs');
   const assetPath=path.join(root,'library','office-'+id+'.json');
   const base=await readJSON(assetPath);
   native(base,id);
   const original=JSON.stringify(base);
   getKeys(base,base.ip,base.op,id+'.base');
   if(row.native===true)check(base.layers.length===1&&base.layers[0].ty===4,id+' baked base not one editable layer');
   check(samples.some(s=>s.id==='office-'+id&&s.file==='/library/office-'+id+'.json'),id+' missing editable library index record');
   const signatures=new Set();
   for(const action of states){
     try{
       let a;
       if(row.native===true){
         const file='office-'+id+'-'+action+'.json';
         a=await readJSON(path.join(root,'library',file));
         check(a.layers.length===1&&a.layers[0].ty===4,id+'.'+action+' must be one editable layer');
         const overlap=similarity(base,a);
         check(overlap>=0.65,id+'.'+action+' canonical base drawing overlap '+overlap.toFixed(2));
         check(a.w===base.w&&a.h===base.h,id+'.'+action+' canonical canvas changed');
         const mn=a.layers[0].mn,baseMn=base.layers[0].mn;
         if(mn||baseMn)check(mn===baseMn||mn==='neurooffice.'+id,id+'.'+action+' inconsistent layer identity');
         if(options.url){
           const u=String(options.url).replace(/\/$/,'');
           const served=await(await get(u+'/library/'+file)).json();
           check(sha(served)===sha(a),id+'.'+action+' live/local clip differs');
         }
         if(options['editor-url']){
           const eu=String(options['editor-url']).replace(/\/$/,'');
           const served=await(await get(eu+'/library/'+file)).json();
           check(sha(served)===sha(a),id+'.'+action+' editor/local clip differs');
         }
       }else{
         a=JSON.parse(original);
         const l=a.layers.find(x=>x.ty===4);assert.ok(l);
         perform(l,id,{fps:a.fr,first:a.ip,last:a.op,action});
       }
       native(a,id+'.'+action);
       const tracks=getKeys(a,a.ip,a.op,id+'.'+action);
       check(tracks.length>=2,id+'.'+action+' has fewer than two changing tracks');
       const digest=sha(tracks);
       check(!signatures.has(digest),id+'.'+action+' identical motion to another state');
       signatures.add(digest);
       checks.push({id,action,tracks:tracks.length,sourceSha256:sourceDigest.slice(0,12),duration:(a.op-a.ip)/a.fr});
     }catch(e){issues.push(id+'.'+action+': '+e.message)}
   }
   const shapeHash=sha(base.layers.map(l=>l.shapes||[]));
   check(!hashes.has(shapeHash),id+' duplicates canonical rig of '+hashes.get(shapeHash));
   hashes.set(shapeHash,id);
   {
     const app=editorApp;
     const m=app.match(/const fromCenter\s*=\s*\/([^\n]*)\/\.exec\(location\.hash\)/);
     if(m){
       const matcher=new RegExp(m[1]);
       for(const action of states)check(matcher.test('#cast='+id+'.'+action),id+'.'+action+' edit deep-link rejected');
       if(row.native===true){
         const nativeSet=app.match(/const nativeCast\s*=\s*new Set\(\[([^\]]*)\]\)/);
         check(nativeSet&&Array.from(nativeSet[1].matchAll(/['"]([a-z]+)['"]/g),x=>x[1]).includes(id),id+' missing editor native whitelist');
         check(app.includes("'/library/office-'+id+'-'+action+'.json'")&&app.includes('nativeAction(id,action)'),id+' baked edit hash cannot retrieve action');
       }
     }else check(app.includes('#cast=')&&app.includes('office-')&&app.includes('perform('),id+' cannot verify edit link handler');
   }
   if(options.url){
     const u=String(options.url).replace(/\/$/,'');
     const served=await (await get(u+'/library/office-'+id+'.json')).json();
     check(sha(served)===sha(base),id+' live/local asset mismatch');
   }
 }catch(e){issues.push(id+': '+e.message)}
}
if(options.url){
 const u=String(options.url).replace(/\/$/,'');
 try{
   const live=await (await get(u+'/library/office-cast.json')).json();
   check(sha(live)===sha(manifest),'live/local manifest mismatch');
   const livePerform=await(await get(u+'/perform.mjs')).text();
   check(sha(livePerform.replace(/\r\n/g,'\n'))===sha((await fs.readFile(path.join(root,'perform.mjs'),'utf8')).replace(/\r\n/g,'\n')),'live/local perform module mismatch');
   if(options['editor-url']){
     const eu=String(options['editor-url']).replace(/\/$/,'');
     check((await (await get(eu+'/')).text()).includes('app.mjs'),'editor document missing app module');
     const liveEditor=await(await get(eu+'/app.mjs')).text();
     check(sha(liveEditor.replace(/\r\n/g,'\n'))===sha(editorApp.replace(/\r\n/g,'\n')),'live/local editor module mismatch');
   }
   if(options.center){
     const center=String(options.center).replace(/\/$/,'');
     let js=await(await get(center+'/app.js')).text();
     if(!js.includes('office-cast.json'))js+='\n'+await(await get(center+'/lottie.js')).text();
     check(js.includes('#cast=')&&js.includes('office-cast.json'),'Center missing cast manifest or edit link');
   }
   for(const baseUrl of [u,...(options['editor-url']?[String(options['editor-url']).replace(/\/$/,'')]:[])]){
     for(const bad of ['office-not-a-cast-gesture.json','office-vera-unknown-state.json','office-..%2findex.json']){
       const r=await fetch(baseUrl+'/library/'+bad,{signal:AbortSignal.timeout(10000)});
       check([400,403,404].includes(r.status),'unexpected unrelated asset access status '+r.status+' '+bad);
     }
   }
 }catch(e){issues.push('HTTP: '+e.message)}
}
if(options.browser&&options['editor-url']&&!issues.length){
 try{
   const {chromium}=await import(pathToFileURL(path.resolve(root,'..','engine','chromium.mjs')).href);
   const eu=String(options['editor-url']).replace(/\/$/,'');
   const wait=async(ev,expr)=>{for(let n=0;n<40;n++){if(await ev(expr))return true;await new Promise(r=>setTimeout(r,100))}return false};
   const results=[];
   await chromium(async(call,ev)=>{
     for(const row of rows){
       if(options['browser-id']&&options['browser-id']!==row.id)continue;
       for(const action of states){
         const id=row.id;
         await ev("window.addEventListener('beforeunload',event=>event.stopImmediatePropagation(),{capture:true,once:true});true");
         await call('Page.navigate',{url:'about:blank'});
         await wait(ev,"location.href==='about:blank'");
         await call('Page.navigate',{url:eu+'/#cast='+id+'.'+action});
         const loaded=await wait(ev,"!!document.querySelector('#canvasHost svg path')&&!!document.querySelector('#jsonEditor')?.value");
         if(!check(loaded,id+'.'+action+' editor deep link not rendered'))continue;
         const actual=JSON.parse(await ev("document.querySelector('#jsonEditor').value"));
         check(actual.layers[0].studioAction===action,id+'.'+action+' wrong editor action');
         if(row.native===true){
           const expected=await readJSON(path.join(root,'library','office-'+id+'-'+action+'.json'));
           check(sha(actual.layers[0].shapes)===sha(expected.layers[0].shapes),id+'.'+action+' editor loaded incorrect baked drawing');
         }
         results.push(id+'.'+action);
       }
     }
     await ev("window.addEventListener('beforeunload',event=>event.stopImmediatePropagation(),{capture:true,once:true});true");
     await call('Page.navigate',{url:'about:blank'});
     await wait(ev,"location.href==='about:blank'");
     await call('Page.navigate',{url:eu+'/#cast=unknown.gesture'});
     await new Promise(r=>setTimeout(r,500));
     check(!await ev("!!document.querySelector('#canvasHost svg path')"),'editor unknown cast hash unexpectedly loaded a drawing');
   });
   checks.push({browserDeepLinks:results});
 }catch(e){issues.push('browser deep link: '+e.message)}
}
console.log(JSON.stringify({ok:!issues.length,characterCount:seen.size,stateCount:checks.filter(c=>c.id).length,checks,issues},null,2));
process.exitCode=issues.length?1:0;
