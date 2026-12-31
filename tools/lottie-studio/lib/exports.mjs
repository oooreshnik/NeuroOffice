import {deflateRawSync,inflateRawSync,gzipSync,gunzipSync} from 'node:zlib'
export const LIMITS=Object.freeze({json:2*1024*1024,depth:32,nodes:120000,layers:128,shapes:2500,vertices:12000,dimension:2048,frames:3600,fps:120,seconds:60,tgsBytes:65536,zipBytes:3*1024*1024})
export class FormatError extends Error{constructor(code,message){super(message);this.name='FormatError';this.code=code;this.status=400}}
const req=(ok,code='invalid-animation',msg='Некорректная или неподдерживаемая Lottie-анимация')=>{if(!ok)throw new FormatError(code,msg)}
const plain=x=>x!==null&&typeof x==='object'&&(Object.getPrototypeOf(x)===Object.prototype||Object.getPrototypeOf(x)===null)
const finite=n=>typeof n==='number'&&Number.isFinite(n)&&Math.abs(n)<=1e7
const arr=x=>Array.isArray(x)
const no=v=>v===undefined||v===null||v===false||v===0||arr(v)&&v.length===0
const vec=(v,n=2)=>arr(v)&&v.length>=n&&v.length<=4&&v.every(finite)
const scalar=v=>finite(v)||arr(v)&&v.length===1&&finite(v[0])
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
function inspectJson(root){
 let nodes=0,bytes=0;const ancestors=new Set()
 function walk(v,depth,key){
  req(++nodes<=LIMITS.nodes&&depth<=LIMITS.depth,'resource-limit','Анимация слишком сложная')
  if(v===null||typeof v==='boolean'){bytes+=5;return}
  if(typeof v==='number'){req(finite(v),'invalid-number');bytes+=24;return}
  if(typeof v==='string'){
   req(v.length<=4096&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(v),'invalid-string')
   req(!/(?:https?:\/\/|file:|data:|javascript:|vbscript:|<\s*script|^\s*\/\/|^\s*\\\\)/i.test(v),'external-or-script','Внешние ресурсы и исполняемый код запрещены')
   req(key!=='x','expression','Lottie expressions запрещены')
   bytes+=Buffer.byteLength(v)+2
   return
  }
  req(arr(v)||plain(v),'invalid-json');req(!ancestors.has(v),'cycle')
  ancestors.add(v)
  const descriptors=Object.getOwnPropertyDescriptors(v)
  req(Object.getOwnPropertySymbols(v).length===0,'invalid-json')
  if(arr(v)){
   req(v.length<=20000&&Object.keys(descriptors).length===v.length+1,'resource-limit')
   for(let i=0;i<v.length;i++){const d=descriptors[String(i)];req(d&&Object.hasOwn(d,'value')&&d.enumerable,'invalid-json');walk(d.value,depth+1,String(i))}
  }else{
   req(Object.keys(descriptors).length<=256,'resource-limit')
   for(const [k,d] of Object.entries(descriptors)){
    req(k.length<=128&&!['__proto__','prototype','constructor','toJSON'].includes(k)&&!/(?:expression|script|javascript|^eval$|^function$)/i.test(k),'unsafe-property')
    req(Object.hasOwn(d,'value')&&d.enumerable,'invalid-json')
    bytes+=Buffer.byteLength(k)+3;walk(d.value,depth+1,k)
   }
  }
  ancestors.delete(v);req(bytes<=LIMITS.json*5,'resource-limit')
 }
 walk(root,0,'')
 const json=Buffer.from(JSON.stringify(root),'utf8');req(json.length<=LIMITS.json,'resource-limit','JSON превышает 2 МБ')
 return json
}
const shapesAllowed=new Set(['gr','sh','el','rc','fl','st','tr','tm','gf','gs','rd','sr'])
const tgsShapes=new Set(['gr','sh','el','rc','fl','st','tr','tm','gf','rd'])
function property(p,check=()=>true){
 req(plain(p)&&Object.hasOwn(p,'k')&&(p.a===0||p.a===1||p.a===undefined),'invalid-property')
 if(p.a!==1){req(check(p.k),'invalid-property');return}
 req(arr(p.k)&&p.k.length>=1&&p.k.length<=1000,'invalid-keyframes')
 let previous=-Infinity
 for(let n=0;n<p.k.length;n++){
  const k=p.k[n];req(plain(k)&&finite(k.t)&&k.t>previous,'invalid-keyframes');previous=k.t
  if(k.s!==undefined)req(check(k.s),'invalid-keyframes')
  else req(n===p.k.length-1,'invalid-keyframes')
  if(k.e!==undefined)req(check(k.e),'invalid-keyframes')
 }
}
const pathValue=(v,counter)=>{if(arr(v)&&v.length===1)v=v[0];req(plain(v)&&arr(v.v)&&arr(v.i)&&arr(v.o)&&typeof v.c==='boolean'&&v.v.length>=2&&v.v.length===v.i.length&&v.v.length===v.o.length&&v.v.length<=2000,'invalid-path')
 for(let j=0;j<v.v.length;j++)req([v.v[j],v.i[j],v.o[j]].every(a=>arr(a)&&a.length===2&&a.every(finite)),'invalid-path')
 counter.vertices+=v.v.length;req(counter.vertices<=LIMITS.vertices,'resource-limit');return true}
function transform(t){req(plain(t),'invalid-transform');for(const [k,ch] of [['a',vec],['p',vec],['s',vec],['r',scalar],['rz',scalar],['o',scalar],['sk',scalar],['sa',scalar]])if(t[k]!==undefined)property(t[k],ch)}
function shapeTree(items,counter,depth=0){
 req(arr(items)&&items.length<=256&&depth<=12,'invalid-shapes')
 for(const s of items){
  req(plain(s)&&shapesAllowed.has(s.ty)&&++counter.shapes<=LIMITS.shapes,'unsupported-shape','Неподдерживаемый тип фигуры')
  if(s.ty==='gr'){shapeTree(s.it,counter,depth+1);continue}
  if(s.ty==='tr'){transform(s);continue}
  if(s.ty==='sh'){property(s.ks,v=>pathValue(v,counter));continue}
  if(s.ty==='el'||s.ty==='rc'||s.ty==='sr'){property(s.p,vec);if(s.ty!=='sr')property(s.s,vec);if(s.ty==='rc'&&s.r!==undefined)property(s.r,scalar)}
  if(s.ty==='fl'||s.ty==='st'){property(s.c,vec);property(s.o,scalar);if(s.ty==='st')property(s.w,scalar)}
  if(s.ty==='tm'){for(const k of ['s','e','o'])property(s[k],scalar)}
  if(s.ty==='rd')property(s.r,scalar)
 }
}
function validate(animation){
 req(plain(animation),'invalid-animation')
 const json=inspectJson(animation),a=animation
 req(typeof a.v==='string'&&/^\d{1,2}\.\d{1,2}(?:\.\d{1,3})?$/.test(a.v),'invalid-version')
 req(Number.isInteger(a.w)&&Number.isInteger(a.h)&&a.w>=1&&a.h>=1&&a.w<=LIMITS.dimension&&a.h<=LIMITS.dimension,'invalid-canvas')
 req(finite(a.fr)&&a.fr>=1&&a.fr<=LIMITS.fps&&finite(a.ip)&&a.ip>=0&&finite(a.op)&&a.op>a.ip&&a.op-a.ip<=LIMITS.frames&&(a.op-a.ip)/a.fr<=LIMITS.seconds,'invalid-timeline')
 req(no(a.ddd)&&no(a.fonts)&&no(a.chars)&&no(a.audio)&&no(a.slots),'unsupported-feature')
 req(arr(a.layers)&&a.layers.length>0&&a.layers.length<=LIMITS.layers,'invalid-layers')
 const assets=a.assets??[];req(arr(assets)&&assets.length<=32,'invalid-assets')
 const map=new Map();for(const x of assets){req(plain(x)&&typeof x.id==='string'&&/^[A-Za-z0-9._ -]{1,128}$/.test(x.id)&&x.id!=='.'&&x.id!=='..'&&!map.has(x.id)&&arr(x.layers)&&!Object.hasOwn(x,'p')&&!Object.hasOwn(x,'u')&&!Object.hasOwn(x,'e'),'external-assets','Разрешены только внутренние векторные precomp');map.set(x.id,x.layers)}
 const counter={layers:0,shapes:0,vertices:0},graphs=new Map()
 function layerList(list,id){
  req(arr(list)&&list.length<=LIMITS.layers,'invalid-layers');const indices=new Set(),parents=new Map(),refs=[]
  for(const l of list){
   req(plain(l)&&[0,1,3,4].includes(l.ty)&&++counter.layers<=LIMITS.layers,'unsupported-layer','Только 2D-векторные слои, null и внутренние precomp')
   req(no(l.ddd)&&no(l.ao)&&no(l.ef)&&no(l.masksProperties)&&no(l.hasMask)&&no(l.tt)&&no(l.td)&&no(l.tm)&&(l.sr===undefined||l.sr===1),'unsupported-feature','3D, маски, эффекты и remap не поддерживаются')
   req(finite(l.ip)&&finite(l.op)&&l.op>l.ip&&Math.abs(l.ip)<=LIMITS.frames*2&&Math.abs(l.op)<=LIMITS.frames*2&&(l.st===undefined||finite(l.st)),'invalid-layer-timeline')
   if(l.ind!==undefined){req(Number.isSafeInteger(l.ind)&&l.ind>=0&&!indices.has(l.ind),'invalid-layer-id');indices.add(l.ind)}
   if(l.parent!==undefined){req(Number.isSafeInteger(l.parent)&&Number.isSafeInteger(l.ind),'invalid-parent');parents.set(l.ind,l.parent)}
   transform(l.ks)
   if(l.ty===4)shapeTree(l.shapes,counter)
   if(l.ty===1)req(Number.isInteger(l.sw)&&l.sw>0&&l.sw<=LIMITS.dimension&&Number.isInteger(l.sh)&&l.sh>0&&l.sh<=LIMITS.dimension&&typeof l.sc==='string'&&/^#[0-9a-f]{6}$/i.test(l.sc),'invalid-solid')
   if(l.ty===0){req(typeof l.refId==='string'&&map.has(l.refId),'invalid-precomp');refs.push(l.refId)}
  }
  for(const [kid,parent] of parents){req(indices.has(parent),'invalid-parent');let p=kid,seen=new Set();while(parents.has(p)){req(!seen.has(p),'cycle');seen.add(p);p=parents.get(p)}}
  graphs.set(id,refs)
 }
 layerList(a.layers,null);for(const [id,list] of map)layerList(list,id)
 // Bound expansion: repeated/layered references must not amplify a small document.
 let expanded=0
 function visit(id,stack){req(stack.length<12&&!stack.includes(id),'cycle');req(++expanded<=128,'resource-limit');for(const child of graphs.get(id)||[])visit(child,[...stack,id])}
 visit(null,[])
 for(const id of map.keys())if(!graphs.get(null)?.includes(id))visit(id,[])
 return {json,metadata:{width:a.w,height:a.h,fps:a.fr,frames:a.op-a.ip,duration:(a.op-a.ip)/a.fr,layerCount:counter.layers,shapeCount:counter.shapes,bytes:json.length,version:a.v}}
}
export function validateAnimation(animation){return validate(animation).metadata}
export function exportJson(animation){return validate(animation).json}
function bounds(v){return [Math.min(...v),Math.max(...v)]}
const add=(a,b)=>[a[0]+b[0],a[1]+b[1]],sub=(a,b)=>[a[0]-b[1],a[1]-b[0]],mul=(a,b)=>bounds([a[0]*b[0],a[0]*b[1],a[1]*b[0],a[1]*b[1]])
const union=(a,b)=>!a?b:!b?a:[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]
const expand=(b,n)=>b?[b[0]-n,b[1]-n,b[2]+n,b[3]+n]:null
const toArray=v=>arr(v)?v:[v]
function values(p,def,end){
 if(p===undefined)return [def]
 req(plain(p)&&Object.hasOwn(p,'k'),'tgs-property','Неподдерживаемое свойство TGS')
 if(p.a!==1)return [p.k]
 const ks=p.k;req(arr(ks)&&ks.length>=2&&ks[0].t>=0&&ks.at(-1).t<=end,'tgs-keyframes')
 const v=[]
 for(const k of ks){
  req(!k.to||toArray(k.to).every(n=>n===0),'tgs-spatial','Пространственные траектории не проверяются')
  req(!k.ti||toArray(k.ti).every(n=>n===0),'tgs-spatial','Пространственные траектории не проверяются')
  for(const x of [k.i,k.o])if(x!==undefined){req(plain(x)&&['x','y'].every(z=>toArray(x[z]).every(n=>finite(n)&&n>=0&&n<=1)),'tgs-easing','Выход за границы интерполяции не поддерживается')}
  if(k.s!==undefined)v.push(k.s)
  if(k.e!==undefined)v.push(k.e)
 }
 const first=ks[0].s,last=ks.at(-1).s??ks.at(-2).e
 req(first!==undefined&&last!==undefined&&eq(first,last),'tgs-loop','Первое и последнее значения анимируемых свойств должны совпадать')
 return v
}
function propBounds(p,def,end,n=1){
 const v=values(p,def,end).map(toArray);req(v.every(a=>a.length>=n&&a.every(finite)),'tgs-property')
 return Array.from({length:n},(_,i)=>bounds(v.map(x=>x[i])))
}
function allLoops(x,end){if(!x||typeof x!=='object')return;if(plain(x)&&x.a===1&&arr(x.k))values(x,undefined,end);for(const v of Object.values(x))allLoops(v,end)}
function applyBox(b,t,end){
 if(!b)return null
 t=t||{};req(t.p?.s!==true&&!t.rx&&!t.ry&&!t.or,'tgs-transform')
 const [ax,ay]=propBounds(t.a,[0,0],end,2),[px,py]=propBounds(t.p,[0,0],end,2),[sx,sy]=propBounds(t.s,[100,100],end,2)
 const rot=propBounds(t.r??t.rz,0,end)[0],sk=propBounds(t.sk,0,end)[0]
 req(sk[0]===0&&sk[1]===0,'tgs-skew','Сдвиг/скос не поддерживается TGS-проверкой')
 const x=mul(sub([b[0],b[2]],ax),sx.map(v=>v/100)),y=mul(sub([b[1],b[3]],ay),sy.map(v=>v/100))
 let xx,yy
 if(rot[0]===rot[1]){const r=rot[0]*Math.PI/180,c=Math.cos(r),s=Math.sin(r);xx=sub(mul(x,[c,c]),mul(y,[s,s]));yy=add(mul(x,[s,s]),mul(y,[c,c]))}
 else{
  // Bound sin/cos over the actual rotation interval, including interior extrema.
  // This is much tighter than a full-circle envelope for small acting motions.
  const lo=rot[0]*Math.PI/180,hi=rot[1]*Math.PI/180
  const trig=(fn,phase)=>{if(hi-lo>=2*Math.PI)return [-1,1];const vals=[fn(lo),fn(hi)];for(let n=Math.ceil((lo-phase)/Math.PI);phase+n*Math.PI<=hi;n++)vals.push(fn(phase+n*Math.PI));return bounds(vals)}
  const co=trig(Math.cos,0),si=trig(Math.sin,Math.PI/2)
  xx=sub(mul(x,co),mul(y,si));yy=add(mul(x,si),mul(y,co))
 }
 xx=add(xx,px);yy=add(yy,py);return [xx[0],yy[0],xx[1],yy[1]]
}
function geometryBox(items,end){
 let b=null,stroke=0,tr=null
 for(const s of items){
  req(tgsShapes.has(s.ty),'tgs-feature','В TGS не поддерживаются звёзды, градиентные обводки и другие сложные фигуры')
  if(s.ty==='tr'){req(!tr,'tgs-transform');tr=s;continue}
  let local=null
  if(s.ty==='gr')local=geometryBox(s.it,end)
  else if(s.ty==='el'||s.ty==='rc'){
   const [px,py]=propBounds(s.p,[0,0],end,2),[sx,sy]=propBounds(s.s,[0,0],end,2)
   req(sx[0]>=0&&sy[0]>=0,'tgs-size')
   local=[px[0]-sx[1]/2,py[0]-sy[1]/2,px[1]+sx[1]/2,py[1]+sy[1]/2]
  }else if(s.ty==='sh'){
   let verts=[]
   for(let p of values(s.ks,null,end)){if(arr(p))p=p[0];req(plain(p)&&arr(p.v)&&arr(p.i)&&arr(p.o),'invalid-path')
    for(let i=0;i<p.v.length;i++){const v=p.v[i],a=p.i[i],z=p.o[i];verts.push(v,[v[0]+a[0],v[1]+a[1]],[v[0]+z[0],v[1]+z[1]])}
   }
   req(verts.length>0&&verts.length<=30000,'resource-limit');let x=verts.map(v=>v[0]),y=verts.map(v=>v[1]);local=[Math.min(...x),Math.min(...y),Math.max(...x),Math.max(...y)]
  }else if(s.ty==='st'){
   const w=propBounds(s.w,0,end)[0];req(w[0]>=0,'tgs-stroke')
   const factor=s.lj===1?(finite(s.ml)?s.ml:4):1;req(factor>=1&&factor<=10,'tgs-stroke');stroke=Math.max(stroke,w[1]*factor/2)
  }
  b=union(b,local)
 }
 return applyBox(expand(b,stroke),tr,end)
}
function tgsData(animation){
 const {metadata}=validate(animation),a=animation
 req(a.w===512&&a.h===512,'tgs-canvas','TGS: холст 512×512')
 req(a.fr===60&&a.ip===0&&a.op<=180&&Number.isInteger(a.op),'tgs-timeline','TGS: 60 FPS, до 180 кадров, начало 0')
 req(!(a.assets?.length)&&a.loop!==false,'tgs-feature','TGS Studio: только самостоятельные 2D-векторные слои')
 allLoops(a,a.op)
 let count=0
 for(const l of a.layers){
  req(l.ty===4&&l.parent===undefined&&l.ip===0&&l.op>=a.op&&(l.st===undefined||l.st===0),'tgs-layer','TGS Studio: слои без parent/сдвига, видимые весь цикл')
  const b=applyBox(geometryBox(l.shapes,a.op),l.ks,a.op)
  if(b){count++;req(b.every(finite)&&b[0]>=-1e-6&&b[1]>=-1e-6&&b[2]<=512+1e-6&&b[3]<=512+1e-6,'tgs-outside-canvas','Нельзя доказать, что фигуры остаются внутри холста 512×512')}
 }
 req(count>0,'tgs-empty')
 const data=gzipSync(Buffer.from(JSON.stringify({...a,tgs:1}),'utf8'),{level:9,mtime:0})
 req(data.length<=LIMITS.tgsBytes,'tgs-size','TGS превышает 64 КиБ после gzip')
 return {data,metadata:{...metadata,tgs:true,compressedBytes:data.length}}
}
export function validateTgs(a){return tgsData(a).metadata}
export function exportTgs(a){return tgsData(a).data}
// ZIP with fixed UTF-8 filenames, CRC32, raw DEFLATE, local headers and central dir.
const table=Uint32Array.from({length:256},(_,i)=>{let n=i;for(let j=0;j<8;j++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0})
function crc32(data){let c=0xffffffff;for(const b of data)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0}
function zip(entries){
 let local=[],central=[],offset=0
 for(const [entry,body] of entries){
  const name=Buffer.from(entry),packed=deflateRawSync(body,{level:9}),crc=crc32(body)
  const h=Buffer.alloc(30);h.writeUInt32LE(0x04034b50,0);h.writeUInt16LE(20,4);h.writeUInt16LE(0x800,6);h.writeUInt16LE(8,8);h.writeUInt16LE(33,12);h.writeUInt32LE(crc,14);h.writeUInt32LE(packed.length,18);h.writeUInt32LE(body.length,22);h.writeUInt16LE(name.length,26)
  const c=Buffer.alloc(46);c.writeUInt32LE(0x02014b50,0);c.writeUInt16LE(20,4);c.writeUInt16LE(20,6);c.writeUInt16LE(0x800,8);c.writeUInt16LE(8,10);c.writeUInt16LE(33,14);c.writeUInt32LE(crc,16);c.writeUInt32LE(packed.length,20);c.writeUInt32LE(body.length,24);c.writeUInt16LE(name.length,28);c.writeUInt32LE(offset,42)
  local.push(h,name,packed);central.push(c,name);offset+=h.length+name.length+packed.length
 }
 const directory=Buffer.concat(central),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(directory.length,12);end.writeUInt32LE(offset,16)
 return Buffer.concat([...local,directory,end])
}
export function exportLottie(a){
 const json=validate(a).json,manifest=Buffer.from(JSON.stringify({version:'2',generator:'Lottie Studio',animations:[{id:'animation'}],initial:{animation:'animation'}}))
 return zip([['manifest.json',manifest],['a/animation.json',json]])
}
function parseJson(b){try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b))}catch{throw new FormatError('invalid-json','Некорректный JSON')}}
function asBuffer(input,limit){req(Buffer.isBuffer(input)||input instanceof Uint8Array,'invalid-buffer');const b=Buffer.from(input);req(b.length>0&&b.length<=limit,'resource-limit');return b}
export function importTgs(input){
 const b=asBuffer(input,LIMITS.tgsBytes);req(b.length>=18&&b[0]===0x1f&&b[1]===0x8b&&b[2]===8,'invalid-tgs')
 let decoded;try{decoded=gunzipSync(b,{maxOutputLength:LIMITS.json})}catch{throw new FormatError('invalid-tgs','Неподдерживаемый или слишком большой TGS')}
 const a=parseJson(decoded);validateTgs(a);return a
}
export function importLottie(input){
 try{
  const b=asBuffer(input,LIMITS.zipBytes),end=b.length-22
  req(end>=0&&b.readUInt32LE(end)===0x06054b50&&b.readUInt16LE(end+4)===0&&b.readUInt16LE(end+6)===0&&b.readUInt16LE(end+8)===2&&b.readUInt16LE(end+10)===2&&b.readUInt16LE(end+20)===0,'invalid-zip')
  let pos=b.readUInt32LE(end+16),start=pos;req(start+b.readUInt32LE(end+12)===end,'invalid-zip')
  const out=new Map(),ranges=[]
  for(let i=0;i<2;i++){
   req(pos+46<=end&&b.readUInt32LE(pos)===0x02014b50,'invalid-zip')
   const flags=b.readUInt16LE(pos+8),method=b.readUInt16LE(pos+10),crc=b.readUInt32LE(pos+16),packed=b.readUInt32LE(pos+20),size=b.readUInt32LE(pos+24),n=b.readUInt16LE(pos+28),extra=b.readUInt16LE(pos+30),comment=b.readUInt16LE(pos+32),disk=b.readUInt16LE(pos+34),offset=b.readUInt32LE(pos+42)
   req((flags===0||flags===0x800)&&(method===0||method===8)&&disk===0&&size>0&&size<=LIMITS.json&&packed>0&&offset+30<=start&&pos+46+n+extra+comment<=end,'invalid-zip')
   const file=b.subarray(pos+46,pos+46+n).toString('utf8');req(file==='manifest.json'||/^a\/[A-Za-z0-9_-][A-Za-z0-9._ -]{0,127}\.json$/.test(file),'zip-path');req(!out.has(file),'zip-duplicate')
   req(b.readUInt32LE(offset)===0x04034b50&&b.readUInt16LE(offset+6)===flags&&b.readUInt16LE(offset+8)===method&&b.readUInt32LE(offset+14)===crc&&b.readUInt32LE(offset+18)===packed&&b.readUInt32LE(offset+22)===size,'invalid-zip')
   const ln=b.readUInt16LE(offset+26),le=b.readUInt16LE(offset+28),dataStart=offset+30+ln+le,dataEnd=dataStart+packed
   req(dataEnd<=start&&ln===n&&b.subarray(offset+30,offset+30+ln).equals(b.subarray(pos+46,pos+46+n)),'invalid-zip')
   ranges.push([offset,dataEnd])
   const compressed=b.subarray(dataStart,dataEnd),data=method===0?compressed:inflateRawSync(compressed,{maxOutputLength:size})
   req(data.length===size&&crc32(data)===crc,'zip-integrity');out.set(file,data);pos+=46+n+extra+comment
  }
  ranges.sort((x,y)=>x[0]-y[0]);req(pos===end&&ranges[0][0]===0&&ranges[0][1]===ranges[1][0]&&ranges[1][1]===start,'invalid-zip')
  const m=parseJson(out.get('manifest.json')||Buffer.alloc(0));req(plain(m)&&m.version==='2'&&arr(m.animations)&&m.animations.length===1&&!m.themes&&!m.stateMachines,'unsupported-lottie-container')
  const id=m.animations[0]?.id;req(typeof id==='string'&&/^[A-Za-z0-9_-][A-Za-z0-9._ -]{0,127}$/.test(id)&&(!m.initial||m.initial.animation===id),'zip-path')
  const data=out.get('a/'+id+'.json');req(data,'invalid-zip');const a=parseJson(data);validateAnimation(a);return a
 }catch(e){if(e instanceof FormatError)throw e;throw new FormatError('invalid-zip','Некорректный или неподдерживаемый .lottie архив')}
}
