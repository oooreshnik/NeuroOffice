import sys,os,subprocess as sp
from pathlib import Path
src=Path(__file__).resolve().parent
os.chdir(src.parent)
tmp=Path(sys.argv[1]).resolve()
name=sys.argv[2];w=int(sys.argv[3]);cols=int(sys.argv[4])
frames=sys.argv[5:];rows=(len(frames)+cols-1)//cols
with sp.Popen(['node',src/'render.mjs',tmp,str(w),*frames],stdout=sp.PIPE) as runner:
 target=tmp/(name+'.jpg')
 sp.run(['ffmpeg','-v','error','-y','-f','image2pipe','-c:v','mjpeg','-i','pipe:0','-vf',f'tile={cols}x{rows}:padding=3:color=#13121e','-frames:v','1','-q:v','2',target],stdin=runner.stdout,check=True)
 if runner.wait():raise RuntimeError('frame transfer failed')
