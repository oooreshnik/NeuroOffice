from concurrent.futures import ThreadPoolExecutor
import subprocess as sp, imageio_ffmpeg as ff, sys, os
from pathlib import Path
os.environ['WIDTH']='1080'
exe=ff.get_ffmpeg_exe()
def part(pair):
 a,b=pair
 with sp.Popen(['node','full.cjs','pipe',str(a),str(b)],stdout=sp.PIPE) as node:
  sp.run([exe,'-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s','1080x1920','-r','30','-i','-','-c:v','libx264','-preset','veryfast','-threads','3','-crf','15','-pix_fmt','yuv420p',f'part{a}.mp4'],stdin=node.stdout,check=True)
  if node.wait():raise RuntimeError('frame generation failed')
 print(a,b,ff.count_frames_and_secs(f'part{a}.mp4'),flush=True)
ranges=[(0,120),(120,240),(240,360),(360,450),(450,570)]
with ThreadPoolExecutor(3) as pool:list(pool.map(part,[p for p in ranges if str(p[0]) in sys.argv or 'all' in sys.argv]))
if 'mux' in sys.argv:
 Path('parts.txt').write_text(''.join(f"file 'part{a}.mp4'\n" for a,b in ranges))
 sp.run([exe,'-loglevel','error','-y','-f','concat','-safe','0','-i','parts.txt','-i','mix19.wav','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart','Quiet-Exit.mp4'],check=True)
