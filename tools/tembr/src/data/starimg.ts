export const STAR_VOICES = ['Aria','Roger','Sarah','Laura','Charlie','George','Callum','River','Liam','Charlotte','Alice','Matilda','Will','Jessica','Eric','Chris','Brian','Daniel','Lily','Bill'] as const;
export const STAR_MODELS = ['elevenlabs-tts-v4-turbo','elevenlabs-tts-v4'] as const;
export type StarModel = typeof STAR_MODELS[number];
export type Provider = 'google'|'starimg';
export const starVoice = (value:string|undefined, index=0) => STAR_VOICES.find(v=>v===value) ?? ['Sarah','Will','Aria','Roger'][index%4];
export const plainSpeech = (text:string) => text.replace(/<[^>]+>|\|[^|]+\|/g,' ').replace(/\s+/g,' ').trim();
export async function starToWav(model:StarModel,lines:{voice:string;text:string}[]):Promise<Blob>{
  const res=await fetch('/api/starimg/tts',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,lines})});
  const obj=await res.json();
  if(!res.ok) throw new Error(obj.error||'Ошибка AI STAR');
  if(!Array.isArray(obj.audio)||obj.audio.length!==lines.length) throw new Error('Неполный ответ AI STAR');
  const ctx=new AudioContext({sampleRate:44100});
  try {
    const buffers:AudioBuffer[]=[];
    for(const encoded of obj.audio){
      const raw=Uint8Array.from(atob(encoded),c=>c.charCodeAt(0));
      buffers.push(await ctx.decodeAudioData(raw.buffer));
    }
    const silence=Math.floor(ctx.sampleRate*.25);
    const combined=ctx.createBuffer(1,buffers.reduce((n,b)=>n+b.length,0)+silence*(buffers.length-1),ctx.sampleRate);
    let at=0; const channel=combined.getChannelData(0);
    for(const b of buffers){ for(let i=0;i<b.length;i++){let sample=0;for(let c=0;c<b.numberOfChannels;c++)sample+=b.getChannelData(c)[i];channel[at+i]=sample/b.numberOfChannels;} at+=b.length+silence; }
    const {audioBufferToWavBlob}=await import('../lib/audio');return audioBufferToWavBlob(combined);
  }finally{await ctx.close();}
}
