if(new URLSearchParams(location.search).get("embedded")==="1")document.body.dataset.embedded="true";
'use strict';
const $=q=>document.querySelector(q), $$=q=>Array.from(document.querySelectorAll(q))
const pool=TEST.profiles, names=pool[0].beats.map(x=>x.name)
let order=[...pool],chosen=order.slice(0,3),active=0,blind=false,loop=true,rate=1,playing=false,position=0,vs=[],wanted=0
const key='neurooffice.test01.v2', criteria=['Монтажный ритм','Юмор','Актёрская подача']
const review=$('#review'), modes=[2,3,4,6]
let cards={},only=false,editing,stamp,page=0
const resolveIds=ids=>[...new Set((ids||[]).map(id=>pool.find(p=>p.id===id)).filter(Boolean))]
try{
 const state=JSON.parse(localStorage.getItem(key)||'{}')
 const restored=resolveIds(state.windows), shuffled=resolveIds(state.order)
 if(shuffled.length){
  blind=!!state.blind
  // Keep the original blind numbers when new profiles join the library.
  const extra=pool.filter(p=>!shuffled.includes(p))
  if(blind)shuffle(extra)
  order=[...shuffled,...extra]
 }
 if(modes.includes(restored.length))chosen=restored
 if(chosen[state.active])active=state.active
 cards=state.cards||{}
 only=!!state.only
}catch{$('#notice').textContent='Хранилище браузера недоступно.'}
function persist(){
 try{
  localStorage.setItem(key,JSON.stringify({order:order.map(p=>p.id),windows:chosen.map(p=>p.id),active,blind,cards,only}))
 }catch{$('#message').textContent='Не удалось сохранить выбор в браузере.'}
}
function shuffle(items){
 for(let i=items.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[items[i],items[j]]=[items[j],items[i]]}
}
const card=p=>cards[p.id]??={scores:['','',''],comment:'',notes:[],fav:false}
const favorites=()=>order.filter(p=>card(p).fav)
// Every batch must fit a real layout. Seven picks become 4+3, eleven become 6+3+2.
function batches(list){
 const result=[]
 for(let start=0;start<list.length;){
  const left=list.length-start
  const n=left===7?4:left===5&&start>0?3:Math.min(6,left)
  result.push(list.slice(start,start+n))
  start+=n
 }
 return result
}
const fill=(list,n)=>[...new Set([...list,...order])].slice(0,n)
const heart=p=>'<button class="heart" data-heart="'+order.indexOf(p)+'"></button>'
const reviewButton=p=>'<button data-review="'+order.indexOf(p)+'">Оценить</button>'
const label=p=>blind?title(p):p.id+' · '+title(p)
const score=p=>card(p).scores.map(v=>v||'–').join(' / ')
function refresh(save=true){
 const fav=favorites()
 const pages=batches(fav).length
 if(page>=pages)page=0
 $('#manual').hidden=true;$('#manual').value=''
 $('#message').textContent=''
 $('#total').textContent=fav.length
 $('#copy').disabled=!fav.length
 $('#compare').disabled=fav.length<2
 $('#compare').textContent=pages>1?'Сравнить · '+(page+1)+'/'+pages:'Сравнить'
 $('#filter').setAttribute('aria-pressed',only)
 $$('.heart').forEach(b=>{
  const p=order[b.dataset.heart],on=card(p).fav
  b.setAttribute('aria-pressed',on)
  b.title=on?'Убрать из избранного':'В избранное'
  b.setAttribute('aria-label',b.title+' · '+label(p))
  b.textContent=on?'♥':'♡'
 })
 $$('#list .row').forEach((el,i)=>el.hidden=only&&!card(order[i]).fav)
 $('#picks').innerHTML=fav.map(p=>'<button data-review="'+order.indexOf(p)+'">'+label(p)+' · '+score(p)+'</button>').join('')
 $('#picks').title=criteria.join(' / ')
 if(only&&!fav.length)$('#message').textContent='Отметьте профили сердечком или отключите фильтр.'
 if(save)persist()
}
// A standalone tab and the embedded comparison share one origin.
window.addEventListener('storage',e=>{
 if(e.key!==key||!e.newValue)return
 const next=JSON.parse(e.newValue).cards
 if(!next)return
 for(const [id,value] of Object.entries(next)){
  if(cards[id])Object.assign(cards[id],value)
  else cards[id]=value
 }
 refresh(false)
})
$('#filter').onclick=()=>{only=!only;refresh()}
$('#compare').onclick=()=>{
 const groups=batches(favorites()), group=groups[page]
 const n=modes.find(n=>n>=group.length)
 chosen=fill(group,n)
 page=(page+1)%groups.length
 pause();position=active=0;render()
 if(group.length<n)$('#message').textContent='Последнее окно добавлено для сравнения с пятёркой.'
 $('#screen').scrollIntoView()
}
$('#copy').onclick=async()=>{
 const result=['Тест 01 · Избранное',criteria.join(' / '),...favorites().map(p=>{
  const c=card(p)
  return [label(p)+' · '+score(p),...blind?[]:[c.comment,...c.notes.map(x=>seconds(x.at)+' — '+x.text)]].filter(Boolean).join('\n')
 })].join('\n')
 try{await navigator.clipboard.writeText(result);$('#message').textContent='Выбор скопирован.'}
 catch{const field=$('#manual');field.hidden=false;field.value=result;field.select();if(document.execCommand('copy')){field.hidden=true;$('#message').textContent='Выбор скопирован.';return}$('#message').textContent='Выделенный текст можно скопировать вручную.'}
}
function historyList(){
 const box=$('#history')
 box.replaceChildren()
 card(editing).notes.forEach((note,i)=>{
  const row=document.createElement('p'),jump=document.createElement('button'),remove=document.createElement('button')
  jump.type=remove.type='button'
  jump.textContent=seconds(note.at)
  jump.onclick=()=>{
   review.close();pause()
   if(!chosen.includes(editing))choose(editing,active)
   transfer(chosen.indexOf(editing));seek(globalTime(editing,note.at));$('#screen').scrollIntoView()
  }
  remove.textContent='×';remove.title='Удалить заметку'
  remove.onclick=()=>{card(editing).notes.splice(i,1);persist();historyList()}
  row.append(jump,remove,blind?'Заметка '+(i+1):note.text);box.append(row)
 })
}
function openReview(p){
 pause();editing=p
 const c=card(p),i=chosen.indexOf(p)
 stamp=i<0?null:vs[i].seeking||vs[i].readyState<2?local(p,position):vs[i].currentTime
 $('#reviewName').textContent=label(p)
 $('#ratings').innerHTML=criteria.map((s,j)=>'<label>'+s+'<select><option value="">Без оценки</option>'+[1,2,3,4,5].map(x=>'<option>'+x+'</option>').join('')+'</select></label>').join('')
 $$('#ratings select').forEach((el,j)=>{
  el.value=c.scores[j];el.onchange=()=>{c.scores[j]=el.value;refresh()}
 })
 $('#comment').parentElement.hidden=blind
 $('#comment').value=blind?'':c.comment
 $('#comment').oninput=e=>{c.comment=e.target.value;persist()}
 $('#memo').innerHTML=i<0?'':'<label>Заметка · '+seconds(stamp)+'<textarea maxlength="350" rows="2"></textarea></label><button type="button">Добавить заметку</button>'
 if(i>=0)$('#memo button').onclick=()=>{
  const input=$('#memo textarea')
  if(!input.value.trim())return
  c.notes.push({at:stamp,text:input.value.trim()});input.value='';historyList();persist()
 }
 historyList();review.showModal()
}
document.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.hasAttribute('data-heart')){
  const c=card(order[b.dataset.heart]);c.fav=!c.fav;page=0;refresh()
 }
 if(b.hasAttribute('data-review'))openReview(order[b.dataset.review])
})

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
  // Give a decoder time to resume after seeking. Otherwise a slow six-up
  // comparison can repeatedly discard the very frames it just decoded.
  const now=performance.now()
  if(force||(!v.seeking&&Math.abs(diff)>.17&&now>=(v.nextCorrection||0))){
   v.currentTime=Math.max(0,to)
   v.nextCorrection=now+800
  }
  const speed=i===active?rate:Math.min(3,Math.max(.35,rate*(b[k+1]-b[k])/(a[k+1]-a[k])+diff*.34))
  if(Math.abs(speed-v.playbackRate)>.025)v.playbackRate=speed
  if(playing&&i!==active&&v.paused&&!v.ended&&!v.seeking)v.play().catch(()=>{})
 })
}
const beatName=i=>blind&&i===4?'Вопрос':names[i]
function paint(){
 const p=chosen[active],k=Math.min(6,Math.floor(position))
 $('#time').textContent=clock(local(p,position))
 $('#duration').textContent=clock(p.frames/30)
 $('#seek').value=position*1000
 $('#seek').setAttribute('aria-valuetext',beatName(k))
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
 active=i;persist()
 const p=chosen[i]
 vs[i].muted=false
 $$('.panel').forEach((el,j)=>{
  el.classList.toggle('live',j===i)
  const b=el.querySelector('.meta button')
  b.classList.toggle('live',j===i)
  b.setAttribute('aria-pressed',j===i)
  b.textContent=j===i?'◖ Звук здесь':'Слушать'
 })
 $('#active').textContent=blind?title(p):p.id+' · '+p.name
 $('#marks').innerHTML=names.map((n,j)=>'<button class="beat" data-jump="'+j+'"><b>'+pad(j+1)+'</b>'+beatName(j)+'<span>'+clock(local(p,j))+'</span></button>').join('')
 // Changing the audible player should not trigger six simultaneous seeks.
 align(!playing);paint()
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
 vs.forEach(v=>{v.onended=v.onloadedmetadata=null;v.removeAttribute("src");v.load()})
 active=Math.min(active,chosen.length-1)
 document.documentElement.style.setProperty('--count',chosen.length===6?3:chosen.length)
 document.body.dataset.windows=chosen.length
 $$('.pair button').forEach(b=>b.classList.toggle('on',+b.dataset.count===chosen.length))
 $('#players').innerHTML=chosen.map((p,i)=>'<article class="panel"><div class="caption"><b class="index">'+id(p)+'</b><select aria-label="Окно '+(i+1)+'">'+order.map((x,j)=>'<option value="'+j+'" '+(x===p?'selected':'')+'>'+(x===p?title(x):label(x))+'</option>').join('')+'</select>'+heart(p)+'</div><video playsinline muted preload="auto" tabindex="0" aria-label="Слушать '+title(p)+'" poster="'+p.folder+'/source/poster.jpg" src="'+p.folder+'/final.mp4"></video><div class="meta"><button>Слушать</button>'+reviewButton(p)+'<span class="elapsed"></span>'+(blind?'':'<a target="_blank" href="'+p.folder+'/final.mp4">MP4 ↗</a>')+'</div></article>').join('')
 vs=$$('.panel video')
 vs.forEach((v,i)=>{
  const panel=v.closest('.panel')
  panel.querySelector('select').onchange=e=>choose(order[+e.target.value],i)
  panel.querySelector('.meta button').onclick=()=>transfer(i)
  v.onclick=()=>{if(playing&&i===active){pause();return}transfer(i);if(!playing)play()}
  v.onkeydown=e=>{if(e.key==='Enter')v.click()}
  v.onseeked=()=>{v.nextCorrection=performance.now()+450}
  v.onended=()=>{if(v===vs[active]&&playing){pause();seek(loop?0:7);if(loop)play()}}
  v.onloadedmetadata=()=>{if(vs.includes(v))v.currentTime=Math.max(0,Math.min(v.duration-.02,local(chosen[i],position)))}
 })
 $('#notes').hidden=blind;$('#notes').innerHTML=blind?'':chosen.map(note).join('')
 $('#clips').hidden=blind;$('#source').hidden=blind
 $$('nav a:not(:first-child), .tag').forEach(e=>e.hidden=blind)
 $('#list').innerHTML=order.map((p,j)=>'<article class="row"><img alt="" loading="lazy" src="'+p.folder+'/source/poster.jpg"><div>'+heart(p)+'<h3>'+(blind?'':p.id+' · ')+title(p)+'</h3><p>'+(blind?'':p.edit)+'</p><div class="action">'+reviewButton(p)+'<span>'+seconds(p.frames/30)+'</span><div class="nums">Окно '+chosen.map((x,i)=>'<button class="'+(x===p?'on':'')+'" data-index="'+j+'" data-slot="'+i+'">'+(i+1)+'</button>').join('')+'</div></div></div></article>').join('')
 refresh(); transfer(active);if(resume)play()
}
$('#play').onclick=()=>playing?pause():play()
$('#home').onclick=()=>seek(0)
$('#loop').onclick=()=>{$('#loop').setAttribute('aria-pressed',loop=!loop)}
$('#speed').onclick=()=>{rate=rate===1?.75:rate===.75?.5:1;$('#speed').textContent=String(rate).replace('.',',')+'×';align(true)}
$('#seek').oninput=e=>seek(+e.target.value/1000)
$('#marks').onclick=e=>{const b=e.target.closest('button');if(b)seek(+b.dataset.jump)}
$('#list').onclick=e=>{const b=e.target.closest('[data-slot]');if(b){choose(order[+b.dataset.index],+b.dataset.slot);$('#screen').scrollIntoView()}}
$('.pair').onclick=e=>{
 const n=+e.target.dataset.count
 if(!n||chosen.length===n)return
 chosen=fill(chosen,n);render()
}
$('#blind').onclick=()=>{
 page=0;blind=!blind
 if(blind){
  shuffle(order)
  chosen=order.slice(0,chosen.length);active=0;position=0
 }else order=[...pool]
 blindUI()
}
function blindUI(){
 $('#blind').setAttribute('aria-pressed',blind)
 $('#blind').textContent=blind?'Открыть названия':'Скрыть названия'
 render()
 document.dispatchEvent(new CustomEvent('test01:blind',{detail:blind}))
}
// The Center sends only a stable ID. Keep the rest of the selection intact.
document.addEventListener('test01:select',event=>{
 const p=pool.find(p=>'test01/'+p.id===event.detail)
 if(blind||!p)return
 pause()
 position=0
 if(chosen.includes(p))transfer(chosen.indexOf(p))
 else choose(p,active)
})
$('#examples').innerHTML=TEST.references.map(c=>{
 const f='references/'+c.id+'/'
 return '<article class="clip"><video controls playsinline loop muted preload="none" poster="'+f+'preview.jpg" src="'+f+'preview.mp4"></video><h3>'+c.name+'</h3><p>'+c.purpose+'</p><small>'+c.key+' · '+c.frames+' кадров</small><p>'+c.params+'</p>'+links([[f+'animation.json','JSON'],[f+'build.mjs','Код'],[f+'source/clip.json','Параметры'],[f+'preview.mp4','MP4']])+'</article>'
}).join('')
document.addEventListener('keydown',e=>{
 if(review.open)return
 if(e.target.matches('button,input,textarea,select,video,summary,a'))return
 if(e.code==='Space'){e.preventDefault();$('#play').click()}
 if(e.code==='ArrowRight')seek(Math.min(6,Math.floor(position)+1))
 if(e.code==='ArrowLeft')seek(Math.max(0,Math.floor(position)-1))
})
blindUI();requestAnimationFrame(tick)
