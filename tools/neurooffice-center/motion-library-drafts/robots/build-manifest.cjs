'use strict'
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),motion=require('./chatik-motion.cjs')
const root=process.argv[2]||process.env.NEUROOFFICE_ROOT
if(!root)throw Error('Pass original NeuroOffice repo path (read-only)')
const cast=JSON.parse(fs.readFileSync(path.join(root,'cast/manifest.json'),'utf8'))
const sources=['studio/src/cast/trio/chatik.cjs','studio/src/cast/trio/index.cjs','studio/src/cast/index.cjs']
const version='trio-v1-'+crypto.createHash('sha256').update(sources.map(f=>fs.readFileSync(path.join(root,f),'utf8')).join('\n')).digest('hex').slice(0,12)
const special={
 planchik:['checklist','Чек-лист · 3 последовательных отметки','Нужны независимые индикаторы, руки и календарь'],
 fact:['inspect','Проверка факта · лупа','Нужны сенсор/лупа, рука и веки'],
 iskra:['idea','Озарение · кисть и звёзды','Нужны глаза-звёзды, антенна-кисть, жест руки'],
 bukva:['literal','Буквальная команда · точный указатель','Нужны палец и экранная мимика'],
 buffer:['recall','Вспоминает · сортировка карточек','Нужны панели памяти, карточки с захватом, взгляд'],
 econom:['budget','Проверяет бюджет · калькулятор','Нужны денежный сенсор, калькулятор, пальцы'],
 tick:['automation','Автоматизация · повторный запуск','Нужны циферблат, секундомер, последовательный жест'],
 zen:['breathe','Вдох-выдох · медленная пауза','Нужны кольцо, мимика век, чашка и захват']
}
const make=(c,action,v,rig,extra={})=>({id:c.id+'.'+action,action,label:v.label,status:'proposed',frames:v.frames,fps:30,loop:v.loop,startPosture:v.from,endPosture:v.to,blend:{inFrames:v.inFrames,outFrames:v.outFrames},compatibility:'not-built: reference only; rig required',module:null,export:null,preview:null,qa:{status:'not-rendered',reason:'No executable rig in official cast'},...extra})
const characters=cast.characters.filter(c=>c.group==='robots').map(c=>{
 if(c.id==='chatik'){
  const rig={id:'chatik-trio',version,source:sources,compatibility:'Motion Studio cast.draw/cast.svg; waist-up frontal vector; no feet, independent fingers or true head pitch'}
  return {id:c.id,name:c.name,canonStatus:c.status,assetState:c.asset_state,rig,portrait:c.portrait,clips:Object.entries(motion.profile).map(([a,v])=>make(c,a,v,rig,{status:'ready',compatibility:rig.id+'@'+version,module:'chatik-motion.cjs',export:'sample/draw/svg',preview:'preview.html#chatik.'+a,qa:{status:'tested',kind:'deterministic native Canvas/SVG representative frames'},notes:a==='walk'||a==='enter'||a==='exit'?'Парение корпуса, ноги отсутствуют.':a==='talk'?'Передать speech [0..1] из покадровой огибающей.':a==='settle'?'Передать fromPose предыдущего кадра.':a==='nod'?'Кивок имитируется корпусом и экраном, риг без отдельного head-pitch.':null}))}
 }
 const rig={id:c.id+'-future',version:null,source:c.source_files,compatibility:'Reference only; no Motion Studio actor. Do not call cast.draw for this ID.'}
 const [a,label,need]=special[c.id]
 return {id:c.id,name:c.name,canonStatus:c.status,assetState:c.asset_state,rig,portrait:c.portrait,designDrafts:[{id:c.id+'.board-c',status:'draft',source:'ideas/cast-expansion/board-c-chatik-family.png',note:'Alternative visual concept, not a separate actor'}],clips:[...Object.entries(motion.profile).map(([a,v])=>make(c,a,v,rig)),make(c,a,{label,frames:90,loop:false,from:'neutral',to:'neutral',inFrames:6,outFrames:8},rig,{notes:need})]}
})
fs.writeFileSync(path.join(__dirname,'manifest.json'),JSON.stringify({schemaVersion:1,group:'robots',fps:30,characters,source:'cast/manifest.json',rigPolicy:'Board C = alternatives, no extra canon actors.'},null,2))
console.log('manifest:',characters.length,'robots',characters.flatMap(c=>c.clips).filter(x=>x.status==='ready').length,'ready clips',characters.flatMap(c=>c.clips).filter(x=>x.status==='proposed').length,'proposed')
