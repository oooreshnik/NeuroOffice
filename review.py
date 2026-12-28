"""Local, read-only video review. Requires the two source checkouts in upstream/."""
import base64, datetime, html, io, json, os, subprocess, sys
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parent
video = Path(sys.argv[1]).resolve(strict=True)
shots, dest = (sys.argv[2:]+['',''])[:2]
out = Path(dest) if dest else root/'reviews'/(video.stem+'-'+datetime.datetime.now().strftime('%Y%m%d-%H%M%S'))
out.mkdir(parents=True, exist_ok=False)
studio = root/'upstream/cinetic/skills/cinetic-studio/scripts'
shorts = root/'upstream/claude-animated-shorts/templates/scripts'
env = dict(os.environ, PYTHONUTF8='1', PYTHONDONTWRITEBYTECODE='1')
def run(script, *args):
    subprocess.run([sys.executable,script,video,*args],env=env,check=True)

run(studio/'tempo.py','--tail','0','--out',out/'pace.json')
report = json.loads((out/'pace.json').read_text(encoding='utf-8'))[0]
stream = json.loads(subprocess.check_output(['ffprobe','-v','error','-select_streams','v:0','-show_entries',
    'stream=width,height,r_frame_rate,avg_frame_rate','-of','json',video]))['streams'][0]
w,h=stream['width'],stream['height']
qa = 'Покадровая проверка Shorts рассчитана на вертикальное видео 9∶16 при 30 кадрах/с. Для этого формата выполнен только анализ Cinetic.'
if w*16==h*9 and stream['avg_frame_rate']==stream['r_frame_rate']=='30/1':
    run(shorts/'short_qa.py',out/'qa',*([shots] if shots else []))
    qa=(out/'qa/report.md').read_text(encoding='utf-8').split('PER SHOT')[0]

sections = [('Самое активное движение',report['strongest'])]
sections += [('Спокойный фрагмент '+str(i+1),s) for i,s in enumerate(report['inspect'])]
def sample(s):
    return [round(s['first']+(s['last']-s['first'])*i/5) for i in range(6)]
indices = sorted({f for _,s in sections for f in sample(s)})
select = '+'.join('eq(n\\,'+str(i)+')' for i in indices)
iw,ih = [max(2,round(x*390/max(w,h))) for x in (w,h)]
raw = subprocess.check_output(['ffmpeg','-v','error','-noautorotate','-i',video,'-an','-vf',
    f'select={select},scale={iw}:{ih}','-fps_mode','passthrough','-pix_fmt','rgb24','-f','rawvideo','-'])
stride = iw*ih*3
if len(raw)!=stride*len(indices):
    raise RuntimeError('Unexpected frame count')
thumbs={}
for i,f in enumerate(indices):
    buf=io.BytesIO()
    Image.frombytes('RGB',(iw,ih),raw[i*stride:(i+1)*stride]).save(buf,'JPEG',quality=90)
    thumbs[f]=base64.b64encode(buf.getvalue()).decode()
page = """<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Разбор монтажа</title><style>
body{background:#12141b;color:#f6f2ec;font:16px/1.5 system-ui;max-width:1120px;margin:4% auto;padding:0 3%}
section{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}img{width:100%;border-radius:5px}
figure{margin:0;color:#a6aec1;font-size:13px}h2{font-size:20px;margin-top:32px}
small{font-size:15px;color:#7fe4cf;font-weight:500}p,pre{color:#bdc6d9}pre{white-space:pre-wrap}
@media(max-width:700px){section{grid-template-columns:repeat(3,1fr)}}
</style><body><small>CUТ / 01　 ·　 CINETIC STUDIO × ANIMATED SHORTS</small>"""
page+=f"<h1>{html.escape(video.name)}　<small>{w} × {h}　·　{report['seconds']:.2f} с　·　{report['frames']} кадров</small></h1>"
page+='<p>Сравниваем кадры с интервалом 0,2 секунды. Процент показывает среднюю долю изменившегося изображения. На него влияют движение камеры, свет и монтаж. Спокойный фрагмент может быть осмысленной паузой.</p>'
for title,s in sections:
    page+=f"""<h2>{title}　<small>{s['start']:.1f}–{s['end']:.1f} с　·　{s['mean_area']:.1%}</small></h2><section>"""
    for f in sample(s):
        page+=f'<figure><img alt="Кадр {f}" src="data:image/jpeg;base64,{thumbs[f]}"><figcaption>№ {f}</figcaption></figure>'
    page+='</section>'
page+='<h2>Техническая проверка</h2><pre>'+html.escape(qa)+'</pre></body></html>'
(out/'index.html').write_text(page,encoding='utf-8')
print(out/'index.html')
