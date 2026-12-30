"""Offline export of arbitrary Studio vector JSON, without a NeuroOffice checkout."""
import argparse,json,math,subprocess as sp
from pathlib import Path
import imageio_ffmpeg as ff

def export(source,target,sound=None):
    if target.exists():raise FileExistsError(target)
    doc=json.loads(source.read_text(encoding="utf-8"))
    count=round(doc["op"]-doc["ip"])
    if doc["ip"]!=0 or count!=doc["op"]:raise ValueError("Use a zero-based integer frame range")
    if target.suffix.lower() not in ('.mp4','.webm'):raise ValueError('Choose .mp4 or .webm')
    alpha=target.suffix.lower()=='.webm'
    exe=ff.get_ffmpeg_exe()
    cmd=[exe,'-loglevel','error','-n','-f','image2pipe','-framerate',str(doc['fr']),'-c:v','png','-i','-']
    if sound:
        cmd+=['-i',sound,'-map','0:v:0','-map','1:a:0','-af','apad','-ar','48000','-c:a','libopus' if alpha else 'aac','-b:a','192k']
    cmd+=['-t',str(count/doc['fr']),'-vf','pad=ceil(iw/2)*2:ceil(ih/2)*2:0:0:color=black@0','-threads','3']
    if alpha:
        cmd+=['-c:v','libvpx-vp9','-pix_fmt','yuva420p','-b:v','0','-crf','22','-auto-alt-ref','0','-cpu-used','4']
    else:
        cmd+=['-c:v','libx264','-preset','veryfast','-crf','16','-pix_fmt','yuv420p','-movflags','+faststart']
    player=Path(__file__).with_name('player.mjs')
    with sp.Popen(['node',player,source,str(doc['w'])],stdout=sp.PIPE) as node:
        try:sp.run(cmd+[target],stdin=node.stdout,check=True)
        finally:node.stdout.close()
        if node.wait():raise RuntimeError('Lottie failed')
    frames,seconds=ff.count_frames_and_secs(str(target))
    if frames!=count:raise ValueError((frames,count))
    print(target,frames,'frames',seconds,'s')

if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('source',type=Path)
    cli.add_argument('target',type=Path)
    cli.add_argument('--audio',type=Path)
    a=cli.parse_args()
    export(a.source,a.target,a.audio)
