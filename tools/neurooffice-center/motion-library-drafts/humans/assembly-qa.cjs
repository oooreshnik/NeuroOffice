'use strict'
const fs=require('fs'),path=require('path'),assert=require('assert/strict'),M=require('./human-motions.cjs'),A=require('./motion-assembly.cjs')
const root=process.argv[2]||process.env.NEUROOFFICE_ROOT;if(!root)throw Error('Checkout required')
const cast=require(path.join(root,'studio/src/cast/index.cjs')),{createCanvas}=require(path.join(root,'studio/node_modules/@napi-rs/canvas'))
const opts={cast,createCanvas},check=[]
for(const [actor,t] of Object.entries(A.TRACKS)){
 assert.equal(t[0].start,0);assert.equal(t.at(-1).end,A.DURATION)
 for(let i=1;i<t.length;i++){assert.equal(t[i-1].end,t[i].start);assert.deepEqual(A.pose(actor,t[i].start-1).pose,A.pose(actor,t[i].start).pose);check.push(actor+' boundary '+t[i].start)}
 for(let f=0;f<A.DURATION;f++)assert(Object.values(A.pose(actor,f).pose).every(Number.isFinite))
}
const staticIds=M.IDs.filter(id=>!M.TRIO.has(id)),poses=[['idle',56],['think',36],['react',15]],w=192,h=195
const sheet=createCanvas(w*6,h*4),g=sheet.getContext('2d');g.fillStyle='#141a25';g.fillRect(0,0,sheet.width,sheet.height);g.font='14px Arial';g.textAlign='center'
let n=0
for(const id of staticIds)for(const [a,f] of poses){
 const x=(n%6)*w,y=Math.floor(n/6)*h;g.fillStyle='#242d3a';g.fillRect(x+3,y+3,w-6,h-6);g.fillStyle='#fff';g.fillText(id+' · '+a,x+w/2,y+20)
 const tile=createCanvas(162,162),tg=tile.getContext('2d');M.draw(tg,id+'.'+a,f,{...opts,x:21,y:20,size:120})
 const data=tg.getImageData(0,0,162,162).data;let ink=0,edge=0
 for(let py=0;py<162;py++)for(let px=0;px<162;px++){if(data[(py*162+px)*4+3]>32){ink++;if(px===0||py===0||px===161||py===161)edge++}}
 assert(ink>1000&&edge===0,id+' '+a+' no outer clipping')
 g.drawImage(tile,x+15,y+26);check.push(id+' '+a+' no outer clipping');n++
}
fs.writeFileSync(path.join(__dirname,'portrait-qa.png'),sheet.toBuffer('image/png'))
const frames=[0,59,60,79,95,96,125,155,156,180,215,216,235,257,258,279,299],W=240,H=160,assembly=createCanvas(W*4,H*Math.ceil(frames.length/4)),ag=assembly.getContext('2d')
ag.fillStyle='#141a25';ag.fillRect(0,0,assembly.width,assembly.height);ag.font='12px Arial';ag.textAlign='center'
for(let i=0;i<frames.length;i++){const f=frames[i],x=(i%4)*W,y=Math.floor(i/4)*H;ag.fillStyle='#27313d';ag.fillRect(x+3,y+3,W-6,H-6);ag.fillStyle='#f1efdf';ag.fillText('f'+f+' · '+A.pose('vera',f).label+' / '+A.pose('pasha',f).label,x+W/2,y+17);A.draw(ag,'vera',f,{...opts,x:x+14,y:y+37,size:102});A.draw(ag,'pasha',f,{...opts,x:x+124,y:y+37,size:102,flip:true})}
fs.writeFileSync(path.join(__dirname,'assembly-qa.png'),assembly.toBuffer('image/png'))
fs.writeFileSync(path.join(__dirname,'assembly-qa.json'),JSON.stringify({passed:true,assemblyDurationFrames:A.DURATION,fps:A.FPS,actors:2,boundaries:10,finiteSamples:600,renderedAssemblyFrames:frames.length,portraitSamples:n,checks:check},null,2))
console.log(JSON.stringify({passed:true,boundaries:10,portraitSamples:n,finiteSamples:600,previewFrames:frames.length}))
