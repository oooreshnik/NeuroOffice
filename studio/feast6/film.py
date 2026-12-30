"""Rebuild from the approved stems. Run from this directory. No API calls."""
from pathlib import Path
import subprocess as sp, imageio_ffmpeg as ff, sys, os,json
from concurrent.futures import ThreadPoolExecutor
root=Path(__file__).parent.resolve()
os.chdir(root)
sys.path.insert(0,str(root.parent))
from build import clock,validate
from direct import direct
project=direct(json.loads((root/'brief.json').read_text(encoding="utf-8")))
Path('projects',project['id']+'.json').write_text(json.dumps(project,ensure_ascii=False,indent=2),encoding='utf-8')
frames,marks=clock(validate(project))
os.chdir(root)
exe=ff.get_ffmpeg_exe()
brief=json.loads(Path('brief.json').read_text(encoding='utf-8'))
out=brief['master']
n=len(frames)
def command(args,stdin=None):sp.run([exe,'-loglevel','error','-y',*args],stdin=stdin,check=True)
def segment(i):
    proxy=i<0
    width=360 if proxy else 1080
    a,b=(0,n) if proxy else (i,min(i+90,n))
    with sp.Popen(['node','draw.cjs',str(a),str(b)],stdout=sp.PIPE,env=dict(os.environ,WIDTH=str(width))) as node:
        command(['-f','rawvideo','-pix_fmt','rgba','-s',f'{width}x{width*16//9}','-r','30','-i','-',*(['-i','../media/'+project['music']] if proxy else []),'-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:v','libx264','-preset','veryfast','-threads','3','-crf','18' if proxy else '15','preview.mp4' if proxy else f'part{i}.mp4'],node.stdout)
        if node.wait():raise RuntimeError('frame generation failed')
    print(a,b,flush=True)
Path('shots.json').write_text(json.dumps(frames))
Path('marks.json').write_text(json.dumps(marks))
if 'sheet' in sys.argv:sp.run(['node','draw.cjs','sheet'],check=True)
if 'proxy' in sys.argv:segment(-1)
indices=list(range(0,n,90))
if 'movie' in sys.argv or 'parts' in sys.argv:
    selected=[i for i in indices if 'movie' in sys.argv or str(i) in sys.argv]
    with ThreadPoolExecutor(3) as pool:list(pool.map(segment,selected))
if 'mux' in sys.argv or 'movie' in sys.argv:
    Path('parts.txt').write_text(''.join(f"file 'part{i}.mp4'\nduration {min(90,n-i)/30:.7f}\n" for i in indices))
    command(['-f','concat','-safe','0','-i','parts.txt','-i','../media/'+project['music'],'-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart',out])
    assert ff.count_frames_and_secs(out)[0]==n
