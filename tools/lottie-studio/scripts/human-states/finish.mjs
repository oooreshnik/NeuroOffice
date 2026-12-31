// Second drawing pass in local cast coordinates. No playback-time code.
// All additions live inside the original limb, head or accessory transform.
import {vector,keys,fixed,paths} from './vector.mjs'
const ink='#1c1022',ivory='#fffaf3'
const wrap=(name,items,t={})=>{
 const g=vector(api=>api.group(name,t,()=>{})).shapes[0]
 g.it.unshift(...items)
 return g
}
const shapes=fn=>vector(fn).shapes
const tr=g=>g.it.at(-1)
const pin=(g,x,y)=>Object.assign(tr(g),{a:fixed([x,y]),p:fixed([x,y])})
const add=(g,name,fn,t)=>g.it.unshift(wrap(name,shapes(fn),t))
const track=(frames,start=0)=>keys([[0,start],...frames,[179,start]])
// Keep ink visible, never draw a wafer of white through the closed lid.
function blink(eye,frames,x,y,r,name){
 const fade=frames.flatMap(f=>[[f-2,100],[f,0],[f+2,0],[f+4,100]])
 tr(eye).o=track(fade,100)
 return wrap(name,shapes(({l})=>l('M'+(x-r)+' '+y+'q'+r+' 5 '+r*2+' -1',ink,2.4)),
   {o:track(fade.map(([f,v])=>[f,100-v]),0)})
}
const settle=(g,pivot,frames)=>{
 pin(g,...pivot)
 tr(g).r=track(frames)
}

// Use existing local contour bounds, including the first pose of animated paths.
// Preserve the original swatch in the middle of each ramp.
const ramps={
 ffbe8e:['#ffdaa8','#f2956a'],f8b887:['#ffdaa6','#e28b68'],ffca94:['#ffe1b3','#eea172'],
 ffbe87:['#ffd8a4','#ea8c61'],b96740:['#db8d61','#95442f'],fdc18f:['#ffdaa9','#ed946b'],
 ffc18e:['#ffdfaf','#ed8c63'],c187d3:['#dfa7eb','#9754ad'],894127:['#ac5b36','#5c2627'],
 '45253a':['#62334a','#281529'],'34334f':['#4d4b68','#222036'],'6eafe9':['#97d2ff','#447dc3'],
 e39c51:['#ffd17f','#be7033'],'372136':['#553149','#241425'],'782037':['#b0324a','#4e142b'],
 '4c273e':['#66334f','#30192c'],'9957aa':['#c17dcc','#693480'],'452437':['#68394d','#2d1b2b'],
 cd3265:['#ed4e82','#9c1844'],a49a47:['#bfba61','#776e34'],ab693d:['#d48749','#874727'],
 ddc5c6:['#f5e1dc','#b394a0'],'859342':['#afbf69','#59682b']
}
function light(items){
 for(const g of items){
  if(g.ty!=='gr')continue
  light(g.it)
  const j=g.it.findIndex(a=>a.ty==='fl')
  if(j<0)continue
  const rgb=g.it[j].c.k.slice(0,3).map(v=>Math.round(v*255).toString(16).padStart(2,'0')).join('')
  if(!Object.hasOwn(ramps,rgb))continue
  const points=g.it.filter(a=>a.ty==='sh').flatMap(a=>(a.ks.a?a.ks.k[0].s[0]:a.ks.k).v)
  if(!points.length)continue
  const xx=points.map(p=>p[0]),yy=points.map(p=>p[1])
  const x=Math.min(...xx),y=Math.min(...yy),w=Math.max(...xx)-x,h=Math.max(...yy)-y
  if(h<9||w<8)continue
  const [hi,low]=ramps[rgb]
  const brush=[x+w*.27,y,x+w*.52,y+h,hi,'#'+rgb,low]
  g.it[j]=shapes(({f})=>f('M0 0L1 1Z',brush))[0].it.find(a=>a.ty==='gf')
 }
}

export function finish(items,id,action){
 const gesture=action==='gesture',nod=action==='nod',surprise=action==='surprise'
 const playing=gesture||nod||surprise
 const names={}
 function collect(list){
  for(const g of list)if(g.ty==='gr'){
   if(g.nm)names[g.nm]=g
   collect(g.it)
  }
 }
 collect(items)
 const group=n=>{
   if(!names[n])throw Error('Missing '+id+' part '+n)
   return names[n]
 }
 const detail=(n,...args)=>add(group(n),...args)
 const tilt=(n,...args)=>settle(group(n),...args)
 const opacity=(n,frames,base=100)=>tr(group(n)).o=track(frames,base)
 const drift=(n,frames)=>{
   const part=tr(group(n)),[u,v]=part.a.k
   part.p=keys([[0,u,v],...frames.map(([t,x,y])=>[t,u+x,v+y]),[179,u,v]])
 }
 // Original comic emphasis marks were permanently on. Give each its own beat.
 if(names.accents){
   const f={liza:23,misha:34,kira:32,artem:55,semyon:33}[id]-(surprise?2:0)
   if(gesture||surprise){
    opacity('accents',[[f-9,0],[f-3,100],[f+17,100],[f+26,0]],0)
    if(id==='liza'&&gesture)drift('accents',[[10,0,0],[23,1,-17],[42,0,-8],[60,0,0]])
   }else tr(group('accents')).o=fixed(0)
 }
 if(id==='pasha'){
   // Compensate for the cap button moving outside the top at frame 34.
   items.splice(0,items.length,wrap('delivery-bust',[...items],{a:[362,724],p:[362,724],s:[97,97]}))
   detail('cap','visor-lip',({l,f})=>{
     l('M145 202Q170 216 214 201','#9e5cd4',5)
     f('M323 72Q353 71 370 81L338 82Z','#fff2ab')
   })
   detail('pizza','box-folds',({l})=>{
     l('M132 598L180 554M192 550L247 551','#fff7db',5)
     l('M506 618L540 586M134 659L228 661','#c3783e',4)
   })
   for(const g of group('hands').it.filter(g=>g.ty==='gr')){
     add(g,'knuckles',({f,l})=>{
       f('M125 647Q142 641 151 648Q130 651 125 647M166 670Q173 663 179 670L175 673Z','#ffdaa0')
       l('M107 621Q101 633 109 644','#dd8350',4)
     })
   }
   for(const g of group('eyes').it.filter(g=>g.nm?.startsWith('turn '))){
     const shifted=g.it.find(i=>i.nm?.startsWith('shift '))
     const eye=shifted.it.find(i=>i.nm?.startsWith('scale '))
     add(eye,'glint',({e})=>e(-18,1,3.8,5.2,ivory))
   }
   if(gesture)tilt('cap',[370,193],[[17,0],[29,-1.2],[39,1.1],[55,-.4],[67,0]])
   if(surprise)tilt('cap',[370,193],[[24,0],[36,-1.4],[47,.7],[63,0]])
   return
 }
 const root=group(names['canonical-scale']?'canonical-scale':names['canonical-art']?'canonical-art':'canonical-bust')
 // Keep framing inside both the native document and Center's crop.
 if(id==='semyon')Object.assign(tr(root),{p:fixed([40,68]),s:fixed([284,284])})
 if(id==='artem')Object.assign(tr(root),{p:fixed([7,15]),s:fixed([308,308])})

 if(['liza','misha','kira'].includes(id)){
   // Liza closes her eyes at the low point of the nod (49) and opens on the lift.
   const close=id==='kira'?(gesture?126:nod?18:117):id==='liza'?(gesture?92:nod?45:116):(gesture?121:nod?22:132)
   const eyes={
    liza:[[130.4,104.6,136.5,102.7,12],[162,96.2,165.5,95.3,9]],
    misha:[[104.3,85,110,82,12],[137.4,77.4,139.5,75,10]],
    kira:[[111,77,105,78,12],[143.5,68,140.5,70,8]]
   }[id]
   // Bind each lash and pupil highlight to its own lid, not the whole face.
   if(id==='kira'){
    group('eyes').it.shift()
    detail('eye-1','lash',({f})=>f('M100 78Q92 77 91 70Q93 68 100 71Q108 62 115 66Q105 65 100 78',ink))
    detail('eye-2','lash',({f})=>f('M151 62Q158 58 155 52L147 56Z',ink))
   }
   eyes.forEach(([x,y,u,v,r],i)=>{
    const pupil=group('pupil-'+(i+1)),eye=group('eye-'+(i+1))
    const [ox,oy]={liza:[[138,103.3],[168,96]],misha:[[111,82],[138,75]],kira:[[104,79],[138.5,71]]}[id][i]
    const lit=wrap('iris-and-light',pupil.it.splice(0,pupil.it.length-1),{p:[u-ox,v-oy]})
    add(lit,'glint',({e})=>e(ox-1.6,oy-2.6,1.35,1.55,ivory))
    pupil.it.unshift(lit)
    const s=tr(eye).s
    if(playing){
      const shape=surprise?s.k.filter(k=>k.t<close).map(k=>[k.t,k.s[0],100+(k.s[1]-100)*.53]):[[0,100,100]]
      tr(eye).s=keys([...shape,[close,100,100],[close+4,100,6],[close+6,100,6],[close+11,100,100],[179,100,100]])
      group('eyes').it.unshift(blink(eye,[close+4],x,y,r,'lid-'+(i+1)))
    }
   })
 }

 if(id==='kira'){
   detail('hair','wave-light',({l,f})=>{
     l('M68 40Q73 34 85 29M99 24L105 21','#a36060',1.8)
     f('M114 44Q122 23 141 35L133 33Q123 33 114 44','#8d4754')
   })
   detail('phone','camera-glass',({l})=>l('M193 106L199 108M198 110L194 123','#dab1cf',1.6))
   detail('grip','phone-grip',({l,f})=>{
     l('M181 131Q185 130 190 132M180 140L186 142','#e39a6f',1.7)
     f('M180 173L183 159L187 158L183 170Q188 175 191 175L191 182L181 178Z','#94452e')
   })
   // The cuff follows the wrist in local space, also throughout the reverse arc.
   const hand=group('left-hand')
   hand.it.splice(-1,0,wrap('wrist-seam',shapes(({p,l})=>{
     p('M48 211L61 199Q68 199 68 204L54 219Q49 220 48 211Z','#9b2449',ink,2.1)
     l('M51 211L59 204','#f3849b',1.6)
   })))
   detail('left-hand','thumb-pad',({f,l})=>{
     f('M62 217Q70 222 80 211L91 214Q76 213 71 223Z','#95452e')
     l('M85 199Q92 195 97 199M78 202L81 201','#e59b69',1.85)
   })
   if(gesture){
     tilt('hair',[101,62],[[16,0],[29,2],[43,-1.4],[62,.8],[82,0],[114,-1],[132,0]])
     // Unfold the thumb on the outside of the palm, beside the index finger.
     add(hand,'thumb',({p,l})=>{
       p('M77 213Q84 216 87 221C90 229 84 232 79 226L68 221','#b96740',ink,2.4)
       l('M82 220L85 224','#e59b69',1.8)
     },{a:[73,215],p:[73,215],s:keys([[0,0,0],[23,0,0],[34,100,100],[92,100,100],[111,0,0],[179,0,0]])})
   }
 }
 if(id==='liza'){
   detail('puff','curl-light',({l})=>l('M61 49Q65 45 70 48M84 32Q89 27 94 32M103 24Q107 20 112 24','#d7784c',2.4))
   detail('fist','thumb-and-cuff',({l,f})=>{
     l('M183 145Q191 141 196 146M183 151L187 151','#ffe3b2',1.9)
     f('M180 166Q187 171 195 165L194 172L181 175Z','#e8895f')
     l('M181 181Q188 183 197 177','#efbaf3',2)
   })
   detail('mouth','smile',({f})=>f('M144 124L160 123Q159 127 157 127L146 127Z',ivory))
   detail('clipboard','paper-edge',({l})=>l('M49 172L81 160M88 166L102 201','#e7c89b',1.8))
   if(playing){
     tilt('puff',[95,78],gesture?[[12,0],[26,5],[41,-4],[57,4],[73,-3],[88,1],[108,0]]:
       nod?[[14,0],[28,-4],[41,3],[53,-5],[68,2],[91,0]]:[[10,0],[24,5],[40,-3],[59,2],[84,0]])
     tilt('scarf',[137,169],[[12,0],[28,-4],[43,2],[59,-3],[76,1],[104,0]])
   }
 }
 if(id==='misha'){
   // His cardigan is stationary. Keeping the shoulder patch in the lifting
   // assembly previously broke the outer contour at the top of the action.
   const cuff=group('sleeves')
   cuff.it.splice(-2,1)
   // Closed cuff silhouettes remain complete even clear of the lower crop.
   const rims=cuff.it[1].it.filter(g=>g.ty==='sh')
   const ends=paths('M79 232Q66 210 79 189L95 188L98 226Q90 237 79 232ZM150 232L151 196L166 193Q179 206 168 233Q158 236 150 232Z')
   rims.forEach((g,i)=>{g.ks=ends[i].ks})
   detail('sleeves','cuff-rims',({l})=>l('M80 194L89 193M154 199L165 197','#a1dbff',2))
   detail('notes','folded-corner',({f,l})=>{
     f('M144 155L153 154L154 162Z','#ffe8d9')
     l('M91 181L98 180M139 180L151 178M140 185L146 184','#d99139',1.5)
   })
   detail('hands','fingers',({l,f})=>{
     l('M102 187Q111 181 118 184M123 193L130 195','#ffe1af',1.9)
     f('M95 208Q109 215 128 213Q120 219 98 212L94 213Z','#e8895f')
   })
   detail(surprise?'rest-art':'mouth','smile',({f})=>f('M118 105L135 106L133 109L119 108Z',ivory))
   if(gesture)tilt('notes',[126,188],[[16,0],[30,-3],[41,2.5],[53,-1.8],[69,1],[86,0]])
 }

 if(['albina','grisha','artem'].includes(id)){
   const pairs={
     albina:[[113,96],[155,93]],grisha:[[108,90],[138,86]],artem:[[104,80],[137,71]]
   }[id]
   for(const [i,side] of ['left','right'].entries()){
     const eye=group('eye-'+side),[x,y]=pairs[i]
     if(id==='artem'){
       // Move the glint with the iris, beneath the upper lid.
       const iris=wrap('iris-'+side,eye.it.splice(1,1))
       add(iris,'glint',({e})=>e(x,y,1.3,1.25,ivory))
       if(playing)tr(iris).p=keys([[0,0,0],[20,0,0],[34,-1.7,1.7],[70,-1.4,1.2],[106,0,0],[179,0,0]])
       eye.it.splice(1,0,iris)
       if(surprise){
         const lid=eye.it[0]
         tr(lid).p=keys([[0,0,0],[26,0,0],[40,0,-2.2],[85,0,-1.6],[117,0,0],[179,0,0]])
       }
     }else{
       detail(id==='grisha'?'pupil-'+side:'eye-'+side,'glint',({e})=>e(x,y,1.2,1.1,ivory))
       if(id==='grisha'&&playing)drift('pupil-'+side,gesture?[[12,0,0],[24,3.8,.4],[83,3.8,.4],[100,0,0]]:
         nod?[[18,0,0],[29,2.1,0],[109,2,0],[133,0,0]]:[[37,0,0],[45,3.3,0],[96,3.3,0],[107,0,0]])
     }
     const scales=tr(eye).s.k
     const frames=scales.filter((k,i)=>k.s[1]<=10&&scales[i-1].s[1]>10).map(k=>k.t)
     if(frames.length){
       const [u,v]=tr(eye).a.k
       const r=i?9:12
       group('eyes').it.unshift(blink(eye,frames,u,v,r,'lid-'+side))
     }
   }
   if(nod){
     const [d,peak,b,end]={albina:[28,48,70,100],artem:[51,91,130,158],grisha:[52,79,115,142]}[id]
     const head=group('head-rig'),[x,y]=tr(head).a.k
     tr(head).p=keys([[0,x,y],[d,x,y-1.6],[peak,x+.6,y+3],[b,x,y-1],[end,x,y],[179,x,y]])
   }
 }
 if(id==='albina'){
   detail('glasses','lens-reflections',({l,f})=>{
     f('M114 105L123 106L129 112Q121 111 114 105M169 102L175 100L179 102L173 104Z','#dbc6d5')
     l('M104 102L116 103M181 95L191 91','#d1858d',1.45)
   })
   detail('receipt','paper-roll',({l,f})=>{
     l('M198 144Q214 142 215 155','#f5e1cb',1.6)
     f('M155 212L182 211L179 216Z','#e7c9ad')
   })
   detail('hand-right','receipt-grip',({l})=>l('M191 174L198 177M188 182L192 184','#ffe7c0',1.9))
   detail('calculator','readout',({l})=>l('M52 147L55 146L56 149L53 150ZM59 145L60 148','#653643',1.4))
   if(gesture)tilt('receipt',[190,187],[[10,0],[30,4],[42,-2.5],[53,1.5],[67,0],[108,0],[124,-3],[140,1],[153,0]])
   if(surprise)drift('glasses',[[31,0,0],[48,-.4,1.8],[92,-.4,1.8],[129,0,0]])
 }
 if(id==='artem'){
   detail('glasses','rim-light',({l})=>l('M85 70Q90 65 96 65M121 66L125 62','#fff49b',1.9))
   detail('tablet','glass-reflection',({f,l})=>{
     f('M90 186L115 180L146 215L129 219Z','#4a394f')
     l('M122 180L151 211','#524351',1.8)
   })
   detail('stylus-hand','stylus-light',({l,f})=>{
     l('M188 97L180 108M178 120L184 116','#ffe0ac',1.7)
     f('M178 147Q186 150 193 142L189 151L191 174L187 177L185 153Z','#e88b62')
     l('M177 184Q189 192 199 182','#daa0e4',2)
   })
   detail('curls','curl-lights',({l})=>l('M57 44Q60 33 72 33M85 31Q87 19 97 21M105 17Q113 9 120 15','#86465b',2.2))
   if(playing)tilt('curls',[105,55],gesture?[[25,0],[42,-1],[78,1.3],[106,0]]:
     nod?[[61,0],[84,-2],[106,1.2],[123,0]]:[[29,0],[45,2],[60,-1],[83,0]])
 }
 if(id==='grisha'){
   detail('hair','hair-light',({l})=>l('M75 55Q81 45 93 45M126 41L139 35M55 75L60 71','#884754',2.1))
   detail('headphones','earpads',({f,l})=>{
     f('M87 176Q94 192 101 192L109 188Q100 187 97 181ZM129 182L140 185L145 179L139 183Z','#755976')
     l('M90 164L95 161M136 160L143 162','#f6dfea',1.8)
   })
   detail('lan','connector-tab',({l,f})=>{
     f('M181 131L186 124L193 128L187 137Z','#b6e0fd')
     l('M178 146L176 152M166 201L165 207','#89dfff',1.8)
   })
   detail('hand','cable-grip',({l,f})=>{
     l('M169 157Q176 152 184 157M167 167L172 166','#ffdaab',1.9)
     f('M174 186Q184 184 191 174L181 191L180 196L173 197Z','#df8359')
   })
   if(gesture)tilt('lan',[176,163],[[31,0],[55,2],[74,-3],[87,1],[103,0],[136,2],[151,0]])
 }
 if(['nina','semyon'].includes(id)){
   // Keep the frame of the glasses and cheeks still. Move only the irises,
   // so the whites remain inside the rims even on the strongest reaction.
   const nina=id==='nina'
   const eyes=group('eyes')
   const source=eyes.it.slice(0,-1).reverse()
   const close=nina?(gesture?94:nod?54:124):(gesture?105:nod?33:118)
   const specs=nina?[[115,80,106,81],[148,71,142,76]]:[[85,79,78,81],[119,77,111,80]]
   const rebuilt=specs.map(([x,y,u,v],i)=>{
     const pupil=wrap('iris-'+i,[source[i+2]])
     add(pupil,'glint',({e})=>e(u-1,v-2,1.35,1.5,ivory))
     if(playing)tr(pupil).p=keys(nina?
       [[0,0,0],[15,0,0],[28,2.5,.5],[73,2.5,.5],[99,0,0],[179,0,0]]:
       [[0,0,0],[15,0,0],[30,1.5,-1.2],[51,1.5,-1.2],[70,.6,1],[106,0,0],[179,0,0]])
     const art=[pupil,source[i]]
     if(nina){
       if(i)art.unshift(source[4])
       art.unshift(...shapes(({f})=>f(i?'M155 66L162 63Q161 68 156 70Z':'M103 83Q97 82 95 76Q101 78 104 76Z',ink)))
     }
     const eye=wrap('eye-'+i,art,{a:[x,y],p:[x,y]})
     if(playing){
       const reaction=surprise?[[24,100,100],[37,100,nina?115:100],[80,100,nina?108:100],[114,100,100]]:[]
       const closed=blink(eye,[close+4],x,y,10,'blink-'+i)
       tr(eye).s=keys([[0,100,100],...reaction,[close,100,100],[close+4,100,5],[close+6,100,5],[close+10,100,100],[179,100,100]])
       return [closed,eye]
     }
     return [eye]
   })
   tr(eyes).s=fixed([100,100])
   eyes.it=[...rebuilt.flat(),...source.slice(6),tr(eyes)]
 }
 if(id==='nina'){
   detail('keys','brass-light',({l})=>l('M61 171Q61 164 69 162M74 186L74 203','#ffe596',2.2))
   detail('mug','porcelain',({l,f})=>{
     f('M160 153Q163 168 198 162L197 166Q188 171 162 168Z','#ebc6a9')
     l('M163 129L163 148M203 134L208 134','#ffffff',2.3)
   })
   detail('grip','knuckles',({l,f})=>{
     l('M44 140Q54 128 63 133','#ffe0b0',2.1)
     f('M36 160Q40 165 49 164L48 168L36 165Z','#dd8255')
   })
   detail('bob','silver-light',({l})=>l('M70 52Q82 29 107 24M106 47L102 57','#fff1e0',2.3))
   if(playing){
     // Key ring and fingers share a pivot. The teeth trail each change of direction.
     if(gesture)tilt('keys',[64,151],[[17,-4],[34,12],[50,-13],[65,9],[79,-6],[94,4],[108,-3],[124,1.6],[142,0]])
     if(surprise){
       tilt('key-arm',[55,151],[[25,0],[38,2],[60,1],[87,-.5],[99,0]])
       tilt('keys',[64,151],[[28,0],[42,-4],[57,4],[73,-2],[91,0]])
     }
     tr(group('steam')).s=keys([[0,100,100],[42,92,107],[88,110,95],[134,96,103],[171,100,100],[179,100,100]])
   }
 }
 if(id==='semyon'){
   detail('hair','short-crop',({l,f})=>{
     l('M79 34L82 31M86 30L91 27M96 27L102 25M109 26L114 25','#e4a866',2)
     f('M145 36L159 44L162 55L150 51Z','#944f2e')
   })
   detail('bug','shell-light',({l,f})=>{
     l('M33 95L32 98','#ffafa1',2)
     f('M35 104Q44 107 49 101Q46 110 37 108Z','#a81d2e')
   })
   detail('hand','thumb-pad',({f,l})=>{
     l('M21 116Q22 110 30 109M34 123L42 120','#ffe0b1',2.1)
     f('M26 148Q40 155 52 146Q53 156 40 156L30 153Z','#e99866')
   })
   detail('glasses','lens-light',({l})=>l('M81 70Q85 68 88 70M116 67Q121 65 125 69','#ded4d2',1.55))
   if(gesture)tilt('bug',[35,109],[[19,0],[38,6],[52,-6],[68,3],[83,0],[106,-2],[127,0]])
   if(surprise){
     // His tongue retracts as he notices the second problem.
     const mouth=group('mouth')
     const tongue=wrap('tongue',mouth.it.splice(0,3),{o:track([[25,100],[31,0],[93,0],[100,100]],100)})
     mouth.it.unshift(tongue)
     add(mouth,'caught-breath',({p,f})=>{
       p('M108 104Q114 98 119 103Q121 112 115 113Q109 114 108 104Z','#723643',ink,2.3)
       f('M111 109Q114 106 118 109Q114 114 111 109','#fb8174')
     },{o:track([[27,0],[32,100],[93,100],[98,0]],0)})
   }
 }
 light(items)
}
