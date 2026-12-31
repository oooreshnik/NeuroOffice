import fs from 'node:fs'
import {fixed,transform} from './vector.mjs'

const library=new URL('../../tools/lottie-studio/public/library/',import.meta.url)
export const nativeActorIds=Object.freeze(['pasha','liza','grisha','misha','albina','artem','kira','semyon','nina'])
const actions=Object.freeze(['gesture','nod','surprise','idle'])
const source=(id,action='idle')=>JSON.parse(fs.readFileSync(new URL(`office-${id}${action==='idle'?'':'-'+action}.json`,library),'utf8'))
const legacy={chatik:['tilt','gesture','thumb','raise','retract','tie','look','antenna','blink','surprise'],vera:['tilt','gesture','brow','glasses','look','blink','frown','surprise']}

export function actorCapabilities(id){
 if(nativeActorIds.includes(id))return {id,mode:'native-action',canvas:[724,724],pivot:[362,362],actions:[...actions],actionTimebase:30,speech:'unsupported',rawPoseChannels:[],placement:'layer transform',independentFaceControls:false}
 if(Object.hasOwn(legacy,id))return {id,mode:'legacy-rig',canvas:[724,724],pivot:[362,362],actions:[],rawPoseChannels:[...legacy[id]],speech:'amplitude-envelope',placement:'layer transform',independentFaceControls:true}
 throw Error('No vector adapter for '+id)
}

function rewrite(v,fn){
 if(v===null||typeof v!=='object')return
 if(v.a===1&&Array.isArray(v.k)){fn(v);return}
 Object.values(v).forEach(x=>rewrite(x,fn))
}
function shapesFor(id,action){
 const a=source(id,action),l=a.layers[0]
 const val=k=>l.ks[k]?.a===0?l.ks[k].k:undefined
 const equal=(x,y)=>Array.isArray(x)&&Array.isArray(y)&&x.length===y.length&&x.every((n,i)=>n===y[i])
 if(a.w!==724||a.h!==724||a.fr!==60||a.ip!==0||a.op!==180||a.assets?.length||a.layers.length!==1||l.ty!==4||!equal(val('p'),val('a'))||!val('s')?.every(n=>n===100)||val('r')!==0||val('o')!==100)throw Error('Unsupported source topology: '+id+'/'+action)
 return l.shapes
}
function neutral(id){
 const shapes=shapesFor(id,'idle')
 rewrite(shapes,p=>{
   const s=p.k[0].s
   if(!Array.isArray(s))throw Error('Missing neutral key: '+id)
   p.a=0;p.k=s.length===1?s[0]:s
 })
 return shapes
}
const step=changes=>changes.length===1?fixed(changes[0][1]):{a:1,k:changes.map(([t,s])=>({t,s:[s],h:1}))}
function visibility(timeline,action){
 const changes=[[0,action===null?100:0]]
 function add(t,s){if(changes.at(-1)[0]===t)changes.at(-1)[1]=s;else if(changes.at(-1)[1]!==s)changes.push([t,s])}
 for(const event of timeline){
   if(action===null){add(event.start,0);add(event.end,100)}
   else if(event.action===action){add(event.start,100);add(event.end,0)}
 }
 return step(changes)
}
const wrap=(nm,shapes,o)=>({ty:'gr',nm,it:[...shapes,{ty:'tr',...transform({o}),sk:fixed(0),sa:fixed(0)}]})

export function nativeActor(id,pose={},speech=[]){
 if(!nativeActorIds.includes(id))throw Error('No native actor for '+id)
 if(!pose||typeof pose!=='object'||Array.isArray(pose))throw Error('Expected actor pose object for '+id)
 const unknown=Object.keys(pose).filter(k=>!['actions','speechPolicy'].includes(k))
 if(unknown.length)throw Error(`${id}: unsupported independent pose channels ${unknown.join(', ')}; use authored actions or layer placement`)
 if(!Array.isArray(speech)||speech.some(x=>typeof x!=='number'||!Number.isFinite(x)||x<0||x>1))throw Error('Expected finite 0..1 speech envelope for '+id)
 if(pose.speechPolicy!==undefined&&pose.speechPolicy!=='ignore')throw Error('Unknown speechPolicy for '+id)
 if(speech.some(x=>x>0)&&pose.speechPolicy!=='ignore')throw Error(`${id}: lip sync unavailable; explicitly set speechPolicy:'ignore' for a non-speaking reaction shot`)
 const timeline=pose.actions??[]
 if(!Array.isArray(timeline))throw Error('Expected actions array for '+id)
 for(const [i,event] of timeline.entries()){
   if(!event||typeof event!=='object'||Object.keys(event).some(k=>!['action','start','end'].includes(k))||!actions.includes(event.action)||!Number.isSafeInteger(event.start)||!Number.isSafeInteger(event.end)||event.start<0||event.end<=event.start+1||event.end>1800)throw Error('Invalid authored action '+id+' #'+i)
   if(i&&event.start<timeline[i-1].end)throw Error('Unsorted or overlapping actions for '+id)
 }
 if(!timeline.length)return neutral(id)
 const groups=[wrap(`${id}: neutral`,neutral(id),visibility(timeline,null))]
 // One copy per distinct action. Retiming preserves native path, transform and interpolation.
 // Endpoints are held while hidden; there is no invented blend between canonical poses.
 for(const action of new Set(timeline.map(e=>e.action))){
   const events=timeline.filter(e=>e.action===action),shapes=shapesFor(id,action)
   rewrite(shapes,p=>{
     const keys=p.k
     const retimed=[]
     for(const e of events){
       for(const k of keys){
         const next={...structuredClone(k),t:e.start+(e.end-e.start)*k.t/180}
         if(retimed.at(-1)?.t===next.t)retimed.pop()
         retimed.push(next)
       }
     }
     p.k=retimed
   })
   groups.unshift(wrap(`${id}: ${action}`,shapes,visibility(timeline,action)))
 }
 return groups
}
