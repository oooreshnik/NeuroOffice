"""Motion Studio • Нейроофис 01. Align the recorded words, generate speech envelopes and dialogue mix."""
from pathlib import Path
import numpy as np, wave, json
from build import source
Path('work').mkdir(exist_ok=True)
R=48000
T=30
original={key:source('no'+key+'.wav',0,900) for key in ['vera','chatik','pasha','foley']}
speech=np.zeros((T*R,2))
levels={}
def save(file,buf):
    with wave.open(str(file),'wb') as w:
        w.setparams((2,2,R,0,'NONE',''))
        w.writeframes((np.clip(buf,-1,1)*32766).astype('<i2').tobytes())
def say(who,sec,a,b,rate=1,pan=0,tag='',gain=0):
    y=original[who][round(a*R):round(b*R)].mean(1)
    y=np.interp(np.arange(0,len(y)-1,rate),np.arange(len(y)),y)
    y-=np.mean(y)
    scale=np.sqrt(np.mean(y[np.abs(y)>np.abs(y).max()*.038]**2))
    y*=10**((-16.7+gain)/20)/scale
    y[:240]*=np.linspace(0,1,240);y[-1440:]*=np.linspace(1,0,1440)
    if who=='chatik':
        y=y+.12*np.r_[np.zeros(407),y[:-407]]+.055*np.r_[np.zeros(629),y[:-629]]
    y=.89*np.tanh(y/.89)
    t=round(sec*R)
    speech[t:t+len(y)]+=y[:,None]*np.sqrt([1-pan,1+pan])
    levels.setdefault(tag or who,np.zeros(R*T))[t:t+len(y)]=y
say('vera',.02,.18,3.67,1.012,-.18)
say('chatik',3.51,.13,2.54,1.12,.16)
say('vera',5.64,4.05,7.63,1.02,-.1)
say('chatik',9.24,17.90,21.04,1.12)
say('pasha',12.02,.24,3.40,.972,.10)
say('chatik',15.14,21.34,25.04,1.11,-.09)
say('chatik',18.54,10.36,11.12,.94,-.26,'plum')
say('chatik',19.24,11.47,12.24,1.27,.26,'lemon')
say('chatik',19.89,12.54,13.50,1.12,0)
say('vera',21.54,8.19,10.80,1.01,-.14)
say('pasha',24.02,3.95,9.12,1.025,.07)
save('work/office-voices.wav',speech)
mouth={}
for k,y in levels.items():
    vol=np.sqrt(np.mean(y.reshape(-1,1600)**2,axis=1))
    v=np.clip((vol-.006)/(.001+np.percentile(vol[vol>.006],90)),0,1)**.7
    mouth[k]=[round(float(x),3) for x in np.convolve(v,[.16,.72,.12],'same')]
Path('media/mouth.json').write_text(json.dumps(mouth,separators=(',',':')))
# Bring the brass button to the vote and leave a beat before the punchline.
music=original['foley']
ts=np.arange(len(music))/R
positions=np.interp(ts,[0,8.38,12.08,16.9,18.55,20.47,21.57,25.92,28.99,29.52,30],[0,8.38,10.94,15.7,17.62,19.1,21.57,25.92,27.56,28.36,29.36])
music=np.column_stack([np.interp(positions,ts,c) for c in music.T])
music*=.071/np.sqrt(np.mean(music**2))
env=np.interp(ts,[0,.15,3.65,8.57,8.95,9.44,11.94,12.22,12.54,15,18,20.45,20.89,21.67,26.9,28.94,29.1,29.82,30],[.4,.39,.45,.4,.86,.4,.66,.68,.44,.47,.44,.7,.96,.44,.24,.21,.65,.76,0])
music*=env[:,None]
save('media/office.wav',.92*np.tanh((speech+music)*1.25))

