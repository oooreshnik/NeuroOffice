"""Make a separate editable copy of the bundled 30s pilot, using exclusive writes."""
from pathlib import Path
import argparse, json, os, re
os.chdir(Path(__file__).resolve().parent)
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('id', help='Example: office-02')
parser.add_argument('title')
args=parser.parse_args()
slug=args.id
if not re.fullmatch('[a-z][a-z0-9-]{0,31}',slug) or slug in ('orbit','office','crown','robot','solar','pulse','office-cast'):
    parser.error('Choose a new lowercase identifier (1-32 letters/digits/hyphens, first character a letter).')
if not 1<=len(args.title.strip())<=80:parser.error('Title must be 1-80 characters.')
def read(n):return Path(n).read_text(encoding='utf-8')
p=json.loads(read('out/office.json'))
p.update(id=slug,scene=slug,title=args.title,backdrop=slug+'.png',music=slug+'.wav')
scene=read('src/scenes/office.cjs').replace('media/mouth.json','media/'+slug+'-mouth.json').replace('./office-cast.cjs','./'+slug+'-cast.cjs')
mix=read('office_mix.py').replace("'no'+key",repr(slug+'-')+"+key").replace('office-voices.wav',slug+'-voices.wav').replace('media/mouth.json','media/'+slug+'-mouth.json').replace('media/office.wav','media/'+slug+'.wav').replace('Нейроофис 01',slug)
assert slug+'-mouth.json' in scene and slug+'-mouth.json' in mix and repr(slug+'-')+'+key' in mix
files={
    'src/scenes/'+slug+'.cjs':scene.encode(),
    'src/scenes/'+slug+'-cast.cjs':Path('src/scenes/office-cast.cjs').read_bytes(),
    slug+'_mix.py':mix.encode(),
    'media/'+slug+'-mouth.json':Path('media/mouth.json').read_bytes(),
    'media/'+slug+'.png':Path('media/office.png').read_bytes(),
    'media/'+slug+'.wav':Path('media/office.wav').read_bytes(),
    'out/'+slug+'.ru.srt':Path('out/office.ru.srt').read_bytes(),
}
for k in ('vera','chatik','pasha','foley'):
    files['media/'+slug+'-'+k+'.wav']=Path('media/no'+k+'.wav').read_bytes()
files['projects/'+slug+'.json']=json.dumps(p,ensure_ascii=False,indent=2).encode()
if any(Path(n).exists() for n in files) or any(Path('out').glob(slug+'.*')):
    parser.error('A target already exists. Use a fresh id.')
for n,b in files.items():
    with Path(n).open('xb') as f:f.write(b)
    print(n)
print('This is a copy of the pilot. Replace the story, recordings, mix, cues, animation and subtitles.')
