import numpy as np,subprocess as sp, json, wave,hashlib
from pathlib import Path
from loopcheck import pcm,wav,db
movie=Path('out/watch-v2.mp4')
dst=Path('out/watch-v2-loop')
dst.mkdir(exist_ok=True,parents=True)
probe=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',movie]))
v,a=probe['streams']
assert (v['width'],v['height'],v['nb_frames'],v['avg_frame_rate'],v['codec_name'],v['color_space'])==(1440,2560,'720','30/1','h264','bt709')
assert a['sample_rate']=='48000' and a['channels']==2 and a['codec_name']=='aac'
assert float(v['duration'])==float(a['duration'])==24.
info={'sha256':hashlib.sha256(movie.read_bytes()).hexdigest(),'width':1440,'height':2560,'fps':30,'frames':720}
for track,file in [('master',movie),('music','media/watch-bed.wav')]:
 y=pcm(file)
 assert len(y)>=1152000
 y=y[:1152000]
 ends=np.concatenate((y[-120000:],y[:120000]))
 wav(dst/(track+'-twice.wav'),np.tile(ends,(2,1)))
 info[track]={'join_step':float(abs(y[-1]-y[0]).max()),'peak':float(abs(y).max()),'rms_db_50ms':[db(y[-2400:]),db(y[:2400])]}
sp.run(['ffmpeg','-loglevel','error','-y','-i',movie,'-i',dst/'master-twice.wav','-filter_complex',
 '[0:v]scale=432:768,split=2[a][b];[a]trim=start_frame=645,setpts=PTS-STARTPTS[x];[b]trim=end_frame=75,setpts=PTS-STARTPTS[z];[x][z]concat=n=2:v=1:a=0,loop=loop=1:size=150:start=0,setpts=N/(30*TB)[v]',
 '-map','[v]','-map','1:a','-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-c:a','aac','-b:a','224k',dst/'twice.mp4'],check=True)
print(info)
(dst/'master.json').write_text(json.dumps(info,indent=2))

clean=movie.with_name('watch-v2-clean.mp4')
if clean.exists():
 v2,a2=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',clean]))['streams']
 assert (v2['width'],v2['height'],v2['nb_frames'],v2['avg_frame_rate'],a2['channels'],a2['sample_rate'])==(1080,1920,'720','30/1',2,'48000')
 assert np.array_equal(pcm(movie),pcm(clean))
 print('Decoded audio identical')
wav(dst/'two-full.wav',np.tile(pcm(movie)[:1152000],(2,1)))
sp.run(['ffmpeg','-v','error','-y','-stream_loop','1','-i',movie,'-i',dst/'two-full.wav','-map','0:v:0','-map','1:a:0','-vf','setpts=N/(30*TB),scale=720:1280','-c:v','libx264','-preset','veryfast','-crf','17','-c:a','aac','-b:a','224k','-af','aresample=async=1:first_pts=0','-movflags','+faststart','-t','48','out/watch-v2-x2.mp4'],check=True)
