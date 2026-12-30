import numpy as np, wave, json, subprocess as sp
from pathlib import Path
import os
os.chdir(Path(__file__).parent)
R=48000; N=22*R; T=np.arange(N)/R
def load(path,filter='anull'):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(path),'-af',filter,'-ar','48000','-ac','2','-f','f32le','-']),'<f4').reshape(-1,2).astype(float)
def save(file,x):
 with wave.open(file,'wb') as w:
  w.setparams((2,2,R,0,'NONE',''));w.writeframes((x.clip(-1,1)*32767).astype('<i2').tobytes())
def db(v):return 10**(v/20)
def norm(x,d):
 return x*db(d)/np.sqrt((x*x).mean()+1e-12)
def rise(t,a,b):
 k=np.clip((t-a)/(b-a),0,1);return k*k*(3-2*k)
def env(t,a,b,x=.05,y=.08):return rise(t,a-x,a)*(1-rise(t,b,b+y))
orig=Path('audio')
speech=np.zeros((N,2)); duck=np.zeros(N); lips={}
for k in 'kc':lips[k]=np.zeros(660)
for i,(sec,k) in enumerate([(.13,'c'),(2.56,'k'),(5.18,'c'),(8.06,'k'),(9.43,'c'),(14.24,'c')],1):
 x=load(orig/f'{i:03d}-stem.wav','highpass=f=82,acompressor=threshold=0.075:ratio=2.2:attack=6:release=90')
 x=norm(x,-18.7)
 j=round(sec*R);speech[j:j+len(x)]+=x
 duck=np.maximum(duck,env(T,sec,sec+len(x)/R-.16,.12,.17))
 v=np.zeros(N);v[j:j+len(x)]=x.mean(1)
 a=np.sqrt(np.mean(v.reshape(-1,1600)**2,axis=1))
 lips[k]+=np.clip((np.convolve(a,[.17,.64,.19],'same')-.007)*6,0,1)**.7
Path('media/lip.json').write_text(json.dumps({k:v.round(3).tolist() for k,v in lips.items()}))
bed=load('media/bed.wav')
# Wrap inside the recording, crossfade at the cup wipe.
pos=np.mod(T+1,22)+4.8
music=bed[np.rint(pos*R).astype(int)]
q=(T>=21)&(T<21.35)
music[q]=music[q]*rise(T[q],21,21.35)[:,None]+bed[np.rint((pos[q]+22)*R).astype(int)]*(1-rise(T[q],21,21.35))[:,None]
music=norm(music,-25.5)*(1-.55*duck[:,None])*(1-.80*env(T,17.16,18.98,.2,.08)[:,None])
fx=np.zeros_like(speech)
def clip(a,s,d,gain,speed=1,pan=0):
 n=int(d*R);j=round(a*R);v=bed[(s*R+np.arange(n)*speed).astype(int)]
 fx[j:j+n]+=norm(v,gain)*env(np.arange(n)/R,.009,d-.04,.009,.04)[:,None]*[1-pan,1+pan]
clip(3.35,18.75,.19,-21,.86)
clip(7.85,28.28,.26,-21,1.48)
for i in range(10):clip(10.47+i*.205,18.79,.154,-20.3,.81+.067*i,-.3+.06*i)
clip(12.81,19.1,.38,-19,.72)
clip(15.7,28.16,.41,-24,1.19)
clip(16.42,28.45,.41,-19.8,1.56)
clip(17.91,12.25,.25,-22,.75)
clip(19.11,18.6,1.37,-20.3,1.1)
save('media/speech.wav',speech);save('media/foley.wav',fx)
mix=speech+music+fx
peak=abs(mix).max()
mix=.86*np.tanh(mix*1.35)
save('media/coffee.wav',mix)
print('peak, seam, RMS',abs(mix).max(),abs(mix[0]-mix[-1]).max(),np.sqrt(np.mean(mix**2)))
