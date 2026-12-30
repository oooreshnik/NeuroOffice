// Shared by the browser and the local CLI. Never write into a reference.
export const recipes = [
 ['hello','Приветствие','Машет рукой и подмигивает'],
 ['focus','Внимание','Следит за звёздочкой'],
 ['voice','Разговор','Кивает в такт реплике'],
 ['done','Готово','Прыжок и радостная улыбка'],
 ['game','Игра','Показывает геймпад'],
 ['code','Разработка','Переводит взгляд на код'],
 ['draw','Творчество','Показывает карандаш']
].map(([id,title,description])=>({id,title,description}))
export const reference='/references/chatik-launch-original.json'
const fixed=k=>({a:0,k})
export function compose(source,{preset,seconds=4,energy=100}={}){
 const choice=recipes.find(r=>r.id===preset)
 if(!choice||!Number.isFinite(seconds)||seconds<2||seconds>8||!Number.isInteger(energy)||energy<25||energy>130)throw Error('Проверьте сцену, длительность (2–8 с) и силу движения (25–130 %).')
 const a=structuredClone(source), duration=Math.round(seconds*60), ratio=duration/a.op, groups=new Map(), force=energy/100
 if(a.ip!==0||a.w!==600||a.h!==480)throw Error('Нужен оригинал Чатика')
 function visit(obj){
  if(!obj||typeof obj!=='object')return
  if(obj.ty==='gr'&&obj.nm){
   if(!groups.has(obj.nm))groups.set(obj.nm,[])
   groups.get(obj.nm).push(obj.it.find(x=>x.ty==='tr'))
  }
  if(obj.a===1&&Array.isArray(obj.k))for(const key of obj.k)if(typeof key.t==='number')key.t*=ratio
  for(const v of Object.values(obj))visit(v)
 }
 for(const layer of a.layers){visit(layer);layer.op*=ratio;layer.ip*=ratio;if(Number.isFinite(layer.st))layer.st*=ratio}
 a.nm='Чатик · '+choice.title;a.fr=60;a.op=duration
 function keys(name,prop,points){
  const k=points.map(([t,...s])=>({t:t*duration,s,i:{x:[.62],y:[1]},o:{x:[.37],y:[0]}}))
  for(const g of groups.get(name))g[prop]={a:1,k:structuredClone(k)}
 }
 function set(name,prop,value){for(const g of groups.get(name))g[prop]=fixed(value)}
 const nod=([t,r])=>[t,r*force]
 const talk=preset==='voice',yay=preset==='done',wave=preset==='hello'
 keys('hero','p',(yay?[[0,0],[.17,10],[.34,-34],[.49,4],[.59,-8],[.8,5],[1,0]]:[[0,0],[.24,-10],[.52,1],[.78,9],[1,0]]).map(([t,y])=>[t,282,221+y*force]))
 keys('hero','r',[[0,0],[.28,yay?-6:2],[.59,-2],[1,0]].map(nod))
 keys('pool','s',[[0,98,98],[.32,yay?72:94,92],[.51,102,100],[1,98,98]])
 keys('head','r',(talk?[[0,0],[.12,4],[.23,1],[.4,6],[.51,-2],[.74,-4],[1,0]]:[[0,0],[.2,-2],[.46,wave?-7:6],[.75,2],[1,0]]).map(nod))
 keys('waving','r',(wave?[[0,0],[.13,18],[.24,-19],[.34,17],[.44,-17],[.56,13],[.67,-7],[.78,2],[1,0]]:[[0,0],[.3,9],[.67,-8],[1,0]]).map(nod))
 const eyes=groups.get('eye')
 keys('eye','s',[[0,100,100],[.7,100,100],[.73,100,8],[.76,100,100],[1,100,100]])
 if(wave)eyes[0].s=fixed([100,100])
 const [x,y]=({code:[-9,-6],draw:[-10,3],game:[10,7],focus:[10,-3],hello:[-6,0]})[preset]||[0,2]
 keys('gaze','p',[[0,0,0],[.14,0,0],[.23,x,y],[.51,x,preset==='focus'?6:y],[.72,0,0],[1,0,0]])
 if(talk)keys('smile','s',Array.from({length:17},(_,i)=>[i/16,100,i%2?100+force*(i%3?16:24):100]))
 if(yay){
  keys('joy','o',[[0,0],[.23,0],[.245,100],[.56,100],[.575,0],[1,0]])
  for(const part of ['gaze','smile'])keys(part,'o',[[0,100],[.22,100],[.23,0],[.575,0],[.59,100],[1,100]])
  keys('starFlare','s',[[0,22,22],[.18,22,22],[.34,128,128],[.6,20,20],[1,22,22]])
 }
 for(const icon of ['play','code','draw']){
  if(icon===(preset==='game'?'play':preset)){
   keys(icon,'o',[[0,0],[.12,0],[.22,100],[.68,100],[.81,0],[1,0]])
   keys(icon,'s',[[0,60,60],[.13,60,60],[.24,109,109],[.32,100,100],[.67,100,100],[.82,60,60],[1,60,60]])
  }else set(icon,'o',0)
 }
 return a
}
