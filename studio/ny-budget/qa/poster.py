from pathlib import Path
import sys,json,subprocess as sp
from PIL import Image
root=Path(__file__).resolve().parents[3]
sys.path.insert(0,str(root/'studio/ny-budget'))
from letters import outline
assert Path.cwd()==root
words={k:outline(t,'seguibl.ttf',size,270,y,maxw) for k,t,size,y,maxw in [
    ('a','НОВОГОДНЕЕ',69,126,470),('b','СОКРАЩЕНИЕ',66,187,479),('brand','НЕЙРООФИС',30,240,234)]}
Path('studio/work/title.json').write_text(json.dumps(words),'utf8')
sp.run(['node','studio/ny-budget/qa/cover.mjs'],check=True)
cover=Path('tasks/004-new-year-budget/result/cover.png')
with cover.open('wb') as out:
    sp.run(['node','studio/lottie/player.mjs','studio/work/cover.json','1080','384'],stdout=out,check=True)
assert Image.open(cover).size==(1080,1920)
