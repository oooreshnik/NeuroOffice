// Planar two-link limb. Constrain the joint to its bend side; allow cartoon stretch beyond reach.
function joint([x,y],[a,b],u,v,side=1){
 const dx=a-x,dy=b-y,d=Math.hypot(dx,dy)||.0001
 const k=Math.min(d,Math.max(0,(u*u-v*v+d*d)/(2*d))),h=Math.sqrt(Math.max(0,u*u-k*k))*side
 return [x+(dx*k-dy*h)/d,y+(dy*k+dx*h)/d]
}
function leg(m,t,walk,bob,wind,hit,jump,charge){
 const swing=t*14+(m<0?Math.PI:0),phase=(swing/(2*Math.PI)+1)%1
 const x=m*(24+13*hit+charge*9)+(phase<.5?1-4*phase:-Math.cos((phase-.5)*Math.PI*2))*walk*37+jump*30*m
 const y=-11-Math.max(0,-Math.sin(swing))*39*walk-Math.max(0,-m*jump)*48
 const hip=[m*16,-68+bob],foot=[x,y]
 return {hip,foot,knee:joint(hip,foot,35,34,-1),angle:Math.sin(swing)*walk*.4+wind*.12}
}
function ribbon(t,speed,wind,jump){
 const pts=[]
 for(let i=0;i<13;i++){
   const k=i/12,fall=(1-speed)*75*k*k
   pts.push([-27-158*k+fall*.43,-84+fall+Math.sin(k*8-t*11)*k*18+Math.cos(k*4-t*5)*9+20*k*(jump-wind)])
 }
 return pts
}
module.exports={joint,leg,ribbon}
