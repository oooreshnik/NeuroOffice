'use strict'
const fs=require('fs'),path=require('path'),crypto=require('crypto'),assert=require('assert/strict'),M=require('./human-motions.cjs')
const root=process.argv[2]||process.env.NEUROOFFICE_ROOT;if(!root)throw Error('Pass NeuroOffice checkout')
const C=require(path.join(root,'studio/src/cast/index.cjs')), {createCanvas}=require(path.join(root,'studio/node_modules/@napi-rs/canvas'))
const cast=JSON.parse(fs.readFileSync(path.join(root,'cast/manifest.json'),'utf8')).characters.filter(c=>c.group==='humans')
assert.deepEqual(cast.map(c=>c.id).sort(),M.IDs.slice().sort())
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
const out=path.join(__dirname,'preview');fs.mkdirSync(out,{recursive:true})
const checks=[],chars=[],previewSize=120,framesN=6,contact=createCanvas(1000,560),cg=contact.getContext('2d')
cg.fillStyle='#171b23';cg.fillRect(0,0,1000,560);cg.font='15px Arial';cg.textAlign='center';cg.fillStyle='#f6f3e8'
const esc=s=>String(s).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]))
let row=0,total=0
for(const actor of cast){
 const id=actor.id,native=M.TRIO.has(id),source='studio/src/cast/'+(native?'trio/':'')+id+'.cjs',rig={id:native?'motion-studio-trio-bust':'motion-studio-layered-portrait',version:'sha256:'+hash(fs.readFileSync(path.join(root,source))),source,compatibility:native?'native bust, no leg rig':'prototype card + named face layers; no independent arms or phonemes'}
 const clips=[]
 for(const [action,[frames,loop,label]] of Object.entries(M.specs)){
  const a=action==='signature'?M.personas[id][2]:action,key=id+'.'+a,options={cast:C,createCanvas,fromPose:{tilt:.8,cardRot:3,cardY:-3,talk:.4}}
  const canvas=createCanvas(previewSize*framesN,previewSize),g=canvas.getContext('2d'),hashes=[]
  for(let i=0;i<framesN;i++){
   const f=Math.round(i*(frames-1)/(framesN-1));const tile=createCanvas(previewSize,previewSize),tg=tile.getContext('2d')
   M.draw(tg,key,f,{...options,x:20,y:18,size:80});const data=tile.toBuffer('image/png');hashes.push(hash(data));g.drawImage(tile,i*previewSize,0)
   const alpha=tg.getImageData(0,0,previewSize,previewSize).data;assert(alpha.some((v,j)=>j%4===3&&v>0),key+' nonempty')
   for(const x of Object.values(M.sample(key,f,options)))assert(Number.isFinite(x))
  }
  assert(new Set(hashes).size>1,key+' actual native motion differs between frames')
  if(loop)assert.deepEqual(M.sample(key,0,options),M.sample(key,frames,options),key+' seamless parameter loop')
  const file='preview/'+key+'.png';fs.writeFileSync(path.join(__dirname,file),canvas.toBuffer('image/png'))
  const posture=action==='enter'?'off-left':action==='transition'?'provided fromPose':'neutral'
  clips.push({id:key,action:a,label:action==='signature'?M.personas[id][3]:label,status:native?'ready':'prototype',frames,fps:M.FPS,loop,startPosture:posture,endPosture:action==='exit'?'off-right':'neutral',blend:{inFrames:loop?8:4,outFrames:loop?8:4},compatibility:native?'native bust controls':'portrait head/eye/mouth and root card transforms only',module:'human-motions.cjs',export:'draw',preview:file,qa:{nativeCanvas:true,sampledFrames:framesN,distinctFrames:new Set(hashes).size,loopParameterMatch:loop?true:null}})
  checks.push(key);total++
 }
 for(const [a,label] of Object.entries(M.proposed))clips.push({id:id+'.'+a,action:a,label,status:'proposed',frames:null,fps:M.FPS,loop:a==='walk',startPosture:null,endPosture:null,blend:null,compatibility:'requires new rig; not rendered',module:null,export:null,preview:null,qa:null})
 chars.push({id,name:actor.name,canonStatus:actor.status,assetState:actor.asset_state,rig,clips})
 const col=row%5,rr=Math.floor(row/5),x=col*200,y=rr*280;cg.fillStyle='#282e3b';cg.fillRect(x+5,y+5,190,265);cg.fillStyle='#fff';cg.fillText(actor.name,x+100,y+25);M.draw(cg,id+'.idle',28,{cast:C,createCanvas,x:x+45,y:y+40,size:110});M.draw(cg,id+'.react',15,{cast:C,createCanvas,x:x+45,y:y+145,size:110});row++
}
fs.writeFileSync(path.join(__dirname,'contact-sheet.png'),contact.toBuffer('image/png'))
const manifest={schemaVersion:1,group:'humans',fps:M.FPS,characters:chars};fs.writeFileSync(path.join(__dirname,'manifest.json'),JSON.stringify(manifest,null,2))
fs.writeFileSync(path.join(__dirname,'qa.json'),JSON.stringify({passed:true,actors:chars.length,renderedClips:total,proposals:chars.length*Object.keys(M.proposed).length,sampledFrames:total*framesN,allFinite:true,allDistinct:true,checks},null,2))
const cards=chars.map(c=>'<section><h2>'+esc(c.name)+' <small>'+esc(c.assetState)+' · '+esc(c.canonStatus)+'</small></h2><div class=grid>'+c.clips.map(x=>x.preview?'<button class=clip data-src="'+esc(x.preview)+'" data-label="'+esc(c.name+' · '+x.label)+'" data-frames="'+x.frames+'"><span class=sprite style="background-image:url('+esc(x.preview)+')"></span><b>'+esc(x.label)+'</b><small>'+x.frames+'f · '+x.status+'</small></button>':'<div class=proposed><b>'+esc(x.action)+'</b><small>'+esc(x.label)+'</small></div>').join('')+'</div></section>').join('')
fs.writeFileSync(path.join(__dirname,'preview.html'),'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><title>Нейроофис Центр · Люди</title><style>body{font:15px system-ui;background:#151a23;color:#e9edf4;margin:28px}h1{font-size:32px}header{max-width:900px}small{display:block;color:#aeb8c8;font-weight:400}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px}.clip,.proposed{background:#242d39;color:#e9edf4;border:1px solid #354252;border-radius:10px;padding:8px;min-height:120px;text-align:left}.clip{cursor:pointer}.sprite{display:block;width:120px;height:120px;background-repeat:no-repeat;margin:auto}.clip:hover .sprite{animation:preview 1.4s steps(6) infinite}.proposed{border-style:dashed;padding-top:18px}.proposed small{margin-top:10px}@keyframes preview{to{background-position:-720px 0}}#desk{position:sticky;top:0;background:#10151ee8;padding:12px;display:flex;align-items:center;gap:16px;border-radius:12px;z-index:2}#big{width:120px;height:120px;flex:none;background-repeat:no-repeat}.controls{display:grid;gap:8px}input{width:220px}button{font:inherit}#play{padding:8px}@media(prefers-reduced-motion:reduce){.clip:hover .sprite{animation:none}}</style><header><h1>Люди Нейроофиса</h1><p>10 канонических персонажей · 120 клипов: 24 нативных бюстовых и 96 прототипов портретной анимации. 40 концептов требуют нового рига. Превью: шесть реально отрисованных кадров на клип (не видео 30fps).</p></header><div id=desk><div id=big></div><div class=controls><strong id=title>Выберите клип</strong><input id=seek type=range min=0 max=5 value=0 aria-label="Кадр"><button id=play>Воспроизвести</button></div></div>'+cards+'<script>let selected=null,timer=null;const big=document.getElementById("big"),seek=document.getElementById("seek"),play=document.getElementById("play");function show(){big.style.backgroundPosition=(-120*Number(seek.value))+"px 0"}function stop(){clearInterval(timer);timer=null;play.textContent="Воспроизвести"}seek.oninput=()=>{stop();show()};play.onclick=()=>{if(!selected)return;if(timer){stop();return}play.textContent="Пауза";timer=setInterval(()=>{seek.value=(Number(seek.value)+1)%6;show()},Math.max(60,Number(selected.dataset.frames)*1000/30/6))};document.querySelectorAll(".clip").forEach(b=>b.onclick=()=>{stop();selected=b;document.getElementById("title").textContent=b.dataset.label;big.style.backgroundImage="url("+b.dataset.src+")";seek.value=0;show()});document.querySelector(".clip").click()</script>')
console.log(JSON.stringify({actors:chars.length,renderedClips:total,frames:total*framesN,proposals:chars.length*4,checks:'PASS'}))
