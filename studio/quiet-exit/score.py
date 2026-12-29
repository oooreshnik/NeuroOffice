import numpy as np,glob,sys,json
from scipy.io.wavfile import read,write
from scipy.signal import resample_poly,butter,sosfilt
sys.path.insert(0,'../../upstream/cinetic/skills/cinetic-studio/scripts')
import stage
R=48000
T=19
def rms(x):return np.sqrt(np.mean(x*x))
def load(f):
 r,a=read(f);return resample_poly(a.astype(float)/32768,R,r)
def save(f,x):write(f,R,(np.clip(x,-1,1)*32766).astype('int16'))
music=load(glob.glob('audio/music*.wav')[0])
# keep original audio around the repeat, crossfade before the last downbeat
n=T*R
voice=np.zeros(n)
for i,(f,t) in enumerate(zip(sorted(glob.glob('audio/*stem.wav')),[.02,4.48,6.54])):
 a=load(f)
 a=sosfilt(butter(2,95,fs=R,btype='high',output='sos'),a)
 if i==1:
  x=np.arange(len(a))/R
  carrier=np.sin(x*2*np.pi*71)+.37*np.sin(x*2*np.pi*142)
  a=a*(.78+.68*carrier)+.28*np.roll(a,420)+.18*np.roll(a,1330)
  a=np.tanh(2.5*a)
 a*=.137/rms(a)
 a[:150]*=np.linspace(0,1,150);a[-350:]*=np.linspace(1,0,350)
 k=round(t*R); voice[k:k+len(a)]+=a
fx=np.zeros(n)
rng=np.random.default_rng(42)
def cue(t,d,vol,lo,hi,noise=False):
 x=np.arange(round(R*d))/R
 y=np.sin(np.pi*x/d)**1.4
 if noise: y*=sosfilt(butter(2,[lo,hi],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(x)))
 else:y*=np.sin(2*np.pi*(lo*x+(hi-lo)*x*x/(2*d)))
 k=round(t*R);fx[k:k+len(y)]+=vol*y
for t in [.36,1.56,2.93,5.1,6.24,7.61]:cue(t,.23,.087,360,3600,True)
for t in [.52,4.38,4.51,5.51,5.61,5.71,6.27,6.39,7.8]:cue(t,.105,.044,850,1220)
cue(4.62,.83,.03,1700,320)
cue(5.41,.7,.038,220,1380)
cue(6.14,.32,.08,186,54)
for j in range(3):cue(6.18+j*.085,.44,.022,1400+j*300,1400+j*300)

# Foley
for t in (8.22,8.48,8.72):
 cue(t,.085,.12,154,62)
 cue(t,.086,.084,450,1800,True)
for t in (8.88,9.7,9.88,10.36,11.73,12.13,14.68,15.11):
 cue(t,.22,.102,300,3400,True)
cue(9.92,.17,.044,420,244)
cue(10.43,.19,.04,530,1020)
def ring(t,f,v,d=.4):
 x=np.arange(int(d*R))/R
 y=v*(np.sin(2*np.pi*f*x)+.3*np.sin(2*np.pi*f*1.59*x))*np.exp(-7*x/d)*np.minimum(1,x*850)
 fx[round(t*R):round(t*R)+len(y)]+=y
for j in range(5):ring(10.81+j*.031,[2365,1874,2530,2230,1890][j],.078,.8)
for i in [11.12,11.24,11.48]:
 cue(i,.077,.05,1100,4100,True)
 cue(i,.061,.035,760,540)
ring(12.03,1050,.085)
ring(12.14,1370,.061)
cue(13.01,.058,.22,720,175)
cue(13.03,.095,.16,940,5900,True)
cue(13.23,.42,.12,1030,48)
cue(13.32,.26,.18,81,39)

cue(13.56,.15,.062,2300,4160,True)
cue(15.03,.19,.13,442,1372)
cue(15.42,.23,.103,320,2600,True)
cue(15.8,.12,.17,271,79)
for i in range(3):
 t=15.94+i*.79
 ring(t+.02,2020,.083)
 x=np.arange(int(.3*R))/R
 noise=rng.normal(size=len(x))
 # Resonant ceramic scrape with uneven contact
 s=sosfilt(butter(2,[1300,5200],fs=R,btype='bandpass',output='sos'),noise)
 ph=2*np.pi*(1220*x+1900*x*x+1.6*np.sin(x*92))
 y=(.083*s+.023*np.sin(ph)+.011*np.sin(ph*1.57))*np.sin(np.pi*x/.3)**.64*(1+.44*np.sin(x*193))
 fx[round(t*R):round(t*R)+len(y)]+=y
 ring(t+.25,1490,.065)
 cue(t+.55,.102,.127,374,69)
 cue(t+.54,.135,.091,240,1332,True)
cue(18.36,.51,.126,272,3120,True)
ring(18.66,2180,.077,.32)
# One continuous downbeat across the file boundary. Move the time edit
# inside the hologram power cut, from the 20s source to 19s.
bed=music[R:R+n].copy()
a,b=round(13.3*R),round(13.62*R)
p=np.linspace(0,1,b-a)[:,None]
bed[a:b]=bed[a:b]*(1-p)+music[a+2*R:b+2*R]*p
bed[b:]=music[b+2*R:n+2*R]
bed*=.039/rms(bed)
save('bed19.wav',bed)
lev=np.std(voice.reshape(-1,480),axis=1)
duck=np.convolve(np.clip(lev*15,0,1),np.ones(25)/25,'same')
gain=np.interp(np.arange(n)/R,[0,8,12.99,13.28,14.45,14.8,15.85,18.19,18.71,19],[1.23,1.23,1.48,.21,.23,1.34,.82,.83,1.23,1.23])
duck[-15:]=np.linspace(0,duck[0],15)
mix=bed*(gain-.54*np.repeat(duck,480))[:,None]+(voice+fx)[:,None]
save('mix19.wav',.94*np.tanh(1.47*mix))
