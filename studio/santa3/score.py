import sys,json,numpy as np
from scipy.io.wavfile import read,write
from scipy.signal import butter,sosfilt,resample_poly
from pathlib import Path
sys.path.insert(0,'../../upstream/cinetic/skills/cinetic-studio/scripts')
import stage
R=48000
T=20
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
starts=[1.11,5.48,8.52,17.29]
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
for t in [.14,.27,.39,.62,.68,.74,.91,1.14]:
    cue(t,.085,.042,980,8100,'air',.6)
cue(.53,.37,.11,250,2300,'air')
cue(.63,.16,.085,180,485)
cue(.97,.14,.12,162,69)
for i,note in enumerate([1046,1318,1568,2093]):bell(.98+i*.055,note,.046,.73)

cue(3.77,.27,.078,210,2200,'air')
cue(4.26,.11,.08,305,109)
click(4.59)
for t in [4.78,6.03,11.38,11.96,12.46]:
    bell(t,984,.051,.23);bell(t+.09,1318,.046,.37)
cue(7.87,.31,.05,480,4200,'air')
for t in [11.11,11.62,12.14]:cue(t,.082,.08,230,97)
cue(12.58,.44,.155,170,1550,'air')
for t in [13.31,13.50,13.74,14.01,14.29,14.48,14.78,14.98,15.23,15.51,15.69,15.94,16.19,16.41,16.82,19.26]:click(t)
cue(15.06,.22,.07,170,1600,'air')
cue(19.45,.49,.108,480,3350,'air')
music=load('audio/score.wav')
bed=music[2*R:22*R].copy()
a,b=round(18.12*R),round(18.71*R)
p=np.linspace(0,1,b-a)[:,None]
bed[a:b]=bed[a:b]*np.cos(p*np.pi/2)+music[a-18*R:b-18*R]*np.sin(p*np.pi/2)
bed[b:]=music[b-18*R:2*R]
bed*=.039/rms(bed)
save('bed.wav',bed)
gain=np.interp(np.arange(N)/R,[0,3.8,4.4,4.77,5.03,12.48,12.89,15,16.86,17.09,19.15,19.61,20],[1,1,.28,.2,1.06,1.12,.47,.74,.72,.24,.31,1,1])
mix=bed*(gain*(1-.5*amp(v)))[:,None]+(v+f)[:,None]
mix*=.88/np.max(np.abs(mix))
save('../media/santa3.wav',mix)
keys=[]
for i in range(T*30):
    t=i/30
    mouth=min(1.,np.std(v[i*1600:(i+1)*1600])*6.6)
    keys.append(dict(m=round(mouth,3),lid=stage.travel(t,.53,1.10),pop=stage.settle(t,.78,1.28)))
Path('keys.json').write_text(json.dumps(keys))
