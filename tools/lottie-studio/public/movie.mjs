// Minimal ISO BMFF writer for sequential WebCodecs AVC (no B frames) and AAC-LC stereo.
// Each track is one contiguous chunk. No server, remote encoders or playback capture.
const u8=(...a)=>Uint8Array.of(...a)
const u16=n=>u8(n>>8,n),u32=n=>u8(n>>>24,n>>>16,n>>>8,n)
const txt=s=>new TextEncoder().encode(s)
const zero=n=>new Uint8Array(n)
function join(parts){
 const b=new Uint8Array(parts.reduce((v,p)=>v+p.length,0))
 let i=0
 for(const p of parts){b.set(p,i);i+=p.length}
 return b
}
const box=(type,...parts)=>join([u32(parts.reduce((n,p)=>n+p.length,8)),txt(type),...parts])
const full=(type,flags,...rest)=>box(type,u32(flags),...rest)
const matrix=join([u32(65536),zero(12),u32(65536),zero(12),u32(0x40000000)])
const descriptor=(id,...parts)=>join([u8(id,parts.reduce((n,p)=>n+p.length,0)),...parts])
const asc=u8(0x11,0x90) // AAC LC, 48 kHz, stereo
function audioEntry(){
 const dec=descriptor(4,u8(0x40,0x15,0,0x60,0),u32(256000),u32(192000),descriptor(5,asc))
 const esds=full('esds',0,descriptor(3,u16(2),u8(0),dec,descriptor(6,u8(2))))
 return box('mp4a',zero(6),u16(1),zero(8),u16(2),u16(16),zero(4),u32(48000*65536),esds)
}
function videoEntry(t){
 return box('avc1',zero(6),u16(1),zero(16),u16(t.w),u16(t.h),u32(72<<16),u32(72<<16),zero(4),u16(1),zero(32),u16(24),u16(65535),box('avcC',t.config))
}
function track(t,id,duration,offset){
 const sound=id===2
 const header=full('tkhd',7,zero(8),u32(id),zero(4),u32(duration),zero(12),u16(sound?256:0),zero(2),matrix,u32(t.w<<16),u32(t.h<<16))
 const mediaHeader=full('mdhd',0,zero(8),u32(t.scale),u32(t.samples.length*t.step),u16(0x55c4),zero(2))
 const handler=full('hdlr',0,zero(4),txt(sound?'soun':'vide'),zero(12),txt(sound?'Stereo':'Lottie Studio'),u8(0))
 const count=u32(t.samples.length),one=u32(1)
 const tables=[full('stsd',0,one,sound?audioEntry():videoEntry(t)),
   full('stts',0,one,count,u32(t.step)),full('stsc',0,one,one,count,one),
   full('stsz',0,zero(4),count,...t.samples.map(p=>u32(p.length))),full('stco',0,one,u32(offset))]
 if(!sound)tables.push(full('stss',0,u32(t.sync.length),...t.sync.map(u32)))
 const minf=box('minf',sound?full('smhd',0,zero(4)):full('vmhd',1,zero(8)),
   box('dinf',full('dref',0,one,full('url ',1))),box('stbl',...tables))
 const edit=box('edts',full('elst',0,one,u32(duration),u32(t.skip||0),u32(65536)))
 return box('trak',header,edit,box('mdia',mediaHeader,handler,minf))
}
function mp4(video,audio){
 const ftyp=box('ftyp',txt('isom'),u32(512),txt('isomiso2avc1mp41'))
 const duration=Math.round(60000*video.samples.length*video.step/video.scale)
 const header=full('mvhd',0,zero(8),u32(60000),u32(duration),u32(65536),u16(256),zero(10),matrix,zero(24),u32(3))
 const vlen=video.samples.reduce((n,p)=>n+p.length,0),alen=audio?.samples.reduce((n,p)=>n+p.length,0)||0
 const movie=pos=>box('moov',header,track(video,1,duration,pos),...(audio?[track(audio,2,duration,pos+vlen)]:[]))
 const moov=movie(ftyp.length+movie(0).length+8)
 return new Blob([ftyp,moov,u32(vlen+alen+8),txt('mdat'),...video.samples,...(audio?.samples||[])],{type:'video/mp4'})
}
function sink(t){
 return {output(c,m){
    if(c.timestamp<t.last){t.err=Error('Кодировщик изменил порядок кадров. Используйте сборку FFmpeg.');return}
    if(!t.samples.length&&c.timestamp<0)t.skip=Math.round(-c.timestamp*t.scale/1e6)
    t.last=c.timestamp
    if(m?.decoderConfig?.description)t.config=new Uint8Array(m.decoderConfig.description)
    const b=new Uint8Array(c.byteLength);c.copyTo(b);t.samples.push(b)
    if(c.type==='key')t.sync.push(t.samples.length)
 },error(e){t.err=e}}
}
const tick=()=>new Promise(r=>setTimeout(r,0))
async function encodeAudio(buffer,offset,seconds,signal){
 const config={codec:'mp4a.40.2',sampleRate:48000,numberOfChannels:2,bitrate:192000}
 if(!window.AudioEncoder||!(await AudioEncoder.isConfigSupported(config)).supported)throw Error('Для AAC нужен совместимый Chrome или Edge. Доступна сборка FFmpeg.')
 const t={samples:[],sync:[],scale:48000,step:1024,last:-Infinity}
 const encoder=new AudioEncoder(sink(t))
 try{
   encoder.configure(config)
   const start=Math.round(offset*48000)
   const left=buffer.getChannelData(0),right=buffer.getChannelData(Math.min(1,buffer.numberOfChannels-1))
   for(let i=0;i<Math.ceil(seconds*48000)+1024;i+=1024){
     signal.throwIfAborted()
     const pcm=new Float32Array(2048)
     for(let j=0;j<1024;j++){
       if(i+j>=seconds*48000)break
       pcm[j*2]=left[start+i+j]||0;pcm[j*2+1]=right[start+i+j]||0
     }
     const b=new AudioData({...config,format:'f32',numberOfFrames:1024,timestamp:Math.round(i*1e6/48000),data:pcm})
     encoder.encode(b);b.close()
     while(encoder.encodeQueueSize>8&&!t.err)await tick()
     if(t.err)throw t.err
   }
   await encoder.flush()
   if(!t.samples.length||t.err)throw t.err||Error('Пустой звуковой поток')
   return t
 }finally{if(encoder.state!=='closed')encoder.close()}
}
export async function makeMovie({scene,player,w,h,fps,first,last,bg,audio,offset=0,signal,progress}){
 const count=Math.max(1,Math.round((last-first+1)*fps/scene.fr))
 const seconds=count/fps
 if(!Number.isFinite(count)||count>3600||seconds>60.01||w*h>4194304||Math.min(w,h)<16)throw Error('Поддерживается до 60 секунд, 3600 кадров и 2048 × 2048.')
 if(scene.assets?.some(a=>a.p)||scene.layers.some(l=>l.ty===5))throw Error('Для видео нужна векторная сцена без растров и системных шрифтов.')
 const config={codec:w*h*fps>130000000?'avc1.420034':'avc1.42002a',width:w,height:h,framerate:fps,bitrate:Math.min(22000000,Math.max(900000,Math.round(w*h*fps*.135))),latencyMode:'realtime',avc:{format:'avc'}}
 if(!window.VideoEncoder||!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('H.264 недоступен. Используйте Chrome, Edge или сборку FFmpeg.')
 const video={w,h,scale:Math.round(fps*1000),step:1000,samples:[],sync:[],last:-Infinity}
 const encoder=new VideoEncoder(sink(video))
 const cv=document.createElement('canvas');cv.width=w;cv.height=h
 const ctx=cv.getContext('2d',{alpha:false})
 try{
   encoder.configure(config)
   for(let f=0;f<count;f++){
     signal.throwIfAborted()
     if(video.err)throw video.err
     player.goToAndStop(first+f*scene.fr/fps,true)
     const svg=player.renderer.svgElement.cloneNode(true)
     svg.setAttribute('width',w);svg.setAttribute('height',h);svg.style.cssText=''
     const image=new Image()
     image.src=URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(svg)],{type:'image/svg+xml'}))
     try{
       await image.decode()
       ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);ctx.drawImage(image,0,0,w,h)
     }finally{URL.revokeObjectURL(image.src)}
     const frame=new VideoFrame(cv,{timestamp:Math.round(f*1e6/fps),duration:Math.round(1e6/fps)})
     try{encoder.encode(frame,{keyFrame:f%Math.round(fps*2)===0})}finally{frame.close()}
     while(encoder.encodeQueueSize>5&&!video.err)await tick()
     progress(f+1,count)
   }
   await encoder.flush()
   if(video.err||!video.config||video.samples.length!==count)throw video.err||Error('Кодировщик вернул неполное видео')
   const sound=audio?await encodeAudio(audio,first/scene.fr-offset,seconds,signal):null
   return mp4(video,sound)
 }finally{if(encoder.state!=='closed')encoder.close()}
}
