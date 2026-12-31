// The Center remains a read-only catalogue. Each preview runs on a private copy.
let lottieCleanup=()=>{}
function releaseLottie(){
 lottieCleanup()
 lottieCleanup=()=>{}
}
async function lottiePage(){
 const studio='http://127.0.0.1:'+String(data.lottie_studio_port||8809)
 const container=el('section','lt')
 view.append(container)
 const players=new Map()
 let profileCleanup=()=>{}
 const ctrl=new AbortController()
 lottieCleanup=()=>{ctrl.abort();for(const p of players.values())p.destroy();players.clear();profileCleanup()}
 const get=async path=>{
   const r=await fetch('/lottie/'+path,{signal:ctrl.signal})
   if(!r.ok)throw Error('Нет локального ресурса '+path)
   return r.json()
 }
 try{
   const [{perform},db]=await Promise.all([import('/lottie/perform.mjs'),get('library/office-cast.json')])
   const list=await Promise.all(db.characters.map(async c=>({...c,base:await get('library/office-'+c.id+'.json')})))
   if(!container.isConnected)return
   const head=el('div','lt-head')
   const info=el('div')
   add(info,el('div','eyebrow','LOTTIE ENGINE   /   БИБЛИОТЕКА'),el('h1','','Герои и движения'),el('p','','Возьмите героя за основу и поставьте новую сцену в Lottie Studio.'))
   const pause=el('button','button','Ⅱ  Пауза')
   let playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
   // Leave the video decoders headroom when comparing six masters below the gallery.
   const visible=new Set()
   const previews=new IntersectionObserver(entries=>{
     for(const entry of entries){
       const id=entry.target.dataset.cast
       if(entry.isIntersecting)visible.add(id)
       else visible.delete(id)
       const p=players.get(id)
       if(p)playing&&visible.has(id)?p.play():p.pause()
     }
   },{rootMargin:'100px'})
   ctrl.signal.addEventListener('abort',()=>previews.disconnect(),{once:true})
   const toggle=()=>{
     pause.textContent=playing?'Ⅱ  Пауза':'▶  Играть'
     for(const [id,p] of players)playing&&visible.has(id)?p.play():p.pause()
   }
   pause.onclick=()=>{playing=!playing;toggle()}
   const jump=el('button','button','К режиссёрским профилям ↓')
   jump.onclick=()=>container.querySelector('#direction-profiles')?.scrollIntoView({block:'start',behavior:'smooth'})
   add(head,info,add(el('div','lt-profile-toolbar'),pause,jump))
   const grid=el('div','lt-grid')
   add(container,head,grid)
   for(const c of list){
     const card=el('article','lt-card '+c.id)
     const scene=el('div','lt-scene'),canvas=el('div','lt-canvas')
     const meta=el('div','lt-meta')
     const detail=el('div','lt-info')
     add(meta,el('span','','Эталон v'+(c.artVersion||db.version)),el('span','',c.base.fr+' FPS'))
     add(scene,canvas,meta)
     const cap=el('div','lt-cap')
     add(cap,el('h2','',c.name),el('span','',c.role))
     const actions=el('div','lt-actions')
     const bar=el('div','lt-bar')
     const edit=el('a','lt-open','В Lottie Studio ↗')
     edit.target='_blank';edit.rel='noopener'
     const save=el('button','lt-save','↓ JSON')
     add(bar,edit,save)
     add(detail,cap,el('p','',c.note),actions,bar)
     add(card,scene,detail);grid.append(card)
     scene.dataset.cast=c.id
     previews.observe(scene)
     let showVersion=0
     const nativeCache=new Map()
     async function show(action){
       const version=++showVersion
       let doc
       try{
         if(c.native){
           if(!nativeCache.has(action))nativeCache.set(action,await get('library/office-'+c.id+'-'+action+'.json'))
           doc=structuredClone(nativeCache.get(action))
         }else{
           doc=structuredClone(c.base)
           perform(doc.layers[0],c.id,{fps:doc.fr,first:doc.ip,last:doc.op,action})
         }
       }catch(e){if(version===showVersion&&!ctrl.signal.aborted)canvas.textContent=e.message;return}
       if(version!==showVersion||ctrl.signal.aborted||!container.isConnected)return
       canvas.replaceChildren()
       doc.nm=c.name+' · '+c.actions[action]
       players.get(c.id)?.destroy()
       // The catalogue camera is independent of the editable/downloadable source.
       const frame=c.previewViewBox
       const rendererSettings=Array.isArray(frame)&&frame.length===4&&frame.every(Number.isFinite)&&frame[2]>0&&frame[3]>0?{viewBoxSize:frame.join(' ')}:{}
       const p=window.lottie.loadAnimation({container:canvas,renderer:'svg',rendererSettings,animationData:structuredClone(doc),autoplay:playing&&visible.has(c.id),loop:true})
       players.set(c.id,p)
       if(!playing)p.addEventListener('DOMLoaded',()=>p.goToAndStop(Math.round((doc.op-doc.ip)*.35),true))
       edit.href=studio+'/#cast='+c.id+'.'+action
       save.onclick=()=>{
         const a=document.createElement('a')
         a.href=URL.createObjectURL(new Blob([JSON.stringify(doc)],{type:'application/json'}))
         a.download=c.id+'-'+action+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
       }
       for(const b of actions.children)b.setAttribute('aria-pressed',String(b.dataset.action===action))
     }
     for(const [id,name] of Object.entries(c.actions)){
       const b=el('button','',name);b.dataset.action=id;b.onclick=()=>show(id);actions.append(b)
     }
     show(Object.keys(c.actions)[0])
   }
   toggle()
   await appendDirectionLibrary(container,ctrl.signal,fn=>profileCleanup=fn)
 }catch(e){if(!ctrl.signal.aborted)container.append(el('p','empty',e.message))}
}


// The full comparison uses its existing page/implementation and same-origin localStorage.
// Only the preview layout is embedded; no duplicate videos, states or review code.
async function appendDirectionLibrary(container,signal,onCleanup){
 const section=el('section','lt-profile-library')
 section.id='direction-profiles'
 const head=el('div','lt-profile-head'), text=el('div')
 const intro=el('p','','Тест 01 · «А можно подробнее?»')
 add(text,el('div','eyebrow','LOTTIE / РЕЖИССУРА'),el('h2','','Режиссёрские профили'),intro)
 const toolbar=el('div','lt-profile-toolbar')
 const a=(href,label)=>{const x=el('a','lt-open',label);x.href=href;x.target='_blank';x.rel='noopener noreferrer';return x}
 const compare=el('button','button','К сравнению ↓')
 const json=a('/tests/test-01/profile-library.json','JSON для агента ↗'),rulesLink=a('/tests/test-01/PROFILE-LIBRARY.md','Правила и контекст ↗')
 add(toolbar,a('/tests/test-01/index.html','Открыть отдельно ↗'),json,rulesLink,compare)
 add(head,text,toolbar);section.append(head)
 const contextBox=el('div','lt-profile-context')
 section.append(contextBox)
 const frame=el('iframe','lt-profile-frame')
 frame.title='Тест 01 — интерактивное сравнение режиссёрских профилей'
 frame.src='/tests/test-01/index.html?embedded=1'
 frame.loading='lazy'
 frame.setAttribute('allow','autoplay; fullscreen')
 frame.setAttribute('allowfullscreen','')
 section.append(frame);container.append(section)
 compare.onclick=()=>frame.scrollIntoView({block:'start',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})
 let observer,linkedDoc,disposed=false,resizeFrame=0,pendingId
 const blindMode=hidden=>{
   contextBox.hidden=json.hidden=rulesLink.hidden=hidden
 }
 const blindChanged=e=>{
   const y=frame.getBoundingClientRect().top
   blindMode(e.detail)
   // Keep the blind toggle in view when the context above the iframe collapses.
   window.scrollBy({top:frame.getBoundingClientRect().top-y,behavior:'instant'})
 }
 const selectProfile=id=>{
   if(linkedDoc?.querySelector('#players .panel')){
     linkedDoc.dispatchEvent(new CustomEvent('test01:select',{detail:id}))
   }else pendingId=id
   compare.click()
 }
 // The iframe can be thousands of pixels tall. Center dialogs in the visible slice.
 const header=document.querySelector('main > header')
 const viewport=()=>{
   if(!linkedDoc?.body)return
   const rect=frame.getBoundingClientRect()
   const offset=header&&getComputedStyle(header).position==='sticky'?header.offsetHeight:0
   const top=Math.max(0,offset-rect.top),bottom=Math.min(rect.height,innerHeight-rect.top)
   linkedDoc.body.style.setProperty('--center-height',(innerHeight-offset)+'px')
   if(bottom<=top)return
   linkedDoc.body.style.setProperty('--review-center',(bottom+top)/2+'px')
   linkedDoc.body.style.setProperty('--review-height',Math.max(120,bottom-top-24)+'px')
 }
 window.addEventListener('scroll',viewport,{passive:true,signal})
 window.addEventListener('resize',viewport,{signal})
 const resize=()=>{
   if(disposed||!frame.isConnected||!linkedDoc?.body)return
   if(resizeFrame)cancelAnimationFrame(resizeFrame)
   resizeFrame=requestAnimationFrame(()=>{
     resizeFrame=0
     if(disposed||!linkedDoc?.body)return
     // Measure the document body, not the iframe viewport, so it can also shrink.
     const h=Math.ceil(Math.max(linkedDoc.body.getBoundingClientRect().height,linkedDoc.body.scrollHeight))
     if(h>0&&Math.abs(frame.clientHeight-h)>2)frame.style.height=Math.min(50000,h+4)+'px'
     viewport()
   })
 }
 const anchor=e=>{
   const link=e.target.closest?.('a[href]')
   if(!link||!linkedDoc)return
   if(!link.getAttribute('href').startsWith('#')){
     link.target='_blank';link.rel='noopener noreferrer'
     return
   }
   const dest=linkedDoc.getElementById(link.hash.slice(1))
   if(!dest)return
   e.preventDefault()
   window.scrollTo({top:window.scrollY+frame.getBoundingClientRect().top+dest.getBoundingClientRect().top-parseFloat(getComputedStyle(frame).scrollMarginTop),behavior:'smooth'})
 }
 frame.addEventListener('load',()=>{
   if(disposed)return
   observer?.disconnect();linkedDoc?.removeEventListener('click',anchor);linkedDoc?.removeEventListener('test01:blind',blindChanged)
   try{
     linkedDoc=frame.contentDocument
     if(!linkedDoc?.body)return
     linkedDoc.addEventListener('click',anchor)
     linkedDoc.addEventListener('test01:blind',blindChanged)
     blindMode(linkedDoc.querySelector('#blind')?.getAttribute('aria-pressed')==='true')
     if(pendingId){selectProfile(pendingId);pendingId=null}
     observer=new ResizeObserver(resize);observer.observe(linkedDoc.body)
     const main=linkedDoc.querySelector('main');if(main)observer.observe(main)
     resize()
   }catch(e){/* Direct standalone link remains usable even if an embedded document fails. */}
 })
 onCleanup(()=>{disposed=true;if(resizeFrame)cancelAnimationFrame(resizeFrame);observer?.disconnect();linkedDoc?.removeEventListener('click',anchor);linkedDoc?.removeEventListener('test01:blind',blindChanged);frame.remove()})
 try{
   const r=await fetch('/tests/test-01/profile-library.json',{signal})
   if(!r.ok)throw Error('Не удалось загрузить каталог профилей')
   const db=await r.json()
   if(signal.aborted||disposed)return
   intro.textContent='Тест 01 · «'+db.test_title+'» · '+db.profiles.length+' постановок. Сравните монтаж, актёрскую игру и паузы. Основной профиль ещё не выбран.'
   const status=el('span','lt-profile-status');status.setAttribute('role','status')
   const copy=async value=>{
     try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);else throw Error('clipboard');status.textContent='Контекст скопирован.'}
     catch{const box=el('textarea','lt-context-copy');box.value=value;box.readOnly=true;contextBox.append(box);box.select();status.textContent='Выделен текст для копирования.'}
   }
   const guide=el('details','lt-profile-details')
   const rules=el('ol','lt-profile-rules')
   for(const rule of db.rules)rules.append(el('li','',rule))
   add(guide,el('summary','','Правила работы с режиссёрскими профилями'),el('p','','Сохраняем сюжет, героев и декорации. Меняем режиссуру и озвучку. Длительность и число склеек относятся к конкретному ролику.'),rules)
   const roster=el('details','lt-profile-details')
   const list=el('div','lt-profile-roster')
   const search=el('input','lt-profile-search')
   search.type='search';search.placeholder='Название или ID, например test01/B'
   search.setAttribute('aria-label','Найти профиль по названию или ID')
   const found=el('span','lt-profile-status');found.setAttribute('role','status')
   const normalize=s=>s.toLowerCase().replaceAll('ё','е').trim()
   search.oninput=()=>{
     const query=normalize(search.value)
     let n=0
     for(const [index,p] of db.profiles.entries()){
       const match=!query||normalize(p.id)===query||normalize(p.short_id)===query||normalize(p.name).includes(query)
       list.children[index].hidden=!match
       if(match)n++
     }
     roster.open=!!query
     found.textContent=query?'Найдено '+n+' из '+db.profiles.length:''
   }
   search.onkeydown=e=>{
     if(e.key==='Enter'&&list.querySelectorAll('article:not([hidden])').length===1)list.querySelector('article:not([hidden]) button').click()
   }
   const brief=el('button','button','Копировать контекст для агента')
   brief.onclick=()=>copy('Нейроофис: режиссёрские профили, Тест 01.\nИсточник: tests/test-01/profile-library.json, tests/test-01/PROFILE-LIBRARY.md.\n'+db.rules.map((x,i)=>(i+1)+'. '+x).join('\n')+'\n\n'+db.profiles.map(p=>p.id+' — '+p.name+': '+p.use_when+'\nИсточник: '+p.source_folder).join('\n'))
   for(const p of db.profiles){
     const card=el('article','lt-profile-entry')
     const title=el('h3','',p.id+' · '+p.name)
     const metric=el('span','lt-profile-metric',p.test_metrics.seconds.toLocaleString('ru',{maximumFractionDigits:2})+' с · Склеек '+p.test_metrics.hard_cuts)
     const b=el('button','lt-save','Скопировать профиль')
     b.onclick=()=>copy(JSON.stringify({profile:p,rules:db.rules,workflow:db.workflow,evidence:db.evidence},null,2))
     const choose=el('button','lt-open','В сравнение ↓')
     choose.onclick=()=>selectProfile(p.id)
     const sources=el('div','lt-profile-assets')
     for(const [file,label] of [[p.assets.video,'MP4'],[p.assets.animation,'Lottie JSON'],[p.assets.timing,'Реплики'],[p.assets.shots,'Планы'],[p.assets.qa,'QA'],[db.evidence.camera,'Камера'],[db.evidence.acting,'Жесты'],[db.evidence.stage,'Сцена'],[db.evidence.profile_source,'Параметры']]){
       sources.append(a('/'+file,label))
     }
     add(card,add(el('div','lt-profile-entry-head'),title,metric),el('p','',p.use_when),el('p','small',p.montage),el('p','small',p.acting),el('p','small',p.guardrail),sources,add(el('div','lt-profile-toolbar'),choose,b))
     list.append(card)
   }
   add(roster,el('summary','','Все профили · назначение и исходники'),list)
   const meta=el('div','lt-profile-copybar')
   add(meta,brief,status)
   add(contextBox,add(el('div','lt-profile-toolbar'),search,found),roster,guide,meta)
 }catch(e){if(!signal.aborted&&!disposed)contextBox.append(el('p','empty',e.message))}
}
