'use strict'
const fs=require('node:fs'),path=require('node:path'),m=require('./chatik-motion.cjs'),manifest=require('./manifest.json')
const root=process.argv[2]||process.env.NEUROOFFICE_ROOT,studio=path.join(root,'studio'),cast=require(path.join(studio,'src/cast/index.cjs'))
const {createCanvas}=require(require.resolve('@napi-rs/canvas',{paths:[studio]}))
const cards=manifest.characters[0].clips,dir=path.join(__dirname,'previews')
fs.mkdirSync(dir,{recursive:true})
const clips=[]
for(const c of cards){
 const frames=[];for(let f=0;f<c.frames;f+=4)frames.push(f)
 if(!c.loop&&frames.at(-1)!==c.frames-1)frames.push(c.frames-1)
 const w=256,h=224,cols=4,cv=createCanvas(w*cols,h*Math.ceil(frames.length/cols)),g=cv.getContext('2d')
 frames.forEach((f,i)=>{g.save();g.translate(i%cols*w,Math.floor(i/cols)*h);g.beginPath();g.rect(0,0,w,h);g.clip()
 const speech=c.action==='talk'?Math.abs(Math.sin(f*.37))*.83:undefined,fromPose=c.action==='settle'?{tilt:-.7,lift:.9,gesture:.8,bob:.5}:undefined
 m.draw(g,c.id,f,{cast,x:39,y:23,size:178,speech,fromPose});g.restore()})
 const file=c.id+'.png';fs.writeFileSync(path.join(dir,file),cv.toBuffer('image/png'))
 clips.push({id:c.id,label:c.label,frames:c.frames,loop:c.loop,framesSampled:frames,file:'previews/'+file,w,h,cols,notes:c.notes})
}
const proposed=manifest.characters.slice(1).map(c=>({id:c.id,name:c.name,notes:c.clips.at(-1).notes,label:c.clips.at(-1).label,n:c.clips.length}))
const html=String.raw`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Нейроофис Центр · Роботы</title><style>
:root{color-scheme:dark;font-family:Segoe UI,sans-serif;background:#0d131a;color:#e8f6f6}body{margin:auto;max-width:1360px;padding:28px}header{border-bottom:1px solid #284348;margin-bottom:20px;display:flex;align-items:center;justify-content:space-between;gap:12px}h1{font-size:24px;margin:0}.lead{color:#a7c6c9;font-size:14px}button{color:#96ffe3;background:#153735;border:1px solid #326b61;padding:10px 14px;border-radius:9px;cursor:pointer;font-weight:600}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:14px}.card{border:1px solid #274248;background:#142029;border-radius:13px;overflow:hidden;padding:12px}.card h2{font-size:15px;margin:.5em 0}.badge{font-size:11px;text-transform:uppercase;color:#7eeac7;letter-spacing:.09em}.stage{width:100%;height:auto;display:block;aspect-ratio:256/224;background:radial-gradient(ellipse at 50% 50%,#304745,#0c1720);border-radius:8px}.meta{color:#9cb4bc;font-size:12px;margin:.7em 0}.desc{font-size:12px;color:#b2cbd0;min-height:2em}input{width:100%;accent-color:#6df2c5}.draft{color:#efd19b}.draftCard{border-color:#584939}.label{font-size:13px;color:#a8bfc5}a{color:#8df6dc}.buttons{display:flex;gap:8px}
</style><header><div><h1>Нейроофис Центр · Роботы</h1><p class="lead">9 канонических · 14 движений Чатика · 120 заготовок без рига</p></div><div class="buttons"><button id="pause">Пауза</button><button id="reset">Сначала</button></div></header><p class="label">Оригинальный векторный риг Motion Studio · предпросмотр кадров 7,5 FPS; исходники 30 FPS. Без аудио. Для реплики используется демонстрационная огибающая. Вход/выход и ходьба — парение, не анимация ног.</p><h2>Чатик · готовые движения</h2><div id="ready" class="grid"></div><h2>Другие роботы · только концепты</h2><div id="drafts" class="grid"></div><script>
const data=__DATA__,proposed=__DRAFTS__,items=[];let paused=matchMedia('(prefers-reduced-motion:reduce)').matches,start=performance.now();
for(const clip of data){const card=document.createElement('article');card.className='card';card.id=clip.id;card.innerHTML='<span class="badge">готово · native rig</span><canvas class="stage" width="'+clip.w+'" height="'+clip.h+'"></canvas><h2></h2><p class="meta"></p><p class="desc"></p><input type="range" min="0" max="'+(clip.framesSampled.length-1)+'" value="0" aria-label="Позиция кадра">';card.querySelector('h2').textContent=clip.label;card.querySelector('.meta').textContent=clip.id+' · '+clip.frames+' кадров · '+(clip.loop?'цикл':'однократно');card.querySelector('.desc').textContent=clip.notes||' ';document.querySelector('#ready').append(card);const img=new Image();img.src=clip.file;const canvas=card.querySelector('canvas'),slider=card.querySelector('input'),g=canvas.getContext('2d');const item={clip,img,slider,g,index:-1};items.push(item);img.onload=()=>paint(item,0);slider.oninput=()=>{paused=true;update();paint(item,Number(slider.value))}}
function paint(item,i){if(!item.img.complete||!item.img.naturalWidth||i===item.index)return;item.index=i;const {w,h,cols}=item.clip;item.g.clearRect(0,0,w,h);item.g.drawImage(item.img,i%cols*w,Math.floor(i/cols)*h,w,h,0,0,w,h);item.slider.value=i}
for(const c of proposed){const a=document.createElement('article');a.className='card draftCard';a.innerHTML='<span class="badge draft">только референс</span><h2></h2><p class="meta"></p><p class="desc"></p><p class="label"></p>';a.querySelector('h2').textContent=c.name;a.querySelector('.meta').textContent=c.n+' предложенных клипов · риг отсутствует';a.querySelector('.desc').textContent=c.label;a.querySelector('.label').textContent=c.notes;document.querySelector('#drafts').append(a)}
function update(){document.querySelector('#pause').textContent=paused?'Играть':'Пауза'}update()
document.querySelector('#pause').onclick=()=>{paused=!paused;start=performance.now();update()};document.querySelector('#reset').onclick=()=>{start=performance.now();for(const item of items)paint(item,0)}
function frame(t){if(!paused){for(const item of items){const {frames,framesSampled}=item.clip,elapsed=(t-start)/1000*30,cycle=frames+(!item.clip.loop?30:0),f=Math.min(frames-1,Math.floor(elapsed%cycle)),i=framesSampled.findLastIndex(x=>x<=f);paint(item,Math.max(i,0))}}requestAnimationFrame(frame)}requestAnimationFrame(frame);
</script></html>`
fs.writeFileSync(path.join(__dirname,'preview.html'),html.replace('__DATA__',JSON.stringify(clips)).replace('__DRAFTS__',JSON.stringify(proposed)))
console.log('preview',clips.length,'sprite strips',proposed.length,'reference cards')
