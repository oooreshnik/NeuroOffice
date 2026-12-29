import sys,json,numpy as np
from scipy.io.wavfile import read,write
from scipy.signal import butter,sosfilt,resample_poly
from pathlib import Path
sys.path.insert(0,'../../upstream/cinetic/skills/cinetic-studio/scripts')
import stage
R=48000
T=15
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
import imageio_ffmpeg as ff,subprocess as sp
def pace(a,rate):
    arg=[ff.get_ffmpeg_exe(),'-loglevel','error','-f','f32le','-ar',str(R),'-ac','1','-i','-','-af','atempo='+str(rate),'-f','f32le','-']
    return np.frombuffer(sp.check_output(arg,input=a.astype('<f4').tobytes()),'<f4').astype(float)
def cut(x,a,b):
    n=360;l=int(R*a);r=int(R*b);p=np.linspace(0,1,n)
    return np.r_[x[:l-n],x[l-n:l]*(1-p)+x[r-n:r]*p,x[r:]]
starts=[.11,5.785,8.17]
voices=[]
for j,t in enumerate(starts):
    a=hp(load(f'audio/{j+1:03}-stem.wav'),85)
    if j==0:a=pace(cut(a,2.17,2.33),1.18)
    if j==1:a=pace(cut(a,.79,.89),1.105)
    if j==2:a=pace(a,max(1,len(a)/(2.22*R)))
    # Clean direct voice. No ring modulation, distortion, doubles or pitch shift.
    high=hp(a,5400)
    env=np.sqrt(np.convolve(high**2,np.ones(640)/640,'same'))
    a-=high*np.minimum(.39,np.maximum(0,(env-.01)*6))
    a*=.115/rms(a)
    a[:150]*=np.linspace(0,1,150);a[-350:]*=np.linspace(1,0,350)
    a=.60*np.tanh(a/.54)
    voices.append(a)
    k=round(t*R)
    v[k:k+len(a)]+=a
    print(j,len(a)/R)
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
# Preview and continuous 15 s dialogue for the final cut.
dialog=np.zeros(15*R)
for a,t in zip(voices,starts):
    i=round(t*R);dialog[i:i+len(a)]+=a
save('Dialogue-15s.wav',dialog)
save('Lines.wav',np.r_[voices[0],np.zeros(12500),voices[1],np.zeros(12500),voices[2]])
bell(.025,1580,.024,.23)
cue(.19,.56,.052,400,2200,'air')
cue(2.42,.19,.075,410,2620,'air')
click(3.1)
cue(3.11,.16,.12,211,74)
bell(3.18,987,.045)
for i in range(10):cue(3.31+i*.023,.017,.068,1500+i*175,5480,'air')
cue(3.33,.75,.117,390,3500,'air')
cue(3.37,.499,.061,109,679)
for i in range(7):
    t=4.16+i*.095
    cue(t,.054,.09,390,106)
    bell(t, [1910,2170,1360,1607,1140,1780,950][i],.047,.33)
    bell(t+.013,3010-105*i,.022,.22)
    cue(t,.024,.20,1270,8600,'air')
    cue(t+.032,.016,.131,2130,7460,'air')
    bell(t+.024,3780+167*i,.028,.12)
bell(4.96,1567,.053,.51);bell(5.04,2093,.04,.45)
cue(5.23,.27,.078,234,96)
cue(5.74,.22,.115,211,1793,'air')
# Wingbeats with two separate fly paths and subtle stereo motion.
x=np.arange(N)/R
buzz=np.zeros((N,2))
for j in range(2):
    a=x-5.12-.12*j
    gain=np.clip(a*4,0,1)*np.clip((2.61-a)*4,0,1)*(.68+.32*np.cos(11*a))
    phase=np.cumsum(2*np.pi*(194+49*j+22*np.sin(21*a)+9*np.sin(57*a))/R)
    wing=(np.sin(phase)+.61*np.sin(2*phase)+.37*np.sin(4*phase)+.2*np.sin(7*phase))*.033
    pan=.54+.41*np.sin(5.1*a+j*2)
    buzz+=np.c_[pan,1-pan]*(wing*gain*np.where(x<5.96,1,.42))[:,None]
# Reverse suction. The two fly paths end on distinct pops.
cue(7.91,.24,.062,410,2220,'air')
cue(8.13,.14,.056,510,266)
bell(8.41,544,.027)
cue(10.16,.65,.128,250,2760,'air')
cue(10.24,.57,.047,176,904)
for i in range(7):
    a=10.27+.059*i
    bell(a,1820-125*i,.025,.17)
    cue(a,.035,.086,1280,4110,'air')
for j,t in enumerate([11.12,11.31]):
    a=x-10.23
    z=np.clip(a/(t-10.23),0,1)
    tone=2*np.pi*np.cumsum(201+48*j+405*z**5+24*np.sin(35*a))/R
    wing=.033*(np.sin(tone)+.52*np.sin(2*tone)+.22*np.sin(5*tone))*np.sin(np.pi*z)**.55
    pan=.5+(.38-.76*j)*(1-z)
    buzz+=np.c_[pan,1-pan]*wing[:,None]
    cue(t,.085,.118,1035+127*j,181)
    cue(t+.025,.053,.092,590,3400,'air')
click(11.45)
bell(11.53,1046,.052);bell(11.635,1567,.04)
cue(11.94,.52,.123,300,3650,'air')
cue(12.06,.37,.056,141,650)
for j in range(7):
    a=12.32+j*.034
    bell(a,1400+j*90,.034,.22)
    cue(a,.024,.154,2200,8000,'air')
bell(12.69,2093,.042)
cue(12.98,.23,.069,117,440)
for j in range(7):
    cue(13.4+.024*j,.012,.05,1290+j*90,5110,'air')
cue(13.534,.076,.057,740,1270)
# Last fly escapes and settles back on the zip fastener.
u=np.clip((x-13.53)/.92,0,1)
h=np.cumsum(2*np.pi*(218+27*np.sin(29*x)+46*np.sin(9*x))/R)
a=np.minimum(1,12*u)*np.minimum(1,7*(1-u))*.037
w=a*(np.sin(h)+.51*np.sin(2*h)+.29*np.sin(4*h))
p=.5+.24*np.sin(u*np.pi)
buzz+=np.c_[w*(1-p),w*p]
# A single continuous swish traverses the actual end/start boundary.
q=np.arange(-int(.49*R),int(.11*R))/R
noise=sosfilt(butter(2,[380,3400],fs=R,btype='bandpass',output='sos'),rng.normal(size=len(q)))
f[(np.arange(len(q))-int(.49*R))%N]+=(noise*.086+.029*np.sin(2*np.pi*(325*q-426*q*q)))*np.sin(np.pi*np.arange(len(q))/len(q))**2
bed=load('bed-15s.wav')
gain=np.interp(x,[0,2.4,3.55,4.76,5.08,5.19,5.77,6.12,7.53,8,8.17,10.16,10.5,11.2,11.54,12.69,13.32,13.54,14.39,14.84,15],[.72,.72,1.08,1.1,.98,.043,.045,.36,.71,.72,.44,.47,.86,.54,1.15,1.06,.76,.03,.03,.72,.72])
mix=bed*gain[:,None]+(f+v)[:,None]+buzz
mix=.725*mix/np.max(np.abs(mix))

save('../media/feast6.wav',mix)
keys=[dict(m=round(min(1.,np.std(v[i*1600:(i+1)*1600])*7),3),pop=stage.travel(i/30,3.41,4.05)) for i in range(450)]
Path('keys.json').write_text(json.dumps(keys))
