// Actual vendored renderer comparison; optional contact sheet path (outside repository).
import fs from 'node:fs'
import assert from 'node:assert/strict'
import {actor} from './adapter.mjs'
import {nativeActorIds} from './actor-rig.mjs'
import {transform} from './vector.mjs'
import {chromium} from '../../tools/lottie-studio/engine/chromium.mjs'
const root=new URL('../../tools/lottie-studio/public/',import.meta.url)
const read=(id,action='idle')=>JSON.parse(fs.readFileSync(new URL(`library/office-${id}${action==='idle'?'':'-'+action}.json`,root),'utf8'))
const doc=shapes=>({v:'5.12.2',nm:'actor-rig render QA',w:724,h:724,fr:30,ip:0,op:120,assets:[],layers:[{ty:4,nm:'actor',ind:1,ip:0,op:120,st:0,sr:1,ks:transform(),shapes}]})
const actions=['gesture','nod','surprise']
await chromium(async(_,ev)=>{
 await ev(fs.readFileSync(new URL('vendor/lottie_light.min.js',root),'utf8')+'\n;true')
 await ev(`var canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{willReadFrequently:true});canvas.width=canvas.height=724;
 var holder=document.createElement('div'),player;document.body.appendChild(holder);
 var load=async data=>{if(player)player.destroy();holder.replaceChildren();player=lottie.loadAnimation({container:holder,renderer:'svg',loop:false,autoplay:false,animationData:data});player.setSubframe(false);await new Promise(r=>player.isLoaded?r():player.addEventListener('DOMLoaded',r))};
 var frame=async f=>{player.goToAndStop(f,true);const s=holder.querySelector('svg');s.setAttribute('width',724);s.setAttribute('height',724);s.style.cssText='';const xml=new XMLSerializer().serializeToString(s);if(/NaN|Infinity/.test(xml))throw Error('Invalid SVG');const url=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}));const img=new Image();img.src=url;await img.decode();ctx.clearRect(0,0,724,724);ctx.drawImage(img,0,0);URL.revokeObjectURL(url);return ctx.getImageData(0,0,724,724).data};
 var diff=(a,b)=>{let sum=0;for(let i=0;i<a.length;i+=4)for(let k=0;k<3;k++)sum+=Math.abs((a[i+k]*a[i+3]+255*(255-a[i+3]))/255-(b[i+k]*b[i+3]+255*(255-b[i+3]))/255);return sum/(724*724*3)};
 var sheet=document.createElement('canvas');sheet.width=800;sheet.height=9*206;var sc=sheet.getContext('2d');sc.fillStyle='#efe9e1';sc.fillRect(0,0,sheet.width,sheet.height);
 var cell=(row,col,label)=>{sc.drawImage(canvas,col*200+5,row*206,190,190);sc.fillStyle='#24192a';sc.font='14px sans-serif';sc.fillText(label,col*200+7,row*206+199)};true`)
 for(const [row,id] of nativeActorIds.entries()){
   await ev(`load(${JSON.stringify(read(id))})`)
   await ev(`var baseline;frame(0).then(p=>{baseline=p;cell(${row},0,${JSON.stringify(id+' neutral')});return true})`)
   for(const [col,action] of actions.entries()){
     await ev(`load(${JSON.stringify(read(id,action))})`)
     await ev('var refs={};(async()=>{for(const f of [0,30,60,90,120,150,178])refs[f]=await frame(f);return true})()')
     const adapted=doc(actor(id,{actions:[{action,start:15,end:105}]},[]))
     await ev(`load(${JSON.stringify(adapted)})`)
     const checks=await ev(`(async()=>{const result=[];for(const f of [0,30,60,90,120,150,178])result.push(diff(refs[f],await frame(15+f/2)));const before=diff(baseline,await frame(14)),after=diff(baseline,await frame(105));await frame(45);cell(${row},${col+1},${JSON.stringify(action)});return {max:Math.max(...result),before,after}})()`)
     console.log(id,action,checks)
     assert.ok(checks.max<.05,id+'/'+action+' differs from native authored frames')
     assert.ok(checks.before<.05&&checks.after<.05,id+'/'+action+' outside interval differs from neutral')
   }
 }
 if(process.argv[2])fs.writeFileSync(process.argv[2],Buffer.from(await ev("sheet.toDataURL('image/png').split(',')[1]"),'base64'))
})
