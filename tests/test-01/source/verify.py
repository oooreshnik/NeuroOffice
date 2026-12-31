from render import *
import re
def decoded(file,*args):
    return sp.check_output(['ffmpeg','-v','error','-xerror','-threads','2','-i',str(file),*args,'-'])
def level(buf):return round(float(db(rms(buf))),2)
def proof(p):
    d=P(p['folder'])
    src=d/'source'
    audit='--audit' in sys.argv
    out=P('.cache/audit' if audit else 'qa')/p['id'];out.mkdir(exist_ok=True,parents=True)
    t=read(src/'timing.json')
    file=d/'final.mp4'
    n=t['frames']
    probe=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(file)]))
    v,a=probe['streams']
    assert (v['codec_name'],v['width'],v['height'],v['avg_frame_rate'],int(v['nb_frames']),a['codec_name'],a['channels'])==('h264',1080,1920,'30/1',n,'aac',2)
    assert abs(float(a['duration'])-n/30)<1/30
    w=144
    pix=decoded(file,'-an','-vf','scale=144:256:flags=area','-pix_fmt','rgb24','-f','rawvideo')
    video=np.frombuffer(pix,np.uint8).reshape(n,256,w,3)
    assert video.std(axis=(1,2,3)).min()>12
    delta=np.abs(video.astype('int16')-np.roll(video,1,axis=0)).mean(axis=(1,2,3))
    def board(ids,name,cols):
        sheet([Image.fromarray(video[i]) for i in ids],out/(name+'.jpg'),cols,ids)
    board(list(range(0,n,9))+[n-1],'whole',10)
    ids=[(n+x)%n for x in [-9,-5,-3,-2,-1,0,1,2,4,8]]
    board(ids,'seam',5)
    mouth=read(src/'mouth.json')
    movie=read(d/'animation.json')
    layers=movie['layers']
    def find(obj,name):
        if isinstance(obj,dict):
            if obj.get('nm')==name:return obj
            for v0 in obj.values():
                found=find(v0,name)
                if found:return found
        elif isinstance(obj,list):
            for v0 in obj:
                found=find(v0,name)
                if found:return found
    assert movie['op']==n and movie['fr']==30 and read(src/'editor.json')['roundTrip']
    speech=[]
    for j,key in enumerate(['vera','chatik']):
        stem=audio(d/'stems'/(key+'.wav'))
        assert len(stem)==n*F and np.allclose(envelope(stem),mouth[key],atol=.004)
        body=next(l for l in layers if l['nm'].startswith(['Вера •','Чатик •'][j]))
        lips=find(body,'mouth')
        tr=lips['it'][-1] if j else lips['it'][1]['it'][-1]
        curve=tr['s']['k']
        y=np.interp(np.arange(n),[k['t'] for k in curve],[k['s'][1] for k in curve])
        assert np.allclose(y,np.array(mouth[key])*[85,94][j]+[26,37][j],atol=.003)
        for i in range(j,7,2):
            l=t['lines'][i]
            lo,hi=l['start'],l['end']
            speaking=np.where(np.array(mouth[key][lo:hi])>.065)[0]
            speech.append(dict(role=key,line=i+1,range=[lo,hi],active=[int(lo+speaking[0]),int(lo+speaking[-1])],peak=int(lo+np.argmax(mouth[key][lo:hi]))))
    speech.sort(key=lambda i:i['line'])
    board([s['peak'] for s in speech],'speech',7)
    snd=np.frombuffer(decoded(file,'-vn','-ar',str(R),'-ac','2','-f','f32le'),'<f4').reshape(-1,2)[:F*n]
    assert len(snd)==F*n and abs(snd).max()<1
    mix=np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(d/'stems/mix.wav'),'-f','f32le','-']),'<f4').reshape(-1,2)
    loud=sp.run(['ffmpeg','-hide_banner','-nostats','-i',str(file),'-vn','-af','ebur128=peak=true','-f','null','-'],capture_output=True).stderr.decode(errors='ignore').split('Summary:')[-1]
    (out/'levels.txt').write_text(loud.split('[out#')[0].replace('\r','').strip()+'\n','utf8')
    peak=float(re.search(r'Peak:\s+([-\d.]+)',loud)[1])
    integrated=float(re.search(r'I:\s+([-\d.]+)',loud)[1])
    assert peak<0
    shots=read(src/'final-shots.json')['cuts']
    edges=[s['start'] for s in shots]
    assert edges==[m['tm'] for m in movie['markers']]
    silent=round(float(np.corrcoef(snd[:,0],mix[:,0])[0,1]),5)
    # Poster from the decoded master, no unrelated stills.
    sp.run(['ffmpeg','-y','-v','error','-i',str(file),'-frames:v','1','-vf','scale=450:800','-q:v','2',str((out if audit else src)/'poster.jpg')],check=True)
    k=75
    chain=np.concatenate((snd[-k*F:],snd[:k*F],snd[-k*F:],snd[:k*F]))
    tmp=P('.cache')/(p['id']+'-loop.wav')
    wav(tmp,chain)
    filt=f'[0:v]split=2[a][b];[a]trim=start_frame={n-k},setpts=PTS-STARTPTS[x];[b]trim=end_frame={k},setpts=PTS-STARTPTS[y];[x][y]concat=n=2:v=1:a=0,scale=360:640,loop=loop=1:size=150:start=0,setpts=N/30/TB[v]'
    sp.run(['ffmpeg','-y','-v','error','-threads','2','-i',str(file),'-i',str(tmp),'-filter_complex',filt,'-map','[v]','-map','1:a','-c:v','libx264','-threads','2','-crf','19','-preset','veryfast','-c:a','aac','-b:a','160k','-movflags','+faststart',str(out/'loop.mp4')],check=True)
    report=dict(id=p['id'],file=file.as_posix(),sha256=hashlib.sha256(file.read_bytes()).hexdigest(),frames=n,seconds=round(n/30,4),image='1080 × 1920 · H.264 · 30 fps',audio='AAC · 44.1 kHz · stereo',lufs=integrated,truePeak=peak,sourceCorrelation=silent,editFrames=edges[1:],seam=dict(rgbMAE=round(delta[0],3),lastSteps=delta[-3:].round(3).tolist(),firstSteps=delta[1:4].round(3).tolist(),audioStep=float(abs(snd[0]-snd[-1]).max()),last50ms=level(snd[-2205:]),first50ms=level(snd[:2205])),lips=speech,mouthCurveVerified=True)
    save(out/'checks.json',report)
    assert silent>.96
    if audit:
        assert report['sha256']==read(P('qa')/p['id']/'checks.json')['sha256']
    else:
        ids=sorted({f for m in edges+[t['events']['turn'],t['events']['proof'],t['events']['reset']] for f in range(m-3,m+5) if 0<=f<n})
        board(ids,'cuts',8)
    print(p['id'],integrated,peak,report['seam']['rgbMAE'],silent,flush=True)
if __name__=='__main__':
    import time
    which=sys.argv[1] if len(sys.argv)>1 else 'KLMNOPQRST'
    for p in profiles:
        if p['id'] not in which:continue
        f=P(p['folder'])/'final.mp4'
        for _ in range(500):
            if f.exists() and sp.run(['ffprobe','-v','quiet',str(f)]).returncode==0:break
            time.sleep(3)
        proof(p)
