"""Motion Studio: inspect the decoded MP4 over two real wrap points."""
import argparse, json, subprocess as sp, wave
from pathlib import Path
from fractions import Fraction
import numpy as np
from PIL import Image

def decode(file,*args):
    return sp.check_output(['ffmpeg','-v','error','-i',str(file),*args,'pipe:1'])
def pcm(file):
    return np.frombuffer(decode(file,'-vn','-ar','48000','-ac','2','-f','f32le'),'<f4').reshape(-1,2)
def wav(path,y):
    with wave.open(str(path),'wb') as w:
        w.setparams((2,2,48000,0,'NONE',''))
        w.writeframes((np.clip(y,-1,1)*32767).astype('<i2').tobytes())
def db(y):
    return round(float(10*np.log10(1e-14+np.mean(y*y))),2)
def inspect(file,bed=None):
    out=file.parent/(file.stem+'-loop')
    out.mkdir(exist_ok=True)
    stream=json.loads(sp.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_streams','-of','json',str(file)]))['streams'][0]
    fps=Fraction(stream['avg_frame_rate'])
    n=int(stream['nb_frames'])
    samples=round(48000*n/fps)
    w=270
    h=2*round(w*stream['height']/stream['width']/2)
    if n<4:raise ValueError('Need at least four frames')
    edge=min(n//2,round(fps))
    raw=decode(file,'-vf',f"select='lt(n,{edge})+gte(n,{n-edge})',scale={w}:{h}",'-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo')
    frames=np.frombuffer(raw,'u1').reshape(2*edge,h,w,3)
    seq=np.roll(frames,edge,axis=0)
    Image.fromarray(np.hstack(seq[edge-2:edge+2])).save(out/'boundary.png')
    dif=np.abs(np.diff(seq.astype('f4'),axis=0)).mean(axis=(1,2,3))
    stats=dict(frames=n,fps=float(fps),edge_mae_before_at_after=dif[edge-2:edge+1].round(4).tolist())
    k=round(edge*48000/fps)
    def check(label,track):
        y=pcm(track)
        stats[label+'_decoded_minus_target_samples']=len(y)-samples
        if len(y)<samples-1 or (label=='bed' and abs(len(y)-samples)>1):
            raise ValueError(f'{label} duration mismatch {len(y)} vs {samples}')
        y=y[:samples] # Discard AAC packet padding beyond presentation time.
        join=np.concatenate([y[-k:],y[:k]])
        wav(out/(label+'-edge.wav'),np.tile(join,(2,1)))
        stats[label+'_step_peak']=round(float(abs(y[0]-y[-1]).max()),6)
        stats[label+'_rms_db_50ms']=[db(b) for b in (y[-2400:],y[:2400])]
        stats[label+'_rms_db_5ms']=[db(b) for b in (y[-240:],y[:240])]
        return y
    y=check('mix',file)
    if bed:check('bed',bed)
    wav(out/'review.wav',np.concatenate([y[-k:],y,y[:k]]))
    # Tail + entire unmodified cycle + head. No synthetic middle join.
    filt=f"[0:v]scale={w}:{h},split=3[a][b][c];[a]trim=start_frame={n-edge},setpts=PTS-STARTPTS[x];[b]setpts=PTS-STARTPTS[m];[c]trim=end_frame={edge},setpts=PTS-STARTPTS[z];[x][m][z]concat=n=3:v=1:a=0[v]"
    sp.run(['ffmpeg','-y','-v','error','-i',str(file),'-i',str(out/'review.wav'),'-filter_complex',filt,'-map','[v]','-map','1:a','-r',str(fps),'-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac','-b:a','256k',str(out/'review.mp4')],check=True)
    stats['review_seams_s']=[float(edge/fps),float((n+edge)/fps)]
    (out/'stats.json').write_text(json.dumps(stats,indent=2))
    print(json.dumps(stats))
if __name__=='__main__':
    args=argparse.ArgumentParser(description=__doc__)
    args.add_argument('mp4',type=Path)
    args.add_argument('--bed',type=Path,help='Exact duration music stem, after edits')
    a=args.parse_args()
    inspect(a.mp4,a.bed)
