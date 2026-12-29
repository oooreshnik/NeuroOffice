import sys,os,subprocess as sp,json,wave,math,re,shutil,time,tempfile
from pathlib import Path
import numpy as np
ROOT=Path(__file__).resolve().parent
os.chdir(ROOT)
sys.path.insert(0,str(ROOT/'upstream/cinetic/skills/cinetic-studio/scripts'))
import stage
os.environ['PYTHONDONTWRITEBYTECODE']='1'
os.environ['PYTHONUTF8']='1'

def media_name(file,ext):
    return isinstance(file,str) and re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_-]*\.'+ext,file) and (ROOT/'media'/file).is_file()
def custom(p):
    return p['scene'] not in ('crown','robot','solar','pulse')
def validate(p):
    if p.get('loop','off') not in ('off','motion','static'):
        raise ValueError('loop must be off, motion or static')
    assert re.fullmatch('[a-z][a-z0-9-]{0,40}',p['id'])
    assert 0<len(p['title'])<=80 and p['fps']==30
    if custom(p):
        assert re.fullmatch('[a-z][a-z0-9-]{0,40}',p['scene']) and (ROOT/'src/scenes'/(p['scene']+'.cjs')).is_file()
    n=p.get('sourceFrames',450)
    assert 15<=n<=3600 and type(n)==int
    assert -60<=p['audio']<=6 and -60<=p['fx']<=6
    assert media_name(p['music'],'wav') and (not p.get('backdrop') or media_name(p['backdrop'],'(png|jpg|webp)'))
    assert all(media_name(c.get('file','fight.wav'),'wav') for c in p.get('events',[]))
    assert 15<=sum(c['length'] for c in p['cuts']), 'Минимальная длина ролика — полсекунды'
    assert 0<len(p['cuts'])<=60 and sum(c['length'] for c in p['cuts'])<=3600
    for c in p['cuts']:
        assert 0<=c['from']<c['to']<=n and 3<=c['length']<=900 and type(c['length'])==int
        assert .85<=c['scale']<=2 and abs(c['dx'])<=150 and abs(c['dy'])<=200 and 0<=c['fade']<=20
        assert len(c['camera'])==8 and all(math.isfinite(x) and abs(x)<2000 for x in c['camera'])
    return p

def clock(p):
    frames=[]; shots=[]; planned=[]
    for i,c in enumerate(p['cuts']):
        a=len(frames); length=c['length']; b=a+length
        shots.append(dict(id=i+1,a=a,b=b))
        speed=(c['to']-c['from'])/length
        for hit in p['hits']+([410] if p['scene']=='crown' else []):
            if c['from']<=hit<c['to']:
                k=int(a+(hit-c['from'])/speed)
                planned.append([k-2,k+7])
        for j in range(length):
            u=j/length
            if p.get('loop')=='static' and i==len(p['cuts'])-1:
                u=j/(length-1)
            cam=[stage.track(u,[(0,x,(y-x)*.35),(1,y,(y-x)*.28)]) for x,y in zip(c['camera'][:4],c['camera'][4:])]
            cam[0]*=c['scale'];cam[1]+=c['dx'];cam[2]+=c['dy']
            fade=c['fade'] if i or p.get('loop','off')=='off' else 0
            frames.append(dict(f=c['from']+j*speed,cam=cam,fade=max(0,1-j/fade) if fade else 0))
    return frames,dict(shots=shots,planned=planned)

def source(name,off=0,n=450):
    with wave.open('media/'+name,'rb') as w:
        assert w.getparams()[:3]==(2,2,48000)
        w.setpos(round(off*48000))
        return np.frombuffer(w.readframes(n*1600),'<i2').reshape(-1,2).astype(float)/32768

def mix(p,d):
    looping=p.get('loop','off')!='off'
    cue=[]
    for item in p.get('events',[]):
        cue.append(stage.Cue('media/'+item.get('file','fight.wav'),item['frame'],item['hit']*1000,item['src'],item['duration'],item['db'],speed=item['speed']))
    n=p.get('sourceFrames',450)
    score=source(p['music'],p['offset'],n)
    assert len(score)==n*1600,'Нужна дорожка на всю длину сцены'
    if not looping and p['scene'] in ('robot','pulse','solar'):
        # Leave a short decay before the edit and align the sonic logo to the closing card.
        end={'robot':13.63,'solar':14.3,'pulse':10.95}[p['scene']]
        pos=np.linspace(0,48000*end-1,len(score))
        score=np.column_stack([np.interp(pos,np.arange(len(score)),col) for col in score.T])
    if looping:
        # Cinetic always fades the head. Take only the inner cycle, with
        # periodic duck envelopes even for accents straddling frame zero.
        ducks=[(f+j*n,.11,.34,4) for j in range(3) for f in p['hits']]
        bed=stage.mix_audio(3*n/30,30,np.tile(score,(3,1)),ducks=ducks,fade=0)[len(score):2*len(score)].copy()
    else:
        bed=stage.mix_audio(n/30,30,score,ducks=[(f,.11,.34,4) for f in p['hits']],fade=.32)
    if p['scene']=='crown':
        bed*=.46
        fight=source('fight.wav')
        t=np.arange(len(fight))/48000
        fight*=np.interp(t,[0,5.8,6,7.8,8,9,10,13,15],[1.2,1.2,.71,.71,1.25,1.25,2.4,2.4,1])[:,None]
        # Map action transients to the same event frames as sword contact.
        src=[0,1.34,2.86,3.54,4.65,8.1,15]
        positions=np.interp(t,[0]+[f/30 for f in p['hits']]+[15],src)
        fight=np.column_stack([np.interp(positions,t,col) for col in fight.T])
        pan=np.interp(t,[0,1.33,2.86,3.53,4.63,6,8.1,10.15,12,15],[-.3,.28,.22,.11,.28,.34,0,.2,0,0])
        fight*=np.sqrt(np.column_stack([1-pan,1+pan]))
        for c in cue:
            y,hit=c.sound(fps=30)
            stage._place(fight,y,c.frame/30-hit)
        bed=bed*10**(p['audio']/20)+fight*10**(p['fx']/20)
    else:
        bed*=10**((p['audio']-1.6)/20)
        for c in cue:
            y,hit=c.sound(fps=30)
            stage._place(bed,y*10**(p['fx']/20),c.frame/30-hit)
    blocks=[]
    for c in p['cuts']:
        y=bed[c['from']*1600:c['to']*1600].copy()
        if len(y)!=c['length']*1600:
            # Piecewise retiming keeps clips and picture aligned, including reordered shots.
            pos=np.arange(c['length']*1600)*len(y)/(c['length']*1600)
            y=np.column_stack([np.interp(pos,np.arange(len(y)),col) for col in y.T])
        if blocks and blocks[-1][1]!=c['from']:
            blocks[-1][0][-480:]*=np.linspace(1,0,480)[:,None];y[:480]*=np.linspace(0,1,480)[:,None]
        blocks.append((y,c['to']))
    bus=np.concatenate([b[0] for b in blocks])
    if not looping:
        bus[:240]*=np.linspace(0,1,240)[:,None];bus[-1440:]*=np.linspace(1,0,1440)[:,None]
    bus=.83*np.tanh(bus*1.52)
    if p["scene"]!="crown":bus*=.88
    with wave.open(str(d/'mix.wav'),'wb') as w:
        w.setparams((2,2,48000,0,'NONE',''))
        w.writeframes((bus*32767).astype('<i2').tobytes())

def build(p,mode,notify=print):
    validate(p)
    frames,meta=clock(p)
    Path('work').mkdir(exist_ok=True)
    Path('out').mkdir(exist_ok=True)
    d=Path(tempfile.mkdtemp(dir='work',prefix=p['id']+'-'))
    if mode=='sheet':
        frames=[frames[i] for i in np.linspace(0,len(frames)-1,36).astype(int)]
    else:mix(p,d)
    spec=d/'spec.json'
    spec.write_text(json.dumps(dict(project=p,frames=frames,mode=mode,dir=d.as_posix())))
    (d/'shots.json').write_text(json.dumps(meta))
    width={'sheet':360,'proxy':360,'full':1440,'hd':1080}[mode]
    with sp.Popen(['node','render.cjs',str(spec)],env=dict(os.environ,WIDTH=str(width)),stdout=sp.PIPE,text=True) as proc:
        for line in proc.stdout:notify(line.strip())
        if proc.wait():raise RuntimeError('Render failed')
    if mode=='sheet':shutil.copyfile(d/'sheet.jpg','out/'+p['id']+'-sheet.jpg');return
    notify('CHECK')
    info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',d/'movie.mp4']))['streams']
    assert int(info[0]['nb_frames'])==len(frames) and info[0]['color_space']=='bt709' and info[1]['codec_name']=='aac'
    assert abs(float(info[1]['duration'])-len(frames)/30)<.04
    if mode=='proxy':
        sp.run([sys.executable,str(ROOT/'upstream/cinetic/skills/cinetic-studio/scripts/tempo.py'),d/'movie.mp4','--tail','0','--out',d/'pace.json'],check=True)
    else:
        sp.run([sys.executable,str(ROOT/'review.py'),d/'movie.mp4',d/'shots.json',d/'qa'],check=True)
        page=d/'qa/index.html'
        page.write_text(page.read_text(encoding='utf-8').replace('movie.mp4',p['id']+'.mp4'),encoding='utf-8')
        shutil.copyfile(page,'out/'+p['id']+'.html')
    name=p['id']+('-preview' if mode=='proxy' else '')
    shutil.copyfile(d/'cover.jpg','out/'+name+'.jpg')
    (d/'project.json').write_text(json.dumps(p,ensure_ascii=False,indent=2),encoding='utf-8')
    shutil.copyfile(d/'project.json','out/'+name+'.json')
    temp=Path('out')/(name+'.part')
    shutil.copyfile(d/'movie.mp4',temp)
    os.replace(temp,'out/'+name+'.mp4')
    notify('DONE '+str(d))

if __name__=='__main__':
    build(json.loads(Path('projects/'+sys.argv[1]+'.json').read_text(encoding='utf-8')),sys.argv[2])

