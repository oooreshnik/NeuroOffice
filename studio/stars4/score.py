import sys,json,numpy as np
from scipy.io.wavfile import read,write
from scipy.signal import butter,sosfilt,resample_poly
from pathlib import Path
sys.path.insert(0,'../../upstream/cinetic/skills/cinetic-studio/scripts')
import stage
R=48000
T=16
N=T*R
def load(file):
    rate,x=read(file)
    return resample_poly(x.astype(float)/32768,R,rate)
def save(file,x):write(file,R,(np.clip(x,-1,1)*32766).astype('int16'))
def rms(x):return np.sqrt((x*x).mean())
def delay(a,n):return np.r_[np.zeros(n),a[:-n]]
def hp(a,f):return sosfilt(butter(2,f,fs=R,btype='high',output='sos'),a)
def amp(a):
    s=np.std(a.reshape(-1,480),axis=1)
    return np.repeat(np.convolve(np.clip(s*12,0,1),np.ones(25)/25,'same'),480)
v=np.zeros(N); f=np.zeros(N)
starts=[1.86,5.18,8.14]
for j,t in enumerate(starts):
    a=hp(load(f'audio/{j+1:03}-stem.wav'),85)
    # Clean direct voice. No ring modulation, distortion, doubles or pitch shift.
    high=hp(a,5400)
    env=np.sqrt(np.convolve(high**2,np.ones(640)/640,'same'))
    a-=high*np.minimum(.39,np.maximum(0,(env-.01)*6))
    a*=.115/rms(a)
    a[:150]*=np.linspace(0,1,150);a[-350:]*=np.linspace(1,0,350)
    k=round(t*R);v[k:k+len(a)]+=a
rng=np.random.default_rng(2026)
def cue(t,d,vol,lo,hi,kind='tone',shape=1):
    x=np.arange(round(R*d))/R
    if kind=='air':
        a=sosfilt(butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(x)))
    else:a=np.sin(2*np.pi*(lo*x+(hi-lo)*x*x/(2*d)))
    a*=np.sin(np.pi*x/d)**shape
    k=round(t*R);f[k:k+len(a)]+=a*vol
def bell(t,hz,vol,d=.4):
    x=np.arange(round(R*d))/R
    a=(np.sin(x*hz*2*np.pi)+.3*np.sin(x*hz*2*np.pi*1.52))*np.exp(-7*x/d)*np.minimum(1,x*850)
    k=round(t*R);f[k:k+len(a)]+=a*vol
def click(t):
    for offset,base in [(0,1800),(.046,1340)]:
        cue(t+offset,.008,.14,base,4500,'air',.5)
        cue(t+offset,.014,.078,base,base*.42)
# A single vibration and ringtone straddle the loop, at the same sample rate as the master.
for t in [-.24,.25,.74,1.23]:
    d=.34;x=np.arange(int(d*R))/R
    ix=(round(t*R)+np.arange(len(x)))%N
    phase=2*np.pi*(109*x+7*x*x)
    buzz=(np.sin(phase)+.61*np.sin(phase*2)+.19*np.sin(phase*4))*np.sin(x*np.pi/d)**1.4
    f[ix]+=.084*buzz
    for off,hz in [(0,897),(.093,1196)]:
        f[(ix+round(off*R))%N]+=.052*np.sin(2*np.pi*x*hz)*np.exp(-13*x)*np.minimum(1,x*850)
for t in [.073,.57,1.03,13.69,14.04]:click(t)
cue(1.33,.33,.079,330,2250,'air')
bell(1.69,1470,.049,.19)
cue(4.79,.23,.059,425,2280,'air')
for j,h in enumerate([1300,1640,1940]):bell(5.01+.078*j,h,.05,.33)
cue(7.54,.20,.064,340,2700,'air')
cue(9.25,.39,.148,125,2250,'air')
# Police and brake sounds synthesized here, no game recordings.
a,b=round(9.55*R),round(12.59*R)
x=np.arange(b-a)/R
ramp=np.minimum(1,x*6)*np.minimum(1,(x[-1]-x)*24)
ph=2*np.pi*np.cumsum(755+255*np.sin(2*np.pi*(x*.91+.22*x*x)))/R
siren=np.sin(ph)+.28*np.sin(2*ph)
rev=2*np.pi*(73*x+20*x*x+2.7*np.sin(x*5))
f[a:b]+=ramp*((.016+.022*np.clip((x-1.6)*2,0,1))*siren+.044*np.sin(rev)+.03*np.sin(2*rev)+.016*np.sin(4*rev))
cue(9.66,.47,.088,260,4400,'air')
cue(9.58,.39,.095,136,35)
cue(11.62,.76,.055,240,2350,'air')
cue(12.11,.25,.036,1120,467)
cue(14.03,.22,.077,220,900,'air')
cue(14.72,.47,.079,150,1670,'air')
cue(15.27,.1,.118,213,76)
music=load('audio/score.wav')
a,b=round(12.41*R),round(12.79*R)
p=np.linspace(0,1,b-a)[:,None]
music[a:b]=music[a:b]*np.cos(p*np.pi/2)+music[a-12*R:b-12*R]*np.sin(p*np.pi/2)
music[b:]=music[b-12*R:4*R]
bed=np.roll(music,-4*R,axis=0)
bed*=.039/rms(bed)
save('bed.wav',bed)
gain=np.interp(np.arange(N)/R,[0,1.5,4.7,5.1,7.6,8.24,9.37,9.6,11.38,11.57,12.49,12.60,13.71,14.06,15.46,16],[1,.85,1.08,1.18,1.05,.82,.59,.22,.31,.72,.72,.007,.01,.34,1,1])
# Leave a low room tone beneath the silent look.
mix=bed*(gain*(1-.5*amp(v)))[:,None]+(v+f)[:,None]+rng.normal(0,.00046,(N,2))
mix*=.88/np.max(np.abs(mix))
save('../media/stars4.wav',mix)
keys=[]
for i in range(T*30):
    t=i/30
    mouth=min(1.,np.std(v[i*1600:(i+1)*1600])*6.6)
    keys.append(dict(m=round(mouth,3),lift=stage.travel(t,1.15,1.85)-stage.travel(t,14.62,15.37),pan=stage.travel(t,9.25,9.75)))
Path('keys.json').write_text(json.dumps(keys))
