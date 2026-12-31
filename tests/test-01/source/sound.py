"""Run from tests/test-01. 'ingest' copies completed takes, never calls a provider."""
from pathlib import Path
import numpy as np, wave, json, os, sys, shutil, subprocess as sp, hashlib
P=Path
def read(p):return json.loads(P(p).read_text('utf8'))
def save(p,a):P(p).write_text(json.dumps(a,ensure_ascii=False,indent=2)+'\n','utf8')
profiles=read('source/profiles.json')
texts=[l["text"] for l in read("source/takes-1.json")["lines"][:7]]
R=44100
F=R//30
def wav(p,x):
    x=np.array(x)
    with wave.open(str(p),'wb') as w:
        w.setparams((1 if x.ndim==1 else x.shape[1],2,R,0,'NONE',''))
        w.writeframes((np.clip(x,-1,1)*32766).round().astype('<i2').tobytes())
def audio(p):
    with wave.open(str(p)) as w:
        assert w.getframerate()==R and w.getsampwidth()==2 and w.getnchannels()==1
        return np.frombuffer(w.readframes(w.getnframes()),'<i2').astype(float)/32768
def ingest():
    for m in range(2):
        j=read('source/takes-%s.json'%(m+1))
        root=P(os.environ['TEMBR_JOBS'])/j['id']
        if not root.exists(): continue
        for i,s in enumerate(read(root/'manifest.json')['lines']):
            if s['status']!='done':continue
            label='ABCDEFGHIJX'[m*5+i//7]
            folder=P('source/takes')/label
            folder.mkdir(exist_ok=True,parents=True)
            shutil.copyfile(root/s['file'],folder/f'{i%7+1}.wav')
    for f in sorted(P('source/takes').iterdir()):
        if not (f/'7.wav').exists():continue
        samples=[crop(audio(f/f'{i+1}.wav')) for i in range(7)]
        print(f.name, *[round(len(x)/R,2) for x in samples])
        wav('.cache/'+f.name+'.wav',np.concatenate([np.r_[x, np.zeros(10500)] for x in samples]))
def crop(x):
    rms=np.sqrt(np.mean(x[:len(x)//441*441].reshape(-1,441)**2,axis=1))
    good=np.flatnonzero(rms>max(.001,rms.max()*.016))
    return x[max(0,(good[0]-5)*441):(good[-1]+8)*441]
def stereo(x,pan=0):return x[:,None]*np.sqrt([1-pan,1+pan])
def smooth(x,n):
    t=np.concatenate(([0.],np.cumsum(np.pad(x,(n//2,n-1-n//2)))))
    return (t[n:]-t[:-n])/n
def db(x):return 20*np.log10(x+1e-10)
def rms(x):return np.sqrt(np.mean(x*x))
def envelope(x):
    a=np.sqrt(np.mean(x.reshape(-1,F)**2,axis=1))
    on=np.quantile(a[a>.01],.85)
    return np.where(a<.009,0,np.minimum(1,(a/on)**.64)).round(3).tolist()
def score(p):
    key=p['id']
    d=P(p['folder'])
    src,st=d/'source',d/'stems'
    for f in [src,st]:f.mkdir(parents=True,exist_ok=True)
    choice=read('source/select.json')[key]
    f=0
    lines=[]
    takes=[]
    for i,c in enumerate(choice):
        file=f'source/takes/{c}/{i+1}.wav'
        x=crop(audio(file))
        # Measure loud portions only. Preserve the dynamics within the take.
        chunks=x[:len(x)//441*441].reshape(-1,441)
        levels=np.sqrt(np.mean(chunks**2,axis=1))
        x=x*min(.82/abs(x).max(),.194/np.quantile(levels,.9))
        x[:200]*=np.linspace(0,1,200)
        x[-480:]*=np.linspace(1,0,480)
        f+=p['gaps'][i]
        end=f+int(np.ceil(len(x)/F))
        lines.append(dict(role=['Вера','Чатик'][i%2],voice=['Sarah','Will'][i%2],text=texts[i],start=f,end=end,take=file,sha256=hashlib.sha256(P(file).read_bytes()).hexdigest()))
        takes.append(x)
        f=end
    n=max(461,f+p['gaps'][7])
    T=n*F
    stems=np.zeros((2,T))
    for i,(l,x) in enumerate(zip(lines,takes)):
        t=l['start']*F
        stems[i%2,t:t+len(x)]=x
    a,b,c,h,q,r,s=[l['start'] for l in lines]
    print_at=lines[1]['end']-5
    reveal=c-4
    if key=='R':
        print_at=b+2
        reveal=print_at+24
    if key=='P': reveal=c+8
    title=['Завал','Команда','Улика','Признание','Допрос','Причина','Новый круг']
    beats=[dict(name=t,frame=v) for t,v in zip(title,[0,b,print_at,h,q,r,s])]
    events=dict(motor=print_at,proof=reveal,turn=lines[2]['end']-12,reset=n-20)
    vo=stereo(stems[0],-.09)+stereo(stems[1],.09)
    wav(st/'vera.wav',stems[0]); wav(st/'chatik.wav',stems[1]); wav(st/'vo.wav',vo)
    save(src/'timing.json',dict(**p,frames=n,fps=30,beats=beats,events=events,lines=lines))
    save(src/'mouth.json',dict(vera=envelope(stems[0]),chatik=envelope(stems[1])))
    print(key,n,round(n/30,2),[l['start'] for l in lines],events)
    if 'mix' not in sys.argv:return
    # Original office foley. Circular buffer lets the last sheet travel across frame zero.
    rng=np.random.default_rng(39)
    fx=np.zeros_like(vo)
    def cue(frame,length,fun,level,pan=0):
        k=round(length*R)
        u=np.arange(k)/R
        noise=rng.standard_normal(k)
        y=fun(u,noise)*np.sin(np.pi*u/length)**.7
        fx[(int(frame*F)+np.arange(k))%T]+=stereo(y*level,pan)
    def feed(t):
        cue(t,.42,lambda u,w:np.sin(2*np.pi*(170*u+80*u*u))*(.28+np.sin(2*np.pi*32*u)**4)+smooth(w,19),.072,.2)
        cue(t+1,.085,lambda u,w:np.sin(2*np.pi*615*u)*.6+smooth(w,5),.09,.16)
    def sheet(t,pan):
        cue(t,.29,lambda u,w:smooth(w,10)-smooth(w,36),.128,pan)
    feed(print_at- (6 if key=='F' else 1))
    for j in range(2):sheet(reveal-7+4*j,.25-j*.33)
    cue(reveal,.24,lambda u,w:np.sin(2*np.pi*988*u)*np.exp(-u*16),.078,.12)
    cue(events['turn']-2,.09,lambda u,w:np.sin(2*np.pi*390*u)+.18*w,.03,-.21)
    for t in (n-18,n-6,6,18):feed(t)
    for j in range(7):sheet(n-14+j*6,.42-j*.12)
    sheet(b-7,.1)
    if key=='Q':
        for u in [b-6,reveal-7,events['turn']-3,r-4,s-6]:
            sheet(u-5,-.4);sheet(u-1,.55)
    if key=='N':
        for u in [a+26,events['turn'],q+10]:
            cue(u,.083,lambda x,w:np.sin(2*np.pi*305*x)+smooth(w,3),.06)
    if key=='O':
        # A second, close set of rollers frames the scene from inside the paper slot.
        for u in [a+5,print_at-6,s-8]:feed(u)
        mask=np.interp(np.arange(T)/F,[0,print_at-6,print_at,h,h+6,s-8,s,T/F],[1,1,0,0,1,1,0,0])
        for ch in range(2):
            vo[:,ch]+=mask*.55*(smooth(vo[:,ch],12)-vo[:,ch])
        wav(st/'vo.wav',vo)
    if key=='P':
        cue(print_at,.8,lambda u,w:np.sin(2*np.pi*(280*u-130*u*u)),.031)
        sheet(events['turn']-3,-.4)
    if key=='M':sheet(events['turn']-11,-.16)
    if key=='T':
        sheet(lines[5]['end']+4,.22);sheet(s-8,-.25)
    musicfile='../../studio/quiet-exit/audio/music-22s-0a74b2b2daad.wav'
    music=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',musicfile,'-ac','2','-ar',str(R),'-f','f32le','-']),'<f4').reshape(-1,2).astype(float)
    # Use one complete phrase from the same existing score. Preserve pitch with atempo.
    overlap=round(.3*R)
    speed=len(music)/(T+overlap+2400)
    music=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',musicfile,'-af',f'atempo={speed:.7f}','-ac','2','-ar',str(R),'-f','f32le','-']),'<f4').reshape(-1,2).astype(float)
    if len(music)<T+overlap: music=np.pad(music,((0,T+overlap-len(music)),(0,0)))
    ramp=np.linspace(0,np.pi/2,overlap)[:,None]
    music[:overlap]=music[:overlap]*np.sin(ramp)+music[T:T+overlap]*np.cos(ramp)
    music=np.roll(music[:T],-R,axis=0)
    duck=1-.47*smooth(np.minimum(1,smooth(abs(vo[:,0]),2400)*27),8100)
    music*=.027/rms(music)*duck[:,None]
    if key in ['C','B','E','J']:
        # A breath around the evidence, never drop the bed at the boundary.
        gap={'C':reveal,'B':s,'E':print_at,'J':r}[key]
        music*=np.interp(np.arange(T)/F,[gap-4,gap,gap+10,gap+15],[1,.22,.22,1])[:,None]
    if key in 'KLMNOPQRST':
        lo,hi={'K':(h-10,q-10),'L':(print_at,reveal),'M':(reveal,events['turn']),
               'N':(r,r+23),'O':(a,print_at),'P':(reveal,events['turn']),
               'Q':(h,h+12),'R':(reveal,c),'S':(events['turn'],h+9),'T':(lines[5]['end'],s)}[key]
        music*=np.interp(np.arange(T)/F,[lo-5,lo,hi,hi+5],[1,.06 if key in 'KPT' else .32,.14,1])[:,None]
    mix=music+vo+fx
    if key in 'KLMNOPQRST' and abs(mix).max()>.87:
        gain=.87/abs(mix).max()
        mix*=gain
        vo*=gain;fx*=gain;music*=gain
        wav(st/'vo.wav',vo)
    assert abs(mix).max()<1
    for name,val in [('music',music),('sfx',fx),('mix',mix)]:wav(st/(name+'.wav'),val)
    save(src/'mix.json',dict(tempo=speed,rmsDB={k:round(db(rms(v)),2) for k,v in zip(['vo','music','sfx','mix'],[vo,music,fx,mix])},peakDB=round(db(abs(mix).max()),2)))
if __name__=='__main__':
    P('.cache').mkdir(exist_ok=True)
    if 'ingest' in sys.argv:ingest()
    else:
        which=next((x for x in sys.argv[1:] if x.isupper()),'KLMNOPQRST')
        for p in profiles:
            if p['id'] in which:score(p)
