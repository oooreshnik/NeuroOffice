"""Render vectors through the series' Lottie Canvas → Skia pipeline."""
from sound import *
from PIL import Image,ImageDraw
from concurrent.futures import ThreadPoolExecutor
def raw(file,w,step,frames=[]):
    return ['node','source/player.mjs',str(file),str(w),str(step),*map(str,frames)]
def frames(file,w,ids):
    buf=sp.check_output(raw(file,w,1,ids))
    length=w*w*16//9*4
    assert len(buf)==length*len(ids)
    return [Image.frombytes('RGBA',(w,w*16//9),buf[i:i+length]).convert('RGB') for i in range(0,len(buf),length)]
def sheet(images,file,col=5,labels=None):
    w,h=images[0].size
    y=h+(19 if labels else 0)
    sheet=Image.new('RGB',(w*col,y*((len(images)+col-1)//col)),'#19152c')
    for i,im in enumerate(images):
        x=i%col*w;top=i//col*y
        sheet.paste(im,(x,top))
        if labels:ImageDraw.Draw(sheet).text((x+4,top+h+3),str(labels[i]),fill='white')
    sheet.save(file,quality=91)
def video(file,out,w,step,sound=None):
    n=read(file)['op']
    command=['ffmpeg','-loglevel','error','-y','-f','rawvideo','-s',f'{w}x{w*16//9}','-pix_fmt','rgba','-framerate','30','-i','-']
    if sound:command+=['-i',str(sound),'-c:a','aac','-b:a','192k']
    command+=['-vf','scale=out_color_matrix=bt709:out_range=tv,format=yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-r','30','-c:v','libx264','-threads','3','-preset','veryfast','-crf','16' if w>720 else '19','-movflags','+faststart',str(out)]
    with sp.Popen(raw(file,w,step),stdout=sp.PIPE) as p:
        sp.run(command,stdin=p.stdout,check=True)
        assert p.wait()==0
def run(p):
    d=P(p['folder']);src=d/'source';t=read(src/'timing.json')
    f=src/'board.json'
    if 'board' in sys.argv or 'rough' in sys.argv:
        shots=read(src/'shots.json')['cuts']
        ids=sorted(set([0]+[int(c['start']+.45*(c['end']-c['start'])) for c in shots]+[b['frame']+5 for b in t['beats'][1:]]+[t['events']['proof']+5,t['frames']-1]))
        sheet(frames(f,171,ids),src/'storyboard.jpg',5,[f'{i:03d}  /  {i/30:.2f}s' for i in ids])
    if 'rough' in sys.argv:video(f,src/'animatic.mp4',270,5,d/'stems/vo.wav')
    if 'final' in sys.argv:
        video(d/'animation.json',d/'final.mp4',1080,1,d/'stems/mix.wav')
    print(p['id'],flush=True)
if __name__=='__main__':
    which=sys.argv[2] if len(sys.argv)>2 else 'KLMNOPQRST'
    with ThreadPoolExecutor(2) as pool:list(pool.map(run,[p for p in profiles if p['id'] in which]))
