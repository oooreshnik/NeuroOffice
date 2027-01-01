"""Run from the result directory. Use the repository's Lottie Studio player and a pipe, never a cache of full frames."""
from pathlib import Path
import json,sys,subprocess as sp, imageio_ffmpeg as ff, hashlib, shutil
base=Path('../../../tools/lottie-studio')
player=base/'engine/player.mjs'
source=Path('Promise.json')
doc=json.loads(source.read_text('utf8'))
def studio():
    sp.run(['node',base/'cli.mjs','inspect',source],check=True)
    import tempfile
    with tempfile.TemporaryDirectory() as td:
        copy=Path(td)/'roundtrip.json'
        sp.run(['node',player,source,'studio',copy],check=True)
        assert json.loads(copy.read_text('utf8'))==doc
        print('Reopened export matches source')
def render(proxy=False):
    if proxy:
        name='animatic.mp4'
        width=360
        rate=12
        frames=[str(i) for i in range(0,doc['op'],5)]
    else:
        name='final.mp4'
        width=doc['w']
        rate=doc['fr']
        frames=[]
    if Path(name).exists():raise FileExistsError(name)
    cmd=[ff.get_ffmpeg_exe(),'-loglevel','error','-n','-f','image2pipe','-framerate',str(rate),'-c:v','png','-i','-','-i','audio/mix.wav','-map','0:v:0','-map','1:a:0','-t','18.4','-ar','48000','-c:a','aac','-b:a','192k','-c:v','libx264','-preset','veryfast','-threads','3','-crf','19' if proxy else '16','-pix_fmt','yuv420p','-movflags','+faststart',name]
    with sp.Popen(['node',player,source,str(width),*frames],stdout=sp.PIPE) as node:
        try:sp.run(cmd,stdin=node.stdout,check=True)
        finally:node.stdout.close()
        if node.wait():raise RuntimeError('Lottie failed')
    print(name,ff.count_frames_and_secs(name),hashlib.sha256(Path(name).read_bytes()).hexdigest())
for stage in sys.argv[1:]:
    if stage=='studio':studio()
    elif stage=='animatic':render(True)
    elif stage=='movie':render()
    else:raise SystemExit('Expected studio, animatic or movie')
