"""Assemble approved mono stems only. Never synthesise or request a new take."""
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile
import json

root=Path(__file__).resolve().parent
def dialogue():
    rate=48000
    tracks={name:np.zeros(17*rate) for name in ['chatik','vera']}
    for row in json.loads((root/'audio'/'placement.json').read_text('utf8')):
        sr,x=wavfile.read(root/'audio'/row['file'])
        if x.ndim!=1 or x.dtype!=np.int16: raise ValueError('Expected Tembr PCM16 mono')
        x=signal.resample_poly(x.astype(float)/32768,rate,sr)
        x=signal.sosfilt(signal.butter(2,73,fs=rate,btype='highpass',output='sos'),x)
        for start,end,place in row['regions']:
            v=x[round(start*rate):round(end*rate)].copy()
            ramp=np.linspace(0,1,280)
            v[:280]*=ramp; v[-280:]*=ramp[::-1]
            v=.93*np.tanh(row['gain']*v/.93)
            i=round(rate*place)
            tracks[row['actor']][i:i+len(v)]+=v
    return tracks
