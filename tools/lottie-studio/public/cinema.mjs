import {makeMovie} from './movie.mjs'
const $=id=>document.getElementById('film'+id)
const dialog=document.getElementById('cinema')
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const even=n=>Math.max(2,Math.round(n/2)*2)
export function openCinema(scene,title,frame,download){
 if(dialog.open)return
 const sceneFrames=Math.ceil(scene.op-scene.ip),last=sceneFrames-1
 let sound=null,context=null,voice=null,raf=0,controller=null,revision=0
 const screen=$('Screen')
 screen.replaceChildren()
 const player=window.lottie.loadAnimation({container:screen,renderer:'svg',loop:false,autoplay:false,animationData:structuredClone(scene)})
 $('Name').textContent=title||'Lottie Engine'
 $('Scrub').max=$('In').max=$('Out').max=last
 $('In').value=0;$('Out').value=last;$('Offset').value=0
 $('Rate').value=0;$('Size').value=1
 $('Audio').textContent='Звук хранится до закрытия окна'
 $('File').value=''
 $('Marks').replaceChildren(new Option('Перейти к событию',''))
 const marks=(scene.markers||[]).filter(m=>Number.isFinite(m?.tm)).sort((a,b)=>a.tm-b.tm)
 for(const m of marks){
   const f=Math.round(m.tm-scene.ip)
   if(f>=0&&f<=last)$('Marks').add(new Option((f/scene.fr).toFixed(2)+' с · '+String(m.cm||'Метка'),f))
 }
 $('Marks').disabled=!marks.length
 function settings(){
   const first=clamp(Math.round(+$('In').value),0,last)
   const end=clamp(Math.round(+$('Out').value),first,last)
   const factor=+$('Size').value
   return {first,last:end,w:even(scene.w*factor),h:even(scene.h*factor),fps:+$('Rate').value||scene.fr,
     offset:clamp(+$('Offset').value,-60,60),bg:$('Bg').value}
 }
 const status=msg=>$('Status').textContent=msg
 const canvas=$('Wave'),ctx=canvas.getContext('2d')
 const base=document.createElement('canvas');base.width=canvas.width;base.height=canvas.height
 function waveform(){
   const {first,last:end,offset}=settings()
   const g=base.getContext('2d'),w=base.width,h=base.height
   g.clearRect(0,0,w,h)
   g.fillStyle='#386459';g.fillRect(w*first/sceneFrames,0,w*(end-first+1)/sceneFrames,h)
   const channel=sound?.getChannelData(0)
   if(channel){
     g.fillStyle='#87e7d3'
     const stride=sceneFrames/scene.fr*48000/w
     for(let i=0;i<w;i++){
       let peak=0
       const from=Math.floor(i*stride-offset*48000)
       for(let j=Math.max(0,from);j<Math.min(channel.length,from+stride);j++)peak=Math.max(peak,Math.abs(channel[j]))
       const dy=Math.min(h/2,peak*h)
       g.fillRect(i,h/2-dy,1,dy*2+1)
     }
   }else{
     g.fillStyle='#8caaa8'
     for(let j=0;j<sceneFrames;j+=Math.max(1,Math.round(scene.fr/5)))g.fillRect(w*j/sceneFrames,38,2,14)
   }
   for(const m of marks){
     g.fillStyle=m.dr>1?'#ffe0a6':'#b9ceca'
     g.fillRect(w*(m.tm-scene.ip)/sceneFrames,0,3,m.dr>1?h:18)
   }
 }
 function seek(f){
   frame=clamp(Math.round(f),0,last)
   player.goToAndStop(frame,true)
   $('Scrub').value=frame
   $('Time').textContent=frame+' / '+last+'  ·  '+(frame/scene.fr).toFixed(2)+' с'
   ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(base,0,0)
   ctx.fillStyle='#ffffff';ctx.fillRect(clamp(canvas.width*frame/Math.max(1,last),0,canvas.width-4),0,4,canvas.height)
 }
 function update(){
   const {first,last:end,w,h,fps,bg,offset}=settings()
   $('In').value=first;$('Out').value=end;$('Offset').value=offset
   $('Spec').textContent=w+' × '+h+' · '+fps+' fps · '+((end-first+1)/scene.fr).toFixed(2)+' с'
   screen.style.background=bg
   waveform();seek(clamp(frame,first,end))
 }
 function stop(){
   cancelAnimationFrame(raf);raf=0
   voice?.stop();voice?.disconnect();voice=null
   $('Play').textContent='▶ Старт'
 }
 $('Play').onclick=async()=>{
   if(raf){stop();return}
   const {first,last:end,offset}=settings()
   const start=frame>=end||frame<first?first:frame
   if(sound){
     await context.resume()
     if(!dialog.open)return
     const pos=start/scene.fr-offset
     if(pos<sound.duration){
       voice=context.createBufferSource();voice.buffer=sound;voice.connect(context.destination)
       voice.start(context.currentTime+Math.max(0,-pos),Math.max(0,pos))
     }
   }
   const now=()=>sound?context.currentTime:performance.now()/1000
   const begin=now()
   function step(){
     const f=start+Math.floor((now()-begin)*scene.fr)
     if(f>end){stop();seek(end);return}
     if(f!==frame)seek(f)
     raf=requestAnimationFrame(step)
   }
   $('Play').textContent='Ⅱ Пауза';seek(start);step()
 }
 $('Scrub').oninput=e=>{stop();seek(+e.target.value)}
 $('Marks').onchange=e=>{if(e.target.value!==''){stop();seek(+e.target.value)}}
 $('Reset').onclick=()=>{stop();$('In').value=0;$('Out').value=last;frame=0;update()}
 for(const id of ['In','Out','Bg','Size','Rate','Offset'])$(id).onchange=()=>{stop();update()}
 $('Attach').onclick=()=>$('File').click()
 $('Clear').onclick=()=>{revision++;stop();sound=null;$('Audio').textContent='Без звуковой дорожки';$('File').value='';update()}
 $('File').onchange=async e=>{
   const file=e.target.files[0];if(!file)return
   const job=++revision;stop()
   try{
     if(file.size>64*1024*1024)throw Error('Максимальный размер звука 64 МБ')
     context??=new AudioContext({sampleRate:48000})
     const b=await context.decodeAudioData(await file.arrayBuffer())
     if(!dialog.open||revision!==job)return
     sound=b;$('Audio').textContent=file.name+' · '+b.duration.toFixed(2)+' с'
     status('Звук подключён на время сеанса. В JSON он не записывается.');update()
   }catch(e){if(revision===job)status(e.message)}
 }
 $('Export').onclick=async()=>{
   if(controller){controller.abort();return}
   stop();revision++
   const config=settings()
   controller=new AbortController()
   const disabled=[...dialog.querySelectorAll('button:not(#filmExport):not(#closeFilm),input,select')].filter(e=>!e.disabled)
   disabled.forEach(e=>e.disabled=true)
   $('Export').textContent='Отменить'
   status('Подготовка видео…')
   try{
     const blob=await makeMovie({...config,scene,player,audio:sound,signal:controller.signal,progress:(i,n)=>status('Кадр '+i+' из '+n+' · '+Math.round(100*i/n)+'%')})
     if(controller.signal.aborted)throw new DOMException('Cancel','AbortError')
     download(blob,(title||'Lottie').replace(/[^\p{L}\d _.-]/gu,'_')+'.mp4')
     status('MP4 готов · '+(blob.size/1048576).toFixed(2)+' МБ')
   }catch(e){status(e.name==='AbortError'?'Экспорт отменён':e.message)}
   finally{disabled.forEach(e=>e.disabled=false);controller=null;$('Export').textContent='Экспорт MP4';seek(frame)}
 }
 $('Close')?.removeAttribute('disabled')
 document.getElementById('closeFilm').onclick=()=>controller?controller.abort():dialog.close()
 dialog.oncancel=e=>{if(controller){e.preventDefault();controller.abort()}}
 dialog.onclose=()=>{
   revision++;stop();sound=null;context?.close();player.destroy();screen.replaceChildren()
   for(const el of dialog.querySelectorAll('button,input,select')){el.onclick=el.oninput=el.onchange=null}
   $('File').value='';dialog.onclose=dialog.oncancel=null
 }
 status('Золотые линии разделяют планы. Отметьте диапазон или экспортируйте всю сцену.')
 dialog.showModal();update()
}
