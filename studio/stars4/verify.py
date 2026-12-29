"""Decode the finished MP4, verify its streams and inspect the loop twice."""
import subprocess as sp,json,sys
from pathlib import Path
import numpy as np
import wave
def read(path):
    with wave.open(path,'rb') as r:return r.getframerate(),np.frombuffer(r.readframes(r.getnframes()),np.int16).reshape(-1,2)
def write(path,rate,pcm):
    with wave.open(path,'wb') as w:
        w.setparams((2,2,rate,0,'NONE','not compressed'));w.writeframes(pcm.tobytes())
cfg=json.loads(Path('brief.json').read_text(encoding='utf-8'))
f=cfg['master']
n=len(json.loads(Path('shots.json').read_text()))
T=n/30
v,a=json.loads(sp.check_output(['ffprobe','-loglevel','error','-show_streams','-of','json',f]))['streams']
assert (v['width'],v['height'],v['avg_frame_rate'],int(v['nb_frames']))==(1080,1920,'30/1',n)
assert (a['channels'],int(a['sample_rate']))==(2,48000)
assert float(v['duration'])==float(a['duration'])==T
def readraw(options):return sp.check_output(['ffmpeg','-loglevel','error','-i',f]+options+['-'])
data=np.frombuffer(readraw(['-an','-vf','scale=216:384','-f','rawvideo','-pix_fmt','rgb24']),np.uint8).reshape(-1,384,216,3)
diff=abs(data[-1].astype(float)-data[0]).mean()
print('first vs last, MAE (8-bit)',diff)
assert diff<2
pcm=np.frombuffer(readraw(['-vn','-f','s16le','-c:a','pcm_s16le']),np.int16).reshape(-1,2)[:round(T*48000)]
assert len(pcm)==T*48000
for tag,x in [('mix',pcm),('music',read('bed.wav')[1])]:
    print(tag,'seam jump',abs(x[0].astype(float)-x[-1])/32768)
    write('loop-'+tag+'.wav',48000,np.tile(np.r_[x[-120000:],x[:120000]],(2,1)))
from PIL import Image
idx=cfg['samples']
def sheet(ticks,name):
    pic=Image.new('RGB',(1080,384*(len(ticks)//5)))
    for j,k in enumerate(ticks):pic.paste(Image.fromarray(data[k]),(j%5*216,j//5*384))
    pic.save(name,quality=95)
sheet(idx,'frames.jpg')
sheet([idx[i] for i in [0,2,6,12,16]],'strip.jpg')
sheet([n-75,n-45,n-24,n-13,n-8,n-4,n-3,n-2,n-1,0,1,2,4,10,19,24,36,45,56,74],'return.jpg')
Path('checks.json').write_text(json.dumps({'frames':len(data),'width':v['width'],'height':v['height'],'seconds':T,'edge_rgb_error':diff,'stereo_samples':len(pcm)},indent=2))


start=T-2.5
sp.run(['ffmpeg','-loglevel','error','-y','-i',f,'-filter_complex',f'[0:v]trim=start={start},setpts=PTS-STARTPTS[ve];[0:v]trim=end=2.5,setpts=PTS-STARTPTS[vb];[ve][vb]concat=n=2:v=1:a=0,scale=360:640,loop=loop=1:size=150:start=0[video]','-i','loop-mix.wav','-map','[video]','-map','1:a','-c:v','libx264','-preset','veryfast','-crf','16','-c:a','aac','repeat.mp4'],check=True)
