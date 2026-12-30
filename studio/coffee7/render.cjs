const fs=require('node:fs'),{spawn}=require('node:child_process'),{once}=require('node:events')
const {cv,W,H,prepare,g,start,rect,at,end,alpha}=require('./src/stage.cjs')
const {createCanvas}=require('@napi-rs/canvas')
const spec=JSON.parse(fs.readFileSync(process.argv[2],'utf8'))
const {project,frames,mode,dir}=spec
const scene=require('./src/'+(project.scene==='crown'?'story':['robot','solar','pulse'].includes(project.scene)?'demos':'scenes/'+project.scene)+'.cjs')
function draw(item){
 const {f,cam,fade}=item
 start();rect(0,0,540,960,'#090e1b')
 scene.frame(f,cam,project)
 if(fade>0){at(0,0);alpha(fade);rect(0,0,540,960,'#080914');end()}
 return cv
}
async function render(){
 await prepare(project.backdrop?'media/'+project.backdrop:null)
 if(scene.prepare)await scene.prepare(project)
 if(mode==='sheet'){
 const n=6,w=189,h=336, sheet=createCanvas(w*n,h*Math.ceil(frames.length/n)),ctx=sheet.getContext('2d')
 frames.forEach((v,i)=>{const x=i%n*w,y=Math.floor(i/n)*h;ctx.drawImage(draw(v),x,y,w,h);ctx.fillStyle='white';ctx.font='13px Arial';ctx.fillText(''+Math.round(v.f),x+6,y+16)})
 fs.writeFileSync(dir+'/sheet.jpg',sheet.toBuffer('image/jpeg',96));return
 }
 const ff=spawn('ffmpeg',['-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',W+'x'+H,'-r','30','-i','pipe:0','-i','media/coffee.wav','-map','0:v:0','-map','1:a:0','-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-crf',mode==='proxy'?'20':'16','-threads','7','-c:a','aac','-b:a',...(project.scene==='crown'?['224k']:['256k','-aac_ms','0','-aac_tns','0','-aac_is','0','-aac_pns','0']),'-movflags','+faststart',dir+'/coffee.mp4'],{stdio:['pipe','inherit','inherit'],windowsHide:true})
 const exit=once(ff,'close')
 for(const [j,item] of frames.entries()){
   const pic=draw(item)
   if(j===Math.round(frames.length*.73))fs.writeFileSync(dir+'/cover.jpg',pic.toBuffer('image/jpeg',95))
   if(!ff.stdin.write(Buffer.from(pic.data())))await once(ff.stdin,'drain')
   if(j%15===0)console.log('FRAME',j,frames.length)
 }
 ff.stdin.end()
 if((await exit)[0])throw Error('encoding failed')
}
render().catch(e=>{console.error(e);process.exit(1)})
