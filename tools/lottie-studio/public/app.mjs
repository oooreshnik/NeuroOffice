/* Lottie Studio: local, real Lottie SVG editor. */
const $ = id=>document.getElementById(id);
const clone=o=>JSON.parse(JSON.stringify(o));
const ui={};
for(const id of ['projectTitle','newProject','openProject','fileInput','duplicateProject','undo','redo','saveProject','exportFormat','exportProject','apiInfo','projectList','libraryList','layerList','addLayer','addLayerType','deleteLayer','duplicateLayer','layerUp','layerDown','canvasHost','canvasEmpty','playPause','goStart','goEnd','previousFrame','nextFrame','frameScrubber','frameDisplay','durationDisplay','fpsDisplay','speed','loop','timelineRuler','timelineTracks','qualityState','statusMessage','inspector','sceneWidth','sceneHeight','sceneFps','sceneDuration','zoom','fitCanvas','canvasBackground','canvasViewport','jsonEditor','jsonApply'])ui[id]=$(id);
let animation=null, project=null, name='', selected=-1, player=null, frame=0, playing=false, dirty=false, history=[], future=[], loading=false, initialRender=0, projectRows=[], projectListKey='', polling=false, noticedExternalRevision=null;
const bind=(id,event,fn)=>ui[id]?.addEventListener(event,fn);
const txt=(id,v)=>{if(ui[id])ui[id].textContent=v;};
const el=(tag,cls,label)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(label!=null)a.textContent=label;return a;};
const btn=(cls,label,fn)=>{const b=el('button',cls,label);b.type='button';b.addEventListener('click',fn);return b;};
function status(v,error=false){txt('statusMessage',v);if(ui.statusMessage)ui.statusMessage.dataset.error=String(error)}
function busy(v){loading=v;controls();}
function controls(){const has=!!animation, layer=has&&selected>=0&&selected<animation.layers.length;for(const id of ['projectTitle','exportFormat','jsonEditor','duplicateProject','saveProject','exportProject','playPause','goStart','goEnd','previousFrame','nextFrame','frameScrubber','speed','loop','addLayer','addLayerType','sceneWidth','sceneHeight','sceneFps','sceneDuration','zoom','fitCanvas','canvasBackground','jsonApply'])if(ui[id])ui[id].disabled=!has||loading;for(const id of ['deleteLayer','duplicateLayer','layerUp','layerDown'])if(ui[id])ui[id].disabled=!layer||loading; if(ui.layerUp)ui.layerUp.disabled=!layer||selected===0||loading;if(ui.layerDown)ui.layerDown.disabled=!layer||selected===animation.layers.length-1||loading;if(ui.undo)ui.undo.disabled=!history.length||loading;if(ui.redo)ui.redo.disabled=!future.length||loading;if(ui.newProject)ui.newProject.disabled=loading;if(ui.openProject)ui.openProject.disabled=loading;}
const number=(v,min,max)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
function validate(a){if(!a||typeof a!=='object'||Array.isArray(a)||typeof a.v!=='string'||!number(a.w,1,4096)||!number(a.h,1,4096)||!number(a.fr,1,120)||!number(a.ip,-100000,100000)||!number(a.op,a.ip+1,a.ip+100000)||!Array.isArray(a.layers)||a.layers.length>1000)throw Error('Некорректная структура Lottie или превышены допустимые размеры.');
 let nodes=0;function walk(o,depth=0){if(++nodes>250000||depth>80)throw Error('Слишком сложная анимация.');if(!o||typeof o!=='object')return;if(Array.isArray(o)){for(const v of o)walk(v,depth+1);return;}for(const [k,v] of Object.entries(o)){if(['__proto__','constructor','prototype','script','expression','eval'].includes(k))throw Error('Недопустимое поле JSON.');if(k==='x'&&typeof v==='string'&&v.trim())throw Error('Выражения Lottie не поддерживаются безопасным предпросмотром.');if(typeof v==='string'&&/^(?:javascript:|vbscript:|data:text\/html|data:image\/svg\+xml)/i.test(v.trim()))throw Error('Недопустимое содержимое.');if(typeof v==='number'&&!Number.isFinite(v))throw Error('Некорректное число.');walk(v,depth+1);}}walk(a);
 if(a.fonts?.list?.some(f=>f.fPath||f.fUrl||[1,2,3].includes(f.fOrigin)))throw Error('Внешние шрифты не поддерживаются.');
 for(const v of a.assets||[]){if(v.p===undefined)continue;const local=(v.u||'')+v.p;const embedded=typeof v.p==='string'&&/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(v.p)&&!v.u&&(v.e===1||v.e===true);const raster=/^(?:assets|library|references)\/(?:[A-Za-z0-9_-][A-Za-z0-9_.-]*\/)*[A-Za-z0-9_-][A-Za-z0-9_.-]*\.(?:png|jpe?g|webp|gif)$/i.test(local)&&!local.split('/').some(v=>v==='.'||v==='..'||v.endsWith('.'));if(!(embedded||raster))throw Error('Внешние изображения и SVG запрещены.');}
 for(const l of a.layers)if(!l||typeof l!=='object'||!number(l.ty,0,99))throw Error('Некорректный слой.');
 return a;}
function newAnim(){return {v:'5.12.2',fr:30,ip:0,op:90,w:512,h:512,nm:'Новая анимация',ddd:0,assets:[],layers:[]};}
const staticProp=k=>({a:0,k});
function shapeLayer(type){const rect=type!=='ellipse', index=Math.max(0,...animation.layers.map(l=>Number(l.ind)||0))+1;return {ddd:0,ind:index,ty:4,nm:rect?'Прямоугольник':'Эллипс',sr:1,ks:{o:staticProp(100),r:staticProp(0),p:staticProp([animation.w/2,animation.h/2,0]),a:staticProp([0,0,0]),s:staticProp([100,100,100])},ao:0,shapes:[{ty:'gr',nm:'Фигура',it:[{ty:rect?'rc':'el',d:1,nm:rect?'Rectangle':'Ellipse',p:staticProp([0,0]),s:staticProp([Math.min(animation.w,animation.h)/3,Math.min(animation.w,animation.h)/3]),...(rect?{r:staticProp(12)}:{})},{ty:'fl',nm:'Fill',c:staticProp([0.13,0.78,0.72,1]),o:staticProp(100),r:1},{ty:'tr',p:staticProp([0,0]),a:staticProp([0,0]),s:staticProp([100,100]),r:staticProp(0),o:staticProp(100),sk:staticProp(0),sa:staticProp(0)}]}],ip:animation.ip,op:animation.op,st:0,bm:0};}
function snapshot(){return {animation:clone(animation),name,selected,frame};}
function change(fn){if(!animation||loading)return;const prev=snapshot();try{fn();validate(animation);history.push(prev);if(history.length>50)history.shift();future=[];dirty=true;renderAll();status('Есть несохранённые изменения.');}catch(e){animation=prev.animation;name=prev.name;selected=prev.selected;frame=prev.frame;renderAll();status(e.message,true);}}
function restore(s){animation=clone(s.animation);name=s.name;selected=s.selected;frame=s.frame;dirty=true;renderAll();}
function setFrame(f,seek=true){if(!animation)return;frame=Math.max(0,Math.min(Math.max(0,Math.ceil(animation.op-animation.ip)-1),Number(f)||0));if(seek&&player){player.goToAndStop(frame,true);playing=false;}updateTime();}
function updateTime(){if(!animation)return;const frames=Math.ceil(animation.op-animation.ip),f=Math.floor(frame);if(ui.frameScrubber){ui.frameScrubber.max=Math.max(0,frames-1);ui.frameScrubber.value=f;}txt('frameDisplay',f+' / '+Math.max(0,frames-1));txt('durationDisplay',(frames/animation.fr).toFixed(2)+' с');txt('fpsDisplay',animation.fr+' fps');txt('playPause',playing?'❚❚':'▶');if(ui.playPause)ui.playPause.setAttribute('aria-label',playing?'Пауза':'Воспроизвести');if(ui.timelineTracks)ui.timelineTracks.style.setProperty('--playhead',((f/Math.max(1,frames-1))*100)+'%');}
function zoomCanvas(){if(!animation||!ui.canvasHost)return;const v=ui.zoom?.value||'fit', viewport=ui.canvasViewport;let scale=Number(v);if(v==='fit'||!Number.isFinite(scale)){const w=viewport?.clientWidth||512,h=viewport?.clientHeight||512;scale=Math.min((w-32)/animation.w,(h-32)/animation.h,1.7);}else if(scale>10)scale/=100;scale=Math.max(.08,scale);ui.canvasHost.style.width=Math.round(animation.w*scale)+'px';ui.canvasHost.style.height=Math.round(animation.h*scale)+'px';}
function quality(message,state){txt('qualityState',message);if(ui.qualityState)ui.qualityState.dataset.state=state;}
function buildPlayer(){quality('Загрузка SVG…','working');if(player){player.destroy();player=null;}playing=false;if(!animation||!ui.canvasHost)return;if(ui.canvasEmpty)ui.canvasEmpty.hidden=true;ui.canvasHost.replaceChildren();if(!window.lottie){status('Локальный Lottie player не загружен.',true);quality('Плеер недоступен','error');return;}let token=++initialRender;try{const p=window.lottie.loadAnimation({container:ui.canvasHost,renderer:'svg',loop:!!ui.loop?.checked,autoplay:false,animationData:clone(animation),rendererSettings:{preserveAspectRatio:'xMidYMid meet'}});player=p;p.setSpeed(Number(ui.speed?.value)||1);const ready=()=>{if(token!==initialRender||player!==p)return;p.goToAndStop(frame,true);zoomCanvas();updateTime();};p.addEventListener('DOMLoaded',()=>{if(token!==initialRender||player!==p)return;ready();quality('SVG готов · Lottie light','valid');});p.addEventListener('data_failed',()=>{if(token===initialRender){status('Lottie player не смог отобразить файл.',true);quality('Ошибка Lottie','error');}});p.addEventListener('error',()=>{if(token===initialRender){status('Ошибка SVG-предпросмотра.',true);quality('Ошибка SVG','error');}});p.addEventListener('enterFrame',e=>{if(token===initialRender&&playing){frame=e.currentTime;updateTime();}});p.addEventListener('complete',()=>{if(token===initialRender){playing=false;updateTime();}});zoomCanvas();ready();}catch(e){status('Ошибка предпросмотра: '+e.message,true);quality('Ошибка SVG','error');}}
function layerLabel(l,i){return l.nm||('Слой '+(i+1));}
function selectLayer(i){selected=i;renderLayers();renderInspector();renderTimeline();controls();}
function renderLayers(){if(!ui.layerList)return;ui.layerList.replaceChildren();for(const [i,l] of animation.layers.entries()){const row=btn('layer-row'+(selected===i?' active':''),'',()=>selectLayer(i));row.setAttribute('aria-pressed',String(selected===i));row.append(el('span','layer-icon',l.ty===4?'◇':l.ty===2?'▧':l.ty===5?'T':'◉'),el('span','layer-name',layerLabel(l,i)));ui.layerList.append(row);}if(!animation.layers.length)ui.layerList.append(el('p','muted','Добавьте фигуру или откройте файл.'));}
function propAt(k){if(!k||k.a!==1||!Array.isArray(k.k))return k?.k;const t=frame+animation.ip;let current=k.k[0];for(const kf of k.k)if(kf.t<=t)current=kf;else break;return current?.s??current?.e;}
function setProp(prop,v){if(prop.a===1&&Array.isArray(prop.k)){const t=Math.round(frame+animation.ip);let kf=prop.k.find(x=>x.t===t);if(!kf){const existing=prop.k.filter(x=>x.t<t).at(-1);kf={t,s:clone(Array.isArray(v)?v:[v]),...(existing?.o?{o:clone(existing.o)}:{o:{x:.33,y:.33}}),...(existing?.i?{i:clone(existing.i)}:{i:{x:.67,y:.67}})};prop.k.push(kf);prop.k.sort((a,b)=>a.t-b.t);}else kf.s=clone(Array.isArray(v)?v:[v]);}else{prop.a=0;prop.k=v;}}
function addKey(prop){const v=propAt(prop);if(v===undefined)return;const t=Math.round(frame+animation.ip);if(prop.a!==1){const arr=Array.isArray(v)?v:[v];prop.a=1;prop.k=[{t:Math.round(animation.ip),s:clone(arr),o:{x:.33,y:.33},i:{x:.67,y:.67}}];if(t!==Math.round(animation.ip))prop.k.push({t,s:clone(arr),o:{x:.33,y:.33},i:{x:.67,y:.67}});}else setProp(prop,v);}
function inspectorRow(label,content){const row=el('div','property-row');row.append(el('label','property-label',label),content);ui.inspector.append(row);}
function renderInspector(){if(!ui.inspector)return;ui.inspector.replaceChildren();const l=animation.layers[selected];if(!l){ui.inspector.append(el('p','muted','Выберите слой.'));return;}const nm=el('input');nm.type='text';nm.value=layerLabel(l,selected);nm.maxLength=100;nm.addEventListener('change',()=>change(()=>l.nm=nm.value));inspectorRow('Название',nm);castControls(l);
 for(const [key,label,dimension,min,max] of [['p','Позиция',2,-100000,100000],['a','Якорь',2,-100000,100000],['s','Масштаб',2,-10000,10000],['r','Поворот',1,-100000,100000],['o','Прозрачность',1,0,100]]){const prop=l.ks?.[key];if(!prop||prop.s||prop.k==null)continue;const val=propAt(prop);if(val==null)continue;const box=el('div','property-inputs');for(let i=0;i<dimension;i++){const field=el('input');field.type='number';field.min=min;field.max=max;field.step='0.1';field.value=Number((Array.isArray(val)?val[i]:val)??0);field.setAttribute('aria-label',label+(dimension>1?' '+['X','Y'][i]:''));field.addEventListener('change',()=>{const n=Number(field.value);if(!number(n,min,max))return status('Число вне допустимого диапазона.',true);change(()=>{let next=Array.isArray(val)?clone(val):val;if(Array.isArray(next))next[i]=n;else next=n;setProp(prop,next);});});box.append(field);}const keyButton=btn('keyframe',prop.a===1?'◆':'◇',()=>change(()=>addKey(prop)));keyButton.title='Ключевой кадр на текущем кадре';box.append(keyButton);inspectorRow(label,box);}
 const fill=findFill(l.shapes);if(fill?.c&&Array.isArray(propAt(fill.c))){const value=propAt(fill.c), input=el('input');input.type='color';input.value='#'+value.slice(0,3).map(n=>Math.max(0,Math.min(255,Math.round(n*255))).toString(16).padStart(2,'0')).join('');input.addEventListener('change',()=>change(()=>setProp(fill.c,[...input.value.slice(1).match(/../g).map(x=>parseInt(x,16)/255),value[3]??1])));inspectorRow('Заливка',input);}
 for(const [key,label] of [['ip','Начало слоя'],['op','Конец слоя']]){const field=el('input');field.type='number';field.step='1';field.value=l[key]??animation[key];field.addEventListener('change',()=>change(()=>{const n=Number(field.value);if(!number(n,animation.ip,animation.op)||key==='op'&&n<=(l.ip??animation.ip)||key==='ip'&&n>=(l.op??animation.op))throw Error('Недопустимый диапазон слоя.');l[key]=n;}));inspectorRow(label,field);}
}
function findFill(shapes){for(const s of shapes||[]){if(s.ty==='fl')return s;const nested=findFill(s.it);if(nested)return nested;}return null;}
function keyTimes(o,set=new Set(),depth=0){if(!o||typeof o!=='object'||depth>30)return set;if(o.a===1&&Array.isArray(o.k))for(const k of o.k){if(Number.isFinite(k?.t))set.add(k.t);}for(const v of Object.values(o))if(v&&typeof v==='object')keyTimes(v,set,depth+1);return set;}
function renderTimeline(){const total=Math.max(1,animation.op-animation.ip);if(ui.timelineRuler){ui.timelineRuler.replaceChildren();for(let i=0;i<=6;i++){const tick=el('span','timeline-tick',Math.round(i*total/6));tick.style.left=(i/6*100)+'%';ui.timelineRuler.append(tick);}}if(!ui.timelineTracks)return;ui.timelineTracks.replaceChildren();for(const [i,l] of animation.layers.entries()){const row=el('div','timeline-row'+(selected===i?' active':''));const label=btn('timeline-label',layerLabel(l,i),()=>selectLayer(i));const track=el('div','timeline-track');const start=100*((l.ip??animation.ip)-animation.ip)/total,end=100*((l.op??animation.op)-animation.ip)/total;const bar=el('div','timeline-bar');bar.style.left=Math.max(0,Math.min(100,start))+'%';bar.style.width=Math.max(0,Math.min(100,end)-Math.max(0,start))+'%';track.append(bar);track.addEventListener('click',e=>{const b=track.getBoundingClientRect();setFrame(Math.round((e.clientX-b.left)/Math.max(1,b.width)*total));selectLayer(i);});for(const t of [...keyTimes(l)].slice(0,300)){if(t<animation.ip||t>animation.op)continue;const k=btn('keyframe timeline-key','◆',e=>{});k.style.left=((t-animation.ip)/total*100)+'%';k.title='Кадр '+Math.round(t-animation.ip);k.addEventListener('click',e=>{e.stopPropagation();setFrame(t-animation.ip);selectLayer(i);});track.append(k);}row.append(label,track);ui.timelineTracks.append(row);}updateTime();}
function renderAll(){if(!animation)return;if(ui.projectTitle){if('value'in ui.projectTitle)ui.projectTitle.value=name;else ui.projectTitle.textContent=name;}for(const [id,v] of Object.entries({sceneWidth:animation.w,sceneHeight:animation.h,sceneFps:animation.fr,sceneDuration:((animation.op-animation.ip)/animation.fr).toFixed(2)}))if(ui[id])ui[id].value=v;if(ui.jsonEditor)ui.jsonEditor.value=JSON.stringify(animation,null,2);frame=Math.min(frame,Math.max(0,Math.ceil(animation.op-animation.ip)-1));renderLayers();renderInspector();renderTimeline();buildPlayer();controls();}
async function request(path,opts={}){const res=await fetch(path,{...opts,headers:{...(opts.body&&typeof opts.body==='string'?{'Content-Type':'application/json'}:{}),...opts.headers}});if(!res.ok){let error='HTTP '+res.status;try{const body=await res.json();error=body.message||body.error?.message||(typeof body.error==='string'?body.error:error);}catch{}throw Error(error);}return res.json();}
function canLeave(){return !dirty||confirm('Несохранённые изменения будут потеряны. Продолжить?');}
function load(a,n,p=null){validate(a);animation=clone(a);name=n||a.nm||'Без названия';project=p;selected=a.layers.length?0:-1;frame=0;dirty=!p;history=[];future=[];noticedExternalRevision=null;renderAll();status(p?'Проект загружен.':'Анимация загружена. Сохраните как проект.');}
async function refreshProjects(silent=false){try{const d=await request('/api/projects');projectRows=d.projects||[];const listKey=JSON.stringify([project?.id,projectRows.map(p=>[p.id,p.name,p.revision,p.updatedAt])]);if(ui.projectList&&listKey!==projectListKey){projectListKey=listKey;ui.projectList.replaceChildren();for(const p of projectRows){const b=btn('project-item'+(project?.id===p.id?' active':''),p.name||'Без названия',async()=>{if(loading||!canLeave())return;busy(true);try{const r=await request('/api/projects/'+encodeURIComponent(p.id));load(r.animation,r.name,r);await refreshProjects();}catch(e){status(e.message,true);}finally{busy(false);}});ui.projectList.append(b);}if(!projectRows.length)ui.projectList.append(el('p','muted','Нет сохранённых проектов.'));}return projectRows;}catch(e){if(!silent)status('Проекты недоступны: '+e.message,true);}}
async function library(){try{const d=await request('/library/index.json'), items=Array.isArray(d)?d:(d.samples||d.library||d.items||d.animations||[]);if(!ui.libraryList)return;ui.libraryList.replaceChildren();for(const a of items){const p=a.file||a.path||(''+a.id+'.json');const path=p.startsWith('/library/')?p:'/library/'+p;if(!/^\/library\/[a-zA-Z0-9_.-]+\.json$/.test(path))continue;const b=btn('library-item',a.name||a.id,async()=>{if(loading||!canLeave())return;busy(true);try{load(await request(path),a.name||a.id);}catch(e){status(e.message,true);}finally{busy(false);}});if(a.description)b.title=a.description;if(/^[a-z0-9-]+$/.test(a.id)&&a.preview==='/library/'+a.id+'-preview.png'){const img=el('img','library-thumb');img.src='/library/'+a.id+'-preview.png';img.alt='';img.loading='lazy';img.addEventListener('error',()=>img.remove());b.prepend(img);}ui.libraryList.append(b);}}catch(e){status('Библиотека недоступна: '+e.message,true);}}
function titleValue(){return ui.projectTitle&&'value'in ui.projectTitle?ui.projectTitle.value.trim():name;}
async function save(){if(!animation||loading)return false;busy(true);try{const n=titleValue()||name||'Без названия';const r=await request(project?'/api/projects/'+encodeURIComponent(project.id):'/api/projects',{method:project?'PUT':'POST',body:JSON.stringify({name:n,animation,...(project?{revision:project.revision}:{})})});project=r;name=r.name||n;dirty=false;await refreshProjects();status('Сохранено · версия '+r.revision);return true;}catch(e){status('Сохранение не выполнено: '+e.message,true);return false;}finally{busy(false);}}
function download(blob,filename){const url=URL.createObjectURL(blob), a=el('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
async function exportProject(){if(!animation)return;const format=ui.exportFormat?.value||'json';if(!['json','tgs','lottie'].includes(format))return;if(format==='json'){download(new Blob([JSON.stringify(animation,null,2)],{type:'application/json'}),(name||'animation')+'.json');status('JSON экспортирован.');return;}if(dirty||!project){if(!await save())return;}try{const res=await fetch('/api/projects/'+encodeURIComponent(project.id)+'/export/'+format);if(!res.ok){let error='HTTP '+res.status;try{const body=await res.json();error=body.message||body.error||error;}catch{}throw Error(error);}download(await res.blob(),(name||'animation')+'.'+format);status(format.toUpperCase()+' экспортирован.');}catch(e){status('Экспорт не выполнен: '+e.message,true);}}
async function importFile(file){if(!file||!canLeave())return;busy(true);try{if(file.size>20*1024*1024)throw Error('Файл превышает 20 МБ.');let type=/\.json$/i.test(file.name)?'application/json':/\.tgs$/i.test(file.name)?'application/x-tgsticker':/\.lottie$/i.test(file.name)?'application/dotlottie+zip':null;if(!type)throw Error('Поддерживаются JSON, TGS и dotLottie.');const r=await request('/api/import',{method:'POST',headers:{'Content-Type':type},body:file});const a=r.animation;load(a,file.name.replace(/\.[^.]+$/,''));}catch(e){status('Импорт не выполнен: '+e.message,true);}finally{busy(false);if(ui.fileInput)ui.fileInput.value='';}}
bind('newProject','click',()=>{if(canLeave())load(newAnim(),'Новая анимация');});
bind('openProject','click',()=>ui.fileInput?.click());bind('fileInput','change',()=>importFile(ui.fileInput.files[0]));
bind('duplicateProject','click',()=>{if(animation){project=null;name=titleValue()+' — копия';dirty=true;renderAll();status('Копия создана. Сохраните её отдельно.');}});
bind('projectTitle','change',()=>{const n=titleValue();if(n&&n!==name)change(()=>name=n);});
bind('saveProject','click',save);bind('exportProject','click',exportProject);
bind('undo','click',()=>{if(history.length){future.push(snapshot());restore(history.pop());status('Изменение отменено.');}});
bind('redo','click',()=>{if(future.length){history.push(snapshot());restore(future.pop());status('Изменение возвращено.');}});
import {perform,volume} from './perform.mjs'
const nativeCast=new Set(['albina', 'artem', 'grisha', 'kira', 'liza', 'misha', 'nina', 'semyon', 'pasha'])
const castId=layer=>{const id=layer.mn?.replace(/^neurooffice\./,'');return id==='vera'||id==='chatik'||nativeCast.has(id)?id:null}
async function nativeAction(id,action){
 if(!nativeCast.has(id)||!['gesture','nod','surprise'].includes(action))throw Error('Unknown cast action')
 return request('/library/office-'+id+'-'+action+'.json')
}
function nativeLayer(doc,first,last){
 if(doc.layers.length!==1||doc.layers[0].ty!==4||doc.assets?.length)throw Error('This native scene requires opening the full clip')
 const layer=structuredClone(doc.layers[0])
 const ratio=(last-first)/(doc.op-doc.ip)
 function retime(node){
   if(Array.isArray(node)){for(const value of node)retime(value);return}
   if(!node||typeof node!=='object')return
   if(node.a===1&&Array.isArray(node.k))for(const k of node.k)if(k&&typeof k.t==='number')k.t=first+(k.t-doc.ip)*ratio
   for(const value of Object.values(node))if(value&&typeof value==='object')retime(value)
 }
 retime(layer.shapes)
 layer.ip=first;layer.op=last;layer.st=0
 return layer
}

bind('addLayer','click',async()=>{
 const id=ui.addLayerType?.value
 if(!['vera','chatik'].includes(id)&&!nativeCast.has(id))return change(()=>{animation.layers.unshift(shapeLayer(id));selected=0})
 const target=animation
 try{
   const base=nativeCast.has(id)?await nativeAction(id,'gesture'):await request('/library/office-'+id+'.json')
   if(target!==animation||!target)return
   change(()=>{
     const layer=nativeCast.has(id)?nativeLayer(base,animation.ip,animation.op):structuredClone(base.layers[0])
     layer.ind=1+Math.max(0,...animation.layers.map(l=>l.ind||0))
     layer.ip=animation.ip;layer.op=animation.op
     const size=Math.min(animation.w*.49,animation.h*.85)
     const factor=size/Math.max(base.w,base.h)
     layer.ks.s.k=layer.ks.s.k.map(v=>v*factor)
     layer.ks.p.k=[animation.w*(id==='vera'?.26:.74),animation.h/2]
     const previous=animation.layers[0]
     // Auto-layout only an untouched single-character portrait. Leave staged layers alone.
     if(animation.layers.length===1&&animation.w===724&&animation.h===724&&
       previous.mn==='neurooffice.'+(id==='vera'?'chatik':'vera')&&
       JSON.stringify(previous.ks)===JSON.stringify(base.layers[0].ks)){
       previous.ks.p.k=[animation.w*(id==='vera'?.74:.26),animation.h/2]
       previous.ks.s.k=[size*100/724,size*100/724]
     }
     if(!nativeCast.has(id))perform(layer,id,{fps:animation.fr,first:layer.ip,last:layer.op})
     else {layer.mn='neurooffice.'+id;layer.studioAction='gesture'}
     animation.layers.unshift(layer);selected=0
   })
 }catch(e){status(e.message,true)}
})
function castControls(layer){
 const id=castId(layer)
 if(!id)return
 const action=el('select');action.id='castAction'
 for(const [k,v] of [['gesture',nativeCast.has(id)?'Жест':id==='vera'?'Указать':'Взмах'],['nod','Кивок'],['surprise','Удивление']])action.add(new Option(v,k))
 action.value=layer.studioAction||'gesture'
 if(nativeCast.has(id)){
   inspectorRow('Игра',action)
   const row=el('div','cast-actions')
   row.append(btn('','Применить',async()=>{
     const selectedAction=action.value,target=animation
     try{
       const doc=await nativeAction(id,selectedAction)
       if(target!==animation||animation.layers[selected]!==layer)return
       const replacement=nativeLayer(doc,layer.ip,layer.op)
       change(()=>{layer.shapes=replacement.shapes;layer.studioAction=selectedAction})
     }catch(e){status(e.message,true)}
   }))
   ui.inspector.append(row)
   return
 }
 const apply=voice=>change(()=>{
   layer.studioAction=action.value
   perform(layer,id,{first:layer.ip,last:layer.op,fps:animation.fr,action:action.value,voice})
   if(voice)status('Артикуляция записана в ключи. Для звука подключите микс в режиме «Кино».')
 })
 const input=el('input');input.type='file';input.accept='audio/*';input.hidden=true;input.id='castVoice'
 input.onchange=async()=>{
   const f=input.files[0];if(!f)return
   input.value=''
   const offset=(frame+animation.ip-layer.ip)/animation.fr
   if(offset<0||frame+animation.ip>=layer.op)return status('Поставьте курсор внутри слоя героя.',true)
   if(f.size>64*1024*1024)return status('Файл больше 64 МБ.',true)
   const ac=new AudioContext({sampleRate:48000})
   try{
     const data=await ac.decodeAudioData(await f.arrayBuffer())
     if(animation.layers[selected]!==layer)return
     apply(volume(data,-offset))
   }catch(e){status(e.message,true)}finally{ac.close()}
 }
 inspectorRow('Игра',action)
 const row=el('div','cast-actions')
 const use=btn('','Применить',()=>apply(null))
 const speech=btn('','Речь из файла',()=>input.click())
 use.title='Заменить жест и сбросить речь у этого героя'
 speech.title='Выбранный жест и огибающая чистой реплики с текущего кадра. Заменяет прежнюю речь слоя.'
 row.append(use,speech,input);ui.inspector.append(row)
}
bind('deleteLayer','click',()=>change(()=>{const target=animation.layers[selected];if(animation.layers.some(l=>l.parent===target.ind))throw Error('Сначала отвяжите дочерние слои в JSON.');animation.layers.splice(selected,1);selected=Math.min(selected,animation.layers.length-1);}));
bind('duplicateLayer','click',()=>change(()=>{const l=clone(animation.layers[selected]);l.ind=Math.max(0,...animation.layers.map(x=>Number(x.ind)||0))+1;l.nm=layerLabel(l,selected)+' — копия';animation.layers.splice(selected,0,l);}));
function move(delta){change(()=>{const n=selected+delta;if(n<0||n>=animation.layers.length)return;[animation.layers[selected],animation.layers[n]]=[animation.layers[n],animation.layers[selected]];selected=n;});}
bind('layerUp','click',()=>move(-1));bind('layerDown','click',()=>move(1));
bind('playPause','click',()=>{if(!player)return;if(playing){player.pause();playing=false;}else{if(frame>=Math.ceil(animation.op-animation.ip)-1)player.goToAndStop(0,true);playing=true;player.play();}updateTime();});
bind('goStart','click',()=>{setFrame(0);renderInspector();});bind('goEnd','click',()=>{setFrame(animation.op-animation.ip-1);renderInspector();});bind('previousFrame','click',()=>{setFrame(frame-1);renderInspector();});bind('nextFrame','click',()=>{setFrame(frame+1);renderInspector();});bind('frameScrubber','input',()=>{setFrame(ui.frameScrubber.value);renderInspector();});
bind('speed','change',()=>player?.setSpeed(Number(ui.speed.value)||1));bind('loop','change',()=>{if(player)player.loop=ui.loop.checked;});
for(const [id,key,min,max] of [['sceneWidth','w',1,4096],['sceneHeight','h',1,4096],['sceneFps','fr',1,120]])bind(id,'change',()=>change(()=>{const n=Number(ui[id].value);if(!number(n,min,max))throw Error('Недопустимое значение.');animation[key]=n;}));
bind('sceneDuration','change',()=>change(()=>{const n=Number(ui.sceneDuration.value),old=animation.op;if(!number(n,.01,100000/animation.fr))throw Error('Недопустимая длительность.');animation.op=animation.ip+Math.max(1,Math.round(n*animation.fr));for(const l of animation.layers)if(l.op===old)l.op=animation.op;}));
bind('zoom','change',zoomCanvas);bind('fitCanvas','click',()=>{if(ui.zoom)ui.zoom.value='fit';zoomCanvas();});bind('canvasBackground','change',()=>{if(ui.canvasViewport)ui.canvasViewport.dataset.background=ui.canvasBackground.value;});
bind('jsonApply','click',()=>{try{const a=validate(JSON.parse(ui.jsonEditor.value));change(()=>{animation=a;selected=Math.min(selected,a.layers.length-1);});}catch(e){status('JSON не применён: '+e.message,true);}});
const apiDialog=$('apiDialog');if(ui.apiInfo)ui.apiInfo.disabled=false;bind('apiInfo','click',()=>{const content=$('apiContent');if(content){content.replaceChildren();for(const line of ['GET /api/projects','GET /api/projects/:id','POST /api/projects  {name, animation}','PUT /api/projects/:id  {name, animation, revision}','POST /api/import  JSON, TGS, dotLottie','GET /api/projects/:id/export/json|tgs|lottie'])content.append(el('p','api-route',line));}apiDialog?.showModal();});$('apiClose')?.addEventListener('click',()=>apiDialog?.close());
window.addEventListener('resize',zoomCanvas);window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});
async function references(){
 const list=$('referenceList');if(!list)return;
 const allowed={
  'chatik-launch-original':{file:'/references/chatik-launch-original.json',preview:'/references/chatik-launch-contact-sheet.png'},
  'chatik-wave-original':{file:'/references/chatik-wave-original.json'},
  'chatik-robot-original':{file:'/references/chatik-robot-original.json'},
  'chatik-design':{file:'/references/chatik-design-reference.png',preview:'/references/chatik-design-reference.png',design:true}
 };
 try{const data=await request('/references/index.json');list.replaceChildren();for(const r of data.references||[]){const exact=Object.hasOwn(allowed,r.id)?allowed[r.id]:null;if(!exact||r.file!==exact.file)continue;
 const b=btn('library-item reference-item','',async()=>{if(exact.design){const dialog=$('referenceDialog'),img=$('referenceImage');if(img){img.src=exact.file;img.alt=r.name||'Референс';}if($('referenceTitle'))$('referenceTitle').textContent=r.name||'Референс';if($('referenceDescription'))$('referenceDescription').textContent=r.description||'';dialog?.showModal();return;}if(loading||!canLeave())return;busy(true);try{const a=await request(exact.file);load(a,r.name||r.id);status(r.id==='chatik-launch-original'?'Оригинал · 600×480, 120 fps, 6 с. Не подходит для TGS. Редактируется копия.':'Оригинал открыт как редактируемая копия. Совместимость TGS проверяется при экспорте.');}catch(e){status('Не удалось открыть оригинал: '+e.message,true);}finally{busy(false);}});
 if(exact.preview){const img=el('img','library-thumb');img.src=exact.preview;img.alt='';img.loading='lazy';img.addEventListener('error',()=>img.remove());b.append(img);}
 const copy=el('span','reference-copy');copy.append(el('strong','',r.name||r.id),el('small','',exact.design?'Дизайн · изображение':r.id==='chatik-launch-original'?'Оригинал · не TGS':'Оригинал · проверка TGS при экспорте'));b.append(copy);if(r.description)b.title=r.description;list.append(b);}
 if(!list.children.length)list.append(el('p','muted','Нет оригиналов.'));
 }catch(e){list.replaceChildren(el('p','muted','Оригиналы недоступны.'));}}
$('referenceClose')?.addEventListener('click',()=>$('referenceDialog')?.close());
async function syncExternal(){
 if(polling||loading||document.hidden)return;polling=true;
 try{const id=project?.id, revision=project?.revision;const rows=await refreshProjects(true);if(!id||!rows||loading||project?.id!==id||project?.revision!==revision)return;const next=rows.find(p=>p.id===id);if(!next){if(noticedExternalRevision!=='deleted'){noticedExternalRevision='deleted';status('Проект удалён извне. Текущая анимация сохранена в редакторе; создайте копию.',true);}return;}if(next.revision===revision)return;
 const draft=dirty||(ui.jsonEditor&&ui.jsonEditor.value!==JSON.stringify(animation,null,2))||titleValue()!==name;
 const focus=document.activeElement, editing=focus&&['INPUT','TEXTAREA','SELECT'].includes(focus.tagName);
 if(draft||editing||playing){if(noticedExternalRevision!==next.revision){noticedExternalRevision=next.revision;status('Проект обновлён извне. Ваши изменения не перезаписаны; откройте актуальную версию из списка после сохранения копии.',true);}return;}
 busy(true);try{const r=await request('/api/projects/'+encodeURIComponent(id));if(project?.id===id&&!dirty){const oldFrame=frame,oldLayer=selected;load(r.animation,r.name,r);setFrame(oldFrame);selectLayer(Math.max(-1,Math.min(oldLayer,animation.layers.length-1)));status('Обновлено из внешнего редактора · версия '+r.revision);}}catch(e){status('Не удалось обновить проект: '+e.message,true);}finally{busy(false);}
 }finally{polling=false;}
}
if(ui.canvasEmpty)ui.canvasEmpty.hidden=false;controls();refreshProjects();library();references();setInterval(syncExternal,4000);

import {recipes,compose,reference as characterSource} from './recipes.mjs'
function installBuilder(){
 const q=id=>document.getElementById(id)
 const modal=q('composer'),buttons=q('motions'),hint=q('composeStatus'),scrub=q('motionFrame')
 let source,preview,design,preset='hello',timer,playingNow=false,resume=false
 const settings=()=>({preset,seconds:+q('motionSeconds').value,energy:+q('motionEnergy').value})
 function play(run){
  playingNow=run;q('motionPlay').textContent=run?'Пауза':'Играть'
  if(run)preview?.play();else preview?.pause()
 }
 function paint(){
  clearTimeout(timer)
  if(!modal.open||!source)return
  try{
   const options=settings(),next=compose(source,options)
   validate(next)
   const f=preview?preview.currentFrame/preview.totalFrames:0
   preview?.destroy()
   preview=window.lottie.loadAnimation({container:q('motionPlayer'),renderer:'svg',autoplay:false,loop:true,animationData:clone(next)})
   design=next
   scrub.max=next.op-1
   const frame=()=>{const n=Math.floor(preview.currentFrame);scrub.value=n;q('motionCount').textContent=(n+1)+' / '+next.op}
   preview.addEventListener('enterFrame',frame)
   preview.goToAndStop(Math.round(f*(next.op-1)),true);frame();play(playingNow&&!document.hidden)
   q('motionQuality').textContent='600 × 480   ·   60 fps   ·   '+Math.ceil(new Blob([JSON.stringify(next)]).size/1024)+' КБ   ·   JSON'
   q('composeUse').disabled=false
  }catch(e){hint.textContent=e.message;design=null;q('composeUse').disabled=true}
 }
 function choose(id){
  preset=id
  for(const item of buttons.children)item.setAttribute('aria-pressed',String(item.dataset.preset===id))
  q('motionHint').textContent=recipes.find(r=>r.id===id).description
  update();paint()
 }
 function update(){
  q('motionTime').textContent=settings().seconds.toLocaleString('ru')+' с'
  q('motionForce').textContent=settings().energy+' %'
  hint.textContent='Оригинал останется без изменений'
  clearTimeout(timer);timer=setTimeout(paint,140)
 }
 for(const r of recipes){const b=btn('motion-button',r.title,()=>choose(r.id));b.dataset.preset=r.id;buttons.append(b)}
 q('motionSeconds').oninput=q('motionEnergy').oninput=update
 q('composeOpen').onclick=async()=>{
  if(loading||modal.open)return
  if(playing)player?.pause()
  modal.showModal();q('composeUse').disabled=true
  try{
   source??=await request(characterSource)
   playingNow=!matchMedia('(prefers-reduced-motion: reduce)').matches
   choose(preset)
  }catch(e){hint.textContent=e.message}
 }
 q('composeClose').onclick=()=>modal.close()
 modal.addEventListener('close',()=>{clearTimeout(timer);preview?.destroy();preview=null;design=null;resume=false;if(playing)player?.play()})
 document.addEventListener('visibilitychange',()=>{
  if(!modal.open)return
  if(document.hidden){resume=playingNow;play(false)}else if(resume){play(true);resume=false}
 })
 q('motionPlay').onclick=()=>play(!playingNow)
 scrub.oninput=()=>{play(false);preview?.goToAndStop(+scrub.value,true)}
 q('composeUse').onclick=()=>{
  paint()
  if(!design||loading||!canLeave())return
  load(design,design.nm);modal.close()
  historyLink(null)
 }
 q('composeCopy').onclick=async()=>{
  const {preset,seconds,energy}=settings()
  const cmd='node cli.mjs compose --preset '+preset+' --seconds '+seconds+' --energy '+energy
  try{await navigator.clipboard.writeText(cmd);hint.textContent='Скопировано · запусти из папки Lottie Studio'}
  catch{hint.textContent=cmd;const r=document.createRange();r.selectNodeContents(hint);getSelection().removeAllRanges();getSelection().addRange(r)}
 }
 function historyLink(id){window.history.replaceState(null,'',location.pathname+(id?'#project='+id:''))}
 const link=/^#project=([a-z0-9][a-z0-9-]{0,79})$/.exec(location.hash)
 if(link&&!loading){
  busy(true)
  request('/api/projects/'+link[1]).then(r=>{if(!dirty&&!animation){load(r.animation,r.name,r);refreshProjects()}}).catch(e=>status(e.message,true)).finally(()=>busy(false))
 }else if(location.hash==='#chatik')q('composeOpen').click()
}
installBuilder()
const clipLink=/^#clip=([a-z0-9-]+)$/.exec(location.hash)
if(clipLink)request('/library/index.json').then(async index=>{
 const row=index.samples.find(x=>x.id===clipLink[1])
 if(!row)throw Error('Клип отсутствует в каталоге')
 const clip=await request('/library/'+row.id+'.json')
 if(!animation&&!dirty)load(clip,row.name+' · копия')
}).catch(e=>status(e.message,true))
const fromCenter=/^#cast=([a-z]+)\.(gesture|nod|surprise)$/.exec(location.hash)
if(fromCenter&&(['vera','chatik'].includes(fromCenter[1])||nativeCast.has(fromCenter[1]))){
 const [,id,action]=fromCenter;
 (nativeCast.has(id)?nativeAction(id,action):request('/library/office-'+id+'.json')).then(a=>{
   if(animation||dirty)return
   if(!nativeCast.has(id))perform(a.layers[0],id,{fps:a.fr,first:a.ip,last:a.op,action})
   else if(a.layers.length===1)a.layers[0].mn='neurooffice.'+id
   a.layers[0].studioAction=action
   load(a,a.nm+' · копия')
 }).catch(e=>status(e.message,true))
}
import {openCinema} from './cinema.mjs'
document.getElementById('openCinema').addEventListener('click',()=>{
 if(!animation){status('Сначала откройте проект или анимацию из библиотеки.',true);return}
 setFrame(frame)
 openCinema(animation,name,frame,download)
})
