// Frame-accurate inspection of the same SVG renderer and view boxes used in Center.
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { chromium } from '../../engine/chromium.mjs'
import { perform } from '../../public/perform.mjs'
import { validateAnimation } from '../../lib/exports.mjs'

const [out,mode,...only]=process.argv.slice(2)
if(!out)throw Error('Usage: node review.mjs <scratch-dir> [full|keys|previews] [ids...]')
fs.mkdirSync(out,{recursive:true})
const library=new URL('../../public/library/',import.meta.url)
const load=name=>JSON.parse(fs.readFileSync(new URL(name+'.json',library),'utf8'))
const summary=[]
const phases={
 vera:[73,46,34],chatik:[40,46,34],pasha:[34,33,34],liza:[23,49,20],grisha:[70,80,49],
 misha:[34,39,46],albina:[35,46,37],artem:[55,97,47],kira:[42,22,25],semyon:[33,37,34],nina:[38,62,37]
}

async function setup(doc,box,preview=false){
 const host=document.createElement('div')
 document.body.append(host)
 const player=lottie.loadAnimation({container:host,renderer:'svg',loop:false,autoplay:false,animationData:doc})
 player.setSubframe(false)
 if(!player.isLoaded)await new Promise(r=>player.addEventListener('DOMLoaded',r))
 const svg=host.querySelector('svg'),size=preview?doc.w:362
 svg.setAttribute('width',size)
 svg.setAttribute('height',size)
 svg.setAttribute('viewBox',box.join(' '))
 svg.style.cssText=''
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const ctx=canvas.getContext('2d',{willReadFrequently:true})
 let last,first,xmlFirst
 const report={frames:0,clearance:[size,size,size],peakChange:0,peakFrame:null,loopDelta:null}
 const photo=async (f,save)=>{
   player.goToAndStop(f,true)
   const xml=new XMLSerializer().serializeToString(svg)
   if(/NaN|Infinity/.test(xml))throw Error('Nonfinite coordinate on frame '+f)
   const im=new Image()
   im.src=URL.createObjectURL(new Blob([xml],{type:'image/svg+xml'}))
   await im.decode()
   ctx.clearRect(0,0,size,size)
   ctx.drawImage(im,0,0)
   URL.revokeObjectURL(im.src)
   const data=ctx.getImageData(0,0,size,size).data
   let min=size,max=-1,top=size,diff=0
   for(let i=0;i<data.length;i+=4){
     if(data[i+3]>16){
       const x=i/4%size,y=Math.floor(i/4/size)
       min=Math.min(min,x);max=Math.max(max,x);top=Math.min(top,y)
     }
     if(last)for(let k=i;k<i+4;k++)diff+=Math.abs(data[k]-last[k])
   }
   if(max<0)throw Error('Empty frame '+f)
   report.clearance=report.clearance.map((v,i)=>Math.min(v,[min,top,size-1-max][i]))
   if(diff>report.peakChange){report.peakChange=diff;report.peakFrame=f}
   if(!first){first=data;xmlFirst=xml}
   if(f===doc.op-1)report.loopDelta=data.reduce((s,n,i)=>s+Math.abs(n-first[i]),0)
   if(report.loopDelta){
     const original=xmlFirst.split('<')
     report.loopDifferences=xml.split('<').flatMap((s,i)=>s===original[i]?[]:[[original[i],s]]).slice(0,6)
   }
   last=data
   report.frames++
   if(save){
     if(preview)return canvas.toDataURL().split(',')[1]
     ctx.globalCompositeOperation='destination-over'
     ctx.fillStyle='#efe8de'
     ctx.fillRect(0,0,size,size)
     ctx.globalCompositeOperation='source-over'
     return canvas.toDataURL().split(',')[1]
   }
 }
 window.capture=async(frames,keys)=>{
   const shots=[]
   for(const f of frames){
     const png=await photo(f,keys.includes(f))
     if(png)shots.push([f,png])
   }
   return shots
 }
 window.finish=()=>{player.destroy();host.remove();return report}
}

await chromium(async(_,ev)=>{
 await ev(fs.readFileSync(new URL('../../public/vendor/lottie_light.min.js',import.meta.url),'utf8')+'\n;true')
 for(const {id,native,previewViewBox} of load('office-cast').characters){
   if(only.length&&!only.includes(id))continue
   if(mode==='previews'){
     if(!native)continue
     const doc=load('office-'+id)
     await ev('('+setup.toString()+')('+JSON.stringify(doc)+',[0,0,'+doc.w+','+doc.h+'],true)')
     const [[,png]]=await ev('capture([0],[0])')
     await ev('finish()')
     fs.writeFileSync(new URL('office-'+id+'-preview.png',library),Buffer.from(png,'base64'))
     continue
   }
   for(const [j,action] of ['gesture','nod','surprise'].entries()){
     const doc=load('office-'+id+(native?'-'+action:''))
     if(!native)perform(doc.layers[0],id,{fps:doc.fr,first:doc.ip,last:doc.op,action})
     validateAnimation(doc)
     const hash=createHash('sha256').update(JSON.stringify(doc)).digest('hex')
     await ev('('+setup.toString()+')('+JSON.stringify(doc)+','+JSON.stringify(previewViewBox||[0,0,doc.w,doc.h])+')')
     const peak=phases[id][j]
     const keys=[...new Set([0,Math.floor(peak/2),peak,peak+14,105,129,doc.op-1])].sort((a,b)=>a-b)
     const frames=mode==='full'?Array.from({length:doc.op},(_,i)=>i):keys
     const blinkFrames=[]
     const lids=items=>{
       for(const g of items){
         if(/^(blink|lid)-/.test(g.nm)&&g.it.at(-1).o.a)blinkFrames.push(...g.it.at(-1).o.k.filter(k=>k.s[0]===100).map(k=>k.t))
         if(g.it)lids(g.it)
       }
     }
     lids(doc.layers[0].shapes)
     const samples=id==='kira'&&action==='gesture'&&mode==='full'?frames:
      [...keys,...blinkFrames, ...frames.filter(f=>f%10===0)]
     for(let i=0;i<frames.length;i+=20){
       const shots=await ev('capture('+JSON.stringify(frames.slice(i,i+20))+','+JSON.stringify(samples)+')')
       for(const [frame,png] of shots)fs.writeFileSync(path.join(out,id+'-'+action+'-'+frame+'.png'),Buffer.from(png,'base64'))
     }
     const result=await ev('finish()')
     console.log(id,action,result.frames,result.clearance,result.peakFrame,result.loopDelta)
     summary.push({id,action,hash,keys,...result})
   }
 }
})
if(mode!=='previews')fs.writeFileSync(path.join(out,'frames.json'),JSON.stringify(summary,null,2)+'\n')
if(summary.some(r=>r.frames===0||r.loopDelta!==0||Math.min(...r.clearance)===0))process.exitCode=1
