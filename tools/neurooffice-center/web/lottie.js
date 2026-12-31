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
   const toggle=()=>{
     pause.textContent=playing?'Ⅱ  Пауза':'▶  Играть'
     for(const p of players.values())playing?p.play():p.pause()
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
     add(meta,el('span','','Эталон v'+db.version),el('span','',c.base.fr+' FPS'))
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
       const p=window.lottie.loadAnimation({container:canvas,renderer:'svg',rendererSettings,animationData:structuredClone(doc),autoplay:playing,loop:true})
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
 add(text,el('div','eyebrow','LOTTIE / РЕЖИССУРА'),el('h2','','Режиссёрские профили'),el('p','','Библиотека приёмов монтажа, актёрской игры, озвучки и пауз. Тест 01 принят как рабочий эксперимент: 10 эталонов, основной профиль ещё не выбран.'))
 const toolbar=el('div','lt-profile-toolbar')
 const a=(href,label)=>{const x=el('a','lt-open',label);x.href=href;x.target='_blank';x.rel='noopener noreferrer';return x}
 const compare=el('button','button','К сравнению ↓')
 add(toolbar,a('/tests/test-01/index.html','Открыть отдельно ↗'),a('/tests/test-01/profile-library.json','JSON для агента ↗'),a('/tests/test-01/PROFILE-LIBRARY.md','Правила и контекст ↗'),compare)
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
 let observer,linkedDoc,disposed=false,resizeFrame=0
 const resize=()=>{
   if(disposed||!frame.isConnected||!linkedDoc?.body)return
   if(resizeFrame)cancelAnimationFrame(resizeFrame)
   resizeFrame=requestAnimationFrame(()=>{
     resizeFrame=0
     if(disposed||!linkedDoc?.body)return
     // Measure the document body, not the iframe viewport, so it can also shrink.
     const h=Math.ceil(Math.max(linkedDoc.body.getBoundingClientRect().height,linkedDoc.body.scrollHeight))
     if(h>0&&Math.abs(frame.clientHeight-h)>2)frame.style.height=Math.min(50000,h+4)+'px'
   })
 }
 const anchor=e=>{
   const link=e.target.closest?.('a[href^="#"]')
   if(!link||!linkedDoc)return
   const dest=linkedDoc.getElementById(link.hash.slice(1))
   if(!dest)return
   e.preventDefault()
   window.scrollTo({top:window.scrollY+frame.getBoundingClientRect().top+dest.getBoundingClientRect().top-18,behavior:'smooth'})
 }
 frame.addEventListener('load',()=>{
   if(disposed)return
   observer?.disconnect();linkedDoc?.removeEventListener('click',anchor)
   try{
     linkedDoc=frame.contentDocument
     if(!linkedDoc?.body)return
     linkedDoc.addEventListener('click',anchor)
     observer=new ResizeObserver(resize);observer.observe(linkedDoc.body)
     const main=linkedDoc.querySelector('main');if(main)observer.observe(main)
     resize()
   }catch(e){/* Direct standalone link remains usable even if an embedded document fails. */}
 })
 onCleanup(()=>{disposed=true;if(resizeFrame)cancelAnimationFrame(resizeFrame);observer?.disconnect();linkedDoc?.removeEventListener('click',anchor);frame.remove()})
 try{
   const r=await fetch('/tests/test-01/profile-library.json',{signal})
   if(!r.ok)throw Error('Не удалось загрузить каталог профилей')
   const db=await r.json()
   if(signal.aborted||disposed)return
   const status=el('span','lt-profile-status');status.setAttribute('role','status')
   const copy=async value=>{
     try{if(navigator.clipboard?.writeText)await navigator.clipboard.writeText(value);else throw Error('clipboard');status.textContent='Контекст скопирован.'}
     catch{const box=el('textarea','lt-context-copy');box.value=value;box.readOnly=true;contextBox.append(box);box.select();status.textContent='Выделен текст для копирования.'}
   }
   const guide=el('details','lt-profile-details');guide.open=true
   const rules=el('ol','lt-profile-rules')
   for(const rule of db.rules)rules.append(el('li','',rule))
   add(guide,el('summary','','Правила работы с режиссёрскими профилями'),el('p','','Сохраняем один сюжет, персонажей и визуал. Меняем режиссуру и озвучку; не выбираем победителя вместо владельца. Точные значения в эталонах — наблюдения, а не нормы.'),rules)
   const roster=el('details','lt-profile-details')
   const list=el('div','lt-profile-roster')
   const brief=el('button','button','Копировать контекст для агента')
   brief.onclick=()=>copy('Нейроофис: режиссёрские профили, Тест 01.\nИсточник: tests/test-01/profile-library.json, tests/test-01/PROFILE-LIBRARY.md.\n'+db.rules.map((x,i)=>(i+1)+'. '+x).join('\n')+'\n\n'+db.profiles.map(p=>p.id+' — '+p.name+': '+p.use_when+'\nИсточник: '+p.source_folder).join('\n'))
   for(const p of db.profiles){
     const card=el('article','lt-profile-entry')
     const title=el('h3','',p.short_id+' · '+p.name)
     const metric=el('span','lt-profile-metric',p.test_metrics.seconds+' с · '+p.test_metrics.hard_cuts+' склеек')
     const b=el('button','lt-save','Скопировать профиль')
     b.onclick=()=>copy(JSON.stringify({profile:p,rules:db.rules,workflow:db.workflow,evidence:db.evidence},null,2))
     add(card,add(el('div','lt-profile-entry-head'),title,metric),el('p','',p.use_when),el('p','small',p.montage),el('p','small','Ограничение: '+p.guardrail),b)
     list.append(card)
   }
   add(roster,el('summary','','10 проверенных профилей A–J · назначение и исходники'),list)
   const meta=el('div','lt-profile-copybar')
   add(meta,brief,status)
   add(contextBox,guide,roster,meta)
 }catch(e){if(!signal.aborted&&!disposed)contextBox.append(el('p','empty',e.message))}
}
