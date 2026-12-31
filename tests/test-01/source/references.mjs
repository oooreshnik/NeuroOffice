import fs from 'node:fs'
import {read,save,here,native} from './engine.mjs'
import {transform} from '../references/visual-style/lottie/vector.mjs'
// A vector precomposition retains every original control and the exact edit at the boundary.
const clips=[
 ['gaze','Взгляд → голова → корпус','I',[[146,196]],'Вера находит лоток. Зрачки ведут, очки и плечи приходят следом.','Отставание корпуса 12 кадров, наклон 10°.'],
 ['listener','Слушатель','D',[[41,106]],'Реплика Веры остаётся за кадром. Чатик вслушивается и готовится взлететь.','Уход в уклон за 12 кадров до ответа.'],
 ['hold','Выдержка','B',[[465,539]],'Съезжающие очки выдают момент, когда Вера поняла ответ.','Пауза 31 кадр после реплики, сдвиг оправы 14,4 ед.'],
 ['insert','Монтаж детали','E',[[167,251]],'Причина, механизм, напечатанная улика. Проверяем, как меняется знание.','Склейки на 174, 209 и 239-м кадрах оригинала.'],
 ['settle','Акцент и затухание','C',[[88,144]],'Рывок из-за стопки. Антенна и галстук опаздывают к остановке.','Высота перелёта 12,6 ед. сверх базовой отметки 280.'],
 ['loop','Подача через стык','J',[[492,538],[0,45]],'Новая просьба выбрасывает следующую пачку. Стык внутри клипа.','46 кадров до границы, 45 после. Сквозная траектория.']
]
export async function make(row){
 const [id,name,key,ranges,purpose,params]=row
 const original=here(key)+'/animation.json',src=read(original)
 const d='references/'+id
 fs.mkdirSync(d+'/source',{recursive:true})
 let n=0
 const layers=ranges.map(([lo,hi],i)=>{
  if(lo<0||hi>src.op||lo>=hi)throw Error(id)
  const ip=n;n+=hi-lo
  return {ty:0,ind:i+1,nm:name+' '+(i+1),refId:'office',w:1080,h:1920,ip,op:n,st:ip-lo,sr:1,ks:transform()}
 })
 const clip={...src,nm:'Тест 01 • '+name,op:n,layers,assets:[{id:'office',layers:src.layers}],markers:layers.map(l=>({tm:l.ip,dr:l.op-l.ip,cm:l.nm}))}
 const data={id,name,key,ranges,frames:n,purpose,params,original,rights:'Исходная сцена теста 01. Каст Нейроофиса, без аудио и внешних ассетов.'}
 save(d+'/source/clip.json',data)
 await native(clip,d)
 return data
}
if(process.argv[1]?.endsWith('references.mjs')){
 const list=[]
 for(const row of clips){
  fs.mkdirSync('references/'+row[0],{recursive:true})
  fs.writeFileSync('references/'+row[0]+'/build.mjs',"import {make} from '../../source/references.mjs'\nawait make("+JSON.stringify(row)+")\n")
  list.push(await make(row))
 }
 save('references/clips.json',list)
}
