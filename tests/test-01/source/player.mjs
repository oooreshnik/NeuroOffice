// Same Lottie Canvas pipeline as the supplied C02/C13/C66 productions.
import fs from 'node:fs'
import {once} from 'node:events'
import {createRequire} from 'node:module'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const [file,size,step,...frames]=process.argv.slice(2)
const root=resolve(process.env.NO_MODULES||'../../studio/node_modules')
const {createCanvas}=createRequire(import.meta.url)(root+'/@napi-rs/canvas')
const width=+size,height=width*16/9
const cv=createCanvas(width,height),ctx=cv.getContext('2d')
globalThis.window={location:{origin:'',pathname:''},devicePixelRatio:1,requestAnimationFrame:()=>{}}
globalThis.document={readyState:'complete',createElement:t=>t==='canvas'?createCanvas(1,1):{style:{}},getElementsByClassName:()=>[],getElementsByTagName:()=>[]}
const {default:lottie}=await import(pathToFileURL(root+'/three/examples/jsm/libs/lottie_canvas.module.js'))
const a=JSON.parse(fs.readFileSync(file,'utf8'))
const anim=lottie.loadAnimation({renderer:'canvas',loop:false,autoplay:false,animationData:a,rendererSettings:{context:ctx,clearCanvas:true,preserveAspectRatio:'none'}})
anim.setSubframe(false)
anim.addEventListener('error',e=>{throw e.nativeError??e})
if(!anim.isLoaded)await Promise.race([new Promise(r=>anim.addEventListener('DOMLoaded',r)),new Promise((_,j)=>setTimeout(()=>j(Error('No render')),4000))])
for(const i of frames.length?frames.map(Number):Array.from({length:Math.ceil(a.op/step)},(_,i)=>i*step)){
 anim.goToAndStop(i,true)
 const buf=Buffer.from(cv.data())
 for(let k=0;k<(frames.length?1:Math.min(+step,a.op-i));k++)if(!process.stdout.write(buf))await once(process.stdout,'drain')
}
anim.destroy()
