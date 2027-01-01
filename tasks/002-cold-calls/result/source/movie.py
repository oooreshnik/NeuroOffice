"""CLI production, no editing of library or shared Studio storage."""
import sys,subprocess as sp,os,hashlib,json,uuid
from pathlib import Path
src=Path(__file__).resolve().parent
result=src.parent;repo=result.parents[2]
os.chdir(result)
tmp=Path(sys.argv[1]).resolve();tmp.mkdir(exist_ok=True,parents=True)
def digest(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def run(*a,**kw):sp.run(a,check=True,**kw)
if '--cached' not in sys.argv:run(sys.executable,src/'score.py')
run(sys.executable,src/'revision.py',tmp)
version=uuid.uuid4().hex
target=tmp/(version+'.mp4')
rec=json.loads(Path('qa/roundtrip.json').read_text('utf8'))
assert rec['studio']['sha256']==digest(rec['file'])
with sp.Popen(['node',src/'render.mjs',tmp,'1080'],stdout=sp.PIPE) as runner:
 run('ffmpeg','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0','-i','audio/mix.wav','-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-crf','15','-threads','6','-af','volume=1dB','-c:a','aac','-b:a','224k','-movflags','+faststart',str(target),stdin=runner.stdout)
 if runner.wait():raise RuntimeError('frame transfer failed')
info=json.loads(sp.check_output(['ffprobe','-v','error','-show_streams','-of','json',target]))
v,a=info['streams']
assert (v['width'],v['height'],v['nb_frames'],v['r_frame_rate'])==(1080,1920,'720','30/1')
assert a['codec_name']=='aac' and abs(float(a['duration'])-24)<.001
out=Path('final.mp4')
if out.exists():out.replace(tmp/('prior-'+uuid.uuid4().hex+'.mp4'))
target.replace(out)
files=[out,Path(rec['file']),*Path('audio').glob('*.wav'),*src.glob('*.*'),Path('cold-calls.ru.srt')]
receipt={'frames':720,'fps':30,'seconds':24,'runtime':'@hyperframes/core 0.10.84','studio_revision':rec['studio']['id'],'sha256':{f.resolve().relative_to(result).as_posix():digest(f) for f in files}}
Path('qa/render.json').write_text(json.dumps(receipt,indent=2))
plan=json.loads((src/'plan.json').read_text('utf8'))
checks={'time_unit':'seconds','timestamps':[i/30 for i in [0,27,64,100,145,167,210,249,293,319,350,380,420,460,497,525,560,584,602,620,633,665,690,717]],'scenes':[{'id':'s'+str(i),'start':f/30,'end':b/30} for i,(f,b,*_) in enumerate(plan['beats'])]}
Path('qa/plan.json').write_text(json.dumps(checks,indent=2))
report=Path('qa/visual')
if report.exists():report.rename(tmp/('prior-qa-'+uuid.uuid4().hex))
run(sys.executable,repo/'tools/lottie-studio/engine/visual_qa.py',out,'--out',report,'--plan','qa/plan.json','--max-tiles','36','--ffmpeg','ffmpeg')
