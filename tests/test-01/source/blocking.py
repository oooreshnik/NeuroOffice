from render import *
all_frames=[]
labels=[]
quality={}
for p in profiles:
    d=P(p['folder'])/'source'
    t=read(d/'timing.json')
    ids=[t['lines'][i]['start']+9 for i in range(7)]
    buf=sp.check_output(['ffmpeg','-v','error','-i',str(d/'animatic.mp4'),'-vf','scale=81:144','-pix_fmt','rgb24','-f','rawvideo','-'])
    k=81*144*3
    assert len(buf)==k*t['frames'],(p['id'],len(buf)//k,t['frames'])
    all_frames.extend([Image.frombytes('RGB',(81,144),buf[i*k:(i+1)*k]) for i in ids])
    labels.extend([p['id']+' '+str(i) for i in ids])
    cuts=read(d/'shots.json')['cuts']
    quality[p['id']]=dict(frames=len(buf)//k,views=[c['view'] for c in cuts],seconds=[round((c['end']-c['start'])/30,2)for c in cuts])
P('qa').mkdir(exist_ok=True)
sheet(all_frames,'qa/rough.jpg',7,labels)
save('qa/rough.json',quality)
