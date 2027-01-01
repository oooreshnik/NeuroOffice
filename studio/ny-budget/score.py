"""Make PCM stems and route them to the three Studio source timelines."""
import json,sys,wave,math
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

here=Path(__file__).resolve().parent
studio=here.parent
a=here/'audio'
plan=json.loads((here/'timeline.json').read_text('utf8'))
R=48000
N=plan['duration']*R
at=lambda t:round(R*t)
rng=np.random.default_rng(42)
def save(file,x):
    if np.max(abs(x))>=1: raise ValueError(f'PCM overload {file}')
    wavfile.write(file,R,np.rint(x*32767).astype('<i2'))
def band(n,low,high):
    v=signal.sosfilt(signal.butter(2,[low,high],btype='bandpass',fs=R,output='sos'),rng.standard_normal(n))
    return v/np.std(v)
def fade(x,knots):
    return x*np.interp(np.arange(len(x))/R,*zip(*knots))
def stereo(x,pan=0):
    return x[:,None]*np.sqrt([1-pan,1+pan])
def fx():
    t=np.arange(N)/R
    # Tile the noise crossfade before building the envelopes. All partials are periodic over 17 s.
    bed=np.zeros((N,2))
    for ch in range(2):
        x=band(N+R,110,920)
        x[:R]=np.linspace(0,1,R)*x[:R]+np.linspace(1,0,R)*x[-R:]
        hum=.0028*np.sin(2*np.pi*100*t)+.0016*np.cos(2*np.pi*149*t+.18*ch)
        bed[:,ch]=fade(x[:N]*.0026+hum,[(0,1),(7.16,1),(7.25,2.4),(9.095,2.4),(9.102,.015),(15.82,.015),(16.48,1),(17,1)])
    def cue(sec,v,pan=0):
        i=at(sec); bed[i:i+len(v)]+=stereo(v,pan)
    # Dry plastic keys, staggered between three desks. No additional accent at the disappearance.
    for sec in [0.83,1.05,1.42,1.83,2.05,4.48,4.91,5.08,6.99,7.23,7.285,7.41,7.54,7.71,7.762,7.84,8.06,8.17,8.39,8.45,8.52,8.83,8.92,9.015]:
        u=np.arange(at(.061))/R
        v=(band(len(u),410,6000)*.4+np.sin(2*np.pi*rng.uniform(225,420)*u))*np.exp(-u/.008)
        cue(sec,v*(.038 if sec>7.2 else .009)*rng.uniform(.7,1),rng.uniform(-.63,.65))
    for sec,pan,gain in [(1.19,-.28,.013),(5.37,.35,.017),(7.13,-.1,.022),(8.88,.5,.017),(15.71,-.25,.012)]:
        u=np.arange(at(.18))/R
        cue(sec,band(len(u),230,1300)*np.sin(np.pi*u/.18)**3*gain*.44,pan)
    # One finger snap. Skin impulse and cupped-hand resonance share a single attack.
    u=np.arange(at(.14))/R
    v=band(len(u),1100,11800)*np.exp(-u/.0037)*1.12 + band(len(u),620,3030)*np.exp(-u/.011)*.58
    for hz,decay,g in [(700,.008,.94),(1674,.006,.56),(3290,.004,.71),(505,.012,.72)]:
        v+=g*np.cos(2*np.pi*hz*u)*np.exp(-u/decay)
    v+=.22*np.roll(v,137)+.13*np.roll(v,286)+.055*np.roll(v,651)
    v*=np.minimum(1,u/.00012)
    cue(9.1,.76*v/np.max(abs(v)),.11)
    u=np.arange(at(.48))/R
    cue(9.24,(np.sin(2*np.pi*(318*u-94*u*u))+.52*band(len(u),210,1620))*np.sin(np.pi*u/.48)**3*.0042,-.46)
    save(a/'effects.wav',bed)
    return bed

def split(mix,speakers):
    for slug in ['ny-budget','ny-ledger','ny-team']:
        data=[]; keys=[]
        for item in sorted(plan['edit'],key=lambda x:x['in']):
            if item['scene']!=slug:continue
            assert len(keys)*2==item['in']
            length=item['out']-item['in']
            start=item['start']*800
            data.append(mix[start:start+length*800])
            for i in range(length//2):
                k=start+i*1600
                row={}
                for name,x in speakers.items():
                    window=x[max(0,k-480):k+1280]
                    m=float(np.sqrt((window**2).mean()))
                    row[name]=round(min(1,max(0,(m-.008)*5.8)**.72),3)
                keys.append(row)
        save(studio/'media'/(slug+'.wav'),np.concatenate(data))
        (studio/slug/'keys.json').write_text(json.dumps(keys,separators=(',',':'))+'\n','utf8')

if __name__=='__main__':
    bed=fx()
    if '--blocking' in sys.argv:
        from acting import guide
        guide(split,bed)
    else:
        from dialogue import dialogue
        voices=dialogue()
        mix=stereo(sum(voices.values()))+bed
        save(a/'mix.wav',mix)
        split(mix,voices)
