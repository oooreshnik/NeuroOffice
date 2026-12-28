const $=id=>document.getElementById(id),v=$('film'),put=(id,val)=>$(id).textContent=val
let data,p,index=0,dirty=false,historyStack=[],busy=false,current='',request=0,watching=false
const time=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+(s%60).toFixed(2).padStart(5,'0')
const length=()=>p.cuts.reduce((a,c)=>a+c.length,0)
const pos=i=>p.cuts.slice(0,i).reduce((a,c)=>a+c.length,0)/30
function status(msg){put('status',msg)}
async function api(url,obj){
 const r=await fetch(url,obj?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)}:{})
 const result=await r.json();if(!r.ok)throw Error(result.error||r.status);return result
}
function error(e){status(e.message);console.error(e)}
window.addEventListener('unhandledrejection',e=>error(e.reason))
function elem(tag,txt){let node=document.createElement(tag);if(txt!=null)node.textContent=txt;return node}
function snapshot(){historyStack.push([structuredClone(p),index]);if(historyStack.length>40)historyStack.shift()}
function mark(){dirty=true;status('Есть правки');$('undo').disabled=false;put('meta','Соберите черновик для просмотра правок')}
function apply(fn){if(busy)return;snapshot();fn();mark();paint()}
function state(b){
 busy=b;for(let el of document.querySelectorAll('button:not(.transport button),select,.inspector input'))el.disabled=b
 if(!b){$('undo').disabled=!historyStack.length;$('left').disabled=index===0;$('right').disabled=index===p.cuts.length-1;$('remove').disabled=p.cuts.length===1}
 $('progress').hidden=!b
}
function timeline(){
 const strip=$('strip'),total=length()
 put('total',time(total/30)+' · '+p.cuts.length+' пл.')
 $('tracks').style.minWidth=Math.max(680,p.cuts.length*83)+'px'
 strip.replaceChildren()
 p.cuts.forEach((cut,i)=>{
 const b=elem('button');b.style.flex=cut.length+' 1 0%';b.classList.toggle('active',i===index)
 b.append(elem('small',String(i+1).padStart(2,'0')+'  '+(cut.length/30).toFixed(1)+'с'),document.createTextNode(cut.name));b.title=cut.name
 b.onclick=()=>{index=i;v.pause();go(pos(i));paint()};strip.append(b)})
 let ticks=$('ticks');ticks.replaceChildren()
 for(let n=0;n<total/30;n+=Math.max(1,Math.ceil(total/600))){let el=elem('span',n+'с');el.style.left=n*3000/total+'%';ticks.append(el)}
 ticks.onclick=e=>go((e.clientX-ticks.getBoundingClientRect().left)/ticks.clientWidth*total/30)
 update()
}
function slider(group,key,label,min,max,step,suffix,source){
 let r=elem('label'),input=elem('input'),out=elem('output')
 r.className='param';r.append(elem('span',label),input,out);input.type='range'
 Object.assign(input,{min,max,step,value:source[key]});input.setAttribute('aria-label',label)
 let fmt=()=>out.textContent=(key==='length'?(+input.value/30).toFixed(2):input.value)+suffix
 fmt()
 let editing=false
 input.oninput=()=>{if(!editing)snapshot();editing=true;source[key]=+input.value;fmt();mark();if(key==='length')timeline()}
 input.onchange=()=>{editing=false};$(group).append(r)
}
function paint(){
 const cut=p.cuts[index];$('name').value=p.title;$('shot').value=cut.name;put('title',p.title)
 $('fields').replaceChildren();$('audio').replaceChildren()
 slider('fields','length','Длина',3,Math.max(180,cut.to-cut.from,cut.length),1,' с',cut)
 slider('fields','scale','Масштаб',.85,2,.01,'×',cut)
 slider('fields','dx','Камера X',-150,150,1,'',cut)
 slider('fields','dy','Камера Y',-200,200,1,'',cut)
 slider('fields','fade','Из темноты',0,20,1,' к.',cut)
 slider('audio','audio',p.scene==='crown'?'Музыка':'Фонограмма',-60,6,1,' дБ',p)
 if(p.scene==='crown'||p.events?.length)slider('audio','fx','Эффекты',-60,6,1,' дБ',p)
 timeline();state(busy)
}
function update(){
 const s=v.currentTime||0;put('tc',time(s));$('seek').value=s;$('cursor').style.left=Math.min(100,s*3000/length())+'%'
}
function go(s){if(v.readyState)v.currentTime=Math.max(0,Math.min(v.duration-1/30,s))}
async function waveform(path){
 let id=++request;$('wave').replaceChildren()
 if(!path)return
 try{
 const raw=await (await fetch(path)).arrayBuffer()
 const ctx=new OfflineAudioContext(1,1,16000),buf=await ctx.decodeAudioData(raw)
 if(id!==request)return
 const c=elem('canvas');c.width=1800;c.height=64
 let g=c.getContext('2d'),samples=buf.getChannelData(0),n=samples.length/c.width
 g.fillStyle='#57c6a9'
 for(let i=0;i<c.width;i+=3){let peak=0;for(let j=Math.floor(i*n);j<Math.min((i+3)*n,samples.length);j++)peak=Math.max(peak,Math.abs(samples[j]));let h=1+31*Math.sqrt(peak);g.fillRect(i,32-h,2,h*2)}
 $('wave').append(c);$('wave').onclick=e=>go(e.offsetX/c.clientWidth*v.duration)
 }catch(e){put('wave','Аудиограмма недоступна')}
}
async function load(id='crown',prefer=null){
 data=await api('/api');const row=data.items.find(d=>d.project.id===id)||data.items[0]
 p=structuredClone(row.project);index=0;dirty=false;historyStack=[];$('list').replaceChildren()
 for(const {project:q,files} of data.items){
 let b=elem('button'),label=elem('span',q.title);label.append(elem('small',q.info));b.classList.toggle('active',q.id===p.id)
 if(files.final||files['-preview']){let img=elem('img');img.src='/out/'+q.id+(files.final?'':'-preview')+'.jpg?v='+(files.final||files['-preview']).ts;b.append(img)}
 b.append(label);b.onclick=async()=>{if(dirty)await save();await load(q.id)};$('list').append(b)
 }
 const fs=row.files,k=prefer&&fs[prefer]?prefer:fs.final?.current?'final':fs['-preview']?.current?'-preview':fs.final?'final':'-preview'
 const path=fs[k]?'/out/'+p.id+(k==='final'?'':'-preview')+'.mp4?v='+fs[k].ts:''
 v.pause();v.removeAttribute('src');if(path)v.src=path;v.load();$('missing').hidden=!!path
 put('meta',path?((k==='final'?'Мастер':'Черновик')+'  ·  30 fps'+(fs[k].current?'':'  ·  предыдущая версия')):'Без рендера')
 $('links').replaceChildren()
 if(fs.final){for(let [n,e] of [['Скачать MP4','.mp4'],['Отчёт','.html']]){let a=elem('a',n);a.href='/out/'+p.id+e;if(e==='.html')a.target='_blank';else a.download=p.id+e;$('links').append(a)}}
 status('Локальный проект');paint();waveform(path)
 if(data.state.busy)watch()
}
async function save(){await api('/save',p);dirty=false;status('Сохранено')}
async function watch(){
 if(watching)return;watching=true;state(true)
 try{for(;;){let s=await api('/status')
 if(!s.busy){state(false);if(s.error)throw Error(s.error);await load(s.id,s.task==='proxy'?'-preview':'final');status('Видео готово');break}
 $('progress').value=s.progress;status((s.progress>=95?'Проверка ':'Рендер ')+s.progress+'%')
 await new Promise(resolve=>setTimeout(resolve,750))
 }}finally{watching=false;state(false)}
}
async function render(mode){v.pause();await api('/render',{...p,mode});dirty=false;await watch()}
$('clone').onclick=async()=>{if(dirty)await save();let q=await api('/copy',p);await load(q.id)}
$('save').onclick=save;$('export').onclick=()=>render($('size').value);$('preview').onclick=()=>render('proxy')
$('name').onchange=e=>apply(()=>p.title=e.target.value.trim()||p.title)
$('shot').onchange=e=>apply(()=>p.cuts[index].name=e.target.value.trim()||p.cuts[index].name)
$('undo').onclick=()=>{if(historyStack.length){[p,index]=historyStack.pop();mark();paint()}}
for(let [key,d] of [['left',-1],['right',1]])$(key).onclick=()=>apply(()=>{let c=p.cuts.splice(index,1)[0];index+=d;p.cuts.splice(index,0,c)})
$('repeat').onclick=()=>apply(()=>{p.cuts.splice(index+1,0,structuredClone(p.cuts[index]));index++})
$('remove').onclick=()=>apply(()=>{p.cuts.splice(index,1);index=Math.min(index,p.cuts.length-1)})
v.onloadedmetadata=()=>{$('seek').max=v.duration;update()}
v.ontimeupdate=()=>{if(p){update();if(!v.paused&&!dirty&&!busy){let i=p.cuts.findIndex((_,j)=>pos(j+1)>v.currentTime);if(i>=0&&i!==index){index=i;paint()}}}};v.onplay=()=>put('play','Ⅱ');v.onpause=()=>put('play','▶')
v.onclick=$('play').onclick=()=>{if(v.src)v.paused?v.play():v.pause()}
$('seek').oninput=e=>go(+e.target.value)
$('mute').onclick=()=>{v.muted=!v.muted;put('mute',v.muted?'Тихо':'Звук')}
$('expand').onclick=()=>v.requestFullscreen()
for(let [key,d] of [['back',-1],['next',1]])$(key).onclick=()=>{v.pause();go(v.currentTime+d/30)}
window.onkeydown=e=>{if(['INPUT','SELECT'].includes(e.target.tagName))return;let k={Space:'play',ArrowLeft:'back',ArrowRight:'next'}[e.code];if(k){e.preventDefault();$(k).click()}}
window.onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=''}}
load()
