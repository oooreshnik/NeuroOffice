"""Lay out actual SVG renderer captures from review.mjs full for the QA report."""
from pathlib import Path
import json
import sys
from PIL import Image, ImageDraw

frames = Path(sys.argv[1])
output = Path(sys.argv[2])
output.mkdir(parents=True, exist_ok=True)
actions = json.loads((frames / 'frames.json').read_text('utf8'))
assert len(actions) == 33 and all(a['frames'] == 180 for a in actions)
assert all(a['loopDelta'] == 0 and min(a['clearance']) > 0 for a in actions)
hashes = json.loads((Path(__file__).parent / 'sha256.json').read_text('utf8'))

def tile(sheet, name, i, cols, size, box=None):
    with Image.open(frames / (name + '.png')) as png:
        cell = png.crop(box) if box else png
        cell.thumbnail((size, size), Image.Resampling.LANCZOS)
        x, y = i % cols * (size + 2), i // cols * (size + 22)
        sheet.paste(cell, (x, y))
        ImageDraw.Draw(sheet).text((x + 3, y + size + 2), name, fill='#fff8e4')

def grid(cols, rows, size):
    return Image.new('RGB', (cols * (size + 2), rows * (size + 22)), '#211632')

summary = []
final = [a for a in actions if a['id'] not in ('vera', 'chatik')]
for page in range(3):
    sheet = grid(3, 3, 310)
    for i, a in enumerate(final[page*9:page*9+9]):
        name = a['id'] + '-' + a['action']
        tile(sheet, name + '-' + str(a['keys'][2]), i, 3, 310)
    sheet.save(output / ('poses-' + str(page+1) + '.jpg'), quality=94, subsampling=0)

kira = grid(6, 6, 144)
for i, frame in enumerate([0,10,15,20,*range(23,36),42,59,80,89,92,*range(94,116,2),120,145,179]):
    tile(kira, 'kira-gesture-' + str(frame), i, 6, 144, (0,152,210,362))
kira.save(output / 'kira.jpg', quality=95, subsampling=0)
for a in actions:
    key = 'office-' + a['id'] + '-' + a['action']
    assert a['hash'] == hashes[key]
    summary.append({k:a[k] for k in ('id','action','hash','frames','clearance','peakFrame','loopDelta')})
(output / 'frames.json').write_text(json.dumps(summary, indent=2)+'\n','utf8')
print(sum(a['frames'] for a in actions), 'frames')
