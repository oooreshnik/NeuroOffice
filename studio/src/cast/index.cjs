// Shared entry point. Keep the 09–16 sheet order independent of the animated cast.
const trio = require('./trio/index.cjs')
const actors = {liza:require('./liza.cjs'), grisha:require('./grisha.cjs'),
  misha:require('./misha.cjs'), albina:require('./albina.cjs'),
  artem:require('./artem.cjs'), kira:require('./kira.cjs'),
  semyon:require('./semyon.cjs'), nina:require('./nina.cjs')}
const ink='#1c1022'
const staticIds=Object.keys(actors)
const ids=[...staticIds,...trio.ids]
const cache=new Map()
function compile(id){
  if(!Object.hasOwn(actors,id))throw Error('Unknown character '+id)
  if(cache.has(id))return cache.get(id)
  const groups=[]
  let layer
  const part=name=>{layer={name,items:[]};groups.push(layer)}
  const emit=(tag,attr,fill,stroke,width,angle)=>layer.items.push({tag,attr,fill,stroke,width,angle})
  const p=(d,c,o=ink,w=2.65)=>emit('path',{d},c,o,w)
  const f=(d,c)=>p(d,c,null)
  const l=(d,w=2,c=ink)=>p(d,null,c,w)
  const e=(cx,cy,rx,ry,c,o=ink,w=2.5,a=0)=>emit('ellipse',{cx,cy,rx,ry},c,o,w,a)
  const dot=(x,y,r,c=ink)=>e(x,y,r,r,c,null)
  const box=(x,y,width,height,rx,c,o=ink,w=2.4,a=0)=>emit('rect',{x,y,width,height,rx},c,o,w,a)
  const heart=(x,y,s)=>{const a=(dx,dy)=>[x+dx*s,y+dy*s].join(' ')
    f('M'+a(0,8)+'C'+a(-4,6)+' '+a(-14,-4)+' '+a(-7,-8)+'Q'+a(-3,-10)+' '+a(0,-6)+'C'+a(8,-16)+' '+a(17,-4)+' '+a(0,8),'#f34750')}
  actors[id]({part,p,f,l,e,dot,box,heart,ink,white:'#fffaf3',yellow:'#ffcf08'})
  cache.set(id,groups)
  return groups
}
function parts(id){if(trio.ids.includes(id))return trio.parts(id);return compile(id).map(v=>v.name)}
function draw(g,id,options={}){
  if(trio.ids.includes(id))return trio.draw(g,id,{size:230,...options})
  const {x=0,y=0,size=230,flip=false,hide=[],only=null,palette={}}=options
  const {Path2D}=require('@napi-rs/canvas')
  const s=size/230
  const col=c=>palette[c]||c
  g.save()
  try{
    g.translate(x+(flip?size:0),y);g.scale(flip?-s:s,s)
    g.lineCap='round';g.lineJoin='round'
    g.beginPath();g.rect(0,0,230,230);g.clip()
    for(const {name,items} of compile(id)){
      if(hide.includes(name)||(only&&!only.includes(name)))continue
      for(const q of items){
        const {tag,attr:a,angle,fill,stroke,width}=q
        if(!q.path){
          const d=new Path2D(a.d||'')
          if(tag==='rect')d.roundRect(a.x,a.y,a.width,a.height,a.rx)
          if(tag==='ellipse')d.ellipse(a.cx,a.cy,a.rx,a.ry,0,0,Math.PI*2)
          q.path=d
        }
        if(angle){const X=a.cx??a.x+a.width/2,Y=a.cy??a.y+a.height/2
          g.save();g.translate(X,Y);g.rotate(angle*Math.PI/180);g.translate(-X,-Y)}
        if(fill){g.fillStyle=col(fill);g.fill(q.path)}
        if(stroke){g.strokeStyle=col(stroke);g.lineWidth=width;g.stroke(q.path)}
        if(angle)g.restore()
      }
    }
  }finally{g.restore()}
}
function svg(id,options){
  if(trio.ids.includes(id))return trio.svg(id,options)
  const node=({tag,attr:a,fill,stroke,width,angle})=>{
    const transform=angle?' transform="rotate('+angle+' '+(a.cx??a.x+a.width/2)+' '+(a.cy??a.y+a.height/2)+')"':''
    const attrs=Object.entries(a).map(([k,v])=>k+'="'+v+'"').join(' ')
    return '<'+tag+' '+attrs+transform+' fill="'+(fill||'none')+'"'+(stroke?' stroke="'+stroke+'" stroke-width="'+width+'"':'')+'/>'
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" width="920" height="920" viewBox="0 0 230 230" stroke-linecap="round" stroke-linejoin="round">\n'+
    compile(id).map(g=>'<g id="'+g.name+'">\n'+g.items.map(node).join('\n')+'\n</g>').join('\n')+'\n</svg>\n'
}
module.exports={draw,parts,svg,ids,staticIds,animatedIds:trio.ids}
