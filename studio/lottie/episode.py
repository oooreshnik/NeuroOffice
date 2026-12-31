"""Motion Studio direct/clock -> Studio JSON -> vendored SVG player -> FFmpeg."""
from pathlib import Path
import re,os,json,sys,subprocess as sp,time
import imageio_ffmpeg as ff
root=Path.cwd()
slug=root.name
if not re.fullmatch('[a-z][a-z0-9-]{0,40}',slug):raise ValueError('Invalid scene id')
os.chdir(root)
sys.path.insert(0,str(root.parent))
from build import clock,validate
from direct import direct
os.chdir(root)
work=root.parent/'work'/slug
work.mkdir(exist_ok=True,parents=True)
player=root.parent/'lottie'/'player.mjs'
brief=json.loads(Path('brief.json').read_text(encoding='utf-8'))
if brief['id']!=slug or brief['scene']!=slug or brief['music']!=slug+'.wav':
    raise ValueError('Brief must match the episode directory')
master=brief['master']
if Path(master).name!=master or not master.endswith('.mp4'):raise ValueError('Invalid master name')
asset=Path(master).stem
duration=sum(round(30*shot['seconds']) for shot in brief['shots'])
exported=root/(asset+'.json')
exe=ff.get_ffmpeg_exe()
def save(f,data):Path(f).write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf-8')
def encode(name,width,samples=None):
    a=json.loads(source.read_text(encoding='utf-8'))
    if not samples:
        import wave
        with wave.open(str(root.parent/'media'/brief['music']),'rb') as wav:
            if wav.getparams()[:4]!=(2,2,48000,1600*duration) or a['op']!=duration*2 or a['fr']!=60:
                raise ValueError('Audio and animation must match the brief')
            if width==1080 and not any(wav.readframes(wav.getnframes())):
                raise ValueError('Replace the silent scratch track with the production mix')
    argv=['node',player,source,str(width)]
    cmd=[exe,'-loglevel','error','-y','-f','image2pipe','-framerate',str(a['fr']),'-c:v','png','-i','-']
    if samples:
        argv+=list(map(str,samples))
        cmd+=['-vf',f'scale=216:384,tile=5x{(len(samples)+4)//5}','-frames:v','1','-q:v','2']
    else:
        cmd+=['-i',root.parent/'media'/brief['music'],'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-threads','4','-crf','15' if width==1080 else '18','-c:a','aac','-b:a','256k','-movflags','+faststart']
    with sp.Popen(argv,stdout=sp.PIPE,cwd=work) as node:
        sp.run(cmd+[name],stdin=node.stdout,check=True)
        if node.wait():raise RuntimeError('Lottie failed')
    if not samples:assert ff.count_frames_and_secs(str(name))[0]==a['op']
for action in sys.argv[1:]:
    start=time.perf_counter()
    source=work/'draft.json'
    if action=='compile':
        project=direct(brief)
        frames,marks=clock(validate(project))
        save(root.parent/'projects'/(slug+'.json'),project)
        save(work/'shots.json',frames)
        save(work/'marks.json',marks)
        sp.run(['node',root.parent/'lottie'/'compile.mjs',slug],check=True)
        sp.run(['node','../../tools/lottie-studio/cli.mjs','inspect',source],check=True)
    elif action=='sheet':encode(work/'poses.jpg',324,[i*2 for i in brief['samples']])
    elif action=='proxy':encode(work/'preview.mp4',360)
    elif action=='studio':
        # A fresh project for every revision. Never overwrite the checked-in master or an artist's edit.
        out=exported if not exported.exists() else work/f'{asset}-{time.time_ns()}.json'
        sp.run(['node',player,source,'studio',out],cwd=work,check=True)
        print('Studio export:',out,flush=True)
        source=out
    elif action.startswith('edit='):
        source=Path(action[5:]).resolve(strict=True)
        data=json.loads(source.read_text(encoding='utf-8-sig'))
        if (data['w'],data['h'],data['fr'],data['ip'],data['op'])!=(1080,1920,60,0,2*duration):
            raise ValueError('This mix requires 1080x1920, 60 fps and matching duration')
        out=work/f'edit-{time.time_ns()}.mp4'
        encode(out,1080)
        print(out)
    elif action in ('movie','preview'):
        source=exported
        encode(work/(brief['master'] if action=='movie' else 'preview.mp4'),1080 if action=='movie' else 360)
    else:raise ValueError(action)
    if action=='studio':exported=source
    seconds=round(time.perf_counter()-start,3)
    print(action,seconds,flush=True)
    with (work/'times.txt').open('a') as log:print(action,seconds,file=log)
