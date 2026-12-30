"""Series 04/06 workflow. Recut the original Tembr and Sound stems offline."""
import json, os
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfilt, resample_poly
os.chdir(Path(__file__).parent)
R=48000
N=10*R
rng=np.random.default_rng(411)
x=np.arange(N)/R
def load(name):
    sr,a=read('audio/'+name+'.wav')
    return resample_poly(a.astype(float)/32768,R,sr)
def hp(a,hz):
    return sosfilt(butter(2,hz,fs=R,btype='high',output='sos'),a)
def rms(a):return np.sqrt(np.mean(a*a))
def save(name,a):write(name,R,(np.clip(a,-1,1)*32766).astype('int16'))
def line(name,start,end):
    a=hp(load(name)[:round(end*R)],85)
    if name=='vera':
        # Slow down the end of the last vowel, before the next word begins.
        import imageio_ffmpeg as ff, subprocess as sp
        i=int(1.23*R)
        tail=sp.check_output([ff.get_ffmpeg_exe(),'-loglevel','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','atempo=0.76','-f','f32le','-'],input=a[i:].astype('<f4').tobytes())
        a=np.r_[a[:i],np.frombuffer(tail,'<f4')]
        a[-3000:]*=np.linspace(1,.12,3000)
    a[:100]*=np.linspace(0,1,100)
    a[-1350:]*=np.linspace(1,0,1350)
    a=.63*np.tanh(a*(.132/rms(a))/.59)
    v=np.zeros(N)
    p=round(start*R)
    v[p:p+len(a)]+=a
    return v
vera=line('vera',.33,1.351)+line('praise',3.88,1.26)
chatik=line('chatik',6.124,.71)
v=vera+chatik
f=np.zeros(N)
def cue(t,d,vol,lo,hi,kind='tone',shape=1):
    q=np.arange(round(R*d))/R
    if kind=='air':
        a=sosfilt(butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(q)))
    else:a=np.sin(2*np.pi*(lo*q+(hi-lo)*q*q/(2*d)))
    a*=np.sin(np.pi*q/d)**shape
    f[(np.arange(len(q))+round(t*R))%N]+=a*vol
def ring(t,vol):
    for j in range(5):
        for hz in [1130,1565,2280]:
            cue(t+.039*j,.073,vol*.32,hz,hz-17,'tone',.48)
for t in [-.03,.249,.99,1.247,1.92,2.185,2.49,9.68]:ring(t,.056 if .22<t<1.85 else .123)
cue(2.42,.37,.11,510,4700,'air')
cue(2.59,.23,.076,450,1540)
cue(2.80,.085,.17,425,81)
cue(2.81,.06,.085,1800,6630,'air')
for t,h in [(3.14,1550),(3.25,2070)]:
    cue(t,.185,.032,h,h*.994,'tone',.45)
def buzz(t,d,g):
    for k in range(int(d*26)):
        cue(t+k/26,.022,g*.79,350,3800,'air',.64)
        cue(t+k/26,.028,g*.4,504,130)
    q=np.arange(round(d*R))/R
    z=2*np.pi*(q*104+1.5*np.sin(q*7))
    a=(np.sin(z)+.39*np.sin(2*z)+.27*np.sin(4*z))*(.63+.37*np.cos(q*2*np.pi*25))
    f[round(t*R):round(t*R)+len(q)]+=g*a*np.sin(q*np.pi/d)**.35
for t,d,g in [(5.43,.22,.11),(5.76,.29,.15),(6.48,.46,.12),(6.97,.78,.22),(8.64,.27,.12),(8.98,.17,.1)]:buzz(t,d,g)
for t,g in [(6.91,.73),(7.2,.82),(7.53,.95),(7.81,1),(8.68,1.2),(8.98,.6),(9.19,.28)]:
    cue(t,.21,g*.32,155,39,'tone',.58)
    cue(t,.13,g*.23,150,2400,'air',.54)
    for k in range(3):cue(t+.028*k,.035,.07*g,1100+270*k,790)
cue(7.65,.42,.14,220,4700,'air')
cue(7.78,.41,.068,330,1260)
cue(8.43,.25,.085,870,125)
cue(8.61,.39,.13,780,5200,'air')
for t in [8.74,8.85,9.05]:
    cue(t,.155,.041,1900,1860,'tone',.4)
cue(9.42,.35,.052,270,2800,'air')
# Ten continuous seconds of the original Sound score. Equal-power splice inside the loop.
bed=load('bed')
m=round(.25*R)
bed=np.concatenate((bed[m:N],bed[N:N+m]*np.cos(np.linspace(0,np.pi/2,m))[:,None]+bed[:m]*np.sin(np.linspace(0,np.pi/2,m))[:,None]))
env=np.repeat(np.convolve(np.clip(np.std(v.reshape(-1,480),axis=1)*10,0,1),np.ones(21)/21,'same'),480)
gain=np.interp(x,[0,2.73,2.85,3.37,3.66,4.94,5.28,6.6,6.92,7.92,8.18,8.62,8.8,9.5],[1,1,.05,.05,1,.75,.03,.03,1,1,.04,.04,1.1,1])
bed=bed*(.044/rms(bed))*(gain*(1-.59*env))[:,None]
mix=bed+(v+f)[:,None]
mix*=.81/np.max(np.abs(mix))
save('../media/vibro.wav',mix)
keys=[{id:round(min(1.,np.std(s[i*1600:(i+1)*1600])*7),3) for id,s in [('vera',vera),('chatik',chatik)]} for i in range(300)]
Path('keys.json').write_text(json.dumps(keys))
print('Peak, RMS dBFS',20*np.log10([np.max(abs(mix)),rms(mix)]))
