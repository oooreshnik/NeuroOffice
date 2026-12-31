// Native Lottie cast generation. Uses canonical static source and project's vector converter.
// Outputs unique local review assets only; no catalog writes.
import fs from 'node:fs';
import {finish} from './finish.mjs';
import path from 'node:path';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const args=process.argv.slice(2), options=Object.fromEntries(Array.from({length:Math.floor(args.length/2)},(_,i)=>args.slice(i*2,i*2+2)));
const canonical=options['--cast-dir'], converter=options['--vector'], studio=options['--studio'], dir=options['--out'];
if(!canonical||!converter||!studio||!dir)throw Error('Usage: node build-acting.mjs --cast-dir PATH --vector PATH --studio PATH --out PATH');
const {vector,keys,transform,fixed}=await import(pathToFileURL(converter));
const {validateAnimation}=await import(pathToFileURL(path.join(studio,'lib','exports.mjs')));
const require=createRequire(import.meta.url);
const config={
 albina:{name:'Альбина',head:['bun','head','hair','brows','eyes','glasses','mouth'],pivot:[124,143],
   eyes:[[123,101],[164,94]],split:149,browPivots:[[122,73],[159,72]],
   armPivot:[188,207], armName:'receipt-hand',arm:['receipt'],
   note:'Короткая подача чека, точный кивок и строгий взгляд поверх очков.'},
 artem:{name:'Артём',head:['head','curls','ear','brows','glasses','eyes','nose','mouth'],pivot:[105,126],
   eyes:[[97,80],[132,71]],split:117,browPivots:[[89,61],[132,56]],
   armPivot:[185,229],armName:'stylus-arm',arm:['stylus-hand'],
   note:'Неспешный жест стилусом, вдумчивый кивок с паузой, лёгкое поднятие брови.'},
 grisha:{name:'Гриша',head:['head','hair','ear','brows','eyes','nose','mouth','stubble'],pivot:[109,135],
   eyes:[[111,93],[144,89]],split:130,browPivots:[[111,77],[144,72]],
   armPivot:[169,232],armName:'cable-arm',arm:['sleeve','lan','hand'],
   note:'Неспешно показывает кабель, сухой кивок с паузой, удивление одной бровью.'},
};
function source(id){
 let sections=[],current;
 const call=(kind,...args)=>current.ops.push({kind,args});
 const ink='#1c1022';
 const p=(d,c,o=ink,w=2.65)=>call('p',d,c,o,w);
 const e=(cx,cy,rx,ry,c,o=ink,w=2.5,a=0)=>call('e',cx,cy,rx,ry,c,o,w,a);
 const box=(x,y,w,h,rx,c,o=ink,z=2.4,a=0)=>call('box',x,y,w,h,rx,c,o,z,a);
 require(path.resolve(canonical,id+'.cjs'))({
  part:name=>{current={name,ops:[]};sections.push(current);},p,f:(d,c)=>p(d,c,null),l:(d,w=2,c=ink)=>p(d,null,c,w),e,dot:(x,y,r,c=ink)=>e(x,y,r,r,c,null),box,
  ink,white:'#fffaf3',yellow:'#ffcf08',
 });
 return sections;
}
function replay(api,ops){
 for(const {kind,args} of ops){
  if(kind==='p')api.p(...args);
  else if(kind==='e'){
    const [x,y,a,b,c,s,w,r]=args;
    const draw=()=>api.e(x,y,a,b,c,s,w);
    if(r)api.group('',{a:[x,y],p:[x,y],r},draw);else draw();
  } else if(kind==='box'){
    const [x,y,w,h,r,c,s,sw,angle]=args;
    const draw=()=>api.box(x,y,w,h,r,c,s,sw);
    if(angle)api.group('',{a:[x+w/2,y+h/2],p:[x+w/2,y+h/2],r:angle},draw);else draw();
  }
 }
}
function divide(ops,split){
 const halves=[[],[]];
 for(const {kind,args} of ops){
   if(kind==='p'){
    // Canonical multi-M paths for eyes/brows/hands contain separate left/right forms.
    // Split only across physically distinct sides, preserving each individual path exactly.
    const fragments=args[0].match(/[Mm][^Mm]*/g);
    const groups=[[],[]];
    for(const f of fragments){
      assert.ok(f.startsWith('M'),'Expected canonical absolute move');
      const x=parseFloat(f.slice(1));assert.ok(Number.isFinite(x));
      groups[x<split?0:1].push(f);
    }
    groups.forEach((g,i)=>{if(g.length)halves[i].push({kind,args:[g.join(''),...args.slice(1)]});});
   }else{
    halves[args[0]<split?0:1].push({kind,args});
   }
 }
 return halves;
}
function group(api,name,pivot,fn){api.group(name,{a:pivot,p:pivot},fn);}
function construct(id,c){
 const parts=source(id),find=n=>parts.find(p=>p.name===n).ops;
 return vector(api=>{
  // The canonical source canvas is 230x230, matching the original portrait aspect.
  // Leave native path geometry unscaled; apply one group transform matching 724x724.
  api.group('canonical-art',{s:[724/230*100,724/230*100]},()=>{
   const headSet=new Set(c.head),armSet=new Set(c.arm);
   const dp=(n,ops=find(n))=>api.part(n,()=>replay(api,ops));
   const eye=(ops,idx)=>{if(ops.length)group(api,['eye-left','eye-right'][idx],c.eyes[idx],()=>{
      if(id==='grisha'){
        const pupil=ops.filter(q=>q.kind==='p'&&q.args[1]==='#1c1022'&&!q.args[2]);
        replay(api,ops.filter(q=>!pupil.includes(q)));
        const anchors=[[109,91],[139,87]];
        if(pupil.length)group(api,['pupil-left','pupil-right'][idx],anchors[idx],()=>replay(api,pupil));
      }else replay(api,ops);
   });};
   const brow=(ops,idx)=>{if(ops.length)group(api,['brow-left','brow-right'][idx],c.browPivots[idx],()=>replay(api,ops));};
   const runHead=()=>group(api,'head-rig',c.pivot,()=>{
      for(const n of c.head){
       if(n==='eyes')api.part('eyes',()=>divide(find(n),c.split).forEach(eye));
       else if(n==='brows')api.part('brows',()=>divide(find(n),c.split).forEach(brow));
       else {
          dp(n);
          if(id==='albina'&&n==='mouth')api.group('surprise-mouth',{o:0},()=>api.p('M145.8 125.3Q146.7 120.8 150.4 121.6Q154.1 122.6 153.5 126.7Q151.8 130.3 148.2 129.2Q145.5 128.3 145.8 125.3Z','#6e2928',null));
       }
      }
   });
   let headDone=false,armDone=false;
   for(const p of parts){
    const n=p.name;
    if(headSet.has(n)){if(!headDone){runHead();headDone=true;}continue;}
    if(id==='albina'){
      if(n==='receipt'){
        group(api,c.armName,c.armPivot,()=>{dp('receipt');api.part('hand-right',()=>replay(api,divide(find('hands'),130)[1]));});
        continue;
      }
      if(n==='hands'){api.part('hand-left',()=>replay(api,divide(find('hands'),130)[0]));continue;}
    }
    if(armSet.has(n)){
      if(!armDone){group(api,c.armName,c.armPivot,()=>c.arm.forEach(n=>dp(n)));armDone=true;}
      continue;
    }
    dp(n);
   }
  });
 });
}
const R={
 albina:{
  idle:{head:[[0,0],[32,0],[51,-1],[83,-1],[106,0],[180,0]],arm:[[0,0],[180,0]],browL:[[0,0],[180,0]],browR:[[0,0],[180,0]],blink:[36,132]},
  gesture:{head:[[0,0],[13,-1],[26,1],[43,2],[70,2],[96,1],[123,0],[180,0]],arm:[[0,0],[10,1],[23,-8],[35,-13],[55,-11],[75,-12],[101,-12],[124,-2],[133,1],[148,0],[180,0]],browL:[[0,0],[28,-2],[57,-1],[100,-1],[130,0],[180,0]],browR:[[0,0],[30,-1],[98,-1],[130,0],[180,0]],blink:[8,141]},
  nod:{head:[[0,0],[20,0],[28,-2],[41,7],[49,8],[60,1],[72,-1],[84,3.8],[93,0],[180,0]],arm:[[0,0],[43,-1],[62,0],[180,0]],browL:[[0,0],[30,-1],[73,0],[180,0]],browR:[[0,0],[180,0]],blink:[34,130]},
  surprise:{head:[[0,0],[21,0],[29,2],[37,-5],[48,-4],[83,-3],[112,-2],[136,0],[180,0]],arm:[[0,0],[27,1],[42,-2],[81,-2],[126,0],[180,0]],browL:[[0,0],[21,0],[32,-4.2],[48,-3.1],[93,-3.1],[130,0],[180,0]],browR:[[0,0],[21,0],[35,-2.5],[84,-2],[124,0],[180,0]],blink:[147]}
 },
 artem:{
  idle:{head:[[0,0],[30,0],[57,1.3],[90,1.3],[135,0],[180,0]],arm:[[0,0],[180,0]],browL:[[0,0],[80,-.5],[150,0],[180,0]],browR:[[0,0],[180,0]],blink:[45,132]},
  gesture:{head:[[0,0],[17,0],[32,2.4],[70,3.4],[107,1.7],[145,0],[180,0]],arm:[[0,0],[16,2],[35,-6],[55,-10],[73,-7],[94,-9],[111,-5],[133,0],[143,1],[157,0],[180,0]],browL:[[0,0],[22,-1],[55,-1.7],[112,-.5],[152,0],[180,0]],browR:[[0,0],[180,0]],blink:[20,151]},
  nod:{head:[[0,0],[25,0],[39,-1.8],[55,-1.8],[76,7],[97,8],[114,6],[133,1],[144,-1],[155,0],[180,0]],arm:[[0,0],[58,-1],[102,-1],[138,0],[180,0]],browL:[[0,0],[25,-.6],[48,-.6],[116,0],[180,0]],browR:[[0,0],[180,0]],blink:[57,156]},
  surprise:{head:[[0,0],[25,0],[36,-2],[47,-4],[69,-3],[106,-2],[137,0],[180,0]],arm:[[0,0],[25,-1],[42,-3],[104,-3],[140,0],[180,0]],browL:[[0,0],[25,0],[38,-4.5],[53,-4],[94,-4],[132,0],[180,0]],browR:[[0,0],[180,0]],blink:[148]}
 },
 grisha:{
  idle:{head:[[0,0],[30,0],[52,-.8],[82,-.8],[132,0],[180,0]],arm:[[0,0],[180,0]],browL:[[0,0],[180,0]],browR:[[0,0],[180,0]],blink:[53,139]},
  gesture:{head:[[0,0],[26,0],[47,2],[63,2],[100,1],[145,0],[180,0]],arm:[[0,0],[30,0],[46,-2],[70,-8],[96,-8],[107,-7],[129,-3],[151,0],[180,0]],browL:[[0,0],[42,-.8],[99,-.8],[137,0],[180,0]],browR:[[0,0],[180,0]],blink:[144]},
  nod:{head:[[0,0],[43,0],[56,-1],[69,5.5],[80,6.3],[100,6.3],[118,1.7],[132,-.8],[142,0],[180,0]],arm:[[0,0],[180,0]],browL:[[0,0],[180,0]],browR:[[0,0],[180,0]],blink:[46,144]},
  surprise:{head:[[0,0],[34,0],[41,1],[49,-5.4],[63,-4.2],[78,-3.1],[114,-2.5],[142,0],[180,0]],arm:[[0,0],[180,0]],browL:[[0,0],[36,0],[46,-5.1],[58,-4.3],[109,-3.6],[138,0],[180,0]],browR:[[0,0],[180,0]],blink:[153]}
 }
};
function actionClip(id,c,action){
 const rig=construct(id,c),ctl=n=>rig.control(n),s=R[id][action];
 ctl('head-rig').r=keys(s.head);
 ctl(c.armName).r=keys(s.arm);
 const browNames=['brow-left','brow-right'];
 [s.browL,s.browR].forEach((rows,i)=>{
   if(!rig.named[browNames[i]])return;
   const [x,y]=c.browPivots[i];
   ctl(browNames[i]).p=keys(rows.map(([t,v])=>[t,x,y+v]));
 });
 // Two eye pivots close on their own baselines, with a one-frame secondary offset,
 // and glasses remain attached to the head rather than being scaled with the eyes.
 for(let i=0;i<2;i++){
   const name=['eye-left','eye-right'][i];if(!rig.named[name])continue;
   const rows=[[0,100,100]];
   if(action==='surprise'&&id==='albina')rows.push([21,100,100],[33,100,115],[45,100,112],[86,100,108],[121,100,100]);
   if(action==='surprise'&&id==='grisha')rows.push([34,100,100],[46,100,121],[62,100,115],[95,100,108],[130,100,100]);
   for(const f of s.blink){const o=f+i;rows.push([o,100,100],[o+3,100,8],[o+5,100,8],[o+9,100,100]);}
   rows.push([180,100,100]);ctl(name).s=keys(rows);
 }
 if(id==='albina'&&action==='surprise'){
   const reveal=[[0,0],[25,0],[30,100],[55,100],[85,100],[104,0],[180,0]];
   ctl('surprise-mouth').o=keys(reveal);
   ctl('mouth').o=keys(reveal.map(([t,v])=>[t,100-v]));
 }
 if(id==='grisha'&&action==='surprise')for(const n of ['pupil-left','pupil-right']){
   if(rig.named[n])ctl(n).s=keys([[0,100,100],[35,100,100],[45,118,116],[63,115,113],[96,108,106],[135,100,100],[180,100,100]]);
 }
 // Character-specific secondary action: Artem's original comic accent layer anticipates
 // the raised eyebrow. Keep its contours intact; shift opacity instead of inventing shapes.
 if(id==='artem'&&rig.named.accents&&action==='surprise'){
   ctl('accents').o=keys([[0,100],[26,100],[34,45],[43,100],[104,100],[140,100],[180,100]]);
 }
 const a={v:'5.12.2',nm:'Нейроофис · '+c.name+(action==='idle'?'':' · '+({gesture:'Жест',nod:'Кивок',surprise:'Удивление'}[action])),fr:60,ip:0,op:180,w:724,h:724,assets:[],layers:[{ty:4,nm:c.name,mn:'neurooffice.'+id,ind:1,ip:0,op:180,st:0,sr:1,
   ks:transform({p:[362,362],a:[362,362]}),shapes:rig.shapes}]};
 if(action!=='idle')a.layers[0].studioAction=action;
 finish(rig.shapes,id,action);
 validateAnimation(a);
 return a;
}
for(const [id,c] of Object.entries(config)){
 for(const action of ['idle','gesture','nod','surprise']){
   const a=actionClip(id,c,action),fn='office-'+id+(action==='idle'?'':'-'+action)+'.json';
   fs.writeFileSync(path.join(dir,fn),JSON.stringify(a)+'\n',{flag:'wx'});
   console.log(fn,JSON.stringify(validateAnimation(a)));
 }
}
