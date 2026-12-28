"""Run from studio/ with the interpreter that will run build.py."""
import os, sys, json, shutil, subprocess as sp, wave
from pathlib import Path
os.chdir(Path(__file__).resolve().parent)
for tool in ['node','ffmpeg','ffprobe']:
    if not shutil.which(tool):
        sys.exit('Missing tool on PATH: '+tool)
    print(sp.check_output([tool,'-v' if tool=='node' else '-version'],text=True).splitlines()[0])
assert 'libx264' in sp.check_output(['ffmpeg','-hide_banner','-encoders'],text=True)
sp.run(['node','-e',"""if(+process.versions.node.split('.')[0]<24)throw Error('Use Node 24+')
require('@napi-rs/canvas').createCanvas(8,8)
require('three')
require('./src/stage.cjs')
require('./src/scenes/office.cjs')"""],check=True)
from PIL import Image
import build
for file in sorted(Path('projects').glob('*.json')):
    p=build.validate(json.loads(file.read_text(encoding='utf-8')))
    print(p['id'],len(build.clock(p)[0]),'frames')
    with wave.open('media/'+p['music']) as w:
        assert w.getparams()[:3]==(2,2,48000)
        assert w.getnframes()>=round(p['offset']*48000)+p.get('sourceFrames',450)*1600
assert all(len(a)==900 for a in json.loads(Path('media/mouth.json').read_text()).values())
print('OK')
