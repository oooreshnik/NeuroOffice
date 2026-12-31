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
 const ctrl=new AbortController()
 lottieCleanup=()=>{ctrl.abort();for(const p of players.values())p.destroy();players.clear()}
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
   add(head,info,pause)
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
   const packages=(await get('library/index.json')).samples.filter(s=>s.character)
   if(packages.length){
     const pack=el('div','lt-note')
     pack.append(el('h2','','Клипы'))
     for(const clip of packages){
       const item=el('a','lt-doc',clip.name+' · '+clip.duration+' с ↗')
       item.href=studio+'/#clip='+encodeURIComponent(clip.id)
       item.target='_blank';item.rel='noopener';pack.append(item)
     }
     pack.style.flexWrap='wrap';container.append(pack)
   }
   const note=el('div','lt-note')
   const sample=el('video','lt-demo')
   sample.controls=true;sample.playsInline=true;sample.preload='none'
   sample.src='/repo/episodes/exp-vibro/Vibro-preview.mp4';sample.poster='/repo/episodes/exp-vibro/cover.png'
   const help=el('div')
   add(help,el('div','eyebrow','В КАДРЕ   /   10 СЕКУНД'),el('h2','','Виброрежим'),el('p','','Вера и Чатик в одной сцене. Для собственной реплики выберите слой героя в Studio и нажмите «Речь из файла». Для необычного жеста создайте вариант на основе эталона.'))
   const doc=el('a','lt-doc','Скачать сцену ↓')
   doc.href='/lottie/Vibro.json';doc.download='Vibro.json'
   add(help,doc);add(note,sample,help);container.append(note)
 }catch(e){if(!ctrl.signal.aborted)container.append(el('p','empty',e.message))}
}
