// The corner of the original office from studio/media/office.png, looking
// towards the tall window. The holiday palette follows studio/stars4/winter.cjs.
// All geometry here is authored in composition coordinates, no external assets.
// start and freeze are absolute seconds, even for an excerpt of the short.
const master=18.4
module.exports=function room({fps=60,duration=master,w=1080,h=1920,start=0,freeze=null}={}){
  const layers=[], end=Math.round(duration*fps), K=k=>({a:0,k})
  const loopEnd=(Math.round(master*fps)-1)/fps
  const round=x=>Math.round(x*1000)/1000, col=h=>[1,3,5].map(i=>round(parseInt(h.slice(i,i+2),16)/255)).concat(1)
  const key=x=>x&&x.k!==undefined ? x:K(x)
  function track(keys) {
    const k=keys.map(([t,v])=>[Math.round(t*fps),Array.isArray(v)?v:[v]])
    const at=t=>{
      let j=k.findIndex(p=>p[0]>=t)
      if(j<0)return k[k.length-1][1]
      if(!j)return k[0][1]
      let [f0,p]=k[j-1],[f1,q]=k[j]
      return p.map((x,i)=>round(x+(q[i]-x)*(t-f0)/(f1-f0)))
    }
    const value=p=>p.length>1?p:p[0]
    if(freeze!==null)return K(value(at(Math.round(freeze*fps))))
    const a=Math.round(start*fps), b=a+end
    let spans=[[a,at(a)],...k.filter(([f])=>f>a&&f<b),[b,at(b)]]
    const eq=(x,y)=>x.every((a,i)=>a===y[i])
    if(spans.every(([,v])=>eq(v,spans[0][1])))return K(value(spans[0][1]))
    spans=spans.filter(([,v],i)=> !i||i===spans.length-1||!eq(v,spans[i-1][1])||!eq(v,spans[i+1][1]))
    return {a:1,k:spans.map(([f,s],i)=>i===spans.length-1?{t:f-a,s}:{t:f-a,s,o:{x:0.33,y:0.33},i:{x:0.67,y:0.67}})}
  }
  const seasons=(a,b,c,d)=>track([[2.68,a],[2.92,b],[4.28,b],[4.52,c],[5.88,c],[6.12,d],[7.48,d],[7.72,a]])
  const colors=(...c)=>seasons(...c.map(col))
  const winter=seasons(100,0,0,0),spring=seasons(0,100,0,0),summer=seasons(0,0,100,0),autumn=seasons(0,0,0,100)
  const tr=({p=[0,0],a=[0,0],r=0,s=[100,100],o=100}={})=>({p:key(p),a:key(a),s:key(s),r:key(r),o:key(o)})
  const P=(points,closed=true)=>{
    const v=[],i=[],o=[]
    for(const [x,y,ix=0,iy=0,ox=0,oy=0] of points){v.push([x,y]);i.push([ix,iy]);o.push([ox,oy])}
    return {ty:'sh',ks:K({v,i,o,c:closed})}
  }
  const line=(...p)=>P(p,false)
  const box=(x,y,w,h,r=0)=>({ty:'rc',d:1,p:K([x+w*.5,y+h*.5]),s:K([w,h]),r:K(r)})
  const dot=(x,y,r,v=r)=>({ty:'el',d:1,p:K([x,y]),s:K([2*r,2*v])})
  const fill=(c,o=100)=>({ty:'fl',c:key(typeof c==='string'?col(c):c),o:key(o),r:1})
  const edge=(c,w,o=100)=>({ty:'st',c:key(typeof c==='string'?col(c):c),w:K(w),o:key(o),lc:2,lj:2,ml:4})
  const grad=(a,b,c)=>({ty:'gf',t:1,o:K(100),s:K(a),e:K(b),g:{p:c.length,k:K(c.flatMap((x,i)=>[round(i/(c.length-1)),...col(x).slice(0,3)]))},r:1})
  // Batch paths sharing one paint into an editable, named shape group.
  function G(nm,items,transform){return {ty:'gr',nm,it:[...items,{ty:'tr',...tr(transform)}]}}
  function lay(nm,groups,opt={}){
    const ind=7001+layers.length
    layers.unshift({ty:4,sr:1,ind,nm,ddd:0,ip:0,op:end,st:0,ks:tr(opt),ao:0,bm:0,shapes:groups.reverse()})
  }
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i))
  const bark='#4d3446', cream='#fff3c9', ink='#39243a', trim='#302642'
  // Each walk lasts one day. The sky and the two casts of sunlight follow
  // the same transit. The disk travels back off camera between sunsets.
  const cycles=(...keys)=>track([2.8,4.4,6].flatMap((t,j)=>keys.map(([dt,v])=>[t+dt,typeof v==='function'?v(j):v])))
  const sun=cycles([0,[522,684]],[.32,[687,453]],[.56,[775,362]],[.78,[852,327]],[1,[935,346]],[1.24,[1024,426]],[1.56,[1228,646]])
  const moon=track([[0,[837,348]],[2.46,[886,322]],[2.82,[1160,533]],[7.34,[580,543]],[7.87,[764,392]],[9,[789,370]],[loopEnd,[837,348]]])
  const shift=track([[2.68,[356,0]],[4.4,[-75,-30]],[6,[-440,-8]],[7.74,[-1100,55]]])
  const dusk=cycles([0,j=>j?44:0],[.15,32],[.32,0],[1.13,0],[1.42,63],[1.57,j=>j===2?0:44])
  const daylight=cycles([0,0],[.32,j=>[64,88,31][j]],[.79,j=>[90,100,46][j]],[1.24,j=>[54,82,17][j]],[1.56,0])
  const sweep=cycles([0,[-285,0]],[.8,[0,0]],[1.56,[493,0]])

  // Sky: a fixed dusk wash plus a daylight and a storm front.
  lay('01 · Окно / небо и зарево',[
    G('Зимнее небо',[box(635,-240,780,1940),grad([740,178],[735,1110],['#24316b','#505dae','#eb92a2'])]),
    G('Светлый день',[box(635,-240,780,1940),grad([800,160],[800,1010],['#139cdd','#83e4f8','#fff1d2'])],{o:seasons(0,100,100,0)}),
    G('Дождевые тучи',[box(635,-240,780,1940),grad([820,185],[820,1070],['#494e76','#9b9aba','#ffbe94'])],{o:autumn}),
    G('Рассвет и закат',[box(635,-240,780,1940),grad([820,190],[820,645],['#735291','#ff8357','#ffdb85'])],{o:dusk}),
    G('Звёзды',[...repeat(13,i=>dot(694+(i*179)%427,239+(i*257)%520,i%3+2)),fill('#f8e6d9',95)],{o:winter}),
    G('Лунное сияние',[dot(0,0,101),dot(0,0,77),fill('#ccedff',11)],{p:moon,o:winter}),
    G('Месяц',[P([[27,-59,0,0,-94,-29],[-26,59,-80,-33,64,28],[62,-21,16,56,-47,59],[27,-59,-58,-3]]),fill('#fff6c9')],{p:moon,o:winter}),
    G('Солнце',[dot(0,0,134),dot(0,0,108),fill('#ffed62',25)],{p:sun,o:seasons(0,46,100,21)}),
    G('Солнечный диск',[dot(0,0,89),grad([0,-84],[0,88],['#fffef3','#fff586','#ffce46'])],{p:sun,o:seasons(0,88,100,45),s:seasons([65,65],[68,68],[100,100],[74,74])}),
    G('Летящие облака',[...repeat(5,i=>{
      const x=387+i*380,y=[422,498,391,496,368][i]
      return P([[x,y],[x,y-24,0,0,12,-28],[x+63,y-37,-23,-24,24,-65],[x+179,y-39,-25,-72,16,-7],[x+264,y,-21,-45]])
    }),fill('#fffdf3',74)],{p:shift,o:seasons(0,95,52,48)})
  ])
  const panes=[],lit=[],rim=[],dots=[]
  for(const [x,y,count,dx] of [[686,957,3,145],[835,841,3,132],[963,982,3,139]]){
    rim.push(box(x,y,dx,490,7))
    panes.push(box(x+dx-24,y+3,22,481,4))
    for(let i=0;i<8;i++){
      const n=(9*i+y)%count, xx=x+14+n*32,yy=y+24+i*43
      lit.push(box(xx,yy,17,26,2))
      dots.push(box(x+14+((n+i%2+1)%count)*32,yy,17,26,2))
    }
  }
  lay('02 · Город / свет в окнах',[
    G('Дальний план',[box(653,820,102,490),box(726,744,67,520),box(789,905,134,402),box(972,749,105,641),box(1007,725,64,70),fill(colors('#626ca8','#68b1cc','#76b9da','#a28791'))]),
    G('Ближний план',[...rim,box(850,811,85,41),fill(colors('#3d4079','#7390b7','#6d94bb','#756c86'))]),
    G('Вечерние тени',[...panes,fill('#161942',39)]),
    G('Антенна',[line([890,811],[890,758]),edge('#423758',6)]),
    G('Маяк',[dot(890,757,6),fill('#ff9784')]),
    G('Стёкла домов',[...dots,fill('#a4d3ee',42)]),
    G('Окна квартир',[...lit,fill(colors('#ffd584','#e7f8ff','#faffff','#ffd9aa'))]),
    G('Карнизы',[line([694,1003],[804,1003]),line([836,872],[965,872]),line([973,1024],[1077,1024]),edge('#23224e',5,58)]),
    G('Снег на крыше',[box(681,947,152,17,9),box(855,803,87,16,8),box(959,972,149,18,8),fill('#d4ebff')],{o:winter})
  ])
  // The tree is framed by the opening. The wall in front crops all particles.
  const clusters=[[749,696,52],[849,634,68],[818,722,78],[927,566,71],[1014,550,62],[1033,657,87],[948,737,64],[1066,454,76],[1052,836,70]]
  const boughs=[
    line([1110,849,0,0,-92,-80],[838,723,88,0,-31,-2],[710,672,42,38]),
    line([979,770,0,0,-58,-66],[850,632,58,80]),
    line([1013,781,0,0,-28,-153],[1087,454,-75,105]),
    line([1019,610],[932,562],[894,522]),line([745,696],[738,655]),line([906,690],[915,628]),
    line([897,733],[814,784]),line([1055,803],[1006,880])
  ]
  const foliageAlpha=track([[2.73,0],[2.94,100],[7.42,100],[7.64,0]])
  lay('03 · Ветка у стекла',[
    G('Дальний ярус',[...clusters.map(([x,y,r])=>dot(x+8,y+12,r+25,r)),fill(colors('#663964','#568866','#296d68','#a34341'))],{o:foliageAlpha}),
    G('Ствол',[P([[1120,420],[1071,499,9,-35,-5,48],[1062,752,6,-151,-10,61],[1120,1009,-31,-148]]),fill(bark)]),
    G('Сучья',[...boughs.slice(0,3),edge(bark,20)]),
    G('Веточки',[...boughs.slice(3),edge(bark,10)]),
    G('Заснеженная ветка',[line([724,673,0,0,100,58],[875,705,-64,10]),line([863,631],[905,676]),line([996,725,0,0,-7,-82],[1062,491,-49,88]),line([925,550],[991,583]),edge('#e5f6ff',18)],{o:winter}),
    G('Крона',[...clusters.map(([x,y,r])=>dot(x,y,r,r*.79)),fill(colors('#94a95f','#9ad45d','#62b64f','#fa852e'))],{o:foliageAlpha}),
    G('Верхушки',[...clusters.map(([x,y,r])=>dot(x-11,y-20,r*.82,r*.54)),fill(colors('#aff299','#c9ed77','#97d745','#ffbe38'))],{o:foliageAlpha}),
    G('Блики листьев',[...clusters.map(([x,y])=>line([x-33,y-32],[x-10,y-45])),edge('#fff79b',9,66)],{o:foliageAlpha}),
    G('Розовые бутоны',[...clusters.flatMap(([x,y,r])=>[dot(x-16,y-14,32),dot(x+22,y+3,24)]),fill('#ff99a6')],{o:spring}),
    G('Вишнёвый цвет',[...clusters.flatMap(([x,y])=>[dot(x-31,y-18,14),dot(x-6,y-23,14),dot(x-17,y+2,14),dot(x+22,y-1,12)]),fill('#fff4e2')],{o:spring}),
    G('Серединки',[...clusters.map(([x,y])=>dot(x-18,y-12,9)),fill('#ffb336')],{o:spring})
  ])
  // Repeated rows of moving snow form a periodic field with no seam.
  function flurry(offset,period,size,dx,dy,alpha){
    const rows=[]
    for(let i=0;i<5;i++){
      let row=repeat(8,j=>dot(697+((i*71+j*97+offset)%417),j*155+((i*137+offset)%145)-85,size+(i%3)*1.5))
      rows.push(...row,...row.map(pt=>dot(pt.p.k[0],pt.p.k[1]+1240,pt.s.k[0]*.5)),...row.slice(0,2).map(pt=>dot(pt.p.k[0],pt.p.k[1]+2480,pt.s.k[0]*.5)))
    }
    // Move one or more complete tile heights across the master.
    const n=Math.max(1,Math.round(master/period)),keys=[]
    for(let k=0;k<n;k++){
      let t=k*loopEnd/n, step=loopEnd/n
      keys.push([t,[0,-dy]],[t+step*.38,[dx,-dy*.62]],[t+step*.72,[-dx*.48,-dy*.28]],[t+step-1/fps,[0,-dy/(fps*step)]])
    }
    keys.push([loopEnd,[0,-dy]])
    return G('Хлопья снега', [...rows,fill('#f6fcff',alpha)],{p:track(keys)})
  }
  lay('04 · Метель',[flurry(5,5,4,28,1240,87)],{o:winter})


  const leaf=(x,y)=>P([[x-20,y+2,0,0,16,-24],[x+19,y-7,-11,0,0,17],[x-20,y+2,20,10]])
  const showers=[]
  for(let i=0;i<10;i++){
    // The drift between tiles equals the motion over one cycle.
    let x=603+i*113%602,y=(i*137)%400-275
    for(let j=0;j<=4;j++)showers.push(line([x,y+j*400],[x-11,y+j*400+66]))
  }
  const rainKey=[]
  for(let i=0;i<6;i++){
    rainKey.push([5.86+i*.32,[0,0]],[5.86+i*.32+.32-1/fps,[0,400-400/(fps*.32)]])
  }
  lay('05 · Погода / ливень и листопад',[
    G('Ливень',[...showers,edge('#d5e8fe',4,64)],{p:track(rainKey)}),
    ...[0,1,2].map((i)=>G('Листья '+(i+1),[...repeat(4,j=>leaf(77*(j%2),j*139)),fill(['#fb7042','#ffc231','#ffe174'][i])],
     {p:track([[5.79+i*.2,[1091,114+i*32]],[6.36+i*.18,[789,485+i*109]],[6.88+i*.16,[922,795+i*65]],[7.52+i*.15,[657,1467]]]),
      r:track([[5.8,6],[6.5,32],[6.94,-13],[7.57,54]])}))
  ],{o:autumn})
  lay('06 · Поток воздуха / падающие лепестки',[
    G('Лепестки',[...repeat(15,i=>dot(740+i*101%410,i*71,13,7)),fill('#ffedf7')],{p:track([[2.68,[53,-194]],[3.27,[-75,181]],[3.92,[20,377]],[4.5,[-128,787]]])})
  ],{o:spring})
  lay('07 · Стекло',[
    G('Небесный отблеск',[P([[1112,291],[1112,462],[638,979],[638,803]]),P([[1112,502],[1112,546],[638,1060],[638,1016]]),fill('#fffafa',10)]),
    G('Переплёт',[box(635,895,665,25,2),box(1017,150,22,1210),fill('#453753'),edge('#2f243c',5)]),
    G('Переплёт / линия света',[box(638,897,651,4),box(1019,183,4,1126),fill('#ab8c98')])
  ])
  lay('08 · Стена и подоконник',[
    G('Штукатурка',[box(-380,-250,1048,2220),box(635,-240,820,441),box(635,1379,820,591),grad([115,-48],[344,1718],['#774356','#e29075','#ef9f70','#844354'])]),
    G('Дневная стена',[box(-380,-250,1048,2220),box(635,-240,820,441),box(635,1379,820,591),grad([0,0],[44,1550],['#b96458','#ffd79e','#e78a67'])],{o:seasons(0,89,100,26)}),
    G('Тёплый закат',[box(-380,-250,1048,2220),box(635,-240,820,441),box(635,1379,820,591),fill('#d55148',74)],{o:dusk}),
    G('Утренние полосы',[P([[-200,890],[671,382],[671,597],[-200,1118]]),P([[-200,1183],[671,671],[671,902],[-200,1417]]),fill('#fff0ac',53)],{p:cycles([0,[0,430]],[.78,[0,-238]],[1.56,[0,650]]),o:daylight}),
    G('Тень балки',[box(592,129,620,74,14),box(593,128,64,1382),box(565,1404,691,95,13),fill('#421738',30)]),
    G('Рама',[box(621,136,685,65,6),box(621,155,62,1264),box(621,1362,658,58),fill('#4a364b'),edge(trim,6)]),
    G('Текстура дерева',[box(625,158,24,1247),box(624,139,661,23),box(624,1363,661,18),fill('#995c52')]),
    G('Золотая фаска',[box(625,145,5,1214),box(650,1365,641,5),box(625,141,692,5),fill('#ffc27d')]),
    G('Полка',[P([[621,1404],[1320,1404],[1339,1454],[585,1454]]),fill('#ffc68c'),edge(ink,6)]),
    G('Подоконник',[box(584,1451,711,44,8),fill('#b26452'),edge(ink,5)]),
    G('Блик полки',[box(590,1454,645,9,4),fill('#ffe6ae')]),
    G('Профиль стены',[box(-116,116,1320,18,3),fill('#76434c'),edge(ink,5)]),
    G('Свет на стене',[box(-109,134,730,5),fill('#fcb281',76)])
  ])
  // Winter paper garland: slightly asymmetric scallops, jewel bulbs on a cord.
  const bulbs=repeat(12,i=>[i*99-12,round(56+133*Math.sin(Math.PI*((i+.2)%5.8)/5.8))]).filter((_,i)=>i!==3&&i!==4)
  function pulse(i){
    return track(repeat(21,j=>[loopEnd*j/20,j%2===i?94:51]))
  }
  lay('09 · Гирлянда / январь',[
    G('Шнур',[line(...bulbs.map(([x,y],j)=>[x,y,-26,j%6===0?-8:0,26,j%6===0?8:0])),edge('#39243d',10)]),
    G('Патроны',[...bulbs.map(([x,y])=>box(x-12,y-4,24,36,7)),fill('#542c3c'),edge(ink,4)]),
    ...['#ffc640','#ff7745','#70efe3'].map((h,i)=>{
      const bulbsOfColor=bulbs.filter((b,j)=>j%3===i)
      return G('Ореол '+(1+i),[...bulbsOfColor.map(([x,y])=>dot(x,y+47,67)),fill(h,15)],{o:pulse(i%2)})
    }),
    G('Ореолы / тёплый свет',[...bulbs.map(([x,y])=>dot(x,y+47,38)),fill('#ffd877',20)],{o:pulse(1)}),
    ...['#ffc640','#ff7345','#6ef5db'].map((h,i)=>G('Лампы '+(i+1),[...bulbs.filter((b,j)=>j%3===i).map(([x,y])=>dot(x,y+47,20,25)),fill(h),edge('#77364a',4)])),
    G('Блики',[...bulbs.map(([x,y])=>dot(x-4,y+43,10,14)),fill('#fffed6')])
  ],{o:winter})
  // Four hours per season, with a small wind-up and spring recoil. Keep
  // the angles unwrapped for Lottie, including their 12:1 gearing.
  const hours=[[2.59,0],[2.68,-.025],[2.8,.04],[2.96,.29],[4.4,4],[6,8],[7.38,11.61],[7.54,11.94],[7.64,12.025],[7.73,12]]
  const hand=(initial,rate)=>track(hours.map(([t,h])=>[t,round(initial+rate*h)]))
  const polar=(i,r)=>[round(r*Math.sin(Math.PI*i/6)),round(-r*Math.cos(Math.PI*i/6))]
  const ticks=repeat(12,i=>i)
  lay('09а · Настенные часы / год за три прохода',[
    G('Тень корпуса',[dot(0,0,100),fill('#391c36',43)],{p:track([[2.7,[5,12]],[2.95,[-15,5]],[3.6,[-4,13]],[4.28,[12,6]],[4.53,[-15,5]],[5.2,[-4,13]],[5.88,[12,6]],[6.13,[-15,5]],[6.8,[-4,13]],[7.45,[12,6]],[7.72,[5,12]]])}),
    G('Корпус из эмали',[dot(0,0,96),grad([-57,-84],[48,84],['#99fff5','#1fb9ab','#176a83','#18364b']),edge(ink,7)]),
    G('Латунная оправа',[dot(0,-2,85),grad([-21,-86],[40,68],['#fff1a4','#ffba44','#c86339']),edge(ink,4)]),
    G('Циферблат',[dot(0,-2,77),grad([0,-78],[0,69],['#ffdda0','#fffde8','#fff0cf']),edge(ink,4)]),
    G('Полутона',[...ticks.map(i=>dot(...polar(i+.5,67),2.3)),fill('#c38357')]),
    G('Часовые деления',[...ticks.filter(i=>i%3).map(i=>line(polar(i,62),polar(i,68))),edge('#43283b',6)]),
    G('Четверти',[...ticks.filter(i=>!(i%3)).map(i=>line(polar(i,56),polar(i,67))),edge('#a83736',9)]),
    G('Часовая стрелка',[line([0,5],[0,-43]),edge('#28253e',15)],{r:hand(305,30)}),
    G('Минутная стрелка',[line([0,12],[0,-59]),edge('#43283b',12)],{r:hand(60,360)}),
    G('Алая эмаль',[line([0,12],[0,-59]),edge('#ff442f',7)],{r:hand(60,360)}),
    G('Ось',[dot(0,0,11),fill('#ffc140'),edge(ink,5)]),
    G('Блик на стекле',[line([-86,-32,0,0,12,-30],[-34,-85,-22,8]),line([-19,-89],[-9,-91]),edge('#fffeee',5,90)])
  ],{p:[350,185]})
  const patio=seasons(99,41,12,74)
  // The gold pendant lamp from the pilot and a small wall detail behind it.
  lay('10 · Латунный светильник',[
    G('Подвес',[box(104,-222,12,403,4),fill('#79444a'),edge(ink,5)]),
    G('Патрон',[box(85,163,50,53,12),fill('#e7872b'),edge(ink,6)]),
    G('Тёплый круг',[dot(111,293,211,198),fill('#ffbd56',18)],{o:patio}),
    G('Свет на стене',[P([[-28,288],[249,288],[565,1350],[-270,1350]]),
      {ty:'gf',t:1,o:K(100),s:K([0,310]),e:K([0,1160]),g:{p:2,k:K([0,1,.91,.64,1,1,.8,.42,0,.34,1,0])},r:1}],{o:patio}),
    G('Купол',[P([[-29,298,0,0,27,-146],[248,298,-21,-146]]),grad([-28,221],[246,295],['#ffe070','#ffac30','#bd4f27']),edge(ink,7)]),
    G('Рефлекс',[P([[-3,285,0,0,14,-49],[83,201,-49,7,-24,18],[42,285,5,-24]]),fill('#fff3bc',74)]),
    G('Рассеиватель',[dot(110,297,138,20),fill('#fff4ae'),edge(ink,6)]),
    G('Нить лампы',[dot(106,293,54,10),fill('#fffef6')])
  ])
  lay('11 · Стол / тёплый шпон',[
    G('Стена / линия тени',[box(-188,1569,1560,79),fill('#4a253f',61)]),
    G('Столешница',[box(-250,1608,1590,640),grad([0,1610],[77,2000],['#faaf69','#c9694a','#894143']),edge(ink,7)]),
    G('Швы',[line([-105,1736],[1388,1736]),line([521,1739],[615,1948]),line([253,1608],[192,1736]),edge('#95433f',5)]),
    G('Фаски',[line([-124,1618],[1420,1618]),line([-124,1744],[1420,1744]),edge('#ffdd93',6,73)]),
    G('Волокна',[line([-40,1668],[143,1668]),line([688,1712],[890,1712]),line([644,1766],[794,1766]),line([68,1860],[529,1860]),line([275,1903],[386,1903]),line([782,1842],[1263,1842]),edge('#7f3a43',4,32)]),
    G('Падающий свет',[P([[788,1615],[1058,1615],[611,1945],[234,1945]]),P([[1114,1615],[1247,1615],[824,1945],[700,1945]]),fill('#fff1aa',43)],{p:sweep,o:daylight})
  ])
  const stack=[]
  for(const [x,y,j,c] of [[-45,1588,331,'#266978'],[-58,1517,300,'#ce5251'],[-92,1452,372,'#234c68']]){
    stack.push(G('Переплёт',[box(x,y,j,70,12),fill(c),edge(ink,6)]),
      G('Страницы',[box(x+4,y+13,j-33,44,5),fill('#ffda9d'),edge(ink,4)]),
      G('Кромка',[box(x+8,y+18,j-44,10,3),fill('#fff0bd')]))
  }
  lay('12 · Книги и папоротник',[
    G('Тени на столе',[dot(95,1650,262,44),dot(1024,1644,145,32),fill('#5b2338',36)]),
    ...stack,
    G('Закладка',[P([[103,1551],[145,1551],[145,1614],[124,1598],[103,1614]]),fill('#ffd153'),edge(ink,5)]),
    G('Раскидистые листья',[P([[94,1398,0,0,-13,-144],[-106,1250,98,-29,26,91]]),P([[100,1408,0,0,-41,-142],[44,1124,-49,53,82,24]]),P([[105,1389,0,0,-8,-92],[248,1218,-83,9,-14,104]]),P([[97,1383,0,0,5,-68],[348,1311,-152,-42,-78,91]]),fill('#19504d'),edge('#302938',5)]),
    G('Свет на листьях',[P([[54,1140,0,0,-2,68],[115,1320,-53,-127,3,-49]]),P([[151,1322,0,0,18,-28],[237,1231,-33,34,-50,13]]),P([[87,1351,0,0,-31,-32],[-50,1269,69,4,42,45]]),fill('#67a94b')]),
    G('Прожилки листьев',[line([98,1375],[67,1194]),line([102,1360],[195,1288]),line([34,1299],[82,1357]),line([162,1370],[293,1326]),edge('#9cc15c',5,66)]),
    G('Кашпо',[P([[21,1351],[188,1351],[165,1447],[45,1447]]),fill('#d96847'),edge(ink,6)]),
    G('Грань',[P([[48,1350],[115,1350],[119,1440],[68,1440]]),fill('#ffb067')]),
    G('Кромка горшка',[box(10,1327,192,42,11),fill('#ff9457'),edge(ink,6)]),
    G('Карандаши',[line([1024,1564],[946,1404]),edge('#322635',24)]),
    G('Охра',[line([1024,1564],[946,1404]),edge('#ffba47',15)]),
    G('Маркер',[line([1041,1572],[1070,1378]),edge('#322635',34)]),
    G('Мята',[line([1041,1572],[1070,1378]),edge('#5ccac7',22)]),
    G('Органайзер',[box(950,1494,154,161,22),fill('#317180'),edge(ink,7)]),
    G('Блик металла',[box(956,1506,147,8,4),box(975,1529,16,96,7),fill('#67c5c6')])
  ])
  return layers
}
