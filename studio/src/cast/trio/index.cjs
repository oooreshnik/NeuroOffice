/* One vector description for Canvas, layered SVG and keyframed poses.
   Local units are those of a 724-square portrait. No bitmap sampling. */
const actors = {vera:require('./vera.cjs'),chatik:require('./chatik.cjs'),pasha:require('./pasha.cjs')}
const ids=Object.keys(actors)
const ink='#1c1028',white='#fffaee',gold='#ffd137'
const clamp=(v,min=0,max=1)=>Math.max(min,Math.min(max,Number.isFinite(v)?v:0))
const cache=new Map()
function render(id,o={},ctx=null){
 const {x=0,y=0,size=920,flip=false,hide=[],only=null,palette={}}=o
 const out=[],defs=[],layers=[]
 const col=c=>{const v=palette[c];return typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v)?v:c}
 const num=n=>+n.toFixed(5)
 function paint(c){
  if(!Array.isArray(c))return c?col(c):'none'
  const [x1,y1,x2,y2,...colors]=c
  if(ctx){
   const q=ctx.createLinearGradient(x1,y1,x2,y2)
   colors.forEach((v,i)=>q.addColorStop(i/(colors.length-1),col(v)))
   return q
  }
  const key=id+'-g'+defs.length
  defs.push(`<linearGradient id="${key}" gradientUnits="userSpaceOnUse" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">`+colors.map((v,i)=>`<stop offset="${num(i/(colors.length-1))}" stop-color="${col(v)}"/>`).join('')+'</linearGradient>')
  return 'url(#'+key+')'
 }
 function p(d,fill,stroke=ink,w=8){
  if(ctx){
   let q=cache.get(d)
   if(!q){
    q=new (require('@napi-rs/canvas').Path2D)(d)
    if(cache.size<2048)cache.set(d,q)
   }
   if(fill){ctx.fillStyle=paint(fill);ctx.fill(q)}
   if(stroke){ctx.strokeStyle=paint(stroke);ctx.lineWidth=w;ctx.stroke(q)}
  }else out.push(`<path d="${d}" fill="${paint(fill)}" stroke="${paint(stroke)}" stroke-width="${w}"/>`)
 }
 function f(d,c){p(d,c,null)}
 function l(d,c=ink,w=6){p(d,null,c,w)}
 function e(x,y,a,b,c,s=null,w=7){
  p(`M${x-a} ${y}a${a} ${b} 0 1 0 ${a*2} 0a${a} ${b} 0 1 0 ${-a*2} 0Z`,c,s,w)
 }
 function tr(x,y,deg,sx,sy,dx,dy,fn,name){
  if(ctx){
   ctx.save();ctx.translate(x+dx,y+dy);ctx.rotate(deg*Math.PI/180);ctx.scale(sx,sy);ctx.translate(-x,-y)
   try{fn()}finally{ctx.restore()}
  }else{
   out.push('<g '+(name?'id="'+name+'" ':'')+`transform="translate(${num(x+dx)} ${num(y+dy)}) rotate(${num(deg)}) scale(${num(sx)} ${num(sy)}) translate(${-x} ${-y})">`)
   fn();out.push('</g>')
  }
 }
 const turn=(x,y,deg,fn)=>tr(x,y,deg,1,1,0,0,fn)
 const shift=(x,y,fn)=>tr(0,0,0,1,1,x,y,fn)
 const scale=(x,y,a,b,fn)=>tr(x,y,0,a,b,0,0,fn)
 function part(name,fn){
  layers.push(name)
  if(hide.includes(name)||(only&&!only.includes(name)))return
  tr(0,0,0,1,1,0,0,fn,name)
 }
 const pose={blink:clamp(o.blink),look:clamp(o.look,-1,1),talk:clamp(o.talk??o.m),
  tilt:clamp(o.tilt,-1,1),gesture:clamp(o.gesture??o.gest,-1,1),lift:clamp(o.lift),bob:clamp(o.bob,-1,1),brow:clamp(o.brow,-1,1)}
 if(ctx){
  ctx.save();ctx.translate(x+(flip?size:0),y);ctx.scale((flip?-1:1)*size/724,size/724)
  ctx.beginPath();ctx.rect(0,0,724,724);ctx.clip();ctx.lineJoin='round';ctx.lineCap='round'
 }else if(flip)out.push('<g transform="translate(724 0) scale(-1 1)">')
 try{actors[id]({p,f,l,e,part,turn,shift,scale,ink,white,gold},pose)}
 finally{if(ctx)ctx.restore()}
 if(ctx)return
 if(flip)out.push('</g>')
 return {layers,svg:`<svg xmlns="http://www.w3.org/2000/svg" width="${Number(size)}" height="${Number(size)}" viewBox="0 0 724 724" stroke-linecap="round" stroke-linejoin="round"><defs>${defs.join('')}</defs>\n${out.join('\n')}\n</svg>\n`}
}
module.exports={ids,draw:(g,id,o)=>render(id,o,g),parts:id=>render(id).layers,svg:(id,o)=>render(id,o).svg}
