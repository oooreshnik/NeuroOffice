"""Arrange the original Sound take in ten bars. Run from result after score.py."""
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfiltfilt

base=Path(__file__).resolve().parents[1]/'audio'
sr=48000
length=round(18.4*sr)
def load(name):
    rate,x=read(base/name)
    assert rate==sr and x.shape==(length,2) and x.dtype==np.int16
    return x.astype(float)/32768
def db(x):
    return 20*np.log10(np.maximum(1e-10,x))
def write16(name,x):
    assert np.abs(x).max()<.9999
    write(base/name,sr,np.round(32767*x).astype(np.int16))
def band(x,edges):
    return sosfiltfilt(butter(2,edges,fs=sr,btype='bandpass',output='sos'),x,axis=0)

music=load('music.wav')
premix=load('premix.wav')
# Bring the plucked melody forward without boosting the percussion under words.
music=music+.72*band(music,[385,1480])-.18*band(music,[4600,13300])
# Align the 130 BPM performance to a 10-bar, 18.4 s grid. The last bar leads
# directly into bar one. Only internal edits use a crossfade before the attack.
t=np.arange(length)/sr
bars=t/1.84
def phrase(offset):
    u=((bars+offset)*240/130-.022)*sr
    return np.stack([np.interp(u,np.arange(length),music[:,c]) for c in [0,1]],axis=1)
def splice(out,src,bar):
    q=np.clip((bars-bar+.055)/.043,0,1)[:,None]
    return out+(src-out)*(q*q*(3-2*q))
# Melody at the opening, twice over the time lapse, and a quieter rhythm
# after the pause. The second pass is the answer to the first.
bed=phrase(4)
bed=splice(bed,phrase(2),2)
bed=splice(bed,phrase(0),4)
bed=splice(bed,phrase(-6),7)
gain=np.interp(t,
 [0,.10,.26,2.38,2.68,3.54,3.70,7.40,8.52,9.43,10.99,11.22,11.45,12.79,13.07,13.54,13.95,16.33,16.70,17.42,18.16,18.4],
 [.79,.74,.49,.5,1.26,1.28,1.35,1.25,1.19,.93,.97,.85,0,0,.49,.66,.55,.57,1.00,1.40,1.08,.79])
bed*=gain[:,None]
effects=load('sfx.wav')
detail=np.interp(t,[0,2.48,2.76,8.85,9.52,10.06,11.44,12.76,16.76,18.22,18.4],
                 [0,0,.58,.58,0,-.17,-.17,0,0,0,0])
master=premix+effects*detail[:,None]+bed
# Leave space for intersample peaks after AAC conversion.
s=np.sign(master)
a=np.abs(master)
master=s*np.where(a<=.69,a,.69+.145*np.tanh((a-.69)/.145))
write16('mix.wav',master)
for l,r in [(0,2.6),(2.8,7.6),(9.5,11.4),(11.45,12.78),(12.8,16.65),(16.65,18.4)]:
    sel=(t>=l)&(t<r)
    print(l,r,'RMS (premix, music, whole)',[round(float(db(np.std(x[sel]))),1) for x in (premix,bed,master)])
print('peak dBFS',db(abs(master).max()),'loop jump',np.abs(master[-1]-master[0]))
