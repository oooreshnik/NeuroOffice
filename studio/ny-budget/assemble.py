"""Conform the two sides of the match cut and office insert. No synthesis calls."""
import hashlib,json,subprocess as sp,sys
from pathlib import Path
import imageio_ffmpeg as ff
base=Path(__file__).resolve().parent
repo=base.parents[1]
work=base.parent/'work'
target=repo/'tasks/004-new-year-budget/result'
overlay=work/'ny-budget/overlay'
mode=sys.argv[1]
if mode not in ('blocking','preview','review','movie'):raise ValueError('blocking | preview | review | movie')
full=mode in ('review','movie')
width=1080 if full else 360
mix=base/'audio'/('effects.wav' if mode in ('blocking','review') else 'mix.wav')
out=target/('final.mp4' if mode=='movie' else 'review.mp4') if full else work/(mode+'.mp4')
def sha(file):return hashlib.sha256(file.read_bytes()).hexdigest()
def read(file):return json.loads(file.read_text('utf8'))
def stamp(f):
    m=round(f*1000/60)
    return '00:00:%02d,%03d'%(m//1000,m%1000)
cues=read(base/'cues.json')
timeline=read(base/'timeline.json')
srt=''.join(f'{i+1}\n{stamp(a)} --> {stamp(b)}\n{line}\n\n' for i,(a,b,_,line) in enumerate(cues))
(target/'budget.ru.srt' if full else work/'budget.ru.srt').write_text(srt.rstrip()+'\n','utf8')
cmd=[ff.get_ffmpeg_exe(),'-hide_banner','-loglevel','error','-y','-filter_complex_threads','3']
filters=[];frame=0;names='';receipts={}
for index,clip in enumerate(timeline['edit']):
    slug=clip['scene']
    source=work/slug/(slug+'.mp4' if full else 'preview.mp4')
    receipt=read(source.with_suffix('.mp4.receipt.json'))
    rev=read(work/slug/'revisions.json')['studio']
    if receipt['revision']!=rev['id'] or rev['sha256']!=receipt['source_sha256'] or receipt['output_sha256']!=sha(source):
        raise ValueError(f'Stale render: {slug}')
    master=repo/receipt['source']
    assert sha(master)==rev['sha256']
    if full:
        assert receipt['action']=='movie' and receipt['width']==1080
        # Export the actual verified revision. No manual root JSON is used for rendering.
        dst=base.parent/slug/(slug+'.json')
        if dst.exists() and sha(dst)!=rev['sha256']:
            raise ValueError(f'Preserve the previous {dst.name} separately before promoting this revision')
        if not dst.exists():dst.write_bytes(master.read_bytes())
        ed=read(master.parent/'editor.json')
        assert ed['roundTrip']
        receipts[slug]=dict(studio_id=ed['id'],studio_version=ed['revision'],revision=rev['id'],sha256=rev['sha256'],roundTrip=ed['roundTrip'],
            layers=ed.get('check',{}).get('animation',{}).get('layerCount',len(read(master)['layers'])),sourceFrames=read(master)['op'])
    assert frame==clip['start']
    frame+=clip['out']-clip['in']
    cmd+=['-i',str(source)]
    filters.append('[%s:v]trim=start_frame=%s:end_frame=%s,setpts=PTS-STARTPTS[v%s]'%(index,clip['in'],clip['out'],index))
    names+=f'[v{index}]'
assert frame==1020
cmd+=['-i',str(mix),'-f','image2pipe','-framerate','60','-vcodec','png','-i','-']
filters+=[names+'concat=n=5:v=1:a=0,setsar=1,noise=alls=3:allf=u:all_seed=417[art]',
          f'[6:v]scale={width}:{width*2//9}:flags=lanczos:out_color_matrix=bt709,format=yuva420p[sub]',
          f'[art][sub]overlay=x=\'if(between(n,325,432),{94*width//1080},0)\':y=\'if(between(n,325,432),{994*width//1080},{1374*width//1080})\':format=yuv420:shortest=1[out]']
cmd+=['-filter_complex',';'.join(filters),'-map','[out]','-map','5:a','-c:v','libx264','-preset','fast' if full else 'veryfast','-threads','4','-crf','15' if full else '17','-profile:v','high','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','256k','-movflags','+faststart',str(out)]
files=read(overlay/'index.json')
assert len(files)==frame
cache={k:(overlay/k).read_bytes() for k in set(files)}
with sp.Popen(cmd,stdin=sp.PIPE) as proc:
    for k in files:proc.stdin.write(cache[k])
    proc.stdin.close()
    if proc.wait():raise RuntimeError('Conform failed')
assert ff.count_frames_and_secs(str(out))[0]==frame
if full:
    (target/'provenance.json').write_text(json.dumps(dict(scenes=receipts,output=out.name,master=sha(out),mix=sha(mix),edit=sha(base/'timeline.json'),captions=sha(base/'cues.json'),sharedArt=sha(base/'winter.mjs')),indent=2)+'\n','utf8')
print(out,frame,sha(out))
