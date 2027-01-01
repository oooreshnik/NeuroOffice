"""Accelerated export through parallel frame ranges of the original Lottie Studio SVG engine."""
import json,sys,tempfile,subprocess as sp, imageio_ffmpeg as ff, hashlib, concurrent.futures as cf
from pathlib import Path
src=Path('Promise.json')
doc=json.loads(src.read_text('utf8'))
assert (doc['op'],doc['fr'])==(1104,60)
name='final.mp4'
if Path(name).exists():raise FileExistsError(name)
exe=ff.get_ffmpeg_exe()
def build(part):
    a=part*368
    target=tmp/f'{part}.mp4'
    cmd=[exe,'-loglevel','error','-n','-f','image2pipe','-framerate','60','-c:v','png','-i','-','-c:v','libx264','-preset','veryfast','-threads','2','-crf','16','-pix_fmt','yuv420p',target]
    with sp.Popen(['node','../../../tools/lottie-studio/engine/player.mjs',src,'1080',*map(str,range(a,a+368))],stdout=sp.PIPE) as node:
        try:sp.run(cmd,stdin=node.stdout,check=True)
        finally:node.stdout.close()
        if node.wait():raise RuntimeError('SVG failed')
    assert ff.count_frames_and_secs(str(target))[0]==368
    print('OK',part,flush=True)
with tempfile.TemporaryDirectory() as td:
    tmp=Path(td)
    with cf.ThreadPoolExecutor(3) as pool:list(pool.map(build,range(3)))
    script=tmp/'shots.txt'
    script.write_text(''.join(f"file '{i}.mp4'\nduration 6.133333333\n" for i in range(3)))
    sp.run([exe,'-loglevel','error','-n','-f','concat','-i',script,'-i','audio/mix.wav','-map','0:v:0','-map','1:a:0','-c:v','copy','-video_track_timescale','15360','-ar','48000','-c:a','aac','-b:a','192k','-movflags','+faststart',name],check=True)
print(name,ff.count_frames_and_secs(name),hashlib.sha256(Path(name).read_bytes()).hexdigest())
