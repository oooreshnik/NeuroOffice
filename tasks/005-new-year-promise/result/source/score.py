"""NeuroOffice · С нового года. Original Foley and dialogue to audio/premix.wav.
Run: python source/score.py from the task result. Input stems stay untouched.
The dry voice preparation script is in audio/prepare-voice.py.
"""
import json
from pathlib import Path
import numpy as np
from scipy.io.wavfile import read, write
from scipy.signal import butter, sosfilt, fftconvolve

BASE = Path(__file__).resolve().parents[1]
AUDIO = BASE / "audio"
SUBS = BASE / "subtitles"
SR, FPS, FRAMES = 48000, 60, 1104
N = FRAMES * (SR // FPS)
assert N == 883200
R = np.random.default_rng(20270101)
FX = np.zeros((N, 2), dtype=float)
V = np.zeros(N)
TIME = np.arange(N) / SR


def unit(x):
    return x / max(float(np.sqrt(np.mean(x*x))), 1e-8)


def mono(name):
    rate, x = read(AUDIO / name)
    assert rate == SR and x.ndim == 1 and x.dtype == np.int16
    return x / 32768.


def save(name, x):
    assert np.max(np.abs(x)) < 1 and len(x) == N
    write(AUDIO / name, SR, np.rint(32767*x).astype("int16"))


def time(d):
    return np.arange(round(d*SR)) / SR


def curve(x, table):
    """Raised cosine interpolation avoids clicks at each gain change."""
    t, y = np.asarray(table, dtype=float).T
    i = np.clip(np.searchsorted(t, x, side="right")-1, 0, len(t)-2)
    a = np.clip((x-t[i])/(t[i+1]-t[i]), 0, 1)
    return y[i] + (y[i+1]-y[i])*(.5-.5*np.cos(np.pi*a))


def noise(x, low, high, order=2):
    return unit(sosfilt(butter(order, (low, high), fs=SR, btype="bandpass",
                               output="sos"), R.standard_normal(len(x))))


def wave(freq, phase=0):
    return np.sin(2*np.pi*np.cumsum(freq)/SR + phase)


def place(t, signal, pan=0, sweep=0):
    """Circular stereo bus. In particular, paper already in motion at frame 0."""
    i = round(t*SR) % N
    n = len(signal)
    p = np.clip(pan + np.linspace(-sweep/2, sweep/2, n), -1, 1)
    a = np.column_stack((signal*np.sqrt(1-p), signal*np.sqrt(1+p)))
    k = min(n, N-i)
    FX[i:i+k] += a[:k]
    if k < n:
        FX[:n-k] += a[k:]


def swish(t, d, g, lo, hi, pan=0, sweep=0, peak=.55):
    x = time(d)
    e = curve(x/d, [(0,0), (peak,1), (1,0)])
    place(t, noise(x,lo,hi)*g*e, pan, sweep)


def hit(t, g=1., pan=0, hz=162, length=.102):
    """Short percussive contact on lacquered wood or the paper surface."""
    x = time(length)
    e = (1-np.exp(-x/.0006))*np.exp(-7*x/length)
    a = .107*wave(hz*(1+.93*np.exp(-x/.004))) + .036*noise(x,120,760)
    a += .057*noise(x,1150,4800)*np.exp(-x/.0026)
    place(t, a*e*g, pan)


def material(t, d, g, modes, pan=0):
    """Damped, inharmonic resonances for bells, glass and ceramic."""
    x = time(d)
    a = np.zeros_like(x)
    for f,level,decay in modes:
        a += level*np.sin(2*np.pi*f*x+R.uniform(-.45,.45))*np.exp(-x/decay)
    a += .22*noise(x,900,7400)*np.exp(-x/.0027)
    a *= (1-np.exp(-x/.00065))*np.minimum(1, (d-x)/.008)
    place(t, a*g, pan)


def paper(t, d, g, pan=0, sweep=0):
    x = time(d)
    e = np.sin(np.pi*x/d)**1.5
    ripple = .65 + .22*np.sin(92*x) + .13*np.sin(43*x)
    a = .016*noise(x,290,1300) + .012*noise(x,1800,6800)
    a += .008*noise(x,140,430)*np.sin(2*np.pi*(10*x + 5*x*x))
    place(t, g*a*e*ripple, pan, sweep)
    for _ in range(round(37*d)):
        u = R.uniform(.02,.98)
        swish(t+d*u, R.uniform(.009,.037), g*R.uniform(.002,.011)*np.sin(np.pi*u),
              900, R.uniform(2900,7500), pan+sweep*(u-.5))


def tape(t, d, pan=0):
    x = time(d)
    e = np.sin(np.pi*x/d)**.7
    a = noise(x,900,6500)
    v = wave(85+260*(x/d)**2)
    a = a*(.007+.024*(.5+.5*v)**6) + .006*wave(850+1480*x/d)
    place(t, a*e,pan)
    hit(t+d-.008,.55,pan,445,.052)


def drip(t, g, pan):
    x = time(.092)
    a = wave(570 + 460*(1-np.exp(-x/.006)) + 70*np.exp(-x/.030))
    a += .25*wave(950+800*np.minimum(1,x/.01))
    place(t, g*(1-np.exp(-x/.0015))*np.exp(-x/.016)*a,pan)


def bird(t, d, f, pan, gain):
    x = time(d)
    y = x/d
    e = np.sin(np.pi*y)**1.4
    a = wave(f*(1+.26*np.sin(np.pi*(y-.15))-.18*y+.018*np.sin(180*x)))
    a += .12*wave(f*(1.9+.3*np.sin(np.pi*y)))
    place(t,a*gain*e,pan)


def nib(t, d, g, f1, f2, pan):
    """Dry felt marker grain, pressure and short friction squeak."""
    x = time(d)
    y = x/d
    press = curve(y, [(0,0),(.09,.85),(.44,1),(.8,.71),(1,0)])
    grain = .77 + .13*np.sin(93*x) + .12*noise(x,40,170)
    chirp = f1 + (f2-f1)*y + 22*np.sin(71*x) + 10*noise(x,12,120)
    a = .026*noise(x,450,1900) + .012*noise(x,2100,5800)
    a += .019*wave(chirp) + .007*wave(chirp*2.07)
    place(t, a*press*grain*g, pan, .055)


# Score follows the picture. No drum loop, pitched backing or borrowed samples.
# 17.7 -> 0.38: one continuous sheet moving toward the lens and onto the wall.
paper(17.09,.38,.84,-.04,.22)
hit(17.21,.36,-.17,227)
paper(17.49,.50,.66,-.13,-.31)
swish(17.68,.91,.016,100,620,-.05,.5,.75)
paper(17.92,.76,1.05,-.10,.59)
paper(.085,.225,.7,-.15,-.26)
hit(.348,.85,-.16)
tape(.38,.178,-.24)
swish(.518,.102,.008,480,2500,-.28)
# Tactile adjustment of the cap and snow melting.
swish(2.396,.23,.009,330,2000,.15,-.28)
material(2.52,.31,.033,[(1800,1,.065),(2951,.48,.054),(4358,.25,.033)],.15)
swish(2.65,.35,.009,95,750,.02,.56)
for t,g,p in [(2.82,.040,.27),(2.945,.025,.44)]:
    drip(t,g,p)
# Nine passes of 32 frames, with brief accents around the center of each run.
passes = [(168 + 32*i + 16)/FPS for i in range(9)]
assert 168 + 9*32 == 456
for i,t in enumerate(passes):
    swish(t-.21,.42,.008,150,1150,0,.98 if i%2 else -.98,.5)
coffee, flowers, mail, fan_at, melon, ice, folder, umbrella, books = passes
# Spring: mug, rustling petals with birds outside, envelope.
hit(coffee-.02,.35,-.10,286)
ceramic = [(1240,1,.090),(2040,.64,.082),(3178,.33,.06),(4704,.2,.04)]
material(coffee-.013,.30,.052,ceramic,-.14)
material(coffee+.10,.20,.024,[(f*1.17,l,d) for f,l,d in ceramic],-.24)
bird(flowers-.17,.13,2480,.36,.022)
bird(flowers-.02,.102,2990,.32,.017)
bird(flowers+.11,.17,2190,.38,.013)
swish(flowers-.10,.24,.004,780,2800,0,.52)
paper(mail-.17,.34,.81,0,-.70)
hit(mail+.055,.25,-.17,375,.039)
# Summer: quick fan spin, hollow melon tap, cold glint.
hit(fan_at-.19,.34,-.24,410,.063)
x = time(.49)
spin = curve(x,[(0,0),(.12,.98),(.26,1),(.34,.95),(.49,0)])
blade = wave(14 + 63*spin)
fan = (.013*noise(x,120,610)+.005*noise(x,550,1800))*(.78+.22*blade)
fan += .012*blade + .011*wave(59+129*spin) + .005*wave(119+255*spin)
place(fan_at-.245,fan*spin*.85,.02,.84)
hit(melon-.04,.51,.02,142,.15)
hit(melon+.05,.32,-.17,178,.09)
drip(melon+.09,.023,-.24)
material(ice-.03,.29,.027,[(1610,1,.093),(2817,.44,.081),(4788,.22,.031)],.04)
swish(ice-.14,.30,.006,540,4500,.09,.43)
# Autumn: folder, umbrella snapping open in the rain, shifting book stack.
swish(5.94,.52,.011,100,650,.16,-.48,.68)
swish(6.02,1.57,.008,490,5200,.24,-.26,.53)
swish(6.09,1.45,.004,2700,7600,-.18,.21)
for _ in range(120):
    t = R.uniform(6.11,7.53)
    g = np.sin(np.pi*(t-6.11)/1.42)*R.uniform(.001,.009)
    swish(t,R.uniform(.005,.024),g,1240,R.uniform(2900,7800),R.uniform(-.82,.82),peak=.18)
paper(folder-.17,.34,.74,0,-.58)
hit(folder+.06,.45,-.15,186)
swish(umbrella-.12,.26,.011,270,2400,0,.52,.43)
hit(umbrella,.46,.05,378,.068)
paper(books-.16,.29,.48,0,-.55)
hit(books-.036,.50,.05,159,.11)
hit(books+.024,.34,-.12,229,.080)
# Snow, string lights and the cap of the marker.
swish(7.38,.70,.014,150,940,.03,.38)
swish(7.645,.75,.0041,1980,6500,-.23,-.27)
for t,m,p in [(7.82,1,.17),(7.995,.82,-.14),(8.25,1.12,-.32)]:
    material(t,.50,.027,[(1729*m,1,.123),(2786*m,.43,.093),(4859*m,.15,.067)],p)
paper(8.44,.25,.45,-.17,.23)
hit(8.85,.91,-.06,485,.061)
hit(8.885,.54,.055,655,.039)
material(8.848,.24,.048,[(981,1,.036),(1924,.75,.024),(3568,.33,.015)],.07)
swish(9.42,.26,.007,320,1780,-.11,-.22)
hit(9.733,.41,-.205,292,.045)
nib(9.75,.39,1.15,615,910,-.16)
# Four distinct numerals. Last stroke fades before the deadpan look.
for i,strokes in enumerate([(.130,.088),(.242,),(.117,.097),(.127,.131)]):
    t=10.22+i*.295
    hit(t-.008,.23,-.09+i*.07,375,.039)
    for j,d in enumerate(strokes):
        nib(t,d,.86 if i<3 else .78,660+54*i,927-141*j,-.09+.07*i)
        t+=d+.017

# Very short, low-level early room reflections on Foley only.
for c in range(2):
    x = time(.117)
    ir = R.standard_normal(len(x))*np.exp(-x/.025)*(x>.008)
    ir = .091*ir/np.linalg.norm(ir)
    wet = fftconvolve(FX[:,c],ir)
    FX[:,c] += wet[:N]
    FX[:len(wet)-N,c] += wet[N:]

# Quiet air, made cyclic before the gain envelope. Silence on the held glance.
bed_env = curve(TIME, [(0,.0010),(2.6,.0012),(4.0,.0020),(7.3,.0019),
    (8.5,.0011),(9.5,.00056),(11.3,.00038),(11.43,0),(12.8,0),
    (13.04,.00043),(16.66,.00043),(17.06,.00086),(18.4,.0010)])
for c in range(2):
    n = R.standard_normal(N)
    loop = sosfilt(butter(2,[120,900],fs=SR,btype="bandpass",output="sos"),
                   np.r_[n[-SR:],n])[SR:]
    FX[:,c] += unit(loop)*bed_env
FX *= curve(TIME,[(0,1),(11.38,1),(11.45,0),(12.8,0),(13,1),(18.4,1)])[:,None]
FX *= 1.30

# Dialogue in the center. Mouth keys derive from the direct voice alone.
for file,start in [("open.wav",.10),("friend.wav",12.80)]:
    a = mono(file)
    k = round(start*SR)
    V[k:k+len(a)] += a
power = np.sqrt(np.mean(V.reshape(FRAMES,SR//FPS)**2,axis=1))
opening = np.clip((power-.004)/np.percentile(power[power>.012],91),0,1)**.69
opening = np.convolve(opening,[.13,.24,.42,.16,.05],"same")
opening = np.round(np.clip(opening/np.max(opening),0,1),4)
(AUDIO/"mouth.json").write_text(json.dumps(opening.tolist(),separators=(",",":"))+"\n", encoding="utf-8")
mix = V[:,None] + FX
save("sfx.wav",FX)
save("premix.wav",mix)
SUBS.mkdir(parents=True,exist_ok=True)
def stamp(frame):
    ms=round(1000*frame/FPS)
    return f"00:00:{ms//1000:02d},{ms%1000:03d}"
captions = [
    (6,59,"Ну всё."),
    (59,159,"В этом году точно!"),
    (768,829,"Друг мой,"),
    (839,896,"давай в этот раз"),
    (896,998,"не только цифру поменяем.")
]
lines=[f"{i}\n{stamp(a)} --> {stamp(b)}\n{txt}\n" for i,(a,b,txt) in enumerate(captions,1)]
(SUBS/"ru.srt").write_text("\n".join(lines),encoding="utf-8")

# Check real PCM at both joins of three copies (no crossfade between copies).
x=np.tile(mix,(3,1))
for k in (N,N*2):
    step=np.abs(x[k]-x[k-1])
    local=np.sqrt(np.mean(np.diff(x[k-2400:k+2400],axis=0)**2,axis=0))
    assert np.all(step < 5*local)
    print("loop",k//N, "absolute jump",step,"local RMS of differences",local)
print("peak",np.max(abs(mix)), "frames",len(opening),"words",len(captions))
