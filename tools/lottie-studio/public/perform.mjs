// Retarget a single reusable vector rig. All controls are baked into ordinary Lottie.
function groups(shapes,map={}){
 for(const g of shapes)if(g.ty==='gr'){
   if(g.nm)map[g.nm]=g.it.at(-1)
   groups(g.it,map)
 }
 return map
}
function track(points){
 const rows=points.filter((p,i)=>!i||i===points.length-1||p.slice(1).some((n,j)=>n!==points[i-1][j+1]||n!==points[i+1][j+1]))
 return {a:1,k:rows.map(([t,...s])=>({t,s,i:{x:[.65],y:[1]},o:{x:[.35],y:[0]}}))}
}
export function perform(layer,id,{fps,first,last,action='gesture',voice=null}){
 const bot=id==='chatik',g=groups(layer.shapes)
 if(!g.mouth||!g.eyes||!g.gasp||!['vera','chatik'].includes(id))throw Error('Шаблон героя не найден')
 const len=last-first
 if(len<2)throw Error('Нужно хотя бы два кадра')
 const cue=(points,span=Math.min(2.4*fps,len))=>track(points.map(([t,...v])=>[+(first+t*span).toFixed(4),...v]))
 const surprise=action==='surprise',gesture=action==='gesture'
 const tilt=surprise?[[0,0],[.12,3],[.23,-10],[.39,-5],[.72,-6],[1,0]]:
   action==='nod'?[[0,0],[.16,-3],[.32,8],[.54,-2],[.72,6],[1,0]]:
   [[0,0],[.2,-3],[.51,5],[.72,2],[1,0]]
 g[bot?'turn 348 343':'turn 340 383'].r=cue(tilt)
 g[bot?'turn 613 376':'turn 606 496'].r=cue(gesture?
   (bot?[[0,0],[.15,-15],[.28,17],[.41,-18],[.55,14],[.68,-9],[1,0]]:[[0,0],[.17,-8],[.34,14],[.56,6],[.7,12],[1,0]]):
   [[0,0],[.4,3],[1,0]])
 const react=surprise&&!voice
 const opacity=react?[[0,0],[.16,0],[.18,100],[.86,100],[.92,0],[1,0]]:[[0,0],[1,0]]
 g.gasp.o=cue(opacity)
 g.mouth.o=cue(opacity.map(([t,v])=>[t,100-v]))
 const blink=[[first,100,100]]
 for(let f=.57;f+.14<len/fps;f+=2.35)
   for(const [d,h] of [[0,100],[.065,6],[.13,100]])blink.push([+(first+(f+d)*fps).toFixed(4),100,h])
 blink.push([last,100,100])
 for(const name of bot?['275 272','421 279']:['304 276','441 256'])g['scale '+name].s=track(blink)
 if(bot){
   g.antenna.r=cue([[0,0],[.21,12],[.43,-11],[.6,6],[.8,-2],[1,0]])
   g.eyes.p=cue([[0,0,0],[.19,-12,6],[.76,-12,6],[1,0,0]])
 }else g.brows.p=cue([[0,0,0],[.25,0,-12],[.8,0,-5],[1,0,0]])
 const samples=[]
 if(voice){
   const stride=Math.max(1,Math.round(fps/30))
   for(let f=0;f<len;f+=stride){
     const m=voice(f/fps,Math.min(stride,len-f)/fps)
     samples.push([f+first,Math.round(Math.min(1,Math.max(0,m))*100)/100])
   }
 }else samples.push([first,0])
 samples.push([last,0])
 if(bot)g.mouth.s=track(samples.map(([t,v])=>[t,100-24*v,37+94*v]))
 else{
   g.speech.s=track(samples.map(([t,v])=>[t,100,26+85*v]))
   g.speech.o=track(samples.map(([t,v])=>[t,v>.065?100:0]))
   g.rest.o=track(samples.map(([t,v])=>[t,v>.065?0:100]))
 }
 return layer
}
export function volume(buffer,sourceOffset=0){
 const pcm=buffer.getChannelData(0),rate=buffer.sampleRate
 return (time,dt)=>{
   const a=Math.round((time+sourceOffset)*rate),b=a+Math.round(dt*rate)
   let power=0
   for(let i=Math.max(0,a);i<Math.min(pcm.length,b);i++)power+=pcm[i]**2
   return Math.sqrt(power/Math.max(1,b-a))*7
 }
}
