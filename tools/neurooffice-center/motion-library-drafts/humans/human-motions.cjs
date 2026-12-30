'use strict'
const path=require('node:path'),FPS=30,IDs=['vera','pasha','liza','grisha','misha','albina','artem','kira','semyon','nina'],TRIO=new Set(['vera','pasha'])
const personas={vera:[.9,.8,'directive','Решительное указание'],pasha:[.55,.45,'pizza-lift','Поднять пиццу'],liza:[1,.85,'clipboard-cheer','Похвала с блокнотом'],grisha:[.36,.55,'lan-check','Проверка кабеля'],misha:[1,1,'note-panic','Суета со стикерами'],albina:[.32,.4,'receipt-check','Проверка расчёта'],artem:[.64,.8,'tablet-review','Оценка макета'],kira:[.83,.68,'phone-pitch','Уверенная реплика'],semyon:[.5,.6,'bug-found','Нашёл баг'],nina:[.4,.45,'mug-pause','Пауза с кружкой']}
const specs={idle:[120,true,'Ожидание'],greeting:[48,false,'Приветствие'],think:[72,true,'Размышление'],talk:[60,true,'Речь (не липсинк)'],nod:[36,false,'Кивок'],react:[42,false,'Реакция'],work:[90,true,'Рабочая поза'],celebrate:[54,false,'Радость'],enter:[36,false,'Вход карточкой'],exit:[36,false,'Выход карточкой'],transition:[24,false,'Возврат к нейтрали'],signature:[54,false,'Характерный жест']}
const proposed={wave:'Мах рукой: нужны плечо, локоть, кисть',walk:'Ходьба: нет ног, таза и опоры',sit:'Посадка: полноценные таз и ноги',turn:'Разворот: нужен отдельный ракурс'}
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},pulse=(t,c,w)=>1-smooth(Math.abs(t-c)/w),sin=x=>Math.sin(Math.PI*2*x)
const neutral={blink:0,look:0,talk:0,tilt:0,gesture:0,lift:0,bob:0,brow:0,cardX:0,cardY:0,cardRot:0,sx:1,sy:1}
function parse(key){const [id,act,...rest]=String(key).split('.');if(!IDs.includes(id)||rest.length)throw Error('Unknown clip '+key);const action=act===personas[id][2]?'signature':act;if(!specs[action])throw Error('Clip not implemented '+key);return {id,action,spec:specs[action]}}
function sample(key,frame,options={}){
 const {id,action,spec}=parse(key),[e,q]=personas[id];if(!Number.isFinite(frame))throw Error('Finite frame required')
 const [n,loop]=spec,f=loop?((Math.floor(frame)%n)+n)%n:clamp(Math.floor(frame),0,n-1),t=f/(loop?n:n-1),v=Math.sin(Math.PI*t)**2,o={...neutral}
 switch(action){
 case 'idle':o.bob=.24*sin(t);o.cardY=1.1*sin(t);o.blink=pulse(t,.47,.035);o.look=.14*sin(t);break
 case 'greeting':o.bob=.3*v;o.tilt=.35*q*v;o.gesture=e*v*(.65+.35*sin(t*3));o.lift=.65*e*v;o.brow=.35*v;o.talk=.4*pulse(t,.4,.25);o.cardRot=2*q*v;break
 case 'think':o.look=-.72*v;o.tilt=-.8*q*v;o.brow=.38*v;o.blink=pulse(t,.72,.035);o.cardRot=-1.3*q*v;break
 case 'talk':o.talk=options.speech===undefined?(Math.abs(sin(t*4))*.65+.12)*(1-Math.pow(Math.abs(Math.cos(Math.PI*t)),18)):clamp(Number(options.speech)||0);o.gesture=.44*e*sin(t*2);o.tilt=.21*q*sin(t);o.blink=pulse(t,.65,.045);o.bob=.2*sin(t*2);break
 case 'nod':o.tilt=q*v*sin(t*1.6);o.cardRot=2*q*v*sin(t*1.6);o.cardY=2.7*v*sin(t*1.6);o.brow=.25*v;break
 case 'react':o.tilt=-q*pulse(t,.38,.35);o.brow=.9*pulse(t,.35,.30);o.look=.65*v;o.talk=.78*pulse(t,.36,.25);o.cardY=-7*e*pulse(t,.33,.31);o.sx=1+.07*v;o.sy=1-.04*v;break
 case 'work':o.look=-.45*v;o.tilt=.5*q*sin(t);o.lift=.36*e*v;o.gesture=.3*e*sin(t*2);o.blink=pulse(t,.66,.035);o.cardRot=1.2*q*sin(t);break
 case 'celebrate':o.cardY=-9*e*(pulse(t,.27,.25)+.6*pulse(t,.62,.22));o.cardRot=2.3*q*v*sin(t*2);o.gesture=.7*e*v;o.lift=.75*e*v;o.talk=.72*v;o.brow=.5*v;o.sx=1+.045*v;o.sy=1-.035*v;break
 case 'enter':o.cardX=-.65*(1-smooth(t));o.cardY=-2*e*v;o.cardRot=-4*q*(1-smooth(t));o.bob=.25*v*sin(t*3);break
 case 'exit':o.cardX=.65*smooth(t);o.cardRot=3*q*smooth(t);o.cardY=-1.8*v;o.bob=.25*v*sin(t*3);break
 case 'transition':{const a=options.fromPose||{};for(const k of Object.keys(neutral))if(Number.isFinite(a[k]))o[k]=neutral[k]+(a[k]-neutral[k])*(1-smooth(t));break}
 case 'signature':o.tilt=q*v*(['grisha','albina','nina'].includes(id)?-.7:.7);o.brow=.6*e*v;o.talk=.55*e*v*Math.abs(sin(t*2));o.lift=e*v;o.gesture=e*v*(id==='vera'?1:.45);o.cardRot=2*q*v;o.cardY=-3*e*v;o.blink=pulse(t,.75,.05);break
 }
 for(const k of ['blink','talk','lift'])o[k]=clamp(o[k]);for(const k of ['look','tilt','gesture','bob','brow'])o[k]=clamp(o[k],-1,1)
 o.cardX=clamp(o.cardX,-1,1);o.cardY=clamp(o.cardY,-12,12);o.cardRot=clamp(o.cardRot,-8,8);o.sx=clamp(o.sx,.85,1.15);o.sy=clamp(o.sy,.85,1.15);return o
}
const FACE=new Set(['puff','head','curls','ear','brows','eyes','cheeks','mouth','hair','nose','stubble','headphones','bun','glasses','earring-back','bob-back','bob'])
const cache=new WeakMap()
function bounds(cast,id,part,createCanvas){let m=cache.get(cast);if(!m)cache.set(cast,m=new Map());const k=id+':'+part;if(m.has(k))return m.get(k);const c=createCanvas(230,230),g=c.getContext('2d');cast.draw(g,id,{only:[part]});const a=g.getImageData(0,0,230,230).data;let x0=230,y0=230,x1=0,y1=0;for(let y=0;y<230;y++)for(let x=0;x<230;x++)if(a[(y*230+x)*4+3]>35){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y)}const b=x0>x1?null:{x:(x0+x1)/2,y:(y0+y1)/2,y1};m.set(k,b);return b}
function draw(ctx,key,frame,opts={}){
 const {id}=parse(key),root=opts.root||process.env.NEUROOFFICE_ROOT,cast=opts.cast||(root&&require(path.resolve(root,'studio/src/cast/index.cjs'))),o=sample(key,frame,opts)
 if(opts.pose){for(const k of Object.keys(neutral)){if(!Number.isFinite(opts.pose[k]))throw Error('Absolute pose channel missing: '+k);o[k]=opts.pose[k]}
 for(const k of ['blink','talk','lift'])o[k]=clamp(o[k]);for(const k of ['look','tilt','gesture','bob','brow'])o[k]=clamp(o[k],-1,1)
 o.cardX=clamp(o.cardX,-1,1);o.cardY=clamp(o.cardY,-12,12);o.cardRot=clamp(o.cardRot,-8,8);o.sx=clamp(o.sx,.85,1.15);o.sy=clamp(o.sy,.85,1.15)}
 if(!cast)throw Error('Pass {root: NeuroOffice checkout} or {cast: native cast,createCanvas}.')
 const {x=0,y=0,size=230,flip=false}=opts;if(!Number.isFinite(size)||size<=0)throw Error('Positive finite size required')
 ctx.save();try{ctx.translate(x+size/2+o.cardX*size,y+size/2+o.cardY*size/230);ctx.rotate(o.cardRot*Math.PI/180);ctx.scale((flip?-1:1)*o.sx,o.sy);ctx.translate(-size/2,-size/2)
 if(TRIO.has(id))return cast.draw(ctx,id,{size,blink:o.blink,look:o.look,talk:o.talk,tilt:o.tilt,gesture:o.gesture,lift:o.lift,bob:o.bob,brow:o.brow})
 const createCanvas=opts.createCanvas||require(path.resolve(root,'studio/node_modules/@napi-rs/canvas')).createCanvas
 ctx.scale(size/230,size/230);const p=bounds(cast,id,'head',createCanvas)||{x:115,y1:145}
 for(const name of cast.parts(id)){ctx.save();try{if(FACE.has(name)){ctx.translate(p.x,p.y1);ctx.rotate(o.tilt*2.7*Math.PI/180);ctx.translate(-p.x,-p.y1);if(name==='eyes'||name==='mouth'){const b=bounds(cast,id,name,createCanvas);if(b){ctx.translate(b.x,b.y);ctx.scale(1,name==='eyes'?1-.88*o.blink:1+.16*o.talk);ctx.translate(-b.x,-b.y)}}}cast.draw(ctx,id,{size:230,only:[name]})}finally{ctx.restore()}}
 }finally{ctx.restore()}
}
module.exports={FPS,IDs,TRIO,personas,specs,proposed,sample,draw}
