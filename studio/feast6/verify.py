import numpy as np,subprocess as sp, imageio_ffmpeg as ff, json, re

from scipy.io.wavfile import read
from pathlib import Path
f='Feast-Zip-v2.mp4'
exe=ff.get_ffmpeg_exe()
def decode(opts):
    return sp.check_output([exe,'-loglevel','error','-i',f]+opts+['-'])
data=np.frombuffer(decode(['-an','-vf','scale=216:384','-f','rawvideo','-pix_fmt','rgb24']),np.uint8).reshape(-1,384,216,3)
assert len(data)==450
m=sp.run([exe,'-i',f,'-af','ebur128=peak=true','-f','null','-'],capture_output=True,encoding='utf-8',errors='ignore').stderr
print(*[i for i in m.splitlines() if 'Stream #' in i][:2],m.split('Summary:')[-1])
assert '1080x1920' in m and '30 fps' in m and '48000 Hz, stereo' in m
r,x=read('bed-15s.wav')
assert r==48000 and len(x)==15*r
print("Seam delta",abs(x[-1].astype(float)-x[0])/32768)
d=abs(np.diff(data.astype(np.int16),axis=0)).mean(axis=(1,2,3))
print(len(data),d.min(),d.max(),np.where(d>25)[0])
buf=np.vstack([np.hstack(data[indices]) for indices in [[0,53,92,151,195],[245,318,355,384,425]]])
sp.run([exe,'-loglevel','error','-y','-f','rawvideo','-s','1080x768','-pix_fmt','rgb24','-i','-','-q:v','2','frames.jpg'],input=buf.tobytes(),check=True)
from scipy.io.wavfile import write
pcm=np.frombuffer(decode(['-vn','-f','s16le','-c:a','pcm_s16le']),np.int16).reshape(-1,2)[:15*r]
assert len(pcm)==15*r
mae=abs(data[-1].astype(float)-data[0]).mean()
print("Edge error",mae,"audio delta",abs(pcm[0].astype(float)-pcm[-1])/32768)
assert mae<2 and np.max(np.abs(pcm[0].astype(float)-pcm[-1]))<2000
loop=np.concatenate([data[-75:],data[:75]]*2)
sound=np.vstack([pcm[-r*5//2:],pcm[:r*5//2]]*2)
write('repeat.wav',r,sound)
write('music-review.wav',r,np.vstack([x[-r*5//2:],x[:r*5//2]]*2))
checks=np.vstack([np.hstack(loop[np.array(indices)+base]) for base in (0,150) for indices in [[4,20,40,59,65,68],[71,74,75,79,91,136]]])
sp.run([exe,'-loglevel','error','-y','-f','rawvideo','-s','1296x1536','-pix_fmt','rgb24','-i','-','-vf','scale=756:896','-q:v','2','edges.jpg'],input=checks.tobytes(),check=True)
sp.run([exe,'-loglevel','error','-y','-f','rawvideo','-s','216x384','-r','30','-pix_fmt','rgb24','-i','-','-i','repeat.wav','-c:v','libx264','-pix_fmt','yuv420p','-crf','16','-c:a','aac','repeat.mp4'],input=loop.tobytes(),check=True)
