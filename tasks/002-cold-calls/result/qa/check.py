"""Run from the result directory after movie.py. Writes a seam sheet and audio previews outside the checkout."""
from pathlib import Path
import hashlib,json,re,subprocess as sp,sys
import numpy as np
from PIL import Image

root=Path(__file__).resolve().parents[1]
out=Path(sys.argv[1]).resolve()
out.mkdir(parents=True,exist_ok=True)
def ff(src,*args):
    return sp.check_output(['ffmpeg','-v','error','-i',root/src,*args,'pipe:1'])
def report(name):
    return json.loads((root/'qa'/name).read_text('utf8'))
rec=report('render.json')
for name,h in rec['sha256'].items():
    assert hashlib.sha256((root/name).read_bytes()).hexdigest()==h,name
assert report('roundtrip.json')['studio']['id']==rec['studio_revision']
v=report('visual/report.json')
assert not v['errors'] and v['source_sha256']==rec['sha256']['final.mp4']
assert v['video']['decoded_frames']==720 and v['video']['decoded_resolution']==[1080,1920]
def tc(i):return '00:00:%02d,%03d'%(i//30,round(i%30*1000/30))
subs=(root/'cold-calls.ru.srt').read_text('utf8').strip().split('\n\n')
cues=json.loads((root/'source/cues.json').read_text('utf8'))
assert len(subs)==len(cues)==10
prev=0
for n,(start,end,words,col) in enumerate(cues,1):
    assert prev<=start<end<=720
    assert subs[n-1].splitlines()==[str(n),tc(start)+' --> '+tc(end),*words.split('|')]
    prev=end
for p in re.findall(r'(?:href|poster|src)="([^"]+)"',(root/'index.html').read_text('utf8')):
    assert (root/p).is_file(),p
raw=ff('final.mp4','-vf',"select='lt(n,30)+gte(n,690)',scale=270:480",'-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo')
seq=np.roll(np.frombuffer(raw,'u1').reshape(60,480,270,3),30,axis=0)
Image.fromarray(np.hstack(seq[28:32])).save(out/'edge.png')
diff=np.abs(np.diff(seq.astype(float),axis=0)).mean(axis=(1,2,3))
assert np.allclose(diff[28:31],report('loop.json')['edge_mae_before_at_after'],atol=.05),'Recheck loop after changing master'
for label,p in [('mix','final.mp4'),('bed','audio/bed.wav')]:
    y=np.frombuffer(ff(p,'-vn','-ar','48000','-ac','2','-f','f32le'),'<f4').reshape(-1,2)
    assert len(y)==1152000
    two=np.concatenate([y[-48000:],y[:48000]]*2)
    sp.run(['ffmpeg','-v','error','-y','-f','f32le','-ar','48000','-ac','2','-i','pipe:0',out/(label+'.wav')],input=two.tobytes(),check=True)
print('Verified',len(rec['sha256']),'digests, QA source, 10 subtitles, links, boundary frames and audio lengths.')
print('Review candidates:',v['review_candidate_count'])
