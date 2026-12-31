// Static vector vocabulary of src/cast/trio. Keep the rig as paths, never sample its Canvas.
export const fixed=k=>({a:0,k})
const round=n=>+n.toFixed(4)
const pair=(x,y)=>[round(x),round(y)]
const prop=v=>v?.a!==undefined?v:fixed(v)
export function keys(rows,linear=false){
 const clean=rows.filter((row,i)=>!i||i===rows.length-1||row.slice(1).some((n,j)=>n!==rows[i-1][j+1]||n!==rows[i+1][j+1]))
 if(!clean.length)throw Error('Empty track')
 const curve=linear?{i:{x:[.67],y:[.67]},o:{x:[.33],y:[.33]}}:{i:{x:[.65],y:[1]},o:{x:[.35],y:[0]}}
 return {a:1,k:clean.map(([t,...s])=>({t,s:s.map(round),...curve}))}
}
export const transform=({p=[0,0],a=[0,0],s=[100,100],r=0,o=100}={})=>({p:prop(p),a:prop(a),s:prop(s),r:prop(r),o:prop(o)})
const tr=k=>({ty:'tr',...transform(k),sk:fixed(0),sa:fixed(0)})
export function paths(d){
 const tokens=d.match(/[a-zA-Z]|-?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/g)
 let x=0,y=0,mode,i=0,q
 const out=[]
 function add(u,v,bx=u,by=v){
   x=u;y=v;q.v.push(pair(x,y));q.i.push(pair(bx-x,by-y));q.o.push([0,0])
 }
 while(i<tokens.length){
   if(/[a-z]/i.test(tokens[i][0]))mode=tokens[i++]
   const cmd=mode.toUpperCase(),relative=mode!==cmd
   const nx=()=>Number(tokens[i++])+(relative?x:0), ny=()=>Number(tokens[i++])+(relative?y:0)
   if(cmd==='M'){q={v:[],i:[],o:[],c:false};out.push({ty:'sh',ks:fixed(q)});add(nx(),ny());mode=relative?'l':'L'}
   else if(cmd==='Z'){q.c=true;[x,y]=q.v[0];mode=''}
   else if(cmd==='L')add(nx(),ny())
   else if(cmd==='V')add(x,ny())
   else if(cmd==='H')add(nx(),y)
   else if(cmd==='C'){
     q.o[q.o.length-1]=pair(nx()-x,ny()-y)
     const a=nx(),b=ny();add(nx(),ny(),a,b)
   }else if(cmd==='Q'){
     const a=nx(),b=ny(),u=nx(),v=ny()
     q.o[q.o.length-1]=pair((a-x)*2/3,(b-y)*2/3)
     add(u,v,(u+2*a)/3,(v+2*b)/3)
   }else throw Error('Unsupported path command '+mode+' in '+d)
 }
 return out
}
const rgb=c=>c.slice(1).match(/../g).map(v=>round(parseInt(v,16)/255))
function paint(c,w){
 const stroke=w!==undefined, g=Array.isArray(c)
 const style={ty:(g?'g':'')+(stroke?'s':g?'f':'fl'),o:fixed(100)}
 if(stroke)Object.assign(style,{ty:g?'gs':'st',lc:2,lj:2,w:fixed(w)})
 else style.r=1
 if(g){
   const [x,y,u,v,...colors]=c
   Object.assign(style,{t:1,s:fixed([x,y]),e:fixed([u,v]),g:{p:colors.length,k:fixed(colors.flatMap((c,i)=>[round(i/(colors.length-1)),...rgb(c)]))}})
 }else style.c=fixed([...rgb(c),1])
 return style
}
export function vector(draw){
 let items=[]
 const named={}
 function group(name,k,fn){
   const parent=items;items=[];fn()
   const t=tr(k),g={ty:'gr',nm:name,it:[...items.reverse(),t]}
   if(name)named[name]=g
   items=parent;items.push(g)
   return g
 }
 function shape(geo,fill,stroke,width){
   items.push({ty:'gr',it:[...geo,...(stroke?[paint(stroke,width)]:[]),...(fill?[paint(fill)]:[]),tr()]})
 }
 const ink='#1c1028'
 function p(d,fill,stroke=ink,w=8){shape(paths(d),fill,stroke,w)}
 const api={p,f:(d,c)=>p(d,c,null),l:(d,c=ink,w=6)=>p(d,null,c,w),
   e:(x,y,a,b,c,s=null,w=7)=>shape([{ty:'el',d:1,p:fixed([x,y]),s:fixed([2*a,2*b])}],c,s,w),
   box:(x,y,w,h,r,c,s=null,z=4)=>shape([{ty:'rc',d:1,p:fixed([x+w/2,y+h/2]),s:fixed([w,h]),r:fixed(r)}],c,s,z),
   group,part:(name,fn)=>group(name,{},fn),
   turn:(x,y,r,fn)=>group('turn '+x+' '+y,{a:[x,y],p:[x,y],r},fn),
   shift:(x,y,fn)=>group('shift '+x+' '+y,{p:[x,y]},fn),
   scale:(x,y,u,v,fn)=>group('scale '+x+' '+y,{a:[x,y],p:[x,y],s:[100*u,100*v]},fn),
   ink,white:'#fffaee',gold:'#ffd137'}
 draw(api)
 return {shapes:items.reverse(),named,control:name=>{
   if(!named[name])throw Error('Missing part '+name)
   return named[name].it.at(-1)
 }}
}
