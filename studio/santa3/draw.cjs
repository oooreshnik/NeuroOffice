const fs=require('node:fs'),{createCanvas}=require('@napi-rs/canvas')
const which=process.argv[2],brief=require('./brief.json')
if(which==='sheet')process.env.WIDTH='540'
const {start,cv,g,rect}=require('../src/stage.cjs'),scene=require('./scene.cjs'),frames=require('./shots.json')
function pic(i){start();rect(0,0,540,960,'#312042');scene.frame(frames[i].f,frames[i].cam);return cv}
async function run(){
 if(scene.prepare)await scene.prepare()
 if(which==='sheet'){
 const sheet=createCanvas(5*216,384*Math.ceil(brief.samples.length/5)),ctx=sheet.getContext('2d')
 brief.samples.forEach((f,i)=>{
  let x=i%5*216,y=Math.floor(i/5)*384
  ctx.drawImage(pic(f),x,y,216,384);ctx.font='14px Arial';ctx.fillStyle='white';ctx.fillText(String(f),x+5,y+21)
 })
 fs.writeFileSync('poses.jpg',sheet.toBuffer('image/jpeg',96))
 }else for(let i=Number(which);i<Number(process.argv[3]);i++){
 const bytes=pic(i).data()
 for(let n=0;n<bytes.length;)n+=fs.writeSync(1,bytes,n,bytes.length-n)
 }}
run().catch(e=>{console.error(e);process.exitCode=1})
