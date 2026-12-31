"""Check finished 60 fps delivery, including all decoded frames, both seams and lip cues."""
import subprocess as sp,json,os,re,hashlib
from pathlib import Path
import imageio_ffmpeg as ff
import numpy as np
from scipy.io.wavfile import write
from scipy.signal import resample_poly
root=Path(__file__).resolve().parent
os.chdir(root)
exe=ff.get_ffmpeg_exe()
work=Path('../work/vibro')
work.mkdir(parents=True,exist_ok=True)
master=work/'Vibro.mp4'
if not master.exists():master=Path('../../episodes/exp-vibro/Vibro.mp4')
def extract(*args):
    return sp.check_output([exe,'-loglevel','error','-xerror','-i',master,*args,'-'])
meta=sp.run([exe,'-hide_banner','-i',master],stderr=sp.PIPE).stderr.decode('utf8','replace')
print(meta[meta.index('Duration'):][:590])
assert '1080x1920' in meta and '60 fps' in meta and '48000 Hz, stereo' in meta
assert 'Duration: 00:00:10.00' in meta and 'h264' in meta and 'aac' in meta
assert 'Subtitle:' not in meta
a=json.loads(Path('Vibro.json').read_text(encoding='utf8'))
assert (a['op'],a['fr'],a['w'],a['h'])==(600,60,1080,1920)
assert all(l['ty'] in [3,4] and 0<=l['ip']<l['op']<=600 for l in a['layers'])
assert not a['assets']
layers={l['nm']:l for l in a['layers']}
assert layers['Вызов']['parent']==layers['Телефон']['ind']==layers['Вибрация']['parent']
assert layers['Вибромотор']['ind']==layers['Телефон']['parent']
assert layers['Вера · поручение']['ind']<layers['Стол']['ind']
def controls(obj):
    if isinstance(obj,dict):
        if obj.get('ty')=='gr' and obj.get('nm'):yield obj['nm'],obj['it'][-1]
        for x in obj.values():yield from controls(x)
    elif isinstance(obj,list):
        for x in obj:yield from controls(x)
rig=dict(controls(layers['Чатик · исполнение']))
for arm,hand in [('thumb-arm','thumb'),('waving-arm','shift -10 0')]:
    assert rig[arm]['r']==rig[hand]['r'] and rig[arm]['p']==rig[hand]['p']
# Check the two endpoint pairs of each articulated hose relative to the cuff.
def endpoint(ctl,xy):
    return (np.array(xy)-ctl['a']['k'])*ctl['s']['k']/100+ctl['p']['k']
errors=[]
for arm,hand,xy,grip in [('thumb-arm','thumb',[86,543],[96,545]),('waving-arm','shift -10 0',[602,374],[612,383])]:
    errors.append(float(np.linalg.norm(endpoint(rig[arm],xy)-endpoint(rig[hand],grip))))
assert max(errors)<15
pixels=extract('-an','-vf','scale=144:256','-pix_fmt','rgb24','-f','rawvideo')
frames=np.frombuffer(pixels,np.uint8).reshape(-1,256,144,3)
assert len(frames)==600
def mae(x,y):return float(np.abs(x.astype(np.int16)-y).mean())
diff=np.array([mae(frames[i],frames[i-1]) for i in range(len(frames))])
assert all(25<frame.mean()<235 and frame.std()>20 for frame in frames)
assert not np.any(diff==0)
pcm=np.frombuffer(extract('-vn','-f','s16le'),'<i2').reshape(-1,2)[:480000]
assert len(pcm)==480000
peak=float(np.max(abs(pcm.astype(float)))/32768)
assert .1<peak<.999
seam=float(np.max(abs(pcm[0].astype(float)-pcm[-1]))/32768)
keys=json.loads(Path('keys.json').read_text())
ranges={}
for id in ['vera','chatik']:
    on=np.flatnonzero([k[id]>.065 for k in keys])
    ranges[id]=[[2*int(g[0]),2*int(g[-1])+1] for g in np.split(on,np.flatnonzero(np.diff(on)>5)+1)]
def make_sheet(name,ids,cols):
    assert len(ids)%cols==0
    data=np.vstack([np.hstack(frames[ids[i:i+cols]]) for i in range(0,len(ids),cols)])
    sp.run([exe,'-loglevel','error','-y','-f','rawvideo','-s',f'{data.shape[1]}x{data.shape[0]}','-pix_fmt','rgb24','-i','-','-frames:v','1','-q:v','2',work/name],input=data.tobytes(),check=True)
make_sheet('frames.jpg',[0,24,44,74,96,110,128,136,144,152,162,165,171,182,214,238,250,276,311,320,329,353,371,383,409,416,431,441,461,472,482,493,503,517,522,536,546,564,580,599],8)
make_sheet('loop.jpg',([450,515,554,575,590,595,597,598,599,0,1,2,4,10,26,47,85,149]*2),9)
make_sheet('motion.jpg',list(range(468,532)),8)
make_sheet('lips.jpg',[21,30,44,62,70,78,88,96,233,238,245,250,257,260,271,283,366,370,374,378,382,386,392,398],8)
loop=np.tile(np.r_[pcm[-120000:],pcm[:120000]],(2,1))
write(work/'loop.wav',48000,loop)
for name,audio in [('listen',pcm),('twice',loop)]:
    write(work/(name+'.wav'),16000,resample_poly(audio.mean(axis=1),1,3).astype('<i2'))
sp.run([exe,'-loglevel','error','-y','-i',master,'-i',work/'loop.wav','-filter_complex','[0:v]trim=start=7.5,setpts=PTS-STARTPTS[ve];[0:v]trim=end=2.5,setpts=PTS-STARTPTS[vb];[ve][vb]concat=n=2:v=1:a=0,scale=360:640,loop=loop=1:size=300:start=0[video]','-map','[video]','-map','1:a','-c:v','libx264','-preset','veryfast','-crf','17','-c:a','aac',work/'repeat.mp4'],check=True)
def digest(path):return hashlib.sha256(Path(path).read_bytes()).hexdigest()
report=dict(frames=len(frames),fps=60,stereo_samples=len(pcm),peak_dbfs=20*np.log10(peak),seam_step=seam,edge_mae=diff[0],edge_neighbors=[diff[-1],diff[1]],exact_duplicate_pairs=int(sum(diff==0)),largest_steps=diff.argsort()[-12:].tolist(),speech_frames=ranges,cuff_distances_local=errors,mp4_sha256=digest(master),lottie_sha256=digest('Vibro.json'))
(work/'checks.json').write_text(json.dumps(report,indent=2))
print(report)
