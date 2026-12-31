'use strict';
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const pool=TEST.profiles, names=pool[0].beats.map(x=>x.name)
let order=[...pool],chosen=order.slice(0,3),active=0,blind=false,loop=true,rate=1,playing=false,position=0,vs=[],wanted=0
const pad=x=>String(x).padStart(2,'0')
const clock=t=>Math.floor(t/60)+':'+pad(Math.floor(t%60))
const seconds=x=>x.toFixed(2).replace('.',',')+' с'
const id=p=>blind?pad(order.indexOf(p)+1):p.id
const title=p=>blind?'Дубль '+id(p):p.name
const bounds=p=>[...p.beats.map(b=>b.frame),p.frames].map(x=>x/30)
function local(p,v){
 const k=Math.max(0,Math.min(6,Math.floor(v))),b=bounds(p)
 return b[k]+(v-k)*(b[k+1]-b[k])
}
function globalTime(p,t){
 const b=bounds(p);let i=0
 while(i<6&&b[i+1]<=t)i++
 return Math.max(0,Math.min(7,i+(t-b[i])/(b[i+1]-b[i])))
}
function tick(){
 if(playing){
  const v=vs[active]
  if(v.readyState>=2&&!v.seeking)position=globalTime(chosen[active],v.currentTime)
  align(false);paint()
 }
 requestAnimationFrame(tick)
}
function align(force){
 const k=Math.min(6,Math.floor(position)),p=chosen[active],a=bounds(p)
 vs.forEach((v,i)=>{
  if(i===active&&!force)return
  const b=bounds(chosen[i]),to=Math.min(b[7]-1/60,local(chosen[i],position))
  const diff=to-v.currentTime
  if(force||(!v.seeking&&Math.abs(diff)>.17))v.currentTime=Math.max(0,to)
  const speed=i===active?rate:Math.min(3,Math.max(.35,rate*(b[k+1]-b[k])/(a[k+1]-a[k])+diff*.34))
  if(Math.abs(speed-v.playbackRate)>.025)v.playbackRate=speed
  if(playing&&i!==active&&v.paused&&!v.ended)v.play().catch(()=>{})
 })
}
function paint(){
 const p=chosen[active],k=Math.min(6,Math.floor(position))
 $('#time').textContent=clock(local(p,position))
 $('#duration').textContent=clock(p.frames/30)
 $('#seek').value=position*1000
 $('#seek').setAttribute('aria-valuetext',names[k])
 $$('.beat').forEach((el,i)=>el.classList.toggle('current',i===k))
 $$('.elapsed').forEach((e,i)=>e.textContent=seconds(local(chosen[i],position)))
}
function seek(x){position=x;align(true);paint()}
function pause(){
 playing=false;wanted++;vs.forEach(v=>v.pause())
 $('#play').textContent='▶ Смотреть'
 $('#play').setAttribute('aria-label','Воспроизвести все')
}
function play(){
 if(position>=6.999)seek(0)
 const w=++wanted
 playing=true
 $('#notice').textContent=''
 $('#play').textContent='Ⅱ Пауза'
 $('#play').setAttribute('aria-label','Пауза')
 align(false)
 vs.forEach((v,i)=>{v.muted=i!==active;v.play().catch(err=>{
  if(w===wanted&&err.name!=='AbortError'){pause();$('#notice').textContent='Видео не открылось. Проверьте файл MP4.'}
 })})
}
function transfer(i){
 vs.forEach(v=>v.muted=true)
 active=i
 const p=chosen[i]
 vs[i].muted=false
 $$('.panel').forEach((el,j)=>{
  el.classList.toggle('live',j===i)
  const b=el.querySelector('button')
  b.classList.toggle('live',j===i)
  b.setAttribute('aria-pressed',j===i)
  b.textContent=j===i?'◖ Звук здесь':'Слушать'
 })
 $('#active').textContent=blind?title(p):p.id+' · '+p.name
 $('#marks').innerHTML=names.map((n,j)=>'<button class="beat" data-jump="'+j+'"><b>'+pad(j+1)+'</b>'+n+'<span>'+clock(local(p,j))+'</span></button>').join('')
 align(true);paint()
 if(playing&&vs[i].paused)play()
}
function choose(p,i){
 const j=chosen.indexOf(p)
 if(j!==-1)chosen[j]=chosen[i]
 chosen[i]=p
 render()
}
function links(items){return '<div class="links">'+items.map(([url,label])=>'<a target="_blank" rel="noopener" href="'+url+'">'+label+' ↗</a>').join('')+'</div>'}
function note(p){
 const f=p.folder+'/',s=f+'source/',q='qa/'+p.id+'/'
 return '<article class="note"><small>'+p.id+' · '+seconds(p.frames/30)+' · Склеек '+p.cuts+'</small><h3>'+p.name+'</h3><p>'+p.edit+'</p><p><strong>Игра. </strong>'+p.acting+'</p><details><summary>Исходники, дорожки и QA</summary>'+
 links([[f+'final.mp4','MP4'],[f+'animation.json','Lottie JSON'],[s+'edit.lottie','dotLottie'],[s+'storyboard.jpg','Раскадровка'],[s+'animatic.mp4','Аниматик'],[s+'board.json','Черновой Lottie'],[s+'final-shots.json','Планы'],[s+'timing.json','Реплики'],[s+'mouth.json','Артикуляция'],[s+'editor.json','Экспорт'],['source/stage.mjs','Сцена'],['source/camera.mjs','Камера'],['source/acting.mjs','Жесты'],...['vera','chatik','vo','music','sfx','mix'].map((m,i)=>[f+'stems/'+m+'.wav',['Вера','Чатик','Диалог','Музыка','Шумы','Микс'][i]]),[q+'checks.json','QA'],[q+'whole.jpg','Вся сцена'],[q+'loop.mp4','Стык ×2']])+'</details></article>'
}
function render(){
 const resume=playing;pause()
 active=Math.min(active,chosen.length-1)
 document.documentElement.style.setProperty('--count',chosen.length)
 $$('.pair button').forEach(b=>b.classList.toggle('on',+b.dataset.count===chosen.length))
 $('#players').innerHTML=chosen.map((p,i)=>'<article class="panel"><div class="caption"><b class="index">'+id(p)+'</b><select aria-label="Окно '+(i+1)+'">'+order.map((x,j)=>'<option value="'+j+'" '+(x===p?'selected':'')+'>'+title(x)+'</option>').join('')+'</select></div><video playsinline muted preload="auto" tabindex="0" aria-label="Слушать '+title(p)+'" poster="'+p.folder+'/source/poster.jpg" src="'+p.folder+'/final.mp4"></video><div class="meta"><button>Слушать</button><span class="elapsed"></span>'+(blind?'':'<a target="_blank" href="'+p.folder+'/final.mp4">MP4 ↗</a>')+'</div></article>').join('')
 vs=$$('.panel video')
 vs.forEach((v,i)=>{
  const panel=v.closest('.panel')
  panel.querySelector('select').onchange=e=>choose(order[+e.target.value],i)
  panel.querySelector('button').onclick=()=>transfer(i)
  v.onclick=()=>{transfer(i);if(!playing)play()}
  v.onkeydown=e=>{if(e.key==='Enter')v.click()}
  v.onended=()=>{if(v===vs[active]&&playing){pause();seek(loop?0:7);if(loop)play()}}
  v.onloadedmetadata=()=>{if(vs.includes(v))v.currentTime=Math.max(0,Math.min(v.duration-.02,local(chosen[i],position)))}
 })
 $('#notes').hidden=blind;$('#notes').innerHTML=blind?'':chosen.map(note).join('')
 $('#clips').hidden=blind;$('#source').hidden=blind
 $$('nav a:not(:first-child), .tag').forEach(e=>e.hidden=blind)
 $('#list').innerHTML=order.map((p,j)=>'<article class="row"><img alt="" loading="lazy" src="'+p.folder+'/source/poster.jpg"><div><h3>'+(blind?'':p.id+' · ')+title(p)+'</h3><p>'+(blind?'':p.edit)+'</p><div class="action"><span>'+seconds(p.frames/30)+'</span><div class="nums">Окно '+chosen.map((x,i)=>'<button class="'+(x===p?'on':'')+'" data-index="'+j+'" data-slot="'+i+'">'+(i+1)+'</button>').join('')+'</div></div></div></article>').join('')
 transfer(active);if(resume)play()
}
$('#play').onclick=()=>playing?pause():play()
$('#home').onclick=()=>seek(0)
$('#loop').onclick=()=>{$('#loop').setAttribute('aria-pressed',loop=!loop)}
$('#speed').onclick=()=>{rate=rate===1?.75:rate===.75?.5:1;$('#speed').textContent=String(rate).replace('.',',')+'×';align(true)}
$('#seek').oninput=e=>seek(+e.target.value/1000)
$('#marks').onclick=e=>{const b=e.target.closest('button');if(b)seek(+b.dataset.jump)}
$('#list').onclick=e=>{const b=e.target.closest('button');if(b){choose(order[+b.dataset.index],+b.dataset.slot);$('#screen').scrollIntoView()}}
$('.pair').onclick=e=>{
 const n=+e.target.dataset.count
 if(!n||chosen.length===n)return
 chosen=n===2?chosen.slice(0,2):[...chosen,order.find(x=>!chosen.includes(x))];render()
}
$('#blind').onclick=()=>{
 blind=!blind
 if(blind){
  for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]]}
  chosen=order.slice(0,chosen.length);active=0;position=0
 }else order=[...pool]
 $('#blind').setAttribute('aria-pressed',blind)
 $('#blind').textContent=blind?'Открыть названия':'Скрыть названия'
 render()
}
$('#examples').innerHTML=TEST.references.map(c=>{
 const f='references/'+c.id+'/'
 return '<article class="clip"><video controls playsinline loop muted preload="none" poster="'+f+'preview.jpg" src="'+f+'preview.mp4"></video><h3>'+c.name+'</h3><p>'+c.purpose+'</p><small>'+c.key+' · '+c.frames+' кадров</small><p>'+c.params+'</p>'+links([[f+'animation.json','JSON'],[f+'build.mjs','Код'],[f+'source/clip.json','Параметры'],[f+'preview.mp4','MP4']])+'</article>'
}).join('')
document.addEventListener('keydown',e=>{
 if(e.target.matches('button,input,select,video,summary,a'))return
 if(e.code==='Space'){e.preventDefault();$('#play').click()}
 if(e.code==='ArrowRight')seek(Math.min(6,Math.floor(position)+1))
 if(e.code==='ArrowLeft')seek(Math.max(0,Math.floor(position)-1))
})
render();requestAnimationFrame(tick)
