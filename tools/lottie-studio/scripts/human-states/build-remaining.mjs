import fs from 'node:fs';
import {finish} from './finish.mjs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
const [repo,converter,out]=process.argv.slice(2);
if(!repo||!converter||!out)throw Error('Usage: node build.mjs <NeuroOffice repo> <vector.mjs> <output>');
const {vector,keys,fixed}=await import(pathToFileURL(path.resolve(converter)));
const actors={};for(const id of ['nina','semyon','pasha'])actors[id]=(await import(pathToFileURL(path.join(path.resolve(repo),'studio/src/cast',id==='pasha'?'trio/pasha.cjs':id+'.cjs')))).default;
const ink='#1c1022',white='#fffaf3',yellow='#ffcf08', S=724/230*100;
function record(actor){
 let parts={},current;
 const add=(method,args)=>current.push([method,args]);
 const p=(d,c,o=ink,w=2.65)=>add('p',[d,c,o,w]);
 const f=(d,c)=>p(d,c,null);
 const l=(d,w=2,c=ink)=>add('l',[d,c,w]);
 const e=(x,y,rx,ry,c,o=ink,w=2.5,a=0)=>add('e',[x,y,rx,ry,c,o,w,a]);
 const dot=(x,y,r,c=ink)=>e(x,y,r,r,c,null);
 const box=(x,y,w,h,r,c,o=ink,z=2.4,a=0)=>add('box',[x,y,w,h,r,c,o,z,a]);
 const heart=(x,y,s)=>{const a=(dx,dy)=>[x+dx*s,y+dy*s].join(' ');f('M'+a(0,8)+'C'+a(-4,6)+' '+a(-14,-4)+' '+a(-7,-8)+'Q'+a(-3,-10)+' '+a(0,-6)+'C'+a(8,-16)+' '+a(17,-4)+' '+a(0,8),'#f34750')};
 actor({part:n=>current=parts[n]=[],p,f,l,e,dot,box,heart,ink,white,yellow});
 return parts;
}
function human(id,action){
 const parts=record(actors[id]); const piv={};
 function split(part){let left=[],right=[];for(const [method,args]of parts[part]){
  for(const d of args[0].match(/M[^M]*/g)||[args[0]]){const target=+d.match(/M\s*(-?\d+)/)[1]<115?left:right;target.push([method,[d,...args.slice(1)]])}
 }parts['left-'+part]=left;parts['right-'+part]=right}
 split('sleeves');
 const rig=vector(api=>{
  function draw(name){for(const [m,args]of parts[name]){if(m==='e'||m==='box'){const a=args.at(-1),v=args.slice(0,-1); if(a)api.turn(m==='e'?v[0]:v[0]+v[2]/2,m==='e'?v[1]:v[1]+v[3]/2,a,()=>api[m](...v));else api[m](...v)}else api[m](...args)}}
  const group=(n,p,fn)=>{piv[n]=p;api.group(n,{p,a:p},fn)};
  const part=(n,p=[0,0])=>group(n,p,()=>draw(n));
  api.group('canonical-scale',{s:[S,S]},()=>{
   part('cardigan'); if(id==='nina')part('neck');
   group('head-rig',id==='nina'?[120,127]:[115,119],()=>{
    for(const n of (id==='nina'?['bob-back','head','bob','ear','brows','eyes','nose','mouth']:['head','hair','ear','brows','eyes','glasses','nose','mouth']))part(n,n==='mouth'?(id==='nina'?[137,105]:[119,105]):n==='eyes'?(id==='nina'?[132,78]:[102,79]):[0,0])
   });
   if(id==='nina'){
    group('key-arm',[55,151],()=>{part('left-sleeves');part('keys',[64,154]);part('grip')});
    group('cup-arm',[191,166],()=>{part('right-sleeves');part('mug');part('steam',[191,99])});
   }else{
    group('bug-arm',[44,135],()=>{part('left-sleeves');part('bug',[37,111]);part('hand')});
    part('right-sleeves');
    group('check-arm',[161,206],()=>{part('checklist');part('grip')});
    part('accents',[43,70]);
   }
  });
 });
 const track=(n,k,rows)=>rig.control(n)[k]=keys(rows);
 const rot=(n,rows)=>track(n,'r',rows);
 const move=(n,rows)=>track(n,'p',rows.map(([t,x=0,y=0])=>[t,piv[n][0]+x,piv[n][1]+y]));
 const scale=(n,rows)=>track(n,'s',rows);
 const neutralR=[[0,0],[179,0]];
 // Distinct acting beats, all clips start/end neutral. Keys and mug, bug and hand share local space.
 if(id==='nina'){
  if(action==='gesture'){
   rot('head-rig',[[0,0],[20,-1],[38,2.4],[62,0],[90,1.8],[119,0],[179,0]]);
   rot('key-arm',[[0,0],[18,-3],[38,7],[59,5],[82,7],[112,0],[179,0]]);
   rot('keys',[[0,0],[28,-3],[38,8],[49,-10],[61,7],[73,-5],[86,3],[104,-1],[126,0],[179,0]]);
   move('brows',[[0,0,0],[36,0,-1.5],[65,0,-1.5],[105,0,0],[179,0]]);
   rot('cup-arm',[[0,0],[38,-1.2],[88,-1.2],[126,0],[179,0]]);
  }else if(action==='nod'){
   rot('head-rig',[[0,0],[29,-1.9],[44,-1.9],[62,8],[78,-1.2],[97,0],[179,0]]);
   move('head-rig',[[0,0,0],[43,0,-1],[62,0,3.8],[82,0,-1.1],[103,0,0],[179,0]]);
   scale('head-rig',[[0,100,100],[43,100,101],[62,101,96],[82,100,101],[103,100,100],[179,100,100]]);
   move('brows',[[0,0,0],[51,0,1.3],[72,0,1.3],[94,0,0],[179,0]]);
  }else if(action==='surprise'){
   rot('head-rig',[[0,0],[29,.6],[37,-7.2],[53,-5.3],[107,-3],[137,0],[179,0]]);
   move('brows',[[0,0,0],[29,0,1],[39,0,-6.2],[101,0,-4.6],[135,0,0],[179,0]]);
   scale('eyes',[[0,100,100],[35,106,120],[101,104,111],[138,100,100],[179,100,100]]);
   scale('mouth',[[0,100,100],[42,102,113],[103,101,106],[135,100,100],[179,100,100]]);
   rot('key-arm',[[0,0],[38,2],[60,1],[130,0],[179,0]]);
   rot('keys',[[0,0],[42,-4],[57,4],[73,-2],[91,0],[179,0]]);
  }
  if(action!=='base'){
   move('steam',[[0,0,0],[40,-1,-1.6],[84,1,-2.8],[122,.5,-1],[179,0,0]]);
   rot('steam',[[0,0],[54,4],[105,-3],[179,0]]);
  }
 }else{
  if(action==='gesture'){
   rot('bug-arm',[[0,0],[17,2],[33,-14],[46,-10],[60,-12],[87,-10],[111,1],[137,0],[179,0]]);
   move('bug-arm',[[0,0,0],[17,0,1],[33,0,-5.8],[87,0,-4],[137,0,0],[179,0]]);
   rot('bug',[[0,0],[35,4],[53,-4],[68,1],[92,0],[179,0]]);
   rot('head-rig',[[0,0],[17,2],[33,-4],[52,-1],[87,-2],[124,0],[179,0]]);
   scale('mouth',[[0,100,100],[33,112,124],[55,105,117],[88,105,110],[126,100,100],[179,100,100]]);
   move('accents',[[0,0,0],[17,2,2],[33,-14,-6],[87,-11,-4],[137,0,0],[179,0]]);
  }else if(action==='nod'){
   rot('head-rig',[[0,0],[25,-3],[37,10],[49,-4],[60,7],[74,-1],[91,0],[179,0]]);
   move('head-rig',[[0,0,0],[25,0,-1],[37,0,4],[49,0,-1],[60,0,2.5],[91,0,0],[179,0]]);
   scale('head-rig',[[0,100,100],[25,100,101],[37,101,96],[49,100,102],[60,101,97],[91,100,100],[179,100,100]]);
   rot('check-arm',[[0,0],[37,-2],[60,-1],[96,0],[179,0]]);
  }else if(action==='surprise'){
   rot('head-rig',[[0,0],[24,2],[34,-8],[47,-5],[85,-4],[123,1],[146,0],[179,0]]);
   move('head-rig',[[0,0,0],[24,0,1],[34,0,-4],[85,0,-2],[146,0,0],[179,0]]);
   move('brows',[[0,0,0],[24,0,1],[34,0,-4.5],[86,0,-3],[137,0,0],[179,0]]);
   scale('eyes',[[0,100,100],[34,104,108],[86,102,104],[137,100,100],[179,100,100]]);
   scale('mouth',[[0,100,100],[35,115,137],[86,110,128],[139,100,100],[179,100,100]]);
   rot('bug-arm',[[0,0],[24,1],[35,-4],[57,-2],[87,-2],[132,0],[179,0]]);
   move('accents',[[0,0,0],[35,-4,-1],[87,-2,-1],[132,0,0],[179,0]]);
  }
 }
 return rig.shapes;
}
const p0={lift:0,tilt:0,bob:0,blink:0,look:0,brow:0,talk:0};
function pasha(action){
 let poses=[[0,{}],[179,{}]];
 if(action==='gesture')poses=[[0,{}],[17,{lift:.04,tilt:-.45,bob:-.5}],[34,{lift:.82,tilt:.4,bob:.8,brow:.2}],[48,{lift:.67,tilt:.2,bob:.5}],[66,{lift:.74,tilt:.1}],[89,{lift:.65,look:.34}],[119,{lift:.05,bob:-.4}],[140,{}],[179,{}]];
 if(action==='nod')poses=[[0,{}],[22,{tilt:-.6,bob:.5}],[33,{tilt:1.55,bob:-1.6,brow:.2}],[44,{tilt:-.4,bob:.6}],[54,{tilt:1.05,bob:-1.1}],[67,{tilt:-.15,bob:.3}],[85,{}],[179,{}]];
 if(action==='surprise')poses=[[0,{}],[22,{tilt:.28,bob:-.5}],[34,{tilt:-1.65,bob:1.6,lift:.24,brow:1.55,blink:-.16,look:-.12}],[48,{tilt:-1.1,bob:1,lift:.17,brow:1.25,blink:-.12}],[85,{tilt:-.7,bob:.4,lift:.13,brow:.8,blink:-.07}],[118,{tilt:.15,bob:-.3,lift:.03,brow:.2}],[140,{}],[179,{}]];
 // Keep the eye topology stable through a blink. The cap and box continue
 // their current movement while the eyelids travel independently.
 if(action!=='base'){
  const f={gesture:96,nod:91,surprise:143}[action];
  if(action==='gesture')poses.splice(6,0,[f,{lift:.55,look:.25}],[f+4,{lift:.45,blink:.88,look:.15}],[f+6,{lift:.39,blink:.88}],[f+12,{lift:.22}]);
  else poses.splice(-1,0,[f,{}],[f+4,{blink:.88}],[f+6,{blink:.88}],[f+12,{}]);
 }
 const rigs=poses.map(([t,o])=>vector(api=>actors.pasha(api,{...p0,...o})));
 const base=structuredClone(rigs[0].shapes);
 function bake(dst,vals){
  if(dst===null||typeof dst!=='object')return;
  if(dst.a===0&&'k'in dst){
   const vv=vals.map(x=>x.k);if(vv.every(x=>JSON.stringify(x)===JSON.stringify(vv[0])))return;
   const val=x=>Array.isArray(x)?x:[x];
   dst.a=1;dst.k=poses.map(([t],i)=>({t,s:val(vv[i]),...(i+1<poses.length?{e:val(vv[i+1]),i:{x:[.65],y:[1]},o:{x:[.35],y:[0]}}:{})}));return;
  }
  if(Array.isArray(dst)){if(vals.some(x=>x.length!==dst.length))throw Error('unequal structure');dst.forEach((v,i)=>bake(v,vals.map(x=>x[i])));}
  else for(const k of Object.keys(dst))if(k!=='nm')bake(dst[k],vals.map(x=>x[k]))
 }
 bake(base,rigs.map(r=>r.shapes));
 if(action==='surprise'){
  const alternate=vector(api=>api.part('mouth',()=>{api.e(321,353,21,24,'#662035',api.ink,6);api.e(321,365,13,6,'#fc776a',null)})).named.mouth;
  const open=structuredClone(alternate);open.nm='mouth-open';
  function insert(a){for(let i=0;i<a.length;i++){const g=a[i];if(g.nm==='mouth'){
    g.it.at(-1).o=keys([[0,100],[25,100],[32,0],[90,0],[117,100],[179,100]]);
    open.it.at(-1).o=keys([[0,0],[25,0],[32,100],[90,100],[117,0],[179,0]]);
    a.splice(i,0,open);return true;
   }if(g.it&&insert(g.it)) return true;
  }return false;}if(!insert(base))throw Error('No mouth');
 }
 return base;
}
const labels={nina:'\u041d\u0438\u043d\u0430',pasha:'\u041f\u0430\u0448\u0430',semyon:'\u0421\u0435\u043c\u0451\u043d'},acts={base:'\u0411\u0430\u0437\u0430',gesture:'\u0416\u0435\u0441\u0442',nod:'\u041a\u0438\u0432\u043e\u043a',surprise:'\u0423\u0434\u0438\u0432\u043b\u0435\u043d\u0438\u0435'};
fs.mkdirSync(out,{recursive:true});
for(const id of Object.keys(labels))for(const action of Object.keys(acts)){
 const shapes=id==='pasha'?pasha(action):human(id,action);
 finish(shapes,id,action);
 const title=labels[id]+' / '+acts[action];
 const data={v:'5.12.2',fr:60,ip:0,op:180,w:724,h:724,nm:title,ddd:0,assets:[],layers:[{ddd:0,ind:1,ty:4,nm:'office-'+id,mn:'neurooffice.'+id,sr:1,ks:{o:fixed(100),r:fixed(0),p:fixed([362,362,0]),a:fixed([362,362,0]),s:fixed([100,100,100])},ao:0,shapes,ip:0,op:180,st:0,bm:0}]};
 const file=path.join(out,'office-'+id+(action==='base'?'':'-'+action)+'.json');
 fs.writeFileSync(file,JSON.stringify(data));
 let tracks=0;function check(o){if(!o||typeof o!=='object')return;if(o.a===1&&Array.isArray(o.k)){tracks++;if(o.k[0].t!==0||o.k.at(-1).t!==179)throw Error('bad track '+file);if(JSON.stringify(o.k[0].s)!==JSON.stringify(o.k.at(-1).s))throw Error('bad loop '+file)}for(const v of Object.values(o))check(v)}check(data);
 console.log(path.basename(file),fs.statSync(file).size,'tracks',tracks);
}
