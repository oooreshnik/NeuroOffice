"use strict";
const $=x=>document.getElementById(x), view=$("view"), tabs=[["home","⌂","Обзор"],["stories","▤","Сценарии"],["episodes","▶","Скетчи"],["bible","◇","Визуальная библия"],["cast","◉","Персонажи"],["motion","✦","Анимации"],["direction","▷","Режиссура"],["lottie","◈","Lottie"],["audio","♫","Звук и озвучка"],["qa","✓","Сборка и QA"],["youtube","▶","YouTube"],["context","≋","Контекст"]];
let data={},cur="home",query="",filter="all",ytCache=null;const root="/repo/",center="/center/";
function el(tag,cls,text){const e=document.createElement(tag);if(cls)e.className=cls;if(text!==undefined&&text!==null)e.textContent=String(text);return e}
function add(parent,...kids){kids.filter(Boolean).forEach(k=>parent.append(k));return parent}
function link(path,kind="repo",label="Источник"){const a=el("a","",label);a.href=(kind==="center"?center:root)+path.split("/").map(encodeURIComponent).join("/");a.target="_blank";a.rel="noopener";return a}
function button(text,fn){const b=el("button","button",text);b.type="button";b.addEventListener("click",fn);return b}
function badge(text,t=""){return el("span","badge "+t,text)}
function source(path,kind="repo"){return add(el("div","source"),link(path,kind,path))}
function image(path,kind="repo",cls="cover"){if(!path)return null;const img=el("img",cls);img.src=(kind==="center"?center:root)+path.split("/").map(encodeURIComponent).join("/");img.loading="lazy";img.alt="Визуальный материал";img.addEventListener("error",()=>{img.replaceWith(el("div","empty","Превью недоступно"))});return img}
function title(big,desc){add(view,el("div","eyebrow","НЕЙРООФИС / ЦЕНТР"),el("h1","",big),el("p","pageIntro",desc))}
function showDetail(name,...nodes){const d=$("detail");$("detail-content").replaceChildren(el("h2","",name),...nodes.filter(Boolean));d.showModal()}
function formatStatus(s){return {canon:"Канон",draft:"Черновик",proposed:"Предложено",approved:"Одобрено",ready:"Готовый клип",prototype:"Прототип",animated:"Риг существует",static:"Статичные слои",reference:"Референс",unknown:"Неизвестно"}[s]||String(s||"Не подтверждено")}
function type(s){return ["canon","ready","approved","animated","pass"].includes(s)?"good":["prototype","proposed","static","reference","unknown","warn"].includes(s)?"warn":s==="fail"?"bad":""}
function card(...nodes){return add(el("article","card"),...nodes)}
function grid(items){return add(el("div","grid"),...items)}
function empty(str){return el("div","empty",str)}
function metric(n,label,tab){const b=add(el("button","metric"),el("strong","",n),el("span","",label));b.onclick=()=>go(tab);return b}
function toolbar(opts,change){const box=el("div","toolbar"),input=el("input"),sel=el("select");input.placeholder="Поиск…";input.value=query;input.setAttribute("aria-label","Поиск");for(const [id,label] of opts){const opt=el("option","",label);opt.value=id;sel.append(opt)}sel.value=filter;sel.setAttribute("aria-label","Фильтр");input.oninput=()=>{query=input.value;change()};sel.onchange=()=>{filter=sel.value;change()};add(box,input,sel);view.append(box)}
function matching(x){return !query||JSON.stringify(x).toLowerCase().includes(query.toLowerCase())}
const allExt=(...groups)=>groups.flatMap(g=>data.extensions?.[g]||[]);
const manifest=(group)=>allExt(group).find(x=>Array.isArray(x.data?.characters));
function moveList(){return ["robots","humans"].flatMap(g=>{const m=manifest(g);return (m?.data?.characters||[]).map(c=>({...c,folder:m.path.replace(/\/[^/]+$/,"")}))})}
function countClip(status){return moveList().flatMap(c=>c.clips||[]).filter(c=>c.status===status).length}
function home(){const hero=el("div","hero");add(hero,add(el("div"),el("div","eyebrow","ЕДИНЫЙ ЦЕНТР / ОФЛАЙН"),el("h1","","Мультсериал становится системой."),el("p","","От сценария до готового кадра. Все материалы привязаны к текущему локальному checkout; данные не редактируются и не публикуются из интерфейса."),button("Открыть сценарную мастерскую →",()=>go("stories"))),image("branding/banner.jpg","repo",""));view.append(hero);add(view,add(el("div","counts"),metric(data.stories.length,"Сценариев в подборке","stories"),metric(data.episodes.filter(e=>e.format==="short_sketch").length,"Подтверждённых коротких скетчей","episodes"),metric(data.cast.length,"Персонажей в реестре","cast"),metric(countClip("ready"),"Готовых клипов в манифестах","motion")),el("h2","subhead","Производственный контур"),grid([["Сценарий","Подборки Writers Room, отбор для читки и разборы сцен.","stories"],["Визуальная библия","Канон, характеры, образы и референсы.","bible"],["Анимационная библиотека","Риги, проверенные клипы, прототипы и ограничения.","motion"],["Звук","Голосовой каст, каталог оригинальных аудио и права.","audio"],["Контекст","Сокращённые манифесты, стадии и пилотные проверки.","context"],["Сборка и QA","Доступные артефакты и отчёты без запуска рендера.","qa"]].map(([t,s,n])=>card(el("h3","",t),el("p","",s),button("Открыть →",()=>go(n))))));}

function episodes(){title("Архив выпусков","Подтверждённые в каноне короткие скетчи из episodes/ не входят в нумерацию основного сериала. У остальных выпусков формат может быть не указан. Публикация показывается как последний статус из editorial/REELS.md; это не текущая проверка площадок.");if(data.canon?.formats)add(view,formatCard());const place=el("div");toolbar([["all","Все архивные выпуски"],["master","Есть мастер"],["unknown","Статус публикации не подтверждён"]],draw);view.append(place);function draw(){const arr=data.episodes.filter(s=>matching(s)&&(filter==="all"||filter==="master"&&s.video||filter==="unknown"&&s.publication.startsWith("Нет")));place.replaceChildren(arr.length?grid(arr.map(e=>card(image(e.cover),add(el("div","meta"),badge(e.status,e.video?"good":"warn"),badge(e.format==="short_sketch"?"Короткий скетч":"Формат не указан"),badge(e.duration||"—")),el("h3","",e.title),el("p","",e.publication),button(e.format==="short_sketch"?"Открыть скетч":"Открыть выпуск",()=>{const nodes=[el("p","",e.publication),image(e.cover,"repo","docimg")];if(e.video){const v=el("video");v.src=root+e.video;v.controls=true;v.preload="metadata";nodes.push(v)}nodes.push(el("pre","",e.text),source(e.source));if(e.video)nodes.push(source(e.video));if(e.subtitles)nodes.push(source(e.subtitles));showDetail(e.title,...nodes)}),source(e.source)))):empty("Выпуски не найдены."))}draw();add(view,el("h2","subhead","Журнал публикаций (снимок из репозитория)"),el("pre","",data.publication_log))}
function canonCard(heading,description){return card(el("h3","",heading),el("p","",description),source("universe/CANON.md"),source("universe/canon.json"))}
function formatCard(){
 const main=data.canon.formats.main_episode, short=data.canon.formats.short_sketch;
 if(!main||!short)return canonCard("Форматы Нейроофиса","Ознакомьтесь с актуальными форматами в каноне.");
 const duration=(f,unit=1)=>Number.isFinite(f.duration_seconds?.min)&&Number.isFinite(f.duration_seconds?.max)?(f.duration_seconds.min/unit)+"–"+(f.duration_seconds.max/unit):"—";
 return card(el("h3","","Форматы Нейроофиса"),el("p","","Основная серия · "+main.aspect_ratio+" · "+duration(main,60)+" мин. · сюжетный выпуск, без обязательной петли."),el("p","","Короткий скетч · "+short.aspect_ratio+" · "+duration(short)+" сек. · отдельный выпуск, смысловая петля планируется без ослабления шутки."),el("p","","Номер короткого скетча не является номером основной серии."),source("universe/CANON.md"),source("universe/canon.json"));
}
function bible(){title("Визуальная библия","Только действующий канон, оригинальные образы и документированные альтернативы. Не подменяем утверждённые файлы.");const canonical=data.bible.find(d=>d.path==="universe/CANON.md");if(canonical)view.append(card(el("h3","",canonical.title),el("pre","",canonical.text),source(canonical.path),source("universe/canon.json")));add(view,grid(data.branding.map(p=>card(image(p),source(p)))),...data.bible.filter(d=>d!==canonical).map(d=>card(el("h3","",d.title),el("pre","",d.text),source(d.path))))}
const familyOrder=["planchik","fact","iskra","bukva","buffer","econom","tick","zen"];
function familyPortrait(c,large=false){
  const n=familyOrder.indexOf(c.id);
  if(n<0)return image(c.portrait,"repo",large?"docimg":"cover");
  const block=el("div","familyPortrait"+(large?" big":""));
  block.setAttribute("role","img");
  block.setAttribute("aria-label",c.name+" · семейство Чатика");
  block.style.backgroundPosition=((n%4)*100/3)+"% "+Math.floor(n/4)*100+"%";
  return block;
}
function participationLabel(c){return c.participation==="regular"?"Постоянный состав":c.participation==="guest"?"Гость / резерв":"Участие не указано"}
function cast(){
 const regular=data.cast.filter(c=>c.participation==="regular").length, guests=data.cast.filter(c=>c.participation==="guest").length;
 title("Персонажи","Постоянный состав и гостевые персонажи. Роль в сериале не равна технической готовности рига. Архивные образы семейства Чатика сохранены.");
 const count=(n,label,kind)=>{const b=add(el("button","metric"),el("strong","",n),el("span","",label));b.type="button";b.onclick=()=>{filter=kind;view.querySelector(".toolbar select").value=kind;draw()};return b};
 add(view,add(el("div","counts"),count(regular,"Постоянных персонажей","regular"),count(guests,"Гостей / резерв","guest"),count(data.cast.length,"Всего в реестре","all")));
 const place=el("div");
 toolbar([["all","Все "+data.cast.length],["regular","Постоянный состав ("+regular+")"],["guest","Гости / резерв ("+guests+")"],["humans","Люди"],["robots","ИИ-роботы"],["animated","Анимируемые"],["static","Статичные"],["reference","Референсы"]],draw);
 view.append(place);
 function draw(){
  const arr=data.cast.filter(c=>matching(c)&&(filter==="all"||[c.group,c.asset_state,c.participation].includes(filter)));
  const cards=arr.map(c=>{
   const i=familyOrder.indexOf(c.id);
   return card(familyPortrait(c),add(el("div","meta"),badge(participationLabel(c)),badge(formatStatus(c.status),type(c.status)),badge(formatStatus(c.asset_state),type(c.asset_state)),i>=0?badge("Образ "+(i+17)):null),el("h3","",c.name),el("div","eyebrow",c.role),el("p","",c.summary),
    button("Паспорт",()=>showDetail(c.name,familyPortrait(c,true),el("p","",c.role+" · "+participationLabel(c)+" · "+formatStatus(c.status)),el("pre","",i<0?c.text:c.summary+"\nСемейство Чатика · "+(i+17)+". Изображение в исходном паспорте относится к резерву."),el("p","","Голос: "+(c.voice||"нет подтверждения")),source(c.page))),source(c.page));
  });
  place.replaceChildren(el("div","statusline","Персонажей · "+arr.length),cards.length?grid(cards):empty("Персонажи не найдены."));
  const old=arr.filter(c=>familyOrder.includes(c.id));
  if(old.length){
    const fold=el("details","clipgroup castReserve");
    add(fold,el("summary","","Запасные образы · "+old.length),grid(old.map(c=>card(image(c.portrait),el("h3","",c.name),badge("Резерв")))));
    place.append(fold);
  }
 }
 draw();
}
function motion(){title("Библиотека анимаций","Заготовки движений из отдельных манифестов. Готовый клип, прототип карточки и предложенное движение не равнозначны. Только ready-клипы считаются готовыми; отсутствие файла отмечается.");const list=moveList();add(view,add(el("div","counts"),metric(countClip("ready"),"Готовые клипы","motion"),metric(countClip("prototype"),"Прототипы","motion"),metric(countClip("proposed"),"Предложенные","motion"),metric(list.length,"Персонажей учтено","motion")));if(!list.length){view.append(empty("Манифесты движения пока не найдены. Обновите после работы агентов."));return}const place=el("div");toolbar([["all","Все клипы"],["ready","Готовые"],["prototype","Прототипы"],["proposed","Предложенные"],...list.map(c=>[c.id,c.name])],draw);view.append(place);function draw(){const groups=list.map(c=>({...c,visible:(c.clips||[]).filter(x=>matching({name:c.name,...x})&&(filter==="all"||filter===c.id||filter===x.status))})).filter(c=>c.visible.length);place.replaceChildren(...groups.map(c=>{const group=el("details","clipgroup");group.open=filter!=="all"||["chatik","vera","pasha"].includes(c.id);const sum=el("summary","",c.name+" · "+c.visible.length+" клипов · "+(c.rig?.id||"риг не подтверждён"));const gallery=link(c.folder+"/preview.html","center","Интерактивное превью группы ↗");const cards=c.visible.map(x=>{const q=x.preview;let path=x.sprite?.file||(typeof q==="string"?q:q?.sprite||q?.path||q?.image);if(q?.startsWith?.("preview.html#chatik."))path="previews/"+x.id+".png";const spr=path&&/\.png$/i.test(path)?image(c.folder+"/"+path,"center","preview-strip"):null;return card(add(el("div","meta"),badge(formatStatus(x.status),type(x.status)),badge(String(x.frames||"—")+" кадров")),el("h3","",x.label||x.action||x.id),spr,el("p","",(x.startPosture||"—")+" → "+(x.endPosture||"—")),el("div","small",x.id),x.status!=="proposed"?button("Подробности",()=>{const a=el("a","","Открыть анимационное превью ↗");a.href=center+c.folder+"/"+(q?.includes?.(".html")?q:"preview.html");a.target="_blank";a.rel="noopener";showDetail(x.label||x.id,el("pre","",JSON.stringify(x,null,2)),spr?image(c.folder+"/"+path,"center","docimg"):null,a)}):null)});return add(group,sum,gallery,grid(cards))}));if(!groups.length)place.append(empty("Нет клипов по фильтру."))}draw()}
function audio(){title("Звук и озвучка","Оригинальные материалы локальной медиатеки. Прослушивание только по явному нажатию. Права и повторное использование — по манифесту; без скачивания сторонних треков.");const docs=allExt("audio","audio_engine","sound");const m=docs.find(x=>Array.isArray(x.data?.entries));if(m){const entries=m.data.entries,place=el("div");toolbar([["all","Все аудио"],...Array.from(new Set(entries.map(x=>x.type).filter(Boolean))).map(x=>[x,x])],draw);view.append(place);function draw(){const arr=entries.filter(x=>matching(x)&&(filter==="all"||filter===x.type));place.replaceChildren(grid(arr.map(x=>{const c=card(add(el("div","meta"),badge(x.type||"аудио"),badge(x.rights?.status||"Права неизвестны","warn")),el("h3","",x.id),el("p","",[x.character_id,x.voice,x.role,x.episode].filter(Boolean).join(" · ")),el("div","small",x.reuse?.reason||x.reuse?.status||"Повторное использование не подтверждено"));if(x.preview?.allowed===true){c.append(button("Прослушать",()=>{const player=el("audio");player.controls=true;player.preload="none";player.src="/audio/"+encodeURIComponent(x.id);c.append(player)}))};return c})));if(!arr.length)place.append(empty("Нет аудио по фильтру."))}draw();view.append(source(m.path,"center"))}else view.append(empty("Манифест звуков ещё не получен; доступен подтверждённый голосовой каст ниже."));add(view,el("h2","subhead","Голосовой каст"),grid(data.voices.map(x=>card(el("h3","",x.name),el("p","",x.voice||"Голос не указан")))))}
function docSection(d,kind="center"){return card(el("h3","",d.path.split("/").pop()),el("pre","",JSON.stringify(d.data,null,2)),source(d.path,kind))}
function qa(){title("Сборка и QA","Существующие проектные JSON, мастера, превью и результаты проверок. Интерфейс не запускает рендер и не присваивает статус готовности без отчёта.");const docs=allExt("pipeline","production","qa");if(docs.length){for(const d of docs){const val=d.data;if(Array.isArray(val.checks))view.append(card(el("h3","",val.episode_id||d.path),badge(val.status||"unknown",type(val.status)),el("p","",val.render_performed?"Проверен фактический лист из трёх кадров; новый полный ролик не рендерился.":"Новый рендер не выполнялся."),...((val.artifacts||[]).map(a=>a.kind==="actual-motion-studio-tiny-silent-sheet"?card(el("h3","","Проверенные кадры: 0, 60, 150"),image("integration-qa/"+a.path,"center","docimg"),source("integration-qa/"+a.path,"center")):card(el("h3","",a.kind),badge(a.status,type(a.status)),source(a.path)))),...val.checks.map(c=>add(el("div","row"),el("strong","",c.id||c.message),badge(c.status,type(c.status)),el("div","small",c.message))),source(d.path,"center")));else view.append(docSection(d))}}else view.append(empty("Новых отчётов QA пока нет."));add(view,el("h2","subhead","Артефакты Motion Studio"),add(el("div","list"),...data.artifacts.map(a=>add(el("div","row"),add(el("div"),el("strong","",a.name),el("div","small",a.group+" · "+Math.round(a.size/1024)+" КБ")),source(a.file)))));}
function context(){title("Контекст и оптимизация","Машиночитаемые каталоги и компактные выборки. Числа экономии не показываются до подтверждённого измерения.");if(data.canon&&Object.keys(data.canon).length)view.append(canonCard("Канон для агентов","Перед постановкой или сценарием сверяйте канон; JSON предназначен для машинного контекста."));const docs=allExt("context");if(!docs.length){view.append(empty("Context Engine ещё не передал отчёты."));return}for(const d of docs){if(Array.isArray(d.data.stages)){view.append(card(el("h3","","Каталог стадий"),...d.data.stages.map(s=>add(el("div","row"),el("strong","",s.title||s.name||s.id||s.key),el("div","small",s.description||s.summary||""))),source(d.path,"center")));const detail=el("details");add(detail,el("summary","","Полный JSON каталога"),el("pre","",JSON.stringify(d.data,null,2)));view.append(detail)}else view.append(docSection(d))}}

// Direction Lab: editorial guidance only. The sample is an original silent shot-map, not an episode or a rendered Lottie.
const DIRECTION_VO=[
 [12,81,"Сотрудник","Чатик, срочно: ничего не меняй."],
 [96,126,"Чатик","Понял."],
 [156,225,"Сотрудник","Тогда что ты делаешь?"],
 [240,360,"Чатик","Оптимизирую процесс ничего не менять."],
 [420,480,"Сотрудник","И?"],
 [510,630,"Чатик","Готово. Теперь ничего не меняется в два раза быстрее."]
];
const DIRECTION_PROFILES=[
 {id:"sitcom",letter:"A",name:"Ситкомный бит",subtitle:"Комедия через характер, ясную мизансцену и реакцию",promise:"Зритель сначала узнаёт намерение героя, затем получает реакцию и раскрытие.",
  cues:["Общий план задаёт географию и отношения. Крупный план — для смены мысли, а не для украшения.","Держи взгляд на слушателе перед ответом и после панчлайна. Реакция может быть смешнее реплики.","Играй намерение: ясная поза → ожидание → маленький жест на смысловом акценте → остановка.","Пауза только если зритель успевает понять шутку; сокращай пустой хвост реплики.","Один активный фокус в кадре. Остальные персонажи слушают, не качаются в унисон."],
  avoid:"Одинаковая крупность всех реплик, мгновенное переключение на каждого говорящего, одинаковые паузы и повторный idle.",
  shots:[
   [0,90,"ОБЩ","Поручение","both","Покажи сотрудников за столом. Сотрудник обращается к Чатику; на «ничего» жест останавливается.","00:02.2 / смысловой акцент"],
   [90,150,"СР","Ответ","robot","Лёгкое опережение взглядом, затем спокойный кивок. После «понял» не торопи следующий план.","96f / начало короткой реплики"],
   [150,240,"СР","Подозрение","human","Перевод взгляда на экран, пауза перед вопросом. Следующий план следует изменению внимания.","156f / вопрос"],
   [240,390,"КР","Оптимизация","robot","Чатик объясняет с невозмутимой гордостью; один жест на слове «оптимизирую», затем hold.","270f / акцент"],
   [390,510,"КР","Смущение","human","Удержать лицо слушателя. Небольшой сдвиг бровей; «И?» не требует ещё одного жеста.","420f / короткий вопрос"],
   [510,630,"СР","Панчлайн","robot","Спокойный ответ. Покажи, что для Чатика решение совершенно логично; не объясняй шутку действием.","600f / раскрытие"],
   [630,720,"ОБЩ","Реакция / петля","both","Вернись к исходной географии: человек снова смотрит на неизменный экран. Последний взгляд мотивирует первое поручение.","630f / реакция"]
  ]},
 {id:"impulse",letter:"B",name:"Абсурдный импульс",subtitle:"Комедия через нарастающую логику, контраст масштаба и визуальный гэг",promise:"Тот же диалог сопровождает всё более нелепую визуальную эскалацию без потери читаемости.",
  cues:["Чередуй ясную географию с конкретными визуальными причинами склеек: предмет, взгляд, откровение.","Дай быстрый визуальный ответ до или внутри реплики, если он добавляет новую мысль.","Контраст: короткий резкий акцент → пауза → ещё более крупное раскрытие. Не ускоряй всё подряд.","Локальные реакции должны опережать или запаздывать относительно главного движения; сохраняй лицо читаемым.","Абсурд подчиняется одному правилу мира: каждое усложнение — следствие предыдущего."],
  avoid:"Бесцельный зум, вспышки вместо гэгов, случайные скачки крупности, движение всех слоёв в одинаковом ритме.",
  shots:[
   [0,48,"КР","Красный статус","screen","Визуальный хук: на экране красная карточка «НЕ ТРОГАТЬ». Реплика начинается поверх предмета.","12f / начало VO"],
   [48,90,"СР","Запрет","human","Быстро покажи источник запрета. Лаконичный жест ладонью в момент «ничего».","66f / жест-стоп"],
   [90,135,"КР","Понял","robot","Короткий уверенный кивок и остановка. Не размывай саму реплику.","96f / ответ"],
   [135,180,"ДЕТ","Лишнее действие","screen","Чатик ставит счётчик «ничего»: заметный визуальный новый факт, а не дополнительная реплика.","138f / предмет"],
   [180,240,"КР","Вопрос","human","Взгляд резко цепляет счётчик; слышим остаток вопроса поверх реакции.","180f / смена фокуса"],
   [240,315,"СР","Оптимизация","robot","Чатик торжественно запускает процесс; движение начинается от руки, не от всей композиции.","252f / anticipation"],
   [315,390,"ДЕТ","Эскалация","screen","Индикатор внезапно обрастает вторым индикатором. Смысл тот же: измеряем бездействие.","330f / visual reveal"],
   [390,450,"КР","Пауза","human","Реакция на нелепый экран, затем «И?». Пауза удерживает ожидание.","420f / вопрос"],
   [450,510,"ОБЩ","Результат близок","both","География снова ясна. Один резкий сигнал от устройства подводит к панчлайну.","495f / подготовка"],
   [510,570,"СР","Готово","robot","Чатик невозмутимо показывает результат. Сохрани артикуляцию и ясность.","510f / начало VO"],
   [570,630,"ДЕТ","Раскрытие","screen","На экране «ничего ×2» — визуальный ответ дополняет слова, а не повторяет всю фразу.","600f / reveal"],
   [630,720,"КР","Перезапуск","screen","Счётчик возвращается к красному статусу: есть мотив для нового запрета. Петля читается как повтор ситуации.","630f / hold"]
  ]}
];
const DIRECTION_GATES=[
 ["G0 · Сценарий","Фиксировать канон персонажей, допущения и проверяемые утверждения. Отличать факты от придуманных гэгов."],
 ["G1 · Аниматик","Собрать черновой VO, раскадровку, склейки и паузы во времени. Смешно ли без финальной графики? Если нет — переработать драматургию."],
 ["G2 · Блокинг","Ключевые позы, силуэты, eyeline; ясный фокус каждого кадра. Проверить реакцию слушателя и причинность каждого движения."],
 ["G3 · Lottie + звук","Hold, easing, anticipation, overlap, settle; липсинк по речи. Проверить фактический рендерер и итоговый MP4, не только кадры."],
 ["G4 · Петля и выпуск","Два полных просмотра со звуком и без, audio-only, двойной прогон петли. Убедиться, что нет щелчка, скачка, пропущенного или лишнего кадра. Не публиковать автоматически."]
];
const DIRECTION_SOURCES=[
 ["Disney Animation · Story","Сториборд: эмоция, тайминг, постановка и кадрирование.","https://www.disneyanimation.com/process/story/"],
 ["Disney Animation · Layout","Раскадровка сначала монтируется, затем уточняется постановка и камера.","https://www.disneyanimation.com/process/layout/"],
 ["Disney Animation · Animation","Тайминг, anticipation, staging, overlap и вторичное движение как средства характерного исполнения.","https://www.disneyanimation.com/process/animation/"],
 ["David Silverman · интервью 1996","Режиссёр «Симпсонов» описывает сториборд и проверку действия, склеек и шуток относительно диалога.","https://simpsonsarchive.com/other/interviews/silverman96.html"],
 ["Adult Swim · Directing Rick and Morty","Режиссёр Эрика Хейз о работе с аниматиками. Это источник о процессе, не рецепт темпа на серию.","https://www.adultswim.com/videos/rick-and-morty/directing-rick-and-morty"],
 ["Nathan Litz · Bardel Entertainment","Интервью режиссёра «Рика и Морти» о производственных этапах и проверке аниматиков.","https://bardel.ca/spotlight-emmy-winning-rick-and-morty-director-nathan-litz/"],
 ["Adobe · Keyframe interpolation","Равномерная линейная интерполяция может выглядеть механической; Hold и Bézier имеют разные задачи.","https://helpx.adobe.com/after-effects/desktop/animate-in-after-effects/animation-keyframes/keyframe-interpolation.html"],
 ["Lottie Creator · Easing","Ключевые кадры и управляемое ускорение / торможение.","https://docs.lottiefiles.com/en/creator/07_animation/easing"],
 ["Lottie Specification · Composition","Частота кадров, границы ip/op, маркеры и длительность композиции.","https://lottie.github.io/lottie-spec/dev/specs/composition/"],
 ["Airbnb · lottie-web Features","Поддержка эффектов и возможностей зависит от конкретного рендерера.","https://github.com/airbnb/lottie-web/wiki/Features"]
];
function directionList(items){const list=el("ul","dir-rules");for(const item of items)list.append(el("li","",item));return list}
function directionPrompt(profile){return "РЕЖИССЁРСКИЙ ПРОФИЛЬ: "+profile.name+"\n"+profile.subtitle+"\nЦель: "+profile.promise+"\n\nПринципы:\n"+profile.cues.map((x,i)=>(i+1)+". "+x).join("\n")+"\nИзбегать: "+profile.avoid+"\n\nРабочий порядок:\n"+DIRECTION_GATES.map(x=>x[0]+": "+x[1]).join("\n")+"\n\nСделай beat sheet → scratch VO → storyboard → аниматик → shot list с кадрами и мотивами склеек → Lottie → MP4. Сохрани sidecar direction.json отдельно от Lottie. Для полного теста №1 запиши отдельно срежиссированный VO каждого профиля с тем же диалогом и каноническими голосами; не экономь на нужных для актёрского качества дублях. Один VO допустим для визуального контроля A/B. Тайминг выбирай по фактической реплике; любые числа — эвристики, не обязательная норма сериала. Используй оригинальные сцены и звук, соблюдай канон Нейроофиса. Не заменяй режиссуру эффектами. Не публикуй без отдельного подтверждения."}
function directionCopy(text,status){const fallback=()=>{const area=el("textarea","dir-copy-text");area.value=text;area.readOnly=true;area.setAttribute("aria-label","Текст для копирования");showDetail("Скопировать инструкцию",el("p","","Выделенный текст можно скопировать вручную."),area);area.focus();area.select();status.textContent="Доступно ручное копирование."};if(!navigator.clipboard){fallback();return}navigator.clipboard.writeText(text).then(()=>{status.textContent="Скопировано в буфер обмена."}).catch(fallback)}
function directionStage(type){const box=el("div","dir-stage");box.setAttribute("aria-hidden","true");const stage=el("div","dir-stage-floor");const human=add(el("div","dir-figure dir-human"),el("span","dir-face","●"),el("span","dir-figure-label","СОТРУДНИК"));const robot=add(el("div","dir-figure dir-robot"),el("span","dir-face","◉"),el("span","dir-figure-label","ЧАТИК"));const screen=add(el("div","dir-screen"),el("span","","●"),el("strong","","НЕ ТРОГАТЬ"),el("span","","СТАТУС"));stage.append(human,robot,screen);box.append(stage);return box}
let dirStop=null;
function direction(){
 if(dirStop){dirStop();dirStop=null}
 title("NeuroOffice Direction Lab","Библиотека режиссёрских профилей. Сначала поведение персонажей, ритм и ясность шутки — затем качество изображения. Основано на опубликованных принципах, но это собственный рабочий стандарт Нейроофиса, а не копирование сериалов.");
 const shell=el("section","dir-lab");
 view.append(shell);
 const top=add(el("div","dir-intro"),add(el("div"),el("div","eyebrow","РЕЖИССЁРСКИЕ ПРОФИЛИ / v1"),el("h2","","Одна история. Две режиссуры."),el("p","","Выбери профиль по природе сцены. Ситкомный бит удерживает человеческую реакцию, абсурдный импульс раскрывает нелепую причинность.")),add(el("div","dir-stats"),add(el("div"),el("strong","","2"),el("span","","профиля")),add(el("div"),el("strong","","24с"),el("span","","один VO")),add(el("div"),el("strong","","5"),el("span","","этапов QA"))));
 shell.append(top);
 const pc=el("div","dir-profiles");
 for(const p of DIRECTION_PROFILES){const status=el("span","small dir-copy-status");status.setAttribute("role","status");const c=add(el("article","dir-profile dir-"+p.id),add(el("div","dir-profile-head"),badge("ПРОФИЛЬ "+p.letter,p.id==="sitcom"?"good":"warn"),el("span","small",p.shots.length+" планов / пример")),el("h2","",p.name),el("p","dir-subtitle",p.subtitle),el("p","dir-promise",p.promise),directionList(p.cues),el("div","dir-avoid","Избегать: "+p.avoid),button("Копировать инструкцию агенту",()=>directionCopy(directionPrompt(p),status)),status);pc.append(c)}
 shell.append(pc);
 const testLink=el("a","button","Тест 01 · сравнить профили");testLink.href="/tests/test-01/index.html";testLink.target="_blank";testLink.rel="noopener noreferrer";shell.append(testLink);
 shell.append(el("h2","subhead","A/B · Одинаковая реплика, разное зрительское переживание"));
 shell.append(el("p","small","Оригинальная учебная сцена «Срочно: ничего не меняй». 24 секунды · 30 к/с · 720 кадров. Текст VO и границы реплик идентичны; меняются крупности, реакция, визуальный акцент и склейка. Это визуальный контроль A/B с условно одинаковой разметкой VO: монтажная схема без звука, не готовая серия и не Lottie-рендер. Полноценный тест №1 требует двух отдельно срежиссированных голосовых исполнений с тем же текстом и каноническими голосами; тайминг строится по каждому дублю."));
 const compare=el("section","dir-compare"),control=el("div","dir-control"),counter=el("output","dir-time"),caption=el("div","dir-vo");
 const range=el("input","dir-range");range.type="range";range.min="0";range.max="719";range.step="1";range.value="0";range.setAttribute("aria-label","Общий кадр A/B");
 let frame=0,raf=0,playStart=0,startedAt=0,playing=false;
 const play=button("▶ Воспроизвести",()=>{playing?stop():start()});
 const prev=button("− кадр",()=>{stop();seek(frame-1)}),next=button("+ кадр",()=>{stop();seek(frame+1)}),rst=button("В начало",()=>{stop();seek(0)});
 add(control,play,prev,next,rst,counter);add(compare,control,range,caption);
 const panels=el("div","dir-panels"),states=[];
 for(const p of DIRECTION_PROFILES){const panel=el("article","dir-panel dir-"+p.id),stage=directionStage(),shotH=el("h3","",""),shotD=el("p","",""),shotM=el("p","small",""),track=el("div","dir-track");track.setAttribute("aria-label","Монтажные планы: "+p.name);const blocks=p.shots.map((s,i)=>{const b=button(String(i+1),()=>{stop();seek(s[0])});b.className="dir-segment";b.style.flexGrow=String(s[1]-s[0]);b.title=s[2]+" · "+s[3]+" ("+(s[0]/30).toFixed(1)+"–"+(s[1]/30).toFixed(1)+" c)";b.setAttribute("aria-label",b.title);track.append(b);return b});const key=el("div","dir-track-key","0с                                  12с                                  24с");add(panel,add(el("div","dir-profile-head"),badge(p.letter,p.id==="sitcom"?"good":"warn"),el("strong","",p.name)),stage,track,key,shotH,shotD,shotM);panels.append(panel);states.push({p,stage,shotH,shotD,shotM,blocks})}
 compare.append(panels);
 const script=el("details","dir-transcript");add(script,el("summary","","Общий VO и границы реплик"),...DIRECTION_VO.map(v=>add(el("div","dir-voice-row"),el("span","small",(v[0]/30).toFixed(1)+"–"+(v[1]/30).toFixed(1)+" с"),el("strong","",v[2]),el("span","",v[3]))));compare.append(script);
 function seek(value){frame=Math.max(0,Math.min(719,Math.round(Number(value)||0)));range.value=String(frame);counter.textContent=(frame/30).toFixed(2)+" с  ·  кадр "+frame+" / 719";const voice=DIRECTION_VO.find(v=>frame>=v[0]&&frame<v[1]);caption.replaceChildren(el("span","eyebrow","ОБЩИЙ VO"),el("strong","",voice?voice[2]+": "+voice[3]:"Пауза / без реплики"));for(const s of states){const i=s.p.shots.findIndex(x=>frame>=x[0]&&frame<x[1]),shot=s.p.shots[i]||s.p.shots[0];s.stage.dataset.focus=shot[4];s.stage.querySelector(".dir-screen strong").textContent=shot[3]==="Раскрытие"?(frame>=600?"НИЧЕГО ×2":"СЧЁТЧИК +1"):shot[3]==="Эскалация"?(frame>=330?"СЧЁТЧИК +1":"0 · СЧЁТЧИК"):shot[3]==="Лишнее действие"?"0 · СЧЁТЧИК":"НЕ ТРОГАТЬ";s.stage.dataset.size=shot[2];s.shotH.textContent=String(i+1).padStart(2,"0")+" / "+shot[2]+" · "+shot[3];s.shotD.textContent=shot[5];s.shotM.textContent=(shot[0]/30).toFixed(1)+"–"+(shot[1]/30).toFixed(1)+" с · "+shot[6];s.blocks.forEach((b,j)=>{if(j===i){b.classList.add("current");b.setAttribute("aria-pressed","true")}else{b.classList.remove("current");b.setAttribute("aria-pressed","false")}})}}
 function stop(){playing=false;if(raf)cancelAnimationFrame(raf);raf=0;play.textContent="▶ Воспроизвести"}
 function start(){if(!compare.isConnected)return;playing=true;startedAt=performance.now();playStart=frame;play.textContent="Ⅱ Пауза";const tick=now=>{if(!playing||!compare.isConnected){stop();return}seek((playStart+Math.floor((now-startedAt)*30/1000))%720);raf=requestAnimationFrame(tick)};raf=requestAnimationFrame(tick)}
 range.addEventListener("input",()=>{stop();seek(range.value)});dirStop=stop;seek(0);shell.append(compare);
 const timeline=el("details","dir-detail");add(timeline,el("summary","","Покадровый план обоих профилей"),el("p","small","Профили используют те же границы речи; номер кадра — исходная монтажная точка. Конкретный гэг и реакция требуют просмотра аниматика."));
 for(const p of DIRECTION_PROFILES){timeline.append(el("h3","",p.letter+" · "+p.name));for(const s of p.shots){const row=add(el("div","dir-shot-row"),el("strong","small",s[0]+"–"+(s[1]-1)+"f"),add(el("div"),el("strong","",s[2]+" · "+s[3]),el("p","",s[5]),el("span","small",s[6])));timeline.append(row)}}shell.append(timeline);
 shell.append(el("h2","subhead","Режиссёрский конвейер"));
 const gates=el("div","dir-gates");DIRECTION_GATES.forEach((g,i)=>gates.append(add(el("article","dir-gate"),el("span","dir-gate-no",String(i).padStart(2,"0")),add(el("div"),el("strong","",g[0]),el("p","",g[1])))));shell.append(gates);
 const qa=el("div","dir-qa"),steps=["Аниматик смешной и читаемый в реальном времени до чистовика.","Без звука понятны цель, реакция и смена эмоции; слышен темп на одном VO.","Склейки мотивированы действием, взглядом, новой информацией или реакцией; не каждые N секунд.","Ключевая поза читается в силуэте; взгляд/голова/тело не движутся синхронно по умолчанию.","Ударные слова и губы попадают в фактическую речь; музыка и SFX не перекрывают реплики.","Lottie проверен в нужном рендерере; MP4 просмотрен полностью, включая 2× петлю; видимых дубликатов, скачков и щелчков нет."];
 const done=el("span","small","0/"+steps.length+" проверок · не сохранено");done.setAttribute("role","status");qa.append(add(el("div","dir-profile-head"),el("h3","","Локальный чек-лист просмотра"),done));for(const text of steps){const input=el("input");input.type="checkbox";input.addEventListener("change",()=>{done.textContent=qa.querySelectorAll("input:checked").length+"/"+steps.length+" проверок · не сохранено"});qa.append(add(el("label","dir-check"),input,el("span","",text)))}shell.append(qa);
 shell.append(add(el("div","dir-note"),badge("ЭВРИСТИКИ","warn"),el("strong","","Стартовые ориентиры при 30 к/с"),el("p","","Реакция 6–12f (0,2–0,4с), заметная пауза 12–24f (0,4–0,8с), небольшое смещение вторичного движения 1–3f, переход к акцентной позе 4–10f. Меняй под VO, характер и читаемость. Не считать нормами «Симпсонов», «Футурамы» или «Рика и Морти». Выбирай по результату просмотра."),el("p","small","Для Lottie: при ip=0, op=720, fr=30 последний видимый кадр =719. Смысловая петля может быть мотивированной склейкой; не добавляй копию первого кадра в конец. Проверяй SVG/Canvas-совместимость эффектов.")));
 const template={id:"new_profile",name:"Новый режиссёрский профиль",subtitle:"Какой тип сцены и эмоции",promise:"Что переживает зритель",cues:["Принцип постановки","Принцип склейки","Принцип актёрской игры"],avoid:"Типичные ошибки",fps:30,beats:[{id:"B01",start:0,end:90,reason:"Новый смысл"}],shots:[{id:"S01",start:0,end:48,size:"CU",purpose:"Хук",focus:"Взгляд",cut:"reaction",acting:[{frame:6,role:"anticipation"}]}],loop:{type:"semantic_match"},qa:{animatic:"pending",visual:"pending",sound:"pending",loop:"pending"}};
 const templateBox=el("details","dir-detail"),copyStatus=el("span","small dir-copy-status");copyStatus.setAttribute("role","status");add(templateBox,el("summary","","Расширяемость · шаблон нового профиля"),el("p","","Это редакционный sidecar, не формат Lottie и не системная настройка. Новый профиль можно подготовить по этим полям, испытать на оригинальной сцене, затем включить в библиотеку после просмотра."),button("Копировать шаблон JSON",()=>directionCopy(JSON.stringify(template,null,2),copyStatus)),copyStatus,el("pre","",JSON.stringify(template,null,2)));shell.append(templateBox);
 shell.append(el("h2","subhead","Источники и границы выводов"));
 const sources=el("div","dir-sources");DIRECTION_SOURCES.forEach(([label,desc,url])=>{const a=el("a","",label);a.href=url;a.target="_blank";a.rel="noopener noreferrer";sources.append(add(el("article","dir-source"),a,el("p","small",desc)))});shell.append(sources,el("p","small","«Ситкомный бит» и «Абсурдный импульс» — рабочие названия оригинальных профилей Нейроофиса. Не утверждаем, что студии применяют эти тайминги; ссылки обосновывают общие принципы. Для эффективности профилей нужны отдельные реальные аниматики и зрительские тесты."));
}

const pages={home,stories,episodes,bible,cast,motion,direction,lottie:lottiePage,audio,qa,context,youtube};
function render(){releaseLottie();view.replaceChildren();$("crumb").textContent=tabs.find(t=>t[0]===cur)?.[2]||"";$("nav").querySelectorAll("button").forEach(b=>{b.classList.toggle("active",b.dataset.page===cur);b.setAttribute("aria-current",b.dataset.page===cur?"page":"false")});pages[cur]();if(cur==="home")ytHome();}
function closeStoryRouteDialog(){const d=$("detail");if(!d.classList.contains("story-dialog"))return;d.onclose=null;if(d.open)d.close();d.classList.remove("story-dialog");d.removeAttribute("aria-label")}
function go(name){closeStoryRouteDialog();cur=name;query="";filter="all";location.hash=name;render();window.scrollTo(0,0)}
async function load(){ytCache=null;const b=$("refresh");b.disabled=true;b.textContent="Обновление…";try{const r=await fetch("/api/index",{cache:"no-store"});if(!r.ok)throw Error(r.status);data=await r.json();$("source").textContent="Локальный checkout NeuroOffice · revision "+data.source_revision+" · индекс обновлён "+new Date().toLocaleTimeString("ru-RU")+" · без изменений источников";render()}catch(e){view.replaceChildren(empty("Не удалось прочитать каталог: "+e.message))}finally{b.disabled=false;b.textContent="↻ Обновить данные"}}
for(const [id,i,t] of tabs){const b=add(el("button"),el("span","ico",i),el("span","",t));b.dataset.page=id;b.onclick=()=>go(id);$("nav").append(b)}
$("refresh").onclick=load;$("close").onclick=()=>$("detail").close();window.addEventListener("hashchange",()=>{const route=location.hash.slice(1),h=route.split("/")[0],storyRoute=h==="stories"&&(route.includes("/")||$("detail").classList.contains("story-dialog"));if(pages[h]&&data.stories&&(cur!==h||storyRoute)){const nested=route.split("/")[1],validNested=h==="stories"&&(nested==="research"&&data.research||data.stories.some(s=>s.collection==="shorts-66"&&s.number.slice(1)===nested));if(cur!==h||!validNested)closeStoryRouteDialog();cur=h;query="";filter="all";render()}});if(pages[location.hash.slice(1).split("/")[0]])cur=location.hash.slice(1).split("/")[0];load();

// YouTube tab: stored snapshots only. No collection trigger, no provider keys.
const ytNum=n=>typeof n==="number"?n.toLocaleString("ru-RU"):"—";
const ytTime=s=>s?new Date(s).toLocaleString("ru-RU",{timeZone:"Europe/Moscow",day:"2-digit",month:"2-digit",hour:"2-digit",minute:"2-digit"})+" МСК":"—";
function ytGraph(rows,field,caption){
 const box=el("div","yt-chart"), points=rows.map(x=>x[field]), values=points.filter(x=>typeof x==="number");
 add(box,el("h3","",caption));
 if(values.length<2){box.append(empty("Недостаточно сопоставимых измерений"));return box}
 const ns="http://www.w3.org/2000/svg", svg=document.createElementNS(ns,"svg");
 svg.setAttribute("viewBox","0 0 720 220");svg.setAttribute("role","img");svg.setAttribute("aria-label",caption);
 let min=Math.min(...values,0),max=Math.max(...values,0);if(max===min)max=min+1;
 const x=i=>54+i/(points.length-1)*650,y=v=>12+(max-v)/(max-min)*170;
 const node=(t,a)=>{let n=document.createElementNS(ns,t);Object.entries(a).forEach(([k,v])=>n.setAttribute(k,v));svg.append(n);return n};
 for(let i=0;i<5;i++){const v=min+(max-min)*i/4;node("line",{x1:54,x2:704,y1:y(v),y2:y(v),stroke:"#31414b","stroke-width":1});node("text",{x:48,y:y(v)+5,"text-anchor":"end",fill:"#9bb2ba","font-size":11}).textContent=ytNum(Math.round(v))}
 if(field==="delta_views"){const cy=y(0),bw=Math.max(1,Math.min(28,650/points.length*.72));points.forEach((v,i)=>{if(typeof v==="number"){const r=node("rect",{x:x(i)-bw/2,y:Math.min(cy,y(v)),width:bw,height:Math.max(1,Math.abs(cy-y(v))),fill:v<0?"#ff917d":"#68e8c8"});const t=document.createElementNS(ns,"title");t.textContent=ytTime(rows[i].at)+": "+ytNum(v);r.append(t)}})}
 else {let path="",active=false;points.forEach((v,i)=>{if(typeof v==="number"){path+=(active?" L":" M")+x(i)+" "+y(v);active=true}else active=false});node("path",{d:path,fill:"none",stroke:"#68e8c8","stroke-width":2.6});}
 node("text",{x:54,y:206,fill:"#9bb2ba","font-size":11}).textContent=ytTime(rows[0].at);node("text",{x:704,y:206,"text-anchor":"end",fill:"#9bb2ba","font-size":11}).textContent=ytTime(rows.at(-1).at);
 box.append(svg);return box
}
let ytGeneration=0,ytDays=7;
async function youtube(){
 const epoch=++ytGeneration;
 title("YouTube / Аналитика","Нейроофис · @neuro_office. Используются существующие сборы Media Control Center. Обновление только перечитывает локальные снимки, не запускает Google API.");
 const shell=el("div","yt-shell"),wait=empty("Читаем локальные снимки…");view.append(shell);shell.append(wait);
 try{
 const d=await ytData();if(epoch!==ytGeneration||cur!=="youtube")return;
 shell.replaceChildren();
 const status=d.status==="ok"?"Актуальный снимок":d.status==="stale"?"Устаревшие данные (>2 ч)":"Нет данных";
 add(shell,add(el("div","yt-controls"),badge(status,d.status==="ok"?"good":"warn"),button("↻ Перечитать данные",ytReload),el("span","small","Последний сбор: "+ytTime(d.latest?.at))));
 if(!d.latest){shell.append(empty(d.reason||"Нет измерений."));return}
 const latest=d.latest,nums=el("div","counts");
 for(const [field,label] of [["views","Просмотры видео"],["likes","Лайки"],["comments","Комментарии"],["followers","Подписчики канала"]]){
  const m=add(el("div","metric"),el("strong","",ytNum(latest[field])),el("span","",label));nums.append(m);
 }
 add(shell,nums,el("p","small","Просмотры, лайки и комментарии — сумма публикаций, измеренных в конкретном сборе. Покрытие "+latest.covered+"/"+latest.expected+"; подписчики — показатель канала, не сумма. Данные YouTube могут быть округлены. «—» означает отсутствие измерения."));
 const f=el("div","yt-controls"),chart=el("div");for(let n of [7,14,30]){const b=button(n+" дней",()=>{ytDays=n;draw()});b.dataset.days=n;f.append(b)}
 add(shell,f,chart);
 function draw(){f.querySelectorAll("button").forEach(b=>b.classList.toggle("active",Number(b.dataset.days)===ytDays));const start=new Date(latest.at).getTime()-ytDays*864e5,rows=d.runs.filter(x=>new Date(x.at).getTime()>=start&&new Date(x.at).getTime()<=new Date(latest.at).getTime());chart.replaceChildren(el("p","small","Фактическое окно: "+ytTime(rows[0]?.at)+" — "+ytTime(rows.at(-1)?.at)+" · "+rows.length+" сборов"),ytGraph(rows,"views","Накопительные просмотры"),ytGraph(rows,"delta_views","Изменение просмотров между сопоставимыми сборами"),el("p","small","Оранжевые столбцы — отрицательные корректировки YouTube. Разрыв — нет сопоставимой суммы или изменился состав публикаций."))}
 draw();
 shell.append(el("h2","subhead","Библиотека видео · "+d.videos.length));
 const videos=d.videos.map(v=>{const c=card();if(v.thumbnail){const im=el("img","cover yt-thumb");im.src=v.thumbnail;im.alt="Обложка "+v.title;im.loading="lazy";im.referrerPolicy="no-referrer";im.onerror=()=>im.replaceWith(empty("Обложка недоступна"));c.append(im)}else c.append(empty("Обложка не сохранена"));const a=el("a","","Открыть на YouTube ↗");a.href=v.url;a.target="_blank";a.rel="noopener noreferrer";add(c,el("h3","",v.title),el("p","small","Опубликовано "+ytTime(v.published_at)),add(el("div","meta"),badge("Просмотры "+ytNum(v.measurement?.views)),badge("Лайки "+ytNum(v.measurement?.likes)),badge("Комментарии "+ytNum(v.measurement?.comments))),el("p","small","Снимок: "+ytTime(v.measurement?.at)),a);return c});shell.append(grid(videos));
 const logs=el("details");logs.open=true;add(logs,el("summary","","Сборы · "+d.runs.length),...d.runs.slice(-30).reverse().map(z=>add(el("div","row yt-run"),el("strong","",ytTime(z.at)),badge(z.status,z.status==="ok"?"good":"warn"),el("span","",z.covered+"/"+z.expected+" видео · "+ytNum(z.views)+" просмотров"),el("span",z.delta_views<0?"yt-neg":"",z.delta_views===null?"—":(z.delta_views>0?"+":"")+ytNum(z.delta_views)))));shell.append(logs)
 }catch(e){if(epoch===ytGeneration&&cur==="youtube")shell.replaceChildren(empty("Локальные снимки недоступны. Повторите чтение кнопкой обновления."),button("Повторить",ytReload))}
}

let ytHomeGeneration=0;
function ytData(){if(!ytCache)ytCache=fetch("/api/youtube",{cache:"no-store"}).then(r=>{if(!r.ok)throw Error("YouTube data unavailable");return r.json()});return ytCache}
function ytReload(){ytCache=null;render()}
async function ytHome(){
 const epoch=++ytHomeGeneration;
 const box=el("section","yt-home"), heading=add(el("div","yt-home-head"),add(el("div"),el("div","eyebrow","СТАТИСТИКА КАНАЛА"),el("h2","","YouTube · Нейроофис")),button("Вся аналитика →",()=>go("youtube")));
 const content=el("div","yt-home-content");add(box,heading,content);content.append(empty("Читаем последний сохранённый сбор…"));const before=view.querySelector("h2.subhead");if(before)view.insertBefore(box,before);else view.append(box);
 try{const d=await ytData();if(epoch!==ytHomeGeneration||cur!=="home"||!box.isConnected)return;
  if(!d.latest){content.replaceChildren(empty(d.reason||"Снимков пока нет."),button("Перечитать данные",ytReload));return}
  const last=d.latest,meta=add(el("div","yt-home-meta"),badge(d.status==="stale"?"Устаревший снимок":"Последний снимок",d.status==="ok"?"good":"warn"),el("span","small",ytTime(last.at)+" · "+last.covered+"/"+last.expected+" видео"));
  const metrics=el("div","counts");for(const [f,label] of [["views","Просмотры"],["likes","Лайки"],["comments","Комментарии"],["followers","Подписчики"]])metrics.append(add(el("div","metric"),el("strong","",ytNum(last[f])),el("span","",label)));
  const trend=d.runs.filter(x=>x.views!==null).slice(-24),mini=el("div","yt-home-trend");
  if(trend.length>=2){
   const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),a=trend.map(x=>x.views),lo=Math.min(...a),hi=Math.max(...a),range=Math.max(1,hi-lo);
   svg.setAttribute("viewBox","0 0 300 52");svg.setAttribute("role","img");svg.setAttribute("aria-label","Накопительные просмотры по последним сопоставимым сборам");
   const line=document.createElementNS(ns,"polyline");line.setAttribute("points",a.map((v,i)=>(4+i*292/(a.length-1))+","+(48-44*(v-lo)/range)).join(" "));line.setAttribute("fill","none");line.setAttribute("stroke","#68e8c8");line.setAttribute("stroke-width","2");svg.append(line);
   add(mini,add(el("div"),el("strong","","Последние "+trend.length+" сборов"),el("div","small","Накопительные просмотры · "+ytTime(trend[0].at)+" — "+ytTime(trend.at(-1).at))),svg);
  }else mini.append(el("p","small","Недостаточно измерений для графика."));
  content.replaceChildren(meta,metrics,mini,el("p","small","Источник: сохранённые снимки MCC. Обновление не запускает новый сбор Google API."));
 }catch(e){if(epoch===ytHomeGeneration&&cur==="home"&&box.isConnected)content.replaceChildren(empty("Локальные данные YouTube сейчас недоступны."),button("Перечитать данные",ytReload))}
}
