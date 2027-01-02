"""Run from a full checkout or set NEURO_ROOT to it. Browser renders only the film surface."""
from pathlib import Path
import sys,subprocess as sp,os,hashlib,json,uuid
src=Path(__file__).resolve().parent
result=src.parent;repo=Path(os.environ.get('NEURO_ROOT',result.parent/'Cold-Calls')).resolve()
os.chdir(result)
tmp=Path(sys.argv[1]).resolve();tmp.mkdir(exist_ok=True,parents=True)
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def run(*a,**kw):sp.run(a,check=True,**kw)
if '--cached' not in sys.argv:run(sys.executable,src/'score.py')
run(sys.executable,src/'revision.py',tmp)
version=uuid.uuid4().hex
draft='--proof' in sys.argv
target=tmp/(version+'.mp4')
rec=json.loads(Path('qa/roundtrip.json').read_text('utf8'))
for name,receipt in rec.items():assert receipt['studio']['sha256']==digest(receipt['file'])
idx=[*range(145,222),*range(410,465),*range(535,592),*range(628,660),*range(22)] if draft else []
with sp.Popen(['node',src/'render.mjs',tmp,'360' if draft else '1080',*map(str,idx)],stdout=sp.PIPE) as runner:
 aud=['-an'] if draft else ['-i','audio/mix.wav','-af','volume=1dB','-c:a','aac','-b:a','256k']
 run('ffmpeg','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0',*aud,'-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-crf','15','-threads','6','-movflags','+faststart',str(target),stdin=runner.stdout)
 if runner.wait():raise RuntimeError('frame transfer failed')
if draft:
 target.replace(tmp/'moving-proof.mp4')
 sys.exit(0)
info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',target]))
v,a=info['streams']
assert (v['width'],v['height'],v['nb_frames'],v['r_frame_rate'])==(1080,1920,'660','30/1')
assert a['codec_name']=='aac' and abs(float(a['duration'])-22)<.001
out=Path('final.mp4')
if out.exists():out.replace(tmp/('prior-'+uuid.uuid4().hex+'.mp4'))
target.replace(out)
files=[out,*[Path(r['file']) for r in rec.values()],*Path('audio').glob('*.wav'),*src.glob('*.*'),Path('words.ru.srt')]
receipt={'frames':660,'fps':30,'seconds':22,'runtime':'@hyperframes/core 0.10.84','studio_revisions':{n:r['studio']['id'] for n,r in rec.items()},'sha256':{f.resolve().relative_to(result).as_posix():digest(f) for f in files}}
Path('qa/render.json').write_text(json.dumps(receipt,indent=2))
plan=json.loads((src/'plan.json').read_text('utf8'))
checks={'time_unit':'seconds','timestamps':[i/30 for i in [0,12,34,41,53,79,113,154,166,183,204,217,243,284,318,347,396,425,453,480,500,531,549,564,577,587,623,643,655,659]],'scenes':[{'id':'s'+str(i),'start':f/30,'end':b/30} for i,(f,b,*_) in enumerate(plan['beats'])]}
Path('qa/plan.json').write_text(json.dumps(checks,indent=2))
report=Path('qa/visual')
if report.exists():report.rename(tmp/('prior-qa-'+uuid.uuid4().hex))
run(sys.executable,repo/'tools/lottie-studio/engine/visual_qa.py',out,'--out',report,'--plan','qa/plan.json','--max-tiles','36','--ffmpeg','ffmpeg')
