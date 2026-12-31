import fs from 'node:fs';
import {finish} from './finish.mjs';
import path from 'node:path';
import os from 'node:os';
import {createRequire} from 'node:module';
import {pathToFileURL,fileURLToPath} from 'node:url';
import crypto from 'node:crypto';
const [repoArg,outArg,studioArg] = process.argv.slice(2);
if(!repoArg||!outArg) throw Error('Usage: node build-portable.mjs <NeuroOffice-checkout> <new-empty-output-dir> [lottie-studio-root]');
const root=path.resolve(repoArg),OUT=path.resolve(outArg);
fs.mkdirSync(OUT,{recursive:true});
const canonicalRoot=path.join(root,'studio','src','cast');
const require=createRequire(import.meta.url);
function compile(id){
 const actor=require(path.join(canonicalRoot,id+'.cjs'));
 const ink='#1c1022',groups=[];let current;
 const part=name=>{current={name,items:[]};groups.push(current)};
 const emit=(tag,attr,fill,stroke,width,angle)=>current.items.push({tag,attr,fill,stroke,width,angle});
 const p=(d,c,o=ink,w=2.65)=>emit('path',{d},c,o,w);
 const f=(d,c)=>p(d,c,null),l=(d,w=2,c=ink)=>p(d,null,c,w);
 const e=(cx,cy,rx,ry,c,o=ink,w=2.5,a=0)=>emit('ellipse',{cx,cy,rx,ry},c,o,w,a);
 const dot=(x,y,r,c=ink)=>e(x,y,r,r,c,null);
 const box=(x,y,width,height,rx,c,o=ink,w=2.4,a=0)=>emit('rect',{x,y,width,height,rx},c,o,w,a);
 const heart=(x,y,s)=>{const a=(dx,dy)=>[x+dx*s,y+dy*s].join(' ');f('M'+a(0,8)+'C'+a(-4,6)+' '+a(-14,-4)+' '+a(-7,-8)+'Q'+a(-3,-10)+' '+a(0,-6)+'C'+a(8,-16)+' '+a(17,-4)+' '+a(0,8),'#f34750')};
 actor({part,p,f,l,e,dot,box,heart,ink,white:'#fffaf3',yellow:'#ffcf08'});return groups;
}
const {vector,keys,fixed,transform,paths}=await import(new URL('./vector.mjs',import.meta.url));
const studio=studioArg?path.resolve(studioArg):path.join(root,'tools','lottie-studio');
const {validateAnimation}=await import(pathToFileURL(path.join(studio,'lib','exports.mjs')).href);
const N=180,FPS=60,W=724,H=724;
const cfg={
 kira:{
  title:'Кира',role:'Менеджер по продажам',action:'Презентация свободной рукой',
  head:['hair','earring-back','head','brows','eyes','nose','mouth'],headPivot:[121,114],
  move:['left-arm','left-hand'],movePivot:[97,137],
  eyeCenters:[[111,77],[143.5,68]],mouthPivot:[134,102],
  tracks:{
   gesture:{
    limbR:[[0,0],[12,-3],[26,14],[42,10],[57,13],[83,10],[101,12],[122,0],[179,0]],
    headR:[[0,0],[18,-1],[35,-3],[66,-1],[98,-2],[124,0],[179,0]],
    brow:[[0,0,0],[26,0,-1.7],[95,0,-.8],[124,0,0],[179,0,0]],
    gaze:[[0,0,0],[12,0,0],[25,-1.6,-.3],[90,-1.2,-.3],[120,0,0],[179,0,0]],
    blink:[[0,100],[126,100],[130,7],[135,100],[179,100]]
   },
   nod:{
    headR:[[0,0],[10,-3],[22,7],[32,5],[42,-2],[51,0],[179,0]],
    headP:[[0,0,0],[18,0,1.3],[27,0,1.7],[51,0,0],[179,0,0]],
    blink:[[0,100],[18,100],[22,8],[28,100],[179,100]],
    brow:[[0,0,0],[11,0,-1],[42,0,-.3],[55,0,0],[179,0,0]]
   },
   surprise:{
    headR:[[0,0],[11,-1],[22,-7],[38,-4],[58,-3],[91,-1],[112,0],[179,0]],
    headP:[[0,0,0],[18,-1,-1.5],[30,-2,-2.5],[66,-1,-1],[110,0,0],[179,0,0]],
    eye:[[0,100],[12,100],[22,120],[38,113],[62,111],[101,100],[179,100]],
    brow:[[0,0,0],[13,0,0],[22,0,-3.5],[45,0,-2.2],[82,0,-1],[112,0,0],[179,0,0]],
    mouth:[[0,100,100],[14,100,100],[26,83,115],[47,87,108],[86,100,100],[179,100,100]],
    limbR:[[0,0],[19,-2],[68,-2],[110,0],[179,0]]
   }
  }
 },
 liza:{
  title:'Лиза',role:'HR / культура команды',action:'Задорный жест поддержки команды',
  head:['puff','head','curls','ear','brows','eyes','cheeks','mouth'],headPivot:[135,145],
  move:['fist'],movePivot:[187,224],
  eyeCenters:[[130.4,104.6],[162,96.2]],mouthPivot:[152,129],
  tracks:{
   gesture:{
    limbR:[[0,0],[11,-4],[24,12],[35,4],[46,-6],[57,10],[76,6],[91,2],[114,0],[179,0]],
    limbS:[[0,100,100],[12,100,97],[24,100,113],[34,100,103],[47,100,96],[57,100,110],[75,100,104],[112,100,100],[179,100,100]],
    headR:[[0,0],[21,-4],[35,1],[50,-2],[66,3],[84,1],[108,0],[179,0]],
    brow:[[0,0,0],[24,0,-2.6],[65,0,-1.8],[110,0,0],[179,0,0]],
    mouth:[[0,100,100],[25,111,113],[64,108,105],[112,100,100],[179,100,100]],
    blink:[[0,100],[92,100],[96,8],[101,100],[179,100]]
   },
   nod:{
    headR:[[0,0],[12,-2],[25,6],[36,-2],[49,8],[60,5],[71,-1],[85,0],[179,0]],
    headP:[[0,0,0],[25,0,2],[36,0,0],[49,0,2.4],[60,0,1.6],[85,0,0],[179,0,0]],
    limbR:[[0,0],[26,2],[43,0],[53,3],[76,0],[179,0]],
    blink:[[0,100],[42,100],[47,8],[52,100],[179,100]],
    mouth:[[0,100,100],[25,108,104],[49,110,108],[84,100,100],[179,100,100]]
   },
   surprise:{
    headR:[[0,0],[7,1],[20,-5],[35,2],[53,-2],[80,1],[110,0],[179,0]],
    headP:[[0,0,0],[20,0,-2],[35,0,1],[70,0,-1],[110,0,0],[179,0,0]],
    eye:[[0,100],[8,100],[20,121],[42,115],[73,108],[105,100],[179,100]],
    brow:[[0,0,0],[18,0,-3.3],[40,0,-2.5],[75,0,-1.8],[110,0,0],[179,0,0]],
    mouth:[[0,100,100],[20,105,130],[42,118,111],[70,110,106],[110,100,100],[179,100,100]],
    limbR:[[0,0],[18,-4],[36,8],[68,6],[110,0],[179,0]],
    limbS:[[0,100,100],[18,100,97],[36,100,108],[66,100,103],[110,100,100],[179,100,100]]
   }
  }
 },
 misha:{
  title:'Миша',role:'Стажёр',action:'Поднять стопку заметок и поправить её',
  head:['head','brows','hair','eyes','nose','mouth'],headPivot:[115,130],
  move:['notes','sleeves','hands'],movePivot:[125,230],
  eyeCenters:[[104.3,85],[137.4,77.4]],mouthPivot:[125,112],
  tracks:{
   gesture:{
    limbP:[[0,0,0],[16,0,2],[34,0,-9],[47,1,-7],[64,-1,-8],[82,0,-4],[103,0,1],[120,0,0],[179,0,0]],
    limbR:[[0,0],[18,-1],[34,2.5],[46,-2],[60,1.4],[72,-.8],[99,.5],[120,0],[179,0]],
    limbS:[[0,100,100],[16,100,97],[34,100,105],[68,100,102],[120,100,100],[179,100,100]],
    headR:[[0,0],[26,2],[42,-3],[59,3],[83,1],[115,0],[179,0]],
    gaze:[[0,0,0],[17,0,0],[30,1.4,1.6],[71,1.0,1.2],[110,0,0],[179,0,0]],
    mouth:[[0,100,100],[35,110,102],[64,103,103],[115,100,100],[179,100,100]]
   },
   nod:{
    headR:[[0,0],[9,-1.5],[19,6],[29,-2],[39,7.5],[48,4],[60,0],[179,0]],
    headP:[[0,0,0],[19,0,1.5],[29,0,0],[39,0,2.3],[48,0,1.5],[60,0,0],[179,0,0]],
    limbP:[[0,0,0],[25,0,-2],[39,0,0],[49,0,-2],[65,0,0],[179,0,0]],
    blink:[[0,100],[22,100],[25,8],[31,100],[179,100]]
   },
   surprise:{
    headR:[[0,0],[22,0],[33,2],[46,-8],[67,-4],[85,-2],[119,0],[179,0]],
    headP:[[0,0,0],[31,0,1],[46,-2,-2],[67,-1,-1],[119,0,0],[179,0,0]],
    eye:[[0,100],[31,100],[45,133],[68,122],[90,110],[118,100],[179,100]],
    brow:[[0,0,0],[31,0,0],[45,0,-4.5],[68,0,-3],[96,0,-1],[119,0,0],[179,0,0]],
    mouth:[[0,100,100],[31,100,100],[46,83,127],[72,91,114],[94,100,103],[119,100,100],[179,100,100]],
    limbP:[[0,0,0],[31,0,0],[45,0,-5],[57,1,1],[67,-1,-2],[84,0,0],[179,0,0]],
    limbR:[[0,0],[32,0],[46,-3],[55,2],[70,-1],[86,0],[179,0]]
   }
  }
 }
};
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const group=(nm,shapes,k={})=>({ty:'gr',nm,it:[...shapes,{ty:'tr',...transform(k),sk:fixed(0),sa:fixed(0)}]});
const pivot=(p,k={})=>({a:p,p,...k});
const key=(t,mapper=undefined)=>t?keys(mapper?t.map(mapper):t):undefined;
const scalar=(t)=>key(t);
function offset(t,p=[0,0]){return key(t,([f,x,y])=>[f,x+p[0],y+p[1]])}
function clean(o){return Object.fromEntries(Object.entries(o).filter(([,v])=>v!==undefined))}
function primitive(q,morphTarget){
 const {attr:a,angle:r,tag,fill:c,stroke:k,width:w}=q;
 const norm=v=>typeof v==='string'&&v.length===9?v.slice(0,7):v;
 const alpha=v=>typeof v==='string'&&v.length===9?Number.parseInt(v.slice(7),16)*100/255:100;
 const sh=vector(({p,e,box,turn})=>{
   const fn=()=>tag==='path'?p(a.d,norm(c),norm(k),w):tag==='ellipse'?e(a.cx,a.cy,a.rx,a.ry,norm(c),norm(k),w):box(a.x,a.y,a.width,a.height,a.rx,norm(c),norm(k),w);
   if(r)turn(a.cx??a.x+a.width/2,a.cy??a.y+a.height/2,r,fn);else fn()
 }).shapes;
 function walk(v){if(!v||typeof v!=='object')return;if(v.ty==='fl')v.o=fixed(alpha(c));if(v.ty==='st')v.o=fixed(alpha(k));if(v.it)v.it.forEach(walk)}
 sh.forEach(walk);
 if(typeof morphTarget==='string'){
   const src=[];function collect(v){if(v?.ty==='sh')src.push(v);for(const x of (v?.it||[]))collect(x)};sh.forEach(collect);
   const target=paths(morphTarget);if(src.length!==target.length)throw Error('Morph path count mismatch');
   const sequence=[[0,0],[13,0],[32,1],[92,1],[125,0],[179,0]];
   for(let i=0;i<src.length;i++){
     const a=src[i].ks.k,b=target[i].ks.k;
     if(a.c!==b.c||a.v.length!==b.v.length)throw Error('Morph vertex topology mismatch '+i);
     src[i].ks={a:1,k:sequence.map(([f,v],i)=>(i===sequence.length-1?{t:f,s:[v?b:a]}:{t:f,s:[v?b:a],e:[sequence[i+1][1]?b:a],i:{x:[.65],y:[1]},o:{x:[.35],y:[0]}}))};
   }
 }
 return sh
}
function eyes(items,id,t,c){
 const pair=(i)=>{
   const center=c.eyeCenters[i];
   const pTrack=offset(t.gaze);
   return group('eye-'+(i+1),[
     group('pupil-'+(i+1),primitive(items[i+2]),clean({p:pTrack})),
     ...primitive(items[i])
   ],pivot(center,clean({s:key(t.eye||t.blink,([f,y])=>[f,100,y])})));
 };
 // Source emit order: sclera L,R then pupils L,R; left/right do not intersect in neutral.
 return group('eyes',[...items.slice(4).flatMap(primitive).reverse(),pair(1),pair(0)]);
}
function part(name,items,id,t,c){
 if(name==='eyes')return eyes(items,id,t,c);
 // Only the jacket changes topology in projection. The hand stays rigid,
 // turning at the wrist throughout the outward gesture and on its return.
 const morphs={
   'left-arm':['M29 187Q14 183 9 165Q5 150 20 148Q40 144 54 139Q60 126 78 130L102 134L112 232H74L84 204L66 169L46 176L39 190Z',null,null,'M19 157Q28 157 33 175L60 158M70 138Q76 142 79 154M85 210L77 231']};
 const targets=id==='kira'&&t.openHand&&name==='left-arm'?morphs[name]:null;
 const arr=items.flatMap((item,i)=>primitive(item,targets?.[i])).reverse();
 if(id==='kira'&&t.openHand&&name==='left-hand'){
    const wrist=[60,212];
    const travel=[[0,60,212],[13,60,212],[32,33,178],[92,33,178],[125,60,212],[179,60,212]];
    const turn=[[0,0],[13,0],[32,-121],[45,-114],[77,-117],[92,-114],[125,0],[179,0]];
    return group(name,arr,pivot(wrist,{p:keys(travel),r:keys(turn)}));
  }
  const k=name==='brows'?clean({p:offset(t.brow)}):name==='mouth'?pivot(c.mouthPivot,clean({s:key(t.mouth)})):{};
 if(name==='mouth'&&t.gasp){
   const [x,y]=c.mouthPivot,col=id==='kira'?'#bd3d4c':'#c7494b',tongue=id==='kira'?'#ff7072':'#ff7374';
   const gasp=vector(api=>{api.e(x,y,5.1,7.1,col,'#1c1022',2.2);api.e(x,y+3.1,3.2,2.1,tongue,null,0)}).shapes;
   return group(name,[group('gasp-art',gasp,{o:keys(t.gasp)}),group('rest-art',arr,{o:keys(t.gasp.map(([f,o])=>[f,100-o]))})],k);
 }
 return group(name,arr,k)
}
function wrapper(parts,names,groupName,k,id,t,c){
 const a=parts.filter(p=>names.includes(p.name)).map(p=>part(p.name,p.items,id,t,c)).reverse();
 return group(groupName,a,k)
}
// Character-specific additional authored alternate presentation pose and reaction mouth.
cfg.kira.tracks.gesture.openHand=true;
cfg.kira.tracks.gesture.limbR=[[0,0],[12,-1],[26,2],[42,1],[57,2],[83,1],[101,2],[125,0],[179,0]];
cfg.kira.tracks.surprise.gasp=[[0,0],[17,0],[20,100],[64,100],[67,0],[179,0]];
cfg.misha.tracks.surprise.gasp=[[0,0],[36,0],[39,100],[81,100],[84,0],[179,0]];
cfg.misha.tracks.gesture.limbS=[[0,100,100],[16,100,97],[34,100,113],[68,100,108],[120,100,100],[179,100,100]];
// Stronger non-uniform key poses after first visual review, with props kept fixed.
cfg.liza.tracks.gesture.limbR=[[0,0],[11,-6],[23,16],[33,7],[44,-7],[55,14],[69,6],[91,2],[114,0],[179,0]];
cfg.liza.tracks.gesture.limbS=[[0,100,100],[11,100,96],[23,100,119],[33,100,104],[44,100,95],[55,100,115],[69,100,104],[114,100,100],[179,100,100]];
cfg.liza.tracks.gesture.gaze=[[0,0,0],[12,0,0],[24,1.8,-1.2],[48,1.1,-.8],[75,0,0],[179,0,0]];
cfg.liza.tracks.surprise.eye=[[0,100],[8,100],[20,132],[42,122],[73,110],[105,100],[179,100]];
cfg.liza.tracks.surprise.gaze=[[0,0,0],[8,0,0],[20,2.1,-1.5],[42,1.6,-1.2],[75,.4,-.3],[105,0,0],[179,0,0]];
cfg.liza.tracks.surprise.brow=[[0,0,0],[18,0,-4.5],[40,0,-3.3],[75,0,-1.8],[110,0,0],[179,0,0]];
cfg.liza.tracks.surprise.mouth=[[0,100,100],[20,115,142],[42,124,113],[70,111,107],[110,100,100],[179,100,100]];
cfg.misha.tracks.nod.headR=[[0,0],[9,-2],[19,10],[29,-3],[39,12],[48,6],[64,0],[179,0]];
cfg.misha.tracks.nod.headP=[[0,0,0],[19,0,2.5],[29,0,0],[39,0,3.2],[48,0,1.7],[64,0,0],[179,0,0]];
const all=[];
for(const [id,c] of Object.entries(cfg)){
 const nightSource=path.join(canonicalRoot,id+'.cjs');
 const parts=compile(id);
 const partNames=parts.map(p=>p.name);
 for(const action of ['base','gesture','nod','surprise']){
  const t=c.tracks[action]||{}, ordered=[];
  const hp=c.headPivot, mp=c.movePivot;
  for(const p of parts){
   if(p.name===c.head[0])ordered.push(wrapper(parts,c.head,'human-head',pivot(hp,clean({r:scalar(t.headR),p:offset(t.headP,hp)})),id,t,c));
   else if(p.name===c.move[0])ordered.push(wrapper(parts,c.move,'human-gesture',pivot(mp,clean({r:scalar(t.limbR),p:offset(t.limbP,mp),s:key(t.limbS)})),id,t,c));
   else if(!c.head.includes(p.name)&&!c.move.includes(p.name))ordered.push(part(p.name,p.items,id,t,c))
  }
  // 724px canvas with transparent margins. Source bust coordinate space is 0..230.
  // Static artwork is not rasterized or redrawn; transform is native Lottie.
  const shapes=[group('canonical-bust',ordered.reverse(),{p:[55,43],s:[260,260]})];
  const labels={base:'',gesture:c.action,nod:id==='kira'?'Уверенный кивок':id==='liza'?'Два одобрительных кивка':'Торопливый двойной кивок',surprise:id==='kira'?'Замешательство и уверенное восстановление':id==='liza'?'Радостное удивление':'Запоздалая реакция'};
  const nm='Нейроофис · '+c.title+(labels[action]?' · '+labels[action]:'');
  const a={v:'5.12.2',nm,fr:FPS,ip:0,op:N,w:W,h:H,assets:[],layers:[{ty:4,nm:c.title,mn:'neurooffice.'+id,ind:1,ip:0,op:N,st:0,sr:1,ks:transform({}),shapes}]};
  finish(shapes,id,action);
  const validation=validateAnimation(a);
  const fn='office-'+id+(action==='base'?'':'-'+action)+'.json';
  const data=JSON.stringify(a);
  fs.writeFileSync(path.join(OUT,fn),data,{flag:'wx'});
  all.push({id,action,file:fn,name:c.title,role:c.role,gesture:c.action,source:'studio/src/cast/'+id+'.cjs',sourceSha256:sha(fs.readFileSync(nightSource)),actionLabels:{gesture:c.action,nod:id==='kira'?'Короткий уверенный кивок':id==='liza'?'Двойной одобрительный кивок':'Торопливый двойной кивок',surprise:id==='kira'?'Замешательство и уверенное восстановление':id==='liza'?'Радостное удивление':'Запоздалая реакция'},sha256:sha(data),parts:partNames,shapeGroups:shapes.length,validation});
 }
}
fs.writeFileSync(path.join(OUT,'QA-asset-index.json'),JSON.stringify(all,null,2),{flag:'wx'});
console.log(JSON.stringify({out:OUT,files:all.map(({id,action,file,sha256,validation})=>({id,action,file,sha256,validation}))}));
