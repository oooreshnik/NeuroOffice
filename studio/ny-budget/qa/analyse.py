"""Independent decoded media and source checks specific to task 004. Output uses no local paths."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy import signal
from scipy.io import wavfile
import json,sys,subprocess as sp,hashlib
import imageio_ffmpeg as ff

source=Path(__file__).resolve().parents[1]
movie=Path(sys.argv[1]).resolve()
out=Path(sys.argv[2]).resolve()
out.mkdir(parents=True,exist_ok=True)
exe=ff.get_ffmpeg_exe()
def read(path):return json.loads(path.read_text('utf8'))
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def decode(*flags):
    return sp.check_output([exe,'-loglevel','error','-i',movie,*flags,'-'])
meta=json.loads(sp.check_output(['ffprobe','-v','error','-count_frames','-show_streams','-show_format','-of','json',movie]))
video,sound=meta['streams'][:2]
assert video['codec_name']=='h264' and video['avg_frame_rate']=='60/1' and video['nb_read_frames']=='1020'
assert (video['width'],video['height']) in [(1080,1920),(360,640)] and video['color_space']=='bt709'
assert sound['codec_name']=='aac' and sound['channels']==2 and int(sound['sample_rate'])==48000
assert all(abs(float(s['duration'])-17)<.001 for s in [video,sound])
data={'sha256':sha(movie),'video':{k:video[k] for k in ['codec_name','profile','width','height','pix_fmt','color_space','avg_frame_rate','nb_read_frames','duration']},
      'audio':{k:sound[k] for k in ['codec_name','sample_rate','channels','duration']}}
# Pixel checks in display order. Save only selected thumbnails, never a full uncompressed sequence.
chosen=[0,24,44,71,72,109,143,144,157,212,267,322,324,349,395,409,419,431,432,475,525,542,545,546,547,549,554,562,575,604,646,647,648,653,664,677,684,698,712,734,746,761,772,785,816,835,855,887,894,912,934,947,948,1002,1019]
w,h=270,480
kept={}
delta=[];levels=[];prev=None
with sp.Popen([exe,'-v','error','-i',movie,'-an','-vf',f'scale={w}:{h}','-pix_fmt','rgb24','-f','rawvideo','-'],stdout=sp.PIPE) as stream:
    for frame in range(1020):
        raw=stream.stdout.read(w*h*3)
        assert len(raw)==w*h*3,frame
        im=np.frombuffer(raw,'u1').reshape(h,w,3).astype('int16')
        if frame in chosen or frame in [1,2,1017,1018]:kept[frame]=im
        if prev is not None:delta.append(float(abs(im-prev).mean()))
        levels.append(float(im.std()));prev=im
    assert stream.stdout.read(1)==b'' and stream.wait()==0
def sheet(frames,cols,name):
    pic=Image.new('RGB',(cols*w,((len(frames)+cols-1)//cols)*(h+18)),(24,18,37))
    draw=ImageDraw.Draw(pic)
    for i,k in enumerate(frames):
        x=i%cols*w;y=i//cols*(h+18)
        pic.paste(Image.fromarray(kept[k].astype('u1')),(x,y))
        draw.text((x+5,y+h+1),f'{k:04d}  {k/60:.3f}s',fill='white')
    pic.save(out/name,quality=92)
sheet(chosen[:20],5,'start.jpg')
sheet(chosen[20:35],5,'snap.jpg')
sheet(chosen[35:],5,'reaction.jpg')
sheet([1017,1018,1019,0,1,2],3,'seam.jpg')
diff=lambda a,b:round(float(np.abs(a-b).mean()),4)
data['picture']={'min_frame_std':round(min(levels),3),'average_abs_delta_8bit':{
    '1019_0':diff(kept[1019],kept[0]),'1018_1019':diff(kept[1018],kept[1019]),'0_1':diff(kept[0],kept[1]),
    '545_546':diff(kept[545],kept[546]),'545_546_back_desk':diff(kept[545][193:227],kept[546][193:227]),
    '545_546_people':diff(kept[545][86:182],kept[546][86:182]),'647_648':diff(kept[647],kept[648])},
    'largest_changes':(np.argsort(delta)[-8:][::-1]+1).tolist()}
print(data["picture"],flush=True)
assert min(levels)>10 and data['picture']['average_abs_delta_8bit']['1019_0']<3
assert data['picture']['average_abs_delta_8bit']['545_546_people']>9
assert data['picture']['average_abs_delta_8bit']['545_546_back_desk']<3
pcm=np.frombuffer(decode('-vn','-ar','48000','-ac','2','-f','f32le'),'<f4').reshape(-1,2)[:816000]
assert len(pcm)==816000
true=signal.resample_poly(pcm,4,1,axis=0)
db=lambda x:round(float(20*np.log10(max(1e-10,float(x)))),3)
rms=lambda x:db(np.sqrt((x*x).mean()))
peak=lambda x:db(np.max(abs(x)))
attack=round(9.1*48000)
snap=pcm[attack-1200:attack+1200]
offset=int(abs(snap).max(axis=1).argmax())-1200
data['audio'].update(sample_peak_dbfs=peak(pcm),peak_4x_dbtp=peak(true),click_peak_offset_ms=round(offset/48,3),
    desk_rms_dbfs=rms(pcm[48_000*8:48_000*9]),pause_rms_dbfs=rms(pcm[480000:537600]),
    seam_step_dbfs=peak(pcm[-1]-pcm[0]),left_edge_rms_dbfs=rms(pcm[-2400:]),right_edge_rms_dbfs=rms(pcm[:2400]))
assert abs(offset)<500 and peak(true)<0
tail=pcm[-120000:];head=pcm[:120000]
wavfile.write(out/'seam-two.wav',48000,np.rint(np.vstack([tail,head]*2)*32767).astype('<i2'))
team=read(source.parent/'work/ny-team/draft.json')
heroes=('Миша ·','Альбина ·','Гриша ·')
people={l['nm']:[l['ip'],l['op']] for l in team['layers'] if l['nm'].startswith(heroes)}
assert len(people)==3 and all(k==[0,114] for k in people.values())
assert all(l['ip']==0 and l['op']==216 for l in team['layers'] if not l['nm'].startswith(heroes+('Щелчок ·',)))
# Inspect the actual animated properties of the camera, not only the edit list.
assert all(len({tuple(k['s']) for k in v['k']})==1 for v in team['layers'][-1]['ks'].values() if v['a'])
data['office']={'people_frames_local':people,'fixed_camera':True,'snap_global_frame':546}
data['captions']={'cues':len(read(source/'cues.json')),'bounds':[]}
bounds=read(source.parent/'work/ny-budget/overlay/bounds.json')
for i,cue in enumerate(read(source/'cues.json')):
    pts=[v[0][1:] for k,v in bounds.items() if k.startswith(str(i)+'_')]
    y=994 if cue[2]=='chatik' else 1374
    offset=94 if cue[2]=='chatik' else 0
    data['captions']['bounds'].append([round(min(p[0] for p in pts))+offset,round(min(p[2] for p in pts))+y,round(max(p[1] for p in pts))+offset,round(max(p[3] for p in pts))+y])
(out/'checks.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n','utf8')
print(json.dumps(data,ensure_ascii=False))
