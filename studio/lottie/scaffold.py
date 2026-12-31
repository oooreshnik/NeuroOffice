"""Run in studio/ via new_episode.py. No API requests or original media edits."""
import json
from pathlib import Path
import wave

def create(slug,title,seconds):
    base=Path(slug)
    base.mkdir()
    n=seconds*30
    def write(name,data):
        with (base/name).open('x',encoding='utf-8') as f:
            f.write(data if isinstance(data,str) else json.dumps(data,ensure_ascii=False,indent=2))
    brief=dict(id=slug,title=title,scene=slug,engine='lottie',music=slug+'.wav',master=slug+'.mp4',
        samples=[0,n//4,n//2,n*3//4,n-1],shots=[])
    for start in range(0,seconds,30):
        brief['shots'].append(dict(name='План '+str(1+start//30),seconds=min(30,seconds-start),
            focus=[270,480,960],push=1,accents=[]))
    write('brief.json',brief)
    write('keys.json',[{} for _ in range(n)])
    write('film.py',Path('vibro/film.py').read_text(encoding='utf-8'))
    write('scene.mjs',Path('lottie/starter.mjs').read_text(encoding='utf-8'))
    stub=Path('src/scenes/vibro.cjs').read_text(encoding='utf-8').replace('vibro',slug)
    with Path('src/scenes',slug+'.cjs').open('x',encoding='utf-8') as f:f.write(stub)
    with Path('media',slug+'.wav').open('xb') as f:
        with wave.open(f,'wb') as audio:
            audio.setparams((2,2,48000,0,'NONE',''))
            audio.writeframes(bytes(seconds*48000*4))
    print('Lottie Studio | Replace scratch WAV and author the scene before release.')
    print('python engine.py',slug,'compile sheet studio')
