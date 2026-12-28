// Minimal custom scene demonstrating the stable frame contract and the shared camera.
const {g,at,end,rect,oval,glow,star,background,TAU,ice,sun}=require('../stage.cjs')
function frame(f,[zoom,x,y,roll],project){
 at(270,480,zoom,roll);g.translate(-x,-y)
 rect(-100,-100,740,1160,'#07152b')
 if(background())g.drawImage(background(),0,0,540,960)
 const a=f/90*TAU
 glow(270,480,210,'#ff912a',.6)
 oval(270,480,144,144,null,'#668498',2)
 star(270,480,46,sun,a*.1)
 const xx=270+144*Math.cos(a), yy=480+144*Math.sin(a)
 glow(xx,yy,58,ice);oval(xx,yy,19,19,ice)
 end()
}
module.exports={frame}
