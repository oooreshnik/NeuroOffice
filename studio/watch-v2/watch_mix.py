"""A-005. Dry Sound stems -> dialogue, rhythmic effects, loop and animation envelopes."""
from pathlib import Path
import numpy as np
import wave, json
from build import source
R=48000
T=24
N=T*R
def save(path,y):
    with wave.open(str(path),'wb') as w:
        w.setparams((2,2,R,0,'NONE',''))
        w.writeframes((np.clip(y,-1,1)*32766).astype('<i2').tobytes())
def db(v):return 10**(v/20)
def rms(y):return np.sqrt((y**2).mean()+1e-14)
def cut(key,a,b,rate=1):
    y=stems[key][round(a*R):round(b*R)].mean(1)
    y=np.interp(np.arange(0,len(y)-1,rate),np.arange(len(y)),y)
    return y-y.mean()
def ramp(y,head=.004,tail=.012):
    a=round(head*R);b=round(tail*R)
    y[:a]*=np.sin(np.linspace(0,np.pi/2,a))**2
    y[-b:]*=np.cos(np.linspace(0,np.pi/2,b))**2
    return y
def splice(a,b,k=.016):
    n=round(k*R);w=np.linspace(0,1,n)
    return np.r_[a[:-n],a[-n:]*(1-w)+b[:n]*w,b[n:]]
def spatial(y,p):return y[:,None]*np.sqrt([1-p,1+p])
stems={k:source('watch-w'+k+'.wav',0,1200) for k in 'abrckoxm'}
stems['f']=source('kassa-fx.wav',0,1200)
dlg=np.zeros((N,2));fx=np.zeros_like(dlg)
levels={k:np.zeros(N) for k in ['plum','lemon','chatik','star']}
def say(tag,sec,y,pan=0,gain=0):
    y=ramp(y)
    y*=db(-16.9+gain)/rms(y[abs(y)>abs(y).max()*.038])
    if tag=='star':
        # Tiny speaker proximity, high midrange.
        y-=.63*np.convolve(y,np.ones(74)/74,'same')
    else:
        y=y+.12*np.r_[np.zeros(407),y[:-407]]+.055*np.r_[np.zeros(629),y[:-629]]
    y=.89*np.tanh(y/.89)
    t=round(sec*R)
    dlg[t:t+len(y)]+=spatial(y,pan)
    levels[tag][t:t+len(y)]=y
def sound(key,sec,a,b,peak,rate=1,pan=0):
    y=cut(key,a,b,rate);y*=db(peak)/abs(y).max()
    t=round(sec*R)
    fx[t:t+len(y)]+=spatial(ramp(y,.002,.024),pan)

# Original performance family. Distinct timbres match the course episode.
say('plum',.79,cut('a',8.5,9.52,.977))
say('plum',1.73,cut('a',9.795,12.36,1.005))
# Assemble the clearest Russian consonants from two takes at the unvoiced C.
number=splice(cut('b',10.02,10.43,1.186),cut('r',.506,1.223,1.166))
say('lemon',4.17,number,.12)
say('lemon',5.09,cut('b',11.30,12.08,1.23),.12)
say('lemon',5.715,cut('r',1.983,2.994,1.25),.12)
say('plum',6.525,cut('k',3.963,5.92,.98),-.08)
say('plum',9.294,cut('k',6.52,9.91,.982),-.06)
say('chatik',13.657,cut('c',.162,5.902,1.068),.065)
say('plum',19.66,cut('k',10.55,12.945,.941),0)
say('star',.008,cut('o',.147,1.397,1.52),0,-3.3)
say('star',8.46,cut('o',1.76,3.257,1.59),0,-4.5)
# Share sheets, message deliveries, award and next recommendation.
sound('f',1.55,5.95,6.41,-21,1.25,.25)
sound('x',4.84,2.72,3.18,-19,1.22,.13)
sound('f',8.29,.62,.825,-17,1.22)
sound('f',11.91,5.935,6.45,-22,1.48)
for j,s in enumerate([12.45,12.90,13.32]):
    sound('f',s-.018,.643,.835,-19,1+.12*j,-.23+.23*j)
    sound('x',s-.003,4.963,5.33,-16,1+.15*j,-.28+.28*j)
sound('f',13.44,5.925,6.45,-18,1.35,.2)
sound('f',14.62,1.28,2.65,-20,1.26)
sound('x',16.12,.083,.59,-17,1.04)
sound('f',16.44,1.275,2.89,-17,1.47)
sound('x',18.958,9.111,9.58,-24,.72)
sound('f',21.991,1.28,2.68,-17,1.17)
sound('f',23.068,5.936,6.42,-20,1.02)
# Small UI confirmation as the badge catches on his handset.
sound('f',20.124,.633,.82,-28,.91,.18)
# A 12-bar music loop plus a matching pickup from bar 13.
# Crossfade in a quiet pocket, then rotate back. Frame zero is inside uninterrupted PCM.
raw=stems['m']; off=round(.535*R);m=round(.17*R)
bed=raw[off:off+N].copy()
w=np.linspace(0,1,m)[:,None];w=w*w*(3-2*w)
bed[:m]=raw[N+off:N+off+m]*(1-w)+bed[:m]*w
bed=np.roll(bed,off,axis=0)
bed*=db(-25.65)/rms(bed)
times=[(0,0),(.72,0),(1.02,-4.5),(7.94,-4.5),(8.33,1),(9.23,1),(9.45,-5.5),(12.3,-4.5),(12.56,0),(13.5,0),(13.75,-4.5),(18.36,-4.5),(18.76,-19),(21.72,-19),(22.49,0),(24,0)]
bed*=db(np.interp(np.arange(N)/R,*zip(*times)))[:,None]
save('media/watch-bed.wav',bed)
save('work/watch/dialogue.wav',dlg)
save('work/watch/foley.wav',fx)
save('media/watch.wav',.955*np.tanh(1.25*(dlg+fx+bed)))
mouth={}
for key,y in levels.items():
    vol=np.sqrt((y.reshape(-1,1600)**2).mean(axis=1))
    v=np.clip((vol-.006)/(.001+np.percentile(vol[vol>.006],90)),0,1)**.69
    mouth[key]=np.convolve(v,[.13,.77,.1],'same').round(3).tolist()
Path('media/watch-mouth.json').write_text(json.dumps(mouth,separators=(',',':')),'utf8')
