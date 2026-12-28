import imageio_ffmpeg as ff,subprocess as sp,numpy as np,wave
file='Quiet-Exit.mp4'
def dec(opts):
 return sp.check_output([ff.get_ffmpeg_exe(),'-loglevel','error','-i',file,*opts,'-'])
v=np.frombuffer(dec(['-vf','scale=108:192','-pix_fmt','rgb24','-f','rawvideo']),np.uint8).reshape(-1,192,108,3)
print(v.shape,'seam abs delta',abs(v[0].astype(int)-v[-1]).mean(),v[33].mean(axis=(0,1)))
a=np.frombuffer(dec(['-f','f32le','-ac','2','-ar','48000']),dtype='float32').reshape(-1,2)
print('audio',len(a)/48000,'peak',abs(a).max(),'seam',a[-1],a[0])
def wav(fn,x):
 with wave.open(fn,'wb') as w:
  w.setparams((2,2,48000,0,'NONE',''))
  w.writeframes((x*32766).astype('int16').tobytes())
wav('repeat.wav',np.tile(np.concatenate((a[-96000:],a[:96000])),(2,1)))
wav('last.wav',a[11*48000:])
sp.run([ff.get_ffmpeg_exe(),'-loglevel','error','-y','-i',file,'-vf',"select='"+'+'.join('eq(n,'+str(i)+')' for i in [0,34,144,191,280,326,380,412,440,454,489,534,558,565,569])+"',scale=216:384,tile=5x3",'-frames:v','1','-q:v','2','final.jpg'],check=True)
