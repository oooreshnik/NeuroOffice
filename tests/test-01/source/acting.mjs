import {actor} from './engine.mjs'
import {keys} from '../references/visual-style/lottie/vector.mjs'
// Offsets relative to the onset of the spoken thought. Secondary joints trail by mass.
const performances={
 K:[.66,11,3,26,10,3], L:[1,5,7,9,15,7], M:[.87,10,9,21,6,3],
 N:[1.18,4,8,18,26,8], O:[.95,6,10,17,14,9], P:[1.15,11,11,22,22,6],
 Q:[1.21,4,6,13,28,8], R:[1,5,4,15,22,10], S:[.86,8,5,12,10,5], T:[.88,9,8,19,23,9],
 // amplitude, delay between eyes and torso, reading tilt, slip of spectacles, hero lift, nod
 A:[1,6,6,12,17,5],B:[.89,11,9,24,12,6],C:[1.32,4,10,17,28,10],
 D:[1.03,9,5,10,32,8],E:[.84,8,7,17,13,4],F:[1.04,5,8,9,20,7],
 G:[.95,10,7,15,12,5],H:[1,4,4,11,15,4],I:[.94,12,10,19,23,6],J:[1.09,5,6,14,21,8]
}
export function bodies(t,voice,layer,rough){
 const [a,b,c,h,q,r,s]=t.lines.map(x=>x.start),{motor:m,proof:p,turn:v,reset:z}=t.events
 const [amp,d,tilt,slip,lift,nod]=performances[t.id],n=t.frames
 const last=t.lines[5].end
 const end=t.lines[6].end
 const slow=t.id==='B'||t.id==='I'
 const line=(...r)=>[...new Map(r.sort((a,b)=>a[0]-b[0]).map(x=>[x[0],x])).values()]
 const loop=(initial,...rows)=>line([0,...initial],...rows,[n,...initial])
 const rotate=(base,...rows)=>loop([base],...rows.map(([f,x])=>[f,x*amp]))
 const blink=(...frames)=>rough?[[0,100],[n,100]]:loop([100],...frames.flatMap(f=>[[f-3,100],[f,6],[f+1,8],[f+5,100]]))
 const lookUp=t.id==='M'?v-1:v-6, faceDown=t.id==='R'?c-7:m-11, realization=slow?last+2:t.id==='T'?s-16:r+26
 // Replace keys within the acted beat only. Speech always comes from the real take.
 const replace=(track,...rows)=>line(...track.filter(([f])=>f<rows[0][0]||f>rows.at(-1)[0]),...rows)
 function direct(id,k){
  if(id==='vera'){
   if(t.id==='K'){
    k.tilt=replace(k.tilt,[p,4],[h+8,4],[h+12,-14],[h+17,-6],[q,-3])
    k.gesture=replace(k.gesture,[m,10],[h+9,10],[h+14,-10],[q,4])
    k.glasses=replace(k.glasses,[v,0,3],[h+12,0,3],[h+18,0,24],[q,0,3])
    k.blink=blink(a+24,m-9,h+21,s+4)
   }
   if(t.id==='P'){
    k.tilt=replace(k.tilt,[m,3],[v-5,12],[v+2,-12],[h+7,-4])
    k.glasses=replace(k.glasses,[m,0,0],[v-3,0,18],[v+4,0,24],[q+2,0,2])
   }
   if(t.id==='L'||t.id==='S'){
    k.tilt=replace(k.tilt,[h,-8],[q,7],[r,-8],[last,6],[s,-5])
    k.blink=blink(b+24,m-8,h+11,r+21,s+5)
   }
   if(t.id==='T')k.look=replace(k.look,[last,4,10],[s-15,4,10],[s-11,8,-7],[s,8,-7])
  }else{
   if(t.id==='K'||t.id==='M'){
    k.raise=replace(k.raise,[p,12],[h+6,12],[q,19])
    k.tilt=replace(k.tilt,[p,5],[h,5],[h+7,t.id==='M'?14:2],[q,7])
    k.look=replace(k.look,[p,-7,11],[v,-7,11],[h,-13,4],[q,-14,5])
   }
   if(t.id==='R'){
    k.raise=replace(k.raise,[b-23,20],[b-7,-3],[b+6,24],[p,10])
    k.tilt=replace(k.tilt,[s,0],[s+7,-7],[s+14,11],[s+22,-5],[end,4])
   }
   if(t.id==='N')k.tilt=replace(k.tilt,[q,10],[r,-3],[last,-3])
   if(t.id==='L'||t.id==='S'){
    k.tilt=replace(k.tilt,[v-4,2],[h,1],[q,-7],[r,8],[last,-6],[s,5])
    k.blink=blink(b+26,m-6,h+13,r+23,s+7)
   }
   if(t.id==='O')k.look=replace(k.look,[m-23,-14,5],[m-17,-4,14],[p,-4,14],[v,-16,3])
  }
  return actor(id,k,voice[id])
 }
 const V=direct('vera',{
  tilt:rotate(-4,[a+8,4],[a+22,-8],[b-17,2],[b+9,-6],[faceDown,0],[faceDown+d,tilt],[p+10,tilt],[lookUp,tilt],[lookUp+4,-10],[h+3,-6],[q-5,-2],[q+15,6],[r-4,-4],[realization,-4],[realization+10,7],[s-2,7],[s+11,-6],[end,-2],[z+5,3],[n-5,-4]),
  gesture:rotate(12,[a+6,-9],[a+15,0],[a+40,13],[b-22,-7],[b+1,10],[m-4,9],[p+10,18],[v-8,17],[v,-9],[v+7,2],[q,4],[q+13,-9],[q+24,3],[r+8,11],[s-7,10],[s+9,-9],[s+17,1],[z,11],[n-3,12]),
  look:loop([6,9],[a+7,5,9],[a+11,8,2],[b-4,8,-2],[b+9,8,-7],[faceDown-3,8,-7],[faceDown,3,10],[lookUp-3,4,10],[lookUp,8,-6],[q+8,8,-5],[q+11,6,9],[q+26,6,9],[q+30,8,-6],[realization,8,-5],[realization+4,3,11],[s-4,3,10],[s,8,-7],[end,8,-7],[z+4,5,10]),
  brow:loop([0,5],[a+10,0,-12],[b-18,0,9],[b+12,0,-1],[p-7,0,0],[p+6,0,-11],[v-4,0,-10],[v+2,0,-22],[h+9,0,-18],[q+6,0,8],[r,0,4],[realization,0,0],[realization+9,0,-17],[s+5,0,-14],[z,0,2]),
  glasses:loop([0,0],[p-4,0,0],[p+8,0,5],[v,0,4],[v+8,0,slip],[h+11,0,slip],[q+7,0,1],[realization,0,1],[realization+9,0,slip*.6],[s+8,0,0]),
  frown:[[0,b+2],[m-7,s-4],[z,n+1]],blink:blink(a+28,b+15,p-12,h+12,r-6,realization+10,z+3),
  surprise:loop([0],[h-3,0],[h+3,100],[h+9,100],[h+14,0],[realization-2,0],[realization+3,100],[realization+12,100],[realization+17,0])
 })
 layer('Вера • от требования к просьбе',V,{a:[340,720],s:[51,51],p:keys(loop([143,584],[a+14,150,575],[b-8,143,581],[b+14,137,588],[faceDown+d+4,146,587],[c+12,153,594],[v-6,153,594],[v+d,135,572],[v+d+7,142,579],[q+12,153,578],[r+5,144,584],[realization+11,136,592],[s+8,150,578],[end,149,580],[z+8,139,584]))})
 const body=direct('chatik',{
  retract:.58,look:loop([-12,9],[a+8,-10,10],[a+12,-16,0],[b+17,-14,5],[m-22,-14,5],[m-19,-4,13],[c+6,-9,12],[v-4,-9,12],[v,-15,2],[q+13,-15,1],[r-3,-7,11],[r+16,-7,10],[r+19,-16,2],[s+13,-16,3],[end-6,-15,2],[end,-5,13],[n-8,-10,10]),
  blink:blink(a+18,b-10,b+34,p+5,v-12,h+17,r+16,last+4,end-2),
  tilt:rotate(5,[a+16,-5],[b-15,-7],[b+1,8],[b+15,-5],[m-12,-6],[m-4,7],[p+4,-5],[v-10,1],[v+9,6],[h-6,6],[h+3,-9],[h+11,1],[q+17,9],[r-8,5],[r+13,-6],[last-7,-3],[s+15,5],[end-4,-nod],[end+3,nod+4],[end+10,-5],[n-9,6]),
  raise:rotate(22,[a+17,14],[b-13,27],[b+4,-3],[b+12,6],[m-17,-3],[m-5,24],[m+6,13],[p+9,20],[v+5,8],[h+5,-2],[q+5,20],[r+1,16],[r+12,-2],[r+19,2],[s+9,12],[end,24],[n-10,18]),
  thumb:rotate(-18,[b-14,-19],[b+12,6],[m-10,4],[m,-32],[p+8,-13],[h-7,-16],[h+3,8],[q+8,-9],[r+14,7],[last-8,6],[s,-8],[z,-31],[z+9,-14]),
  antenna:rotate(-3,[a+23,4],[b-9,12],[b+1,-16],[b+8,7],[b+15,0],[m,10],[p+7,-7],[v,4],[h+6,-14],[h+14,5],[q+25,0],[r+16,-8],[last,5],[s+10,0],[end+6,12],[end+13,-10],[n-4,-4]),
  tie:rotate(5,[b-10,-9],[b+5,18],[b+19,-3],[m+6,14],[p+7,-7],[h+6,18],[h+19,-3],[r+18,11],[last,-2],[end+7,13],[n-8,-12])
 })
 layer('Чатик • гордый автор',body,{a:[350,350],s:[33,33],r:keys(rotate(4,[a+22,-6],[b-12,7],[b+6,-5],[m-3,7],[p+8,3],[h+6,-5],[q+16,6],[r+10,-4],[last,0],[s+14,3],[z+7,-5])),
 p:keys(loop([406,435],[a+20,411,416],[b-23,403,422],[b-12,401,439],[b+4,402,280-lift*.45],[b+12,404,301],[m-15,405,294],[m-3,406,329],[m+5,400,301],[p+13,405,310],[v,410,308],[h-6,409,327],[h+4,404,290-lift],[h+13,405,289],[q+20,412,311],[r-6,405,312],[r+12,399,299-lift],[last-8,402,288],[s+11,404,305],[end-3,408,287],[end+4,405,321],[n-12,404,406],[n-5,406,435]))})
}
