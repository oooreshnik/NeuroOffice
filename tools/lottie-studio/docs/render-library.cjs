'use strict';
const {app,BrowserWindow,session}=require('electron'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),pub=path.join(root,'public'),qa=path.join(root,'docs','.qa-player');
fs.mkdirSync(qa,{recursive:true});app.setPath('userData',qa);
app.commandLine.appendSwitch('disable-renderer-backgrounding');app.commandLine.appendSwitch('disable-gpu');
const player=fs.readFileSync(path.join(pub,'vendor','lottie_light.min.js'),'utf8');
const lib=JSON.parse(fs.readFileSync(path.join(pub,'library','index.json'),'utf8')).samples;
const read=p=>JSON.parse(fs.readFileSync(path.join(pub,p),'utf8'));
const items=lib.map(x=>({id:x.id,name:x.name,data:read(x.file.slice(1))}));
const refs=[{id:'launch',name:'Original Chatik launch',data:read('references/chatik-launch-original.json')}];
const html='<!doctype html><meta charset="utf-8"><style>html,body{margin:0;background:#081621;color:#ecfff6;font:15px Arial,sans-serif;}body{overflow:hidden}.grid{display:grid;gap:12px;padding:12px;box-sizing:border-box}.card{background:radial-gradient(ellipse at 50% 40%,#143448,#081721 70%);border:1px solid #285063;border-radius:12px;overflow:hidden;text-align:center;display:flex;flex-direction:column;justify-content:center;align-items:center}.art{width:100%;height:100%;min-height:0;flex:1}.label{padding:9px 5px 7px;line-height:1.15;font-weight:bold}.single{width:100vw;height:100vh;background:radial-gradient(ellipse at 50% 40%,#17374b,#071721 70%);}</style><main id="mount"></main>';
let win;
async function draw(cells,w,h,cols,single=false){
  win.setContentSize(w,h);
  await win.loadURL('data:text/html;charset=utf-8,'+encodeURIComponent(html));
  await win.webContents.executeJavaScript(player+'\n;void 0',true);
  const result=await win.webContents.executeJavaScript('('+function(cells,w,h,cols,single){
    return new Promise(async(resolve,reject)=>{
      try{
        const mount=document.getElementById('mount');const grid=document.createElement('div');mount.append(grid);
        grid.className=single?'single':'grid';
        if(!single){grid.style.width=w+'px';grid.style.height=h+'px';grid.style.gridTemplateColumns='repeat('+cols+',minmax(0,1fr))';grid.style.gridTemplateRows='repeat('+Math.ceil(cells.length/cols)+',minmax(0,1fr))';}
        const players=[];
        for(const c of cells){
          let host=grid;
          if(!single){host=document.createElement('div');host.className='card';grid.append(host);}
          const art=document.createElement('div');art.className='art';if(single)art.style.height='100vh';host.append(art);
          if(!single){const label=document.createElement('div');label.className='label';label.textContent=c.label;host.append(label);}
          const p=lottie.loadAnimation({container:art,renderer:'svg',loop:false,autoplay:false,animationData:c.data,rendererSettings:{preserveAspectRatio:'xMidYMid meet',progressiveLoad:false}});
          await new Promise((ok,fail)=>{let t=setTimeout(()=>fail(Error('DOMLoaded timeout')),4000);p.addEventListener('DOMLoaded',()=>{clearTimeout(t);ok()});if(p.isLoaded){clearTimeout(t);ok()}});
          p.goToAndStop(c.frame,true);players.push(p);
        }
        await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
        resolve({count:players.length,svg:document.querySelectorAll('svg').length,nonempty:[...document.querySelectorAll('svg')].every(x=>x.querySelectorAll('path,ellipse,rect').length>0)});
      }catch(e){reject(e)}
    });
  }.toString()+')('+JSON.stringify(cells)+','+w+','+h+','+cols+','+single+')',true);
  if(result.count!==cells.length||result.svg!==cells.length||!result.nonempty)throw Error('invalid render count');
  await new Promise(r=>setTimeout(r,150));
  return (await win.webContents.capturePage()).toPNG();
}
app.whenReady().then(async()=>{
  session.defaultSession.webRequest.onBeforeRequest((d,cb)=>cb({cancel:!d.url.startsWith('data:')&&!d.url.startsWith('file:')}));
  win=new BrowserWindow({width:1400,height:850,useContentSize:true,show:false,backgroundColor:'#081621',paintWhenInitiallyHidden:true,webPreferences:{nodeIntegration:false,contextIsolation:true,sandbox:true,backgroundThrottling:false}});
  const map=(x,frame,label=x.name+' / '+frame)=>({data:x.data,frame,label});
  const showcase=items.map(x=>map(x,45,x.name));
  fs.writeFileSync(path.join(pub,'references','original-library-showcase.png'),await draw(showcase,1380,900,3));
  const motion=items.flatMap(x=>[0,45,95,145].map(f=>map(x,f)));
  fs.writeFileSync(path.join(pub,'references','original-library-motion.png'),await draw(motion,1400,1536,4));
  const refCells=refs.flatMap(x=>[0,120,240,360,480,600].map(f=>map(x,f)));
  fs.writeFileSync(path.join(pub,'references','chatik-launch-contact-sheet.png'),await draw(refCells,1380,900,3));
  for(let i=0;i<items.length;i++){
    const x=items[i];fs.writeFileSync(path.join(pub,'library',x.id+'-preview.png'),await draw([map(x,45)],512,512,1,true));
  }
  const index=JSON.parse(fs.readFileSync(path.join(pub,'library','index.json'),'utf8'));for(const s of index.samples)s.preview='/library/'+s.id+'-preview.png';
  fs.writeFileSync(path.join(pub,'library','index.json'),JSON.stringify(index,null,2));
  console.log('Rendered 6 previews, 6 showcase cells, 24 motion cells, 6 benchmark frames.');win.destroy();app.exit(0);
}).catch(e=>{console.error('Render failed:',e.message);if(win&&!win.isDestroyed())win.destroy();app.exit(1)});
