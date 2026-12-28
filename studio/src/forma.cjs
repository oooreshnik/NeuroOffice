// Rendering only. All solid geometry comes from Forma/Sculta's named, Z-up OBJ.
const fs=require('node:fs'),{createCanvas}=require('@napi-rs/canvas')
const {g,at,end,glow,star,sun,S,C,sin,cos,TAU}=require('./stage.cjs')
const cache=new Map()
function load(file){
 if(cache.has(file))return cache.get(file)
 let v=[],faces=[],part=''
 for(let row of fs.readFileSync(file,'utf8').split(/\r?\n/)){
   let [key,...vals]=row.trim().split(/\s+/)
   if(key==='o')part=vals.join(' ').replace(/\d+$/,'')
   if(key==='v')v.push(vals.map(Number))
   if(key==='f'){
     let ids=vals.map(x=>+x.split('/')[0]-1)
     for(let i=1;i<ids.length-1;i++)faces.push([ids[0],ids[i],ids[i+1],part])
   }
 }
 cache.set(file,{v,faces});return {v,faces}
}
const w=780,h=596,r=3,ox=w/2,oy=438
const canvas=createCanvas(w,h),ctx=canvas.getContext('2d'),img=ctx.createImageData(w,h),pix=img.data
const z=new Float32Array(w*h),colors=new Uint32Array(pix.buffer),edge=new Uint8Array(z.length)
function shade(tag,nx,ny,nz){
 let light=Math.max(0,-nx*.52-ny*.6+nz*.57)
 let spec=Math.pow(Math.max(0,-nx*.34-ny*.39+nz*.858),21)
 let rim=Math.pow(1-Math.abs(nz),3)
 let a,b,c
 if(tag==='gem'){a=4+55*light;b=70+188*light;c=147+169*light;spec+=.42*light**4}
 else if(tag==='socket'){a=117+126*light;b=32+97*light;c=19}
 else {let level=light+.14*(tag==='rim'||tag==='lip'||tag==='tip')-.16*(tag==='band')
 a=166+163*level;b=61+167*level;c=8+45*level}
 let d=168*spec+rim*37
 return 0xff000000|(Math.min(255,c+d)<<16)|(Math.min(255,b+d)<<8)|Math.min(255,a+d)
}
function draw(file,az,el){
 let mesh=load(file),sa=sin(az),ca=cos(az),sb=sin(el),cb=cos(el)
 let pts=mesh.v.map(([x,y,u])=>{
  let X=x*ca-y*sa,Y=x*sa+y*ca
  return [ox+X*r,oy+(Y*sb-u*cb)*r,(-Y*cb+u*sb)*r]
 })
 z.fill(-1e5);colors.fill(0);edge.fill(0)
 for(let [i,j,k,name] of mesh.faces){
  let [x,y,d]=pts[i],[a,b,c]=pts[j],[e,f,l]=pts[k]
  a-=x;b-=y;c-=d;e-=x;f-=y;l-=d
  let den=a*f-b*e
  if(Math.abs(den)<.001)continue
  let nx=b*l-c*f,ny=c*e-a*l,nz=den
  let mag=Math.hypot(nx,ny,nz)*Math.sign(nz)
  let color=shade(name,nx/mag,ny/mag,nz/mag)
  let x0=Math.max(0,Math.floor(x+Math.min(0,a,e))),x1=Math.min(w-1,Math.ceil(x+Math.max(0,a,e)))
  let y0=Math.max(0,Math.floor(y+Math.min(0,b,f))),y1=Math.min(h-1,Math.ceil(y+Math.max(0,b,f)))
  for(let v=y0;v<=y1;v++)for(let u=x0;u<=x1;u++){
    let A=((u-x)*f-(v-y)*e)/den,B=(a*(v-y)-b*(u-x))/den
    if(A<-.00001||B<-.00001||A+B>1.00001)continue
    let D=d+A*c+B*l,p=v*w+u
    if(D>z[p]){z[p]=D;colors[p]=color}
  }
 }
 // Darken silhouettes and depth discontinuities at the same stroke width as the character.
 for(let p=5*w+5;p<z.length-5*w-5;p++){
   if(z[p]<-1e4)continue
   if(z[p-5]<-1e4||z[p+5]<-1e4||z[p+w*5]<-1e4||z[p-w*5]<-1e4||
     Math.abs(z[p]-z[p+2])>31||Math.abs(z[p]-z[p+2*w])>31)colors[p]=0xff30162b
 }
 ctx.putImageData(img,0,0)
 g.drawImage(canvas,-ox/r,-oy/r,w/r,h/r)
}
function crown(x,y,s,a,t){
 const u=C((t-9.9)/1.38),worn=t>=11.9
 const az=worn?.09*sin(5*t):TAU*(1-S(u))+.21*sin(5*t)
 const pitch=worn?.035+.056*sin(t*7):.11+.18*cos(t*5)
 at(x,y,s,worn?a:.105*cos(t*6)+.41*(1-u))
 glow(0,-45,162,'#ffb328',.63)
 draw('models/crown.obj',az,pitch)
 if(cos(az)>.64){
 let x=112*sin(az),y=-36-111*cos(az)*sin(pitch)
 glow(x,y,36,'#37fdff',.58);star(x-9,y-7,7+4*sin(11*t),'#ffffff')}
 star(67,-42,5+4*sin(9*t),sun,.22);end()
}
module.exports={draw,crown}
