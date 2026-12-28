import { useEffect, useRef } from 'react';

export function WorkspaceField() {
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const canvas=ref.current, main=canvas?.parentElement;
  if(!canvas||!main)return;
  const ctx=canvas.getContext("2d");if(!ctx)return;
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  let w=0,h=0,last=0,frame=0,dpr=1;
  const step=11,levels=10;
  function resize(){
   if(!canvas||!main||!ctx)return;
   const rect=main.getBoundingClientRect(), left=Math.max(0,rect.left);
   w=Math.max(1,Math.min(innerWidth-left,rect.width));h=innerHeight;dpr=Math.min(devicePixelRatio||1,1.5);
   canvas.style.left=left+"px";canvas.style.width=w+"px";canvas.style.height=h+"px";
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);draw(performance.now());
  }
  function draw(now:number){
   if(!ctx)return;
   const t=reduced.matches?0:now/1000;
   ctx.clearRect(0,0,w,h);
   const bins=Array.from({length:levels},()=>[] as number[]);
   for(let y=5;y<h;y+=step){
    for(let x=5;x<w;x+=step){
     const u=x+t*28;
     const a=Math.sin(u*.009+y*.014)+.72*Math.sin(u*.018-y*.009+1.6)+.52*Math.cos(u*.029+y*.022-2.0)+.35*Math.sin(u*.04-y*.031);
     const patch=Math.max(0,Math.min(1,(a+.18)/1.15));
     const intensity=.026+.145*patch;
     const level=Math.min(levels-1,Math.round(intensity*40));if(level>0)bins[level].push(x,y);
    }
   }
   for(let i=1;i<levels;i++){
    ctx.fillStyle="rgba(220,230,242,"+(i/40)+")";
    ctx.beginPath();const b=bins[i];for(let n=0;n<b.length;n+=2){ctx.moveTo(b[n]+.57,b[n+1]);ctx.arc(b[n],b[n+1],.57,0,Math.PI*2)}ctx.fill();
   }
  }
  function update(now:number){frame=0;if(!reduced.matches&&!document.hidden){if(now-last>48){last=now;draw(now)}frame=requestAnimationFrame(update)}}
  function restart(){if(frame)cancelAnimationFrame(frame);frame=0;draw(performance.now());if(!reduced.matches&&!document.hidden)frame=requestAnimationFrame(update)}
  const observer=new ResizeObserver(resize);observer.observe(main);
  window.addEventListener("resize",resize);reduced.addEventListener("change",restart);document.addEventListener("visibilitychange",restart);
  resize();restart();
  return ()=>{observer.disconnect();window.removeEventListener("resize",resize);reduced.removeEventListener("change",restart);document.removeEventListener("visibilitychange",restart);if(frame)cancelAnimationFrame(frame)}
 },[]);
 return <canvas ref={ref} className="tembr-field-canvas" aria-hidden="true" />;
}
