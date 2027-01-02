import fs from 'node:fs'
import {pathToFileURL,fileURLToPath} from 'node:url'
export const repo=process.env.NEURO_ROOT?pathToFileURL(process.env.NEURO_ROOT.replace(/[\\/]$/,'')+'/'):new URL('../../Cold-Calls/',import.meta.url)
export const {actor,compile}=await import(new URL('studio/lottie/adapter.mjs',repo))
export const {vector,keys:K,fixed}=await import(new URL('studio/lottie/vector.mjs',repo))
export const data=f=>JSON.parse(fs.readFileSync(new URL(f+'.json',import.meta.url)))
export const draw=fn=>vector(fn).shapes
export const sc=(...rows)=>K(rows.map(([t,s,h=s])=>[t,s,h]))
export const hold=rows=>{const k=K(rows);for(const v of k.k)v.h=1;return k}
export const span=(...spans)=>hold([[0,0],...spans.flatMap(([a,b])=>[[a,100],[b,0]])])
export function find(a,n){for(let x of a){if(x.nm===n)return x;if(x.it){let g=find(x.it,n);if(g)return g}}}
export const ctrl=(a,n)=>find(a,n).it.at(-1)
export function swap(a,n,s){let g=find(a,n);if(!g)throw Error(n);g.it=[...s,g.it.at(-1)]}
export const all=660
export const ink='#1c1028',light='#fff9dc',mint='#55f6de',pink='#ff5a78',lemon='#ffdc50'
export function star({f},x,y,r,c){f(`M${x} ${y-r}q${r*.06} ${r*.89} ${r*.86} ${r}q${-r*.8} ${r*.09} ${-r*.86} ${r}q${-r*.1} ${-r*.9} ${-r*.86} ${-r}q${r*.79} ${-r*.09} ${r*.86} ${-r}Z`,c)}
export function setup(layer){return (n,a,k={},start=0,end=660)=>{
 const shapes=typeof a==='function'?draw(a):a
 if(process.env.STATS)console.error(n,JSON.stringify(shapes).split('"ty"').length-1)
 return layer(n,shapes,k,1,start,end)
}}
export const frames=data('cam'),speech=data('lip')
export function finish(name,scene){
 let plan=data('plan')
 const proj={fps:30,title:plan.title+' • '+name,cuts:plan.beats.map(([start,end,name])=>({name,length:end-start})),hits:[14,38,69,154,165,216,303,337,425,446,485,564,614,657]}
 const out=compile(proj,frames,frames.map((_,i)=>({vera:speech.vera[i],chatik:speech.chatik[i]})),({layer})=>scene(setup(layer)),30)
 fs.writeFileSync(process.argv[2],JSON.stringify(out),{flag:'wx'})
}
