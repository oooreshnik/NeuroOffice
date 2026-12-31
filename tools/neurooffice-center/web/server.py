from __future__ import annotations
import argparse,json,mimetypes,re,sys,os,subprocess
from pathlib import Path
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlparse,unquote
BASE=Path(__file__).resolve().parent
CENTER=BASE.parent
DEFAULT=Path(os.environ.get('NEUROOFFICE_ROOT',str(CENTER.parents[1])))
REPO=DEFAULT.resolve()
try:STUDIO_PORT=int(os.environ.get('LOTTIE_STUDIO_PORT','8809'))
except ValueError:STUDIO_PORT=8809
if not 1024<=STUDIO_PORT<=65535:STUDIO_PORT=8809
ALLOWED_EXT={'.png','.jpg','.jpeg','.webp','.svg','.mp4','.wav','.mp3','.ogg','.srt','.md','.json','.html','.css','.js','.mjs','.cjs'}
# Exact directories chosen for read-only visual documentation. Never access dotfiles, env, logs or arbitrary trees.
REPO_ROOTS=('cast','episodes','branding','universe','editorial','studio/NEUROOFFICE.md','studio/out','studio/projects','studio/recipes','studio/media','tools/writers-room/data/scripts-13','tools/tembr/exports/casting-v2')
CENTER_ROOTS=('motion-library-drafts/robots','motion-library-drafts/humans','context-engine','audio-library','audio-engine','pipeline','production-engine','sound-library','integration-qa')
def safe_file(root,relative,roots,extensions=ALLOWED_EXT):
    if not isinstance(relative,str) or len(relative)>500 or '\\' in relative or ':' in relative: return None
    rel=relative.strip('/')
    if not rel or any(not s or s in ('.','..') or s.startswith('.') for s in rel.split('/')):return None
    if not any(rel==r or rel.startswith(r+'/') for r in roots):return None
    p=root.joinpath(*rel.split('/'))
    try: p=p.resolve(strict=True);p.relative_to(root.resolve())
    except (OSError,ValueError):return None
    return p if p.is_file() and p.suffix.lower() in extensions else None
def jread(p,default=None):
    try:
        if p.stat().st_size>12_000_000:return default
        return json.loads(p.read_text(encoding='utf-8-sig'))
    except (OSError,ValueError):return default
def read(p,limit=300000):
    try:return p.read_text(encoding='utf-8-sig')[:limit]
    except (OSError,UnicodeError):return ''
def rel(p,root=REPO):return p.relative_to(root).as_posix()
def read_sketches():
    folder = 'editorial/shorts-66'
    index_path = safe_file(REPO, f'{folder}/index.json', REPO_ROOTS)
    index = jread(index_path, {}) if index_path else {}
    picks = {item['id']: {**item, 'rank': rank}
             for rank, item in enumerate(index.get('picks', []), 1)}
    stories = []
    for block in index.get('blocks', []):
        name = block.get('file', '')
        if not re.fullmatch(r'theme-[0-9]{2}\.json', name):
            continue
        path = safe_file(REPO, f'{folder}/{name}', REPO_ROOTS)
        if not path:
            continue
        packets = jread(path, {})
        for code in block['items']:
            entry = packets.get(code, {})
            origin = entry.get('origin', {})
            for idea in entry.get('ideas', []):
                stories.append({
                    **idea, 'collection': 'shorts-66', 'number': 'С' + code,
                    'category': block['category'], 'id': origin.get('id'),
                    'version': origin.get('version'), 'status': origin.get('status', 'unknown'),
                    'source': rel(path, REPO), 'script': f'{folder}/READING.md',
                    'packet': entry,
                    'pick': picks.get(code), 'reference': index.get('references', {}).get(code),
                    'notes': [c['note'] for c in entry.get('critiques', []) if c.get('role') == 'self']
                })
    research_path = safe_file(REPO, f'{folder}/RESEARCH.md', REPO_ROOTS)
    return stories, read(research_path) if research_path else ''

def episode_format(episode_id,canon):
    known=canon.get('legacy_short_ids',[]) if isinstance(canon,dict) else []
    return 'short_sketch' if isinstance(known,list) and episode_id in known else None

def records():
    d=REPO/'tools/writers-room/data/scripts-13'
    categories={}
    for f,label in [('office.json','Офис'),('ages.json','Сквозь века'),('summer.json','Ностальгия')]:
        group=jread(d/f,{})
        for idea in group.get('ideas',[]):categories[idea.get('title')]=label
    stories, research = read_sketches()
    for p in sorted(d.glob('[0-9][0-9].json')):
        entry=jread(p,{})
        orig=entry.get('origin',{})
        for idea in entry.get('ideas',[]):
            stories.append({**idea,'id':orig.get('id') or p.stem,'number':p.stem,'status':orig.get('status','unknown'),'version':orig.get('version'),'category':categories.get(idea.get('title'), 'Офис' if int(p.stem)<=5 else 'Сквозь века' if int(p.stem)<=10 else 'Ностальгия'),'source':rel(p,REPO),'script':rel(p.with_suffix('.md'),REPO),'text':read(p.with_suffix('.md'))})
    cat=read(REPO/'editorial/REELS.md')
    timeline={}
    for line in cat.splitlines():
        match=re.match(r'^\|\s*\[([0-9]{2})\s*·[^\]]+\]\([^)]+\)\s*\|\s*([^|]+)\|\s*([^|]+)\|',line)
        if match:timeline[match[1]]={'duration':match[2].strip(),'publication':match[3].strip()}
    canon_path=safe_file(REPO,'universe/canon.json',('universe/canon.json',))
    canon=jread(canon_path,{}) if canon_path else {}
    if not isinstance(canon,dict):canon={}
    episodes=[]
    for p in sorted((REPO/'episodes').glob('[0-9][0-9]-*')):
        if not p.is_dir():continue
        md=read(p/'README.md'); title=next((x.lstrip('# ') for x in md.splitlines() if x.startswith('# ')),p.name)
        files=[x for x in p.iterdir() if x.is_file()]
        pick=lambda suffix:next((rel(q,REPO) for q in files if q.suffix.lower() in suffix),None)
        cover=next((rel(q,REPO) for q in files if 'cover' in q.name.lower() and q.suffix.lower() in ('.jpg','.png','.webp')),None)
        episodes.append({'id':p.name,'title':title,'format':episode_format(p.name,canon),'number':p.name[:2],'cover':cover,'video':pick(('.mp4',)),'subtitles':pick(('.srt',)),'frames':next((rel(q,REPO) for q in files if q.name=='frames.jpg'),None),'text':md,'source':rel(p/'README.md',REPO),'status':'Мастер в каталоге' if pick(('.mp4',)) else 'Мастер не найден',**timeline.get(p.name[:2],{'publication':'Нет подтверждённого статуса','duration':None})})
    cast=jread(REPO/'cast/manifest.json',{}).get('characters',[])
    cast=[{k:v for k,v in c.items() if k in ('id','name','role','group','status','summary','asset_state','page','portrait','voice','participation')}|{'text':read(REPO/c['page']) if safe_file(REPO,c.get('page',''),REPO_ROOTS) else ''} for c in cast]
    artifacts=[]
    for cur in ('studio/projects','studio/out','studio/recipes'):
        for p in sorted((REPO/cur).glob('*')):
            if p.is_file() and p.suffix.lower() in ALLOWED_EXT and p.name[0]!='.':
                artifacts.append({'name':p.name,'file':rel(p,REPO),'size':p.stat().st_size,'kind':p.suffix.lower()[1:],'group':cur})
    # Explicit top-level manifests only; do not walk untrusted directory trees.
    extensions={}
    for key,folder in [('robots','motion-library-drafts/robots'),('humans','motion-library-drafts/humans'),('context','context-engine'),('audio','audio-library'),('audio_engine','audio-engine'),('sound','sound-library'),('pipeline','pipeline'),('production','production-engine'),('qa','integration-qa')]:
        docs=[]
        for name in ('manifest.json','catalog.json','index.json','metrics.json','preflight.json','qa.json','example/metrics.json','example/preflight.json','reports/qa-summary.json','audio-manifest.json','assembly.json','assembly-qa.json'):
            p=safe_file(CENTER,f'{folder}/{name}',CENTER_ROOTS)
            if p:
                data=jread(p)
                if data is not None:docs.append({'path':rel(p,CENTER),'data':data})
        extensions[key]=docs
    voices=[]
    for c in cast:
        voices.append({'name':c['name'],'voice':c.get('voice'),'id':c['id'],'portrait':c.get('portrait')})
    audio=[]
    for d in [REPO/'studio/media',REPO/'tools/tembr/exports/casting-v2']:
        if d.is_dir():
            for p in sorted(d.glob('*')):
                if p.is_file() and p.suffix.lower() in ('.wav','.mp3','.ogg'):
                    audio.append({'file':rel(p,REPO),'name':p.name,'size':p.stat().st_size})
    revision='не определён'
    try:revision=subprocess.check_output(['git','-C',str(REPO),'rev-parse','--short','HEAD'],text=True,timeout=3,stderr=subprocess.DEVNULL).strip()
    except Exception:pass
    canon_md=safe_file(REPO,'universe/CANON.md',('universe/CANON.md',))
    canon_bible=[{'title':'Канон вселенной и форматы','path':'universe/CANON.md','text':read(canon_md)}] if canon_md else []
    return {'title':'Нейроофис Центр','source_revision':revision,'lottie_studio_port':STUDIO_PORT,'source':'Локальный checkout NeuroOffice · чтение','stories':stories,'research':research,'episodes':episodes,'cast':cast,'extensions':extensions,'artifacts':artifacts,'voices':voices,'audio':audio,'publication_log':cat,'canon':canon,'bible':canon_bible+[{'title':title,'path':path,'text':read(REPO/path)} for title,path in [('Вселенная и канон','universe/README.md'),('Руководство каста','cast/README.md'),('Паспорт главных героев','studio/NEUROOFFICE.md')]],'branding':['branding/avatar.png','branding/banner.jpg','universe/office-cast.png']}
# HEAD/GET only. Local UI doesn't mutate repository.
class Handler(BaseHTTPRequestHandler):
    def do_HEAD(self):self.serve(True)
    def do_GET(self):self.serve(False)
    def do_POST(self):self.send_error(405)
    def serve(self,head):
        route=unquote(urlparse(self.path).path)
        if route=='/api/youtube':
            from youtube_adapter import read_youtube
            data=json.dumps(read_youtube(),ensure_ascii=False).encode('utf8')
            self.send_response(200);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.send_header('Cache-Control','no-store');self.end_headers()
            if not head:self.wfile.write(data)
            return
        if route=='/api/index':
            try:data=json.dumps(records(),ensure_ascii=False).encode('utf8')
            except Exception:
                self.send_error(500,'Index unavailable');return
            self.send_response(200);self.send_header('Content-Type','application/json; charset=utf-8');self.send_header('Content-Length',str(len(data)));self.send_header('Cache-Control','no-store');self.end_headers()
            if not head:self.wfile.write(data)
            return
        if route in ('/','/index.html','/app.js','/stories.js','/style.css','/lottie.js','/lottie.css'):
            p=BASE/('index.html' if route=='/' else route.lstrip('/'))
        elif route=='/lottie/Vibro.json':
            p=safe_file(REPO,'studio/vibro/Vibro.json',('studio/vibro/Vibro.json',))
        elif route.startswith('/lottie/'):
            allowed=('library/index.json','perform.mjs','vendor/lottie_light.min.js','library/office-cast.json',
                     'library/office-vera.json','library/office-chatik.json',
                     'library/office-albina.json', 'library/office-albina-gesture.json', 'library/office-albina-nod.json', 'library/office-albina-surprise.json',
                     'library/office-artem.json', 'library/office-artem-gesture.json', 'library/office-artem-nod.json', 'library/office-artem-surprise.json',
                     'library/office-grisha.json', 'library/office-grisha-gesture.json', 'library/office-grisha-nod.json', 'library/office-grisha-surprise.json',
                     'library/office-kira.json', 'library/office-kira-gesture.json', 'library/office-kira-nod.json', 'library/office-kira-surprise.json',
                     'library/office-liza.json', 'library/office-liza-gesture.json', 'library/office-liza-nod.json', 'library/office-liza-surprise.json',
                     'library/office-misha.json', 'library/office-misha-gesture.json', 'library/office-misha-nod.json', 'library/office-misha-surprise.json',
                     'library/office-nina.json', 'library/office-nina-gesture.json', 'library/office-nina-nod.json', 'library/office-nina-surprise.json',
                     'library/office-semyon.json', 'library/office-semyon-gesture.json', 'library/office-semyon-nod.json', 'library/office-semyon-surprise.json',
                     'library/office-pasha.json', 'library/office-pasha-gesture.json', 'library/office-pasha-nod.json', 'library/office-pasha-surprise.json')
            key=route[len('/lottie/'):]
            p=safe_file(CENTER.parent/'lottie-studio'/'public',key,allowed) if key in allowed else None
        elif route.startswith('/tests/test-01/'):
            p=safe_file(REPO,route.lstrip('/'),('tests/test-01',),ALLOWED_EXT|{'.lottie','.txt','.py'})
            if p:
                try:p.relative_to((REPO/'tests/test-01').resolve())
                except ValueError:p=None
        elif route.startswith('/repo/'):
            p=safe_file(REPO,route[6:],REPO_ROOTS)
            if p and p.suffix.lower() in ('.wav','.mp3','.ogg'):p=None
        elif route.startswith('/audio/'):
            # The audio agent owns source-path, rights and SHA verification.
            p=None
            try:
                import importlib.util
                folder=CENTER/'audio-library'
                spec=importlib.util.spec_from_file_location('neuro_audio_index',folder/'audio_index.py')
                module=importlib.util.module_from_spec(spec);spec.loader.exec_module(module)
                p=module.resolve_preview(jread(folder/'audio-manifest.json',{}),route[7:])
            except Exception: p=None
        elif route.startswith('/center/'):
            p=safe_file(CENTER,route[8:],CENTER_ROOTS)
        else:p=None
        if not p or not p.is_file():self.send_error(404);return
        size=p.stat().st_size;first=0;last=size-1;partial=False
        if range_header:=self.headers.get('Range'):
            ma=re.fullmatch(r'bytes=(\d+)-(\d*)',range_header)
            if not ma or int(ma[1])>=size or (ma[2] and int(ma[2])<int(ma[1])):
                self.send_response(416);self.send_header('Content-Range',f'bytes */{size}');self.end_headers();return
            first=int(ma[1]);last=min(int(ma[2]),last) if ma[2] else last;partial=True
        mime=mimetypes.guess_type(str(p))[0] or 'application/octet-stream'
        if p.suffix.lower() in ('.js','.mjs'):mime='text/javascript; charset=utf-8'
        if p.suffix.lower() in ('.md','.cjs','.py','.txt'):mime='text/plain; charset=utf-8'
        self.send_response(206 if partial else 200)
        self.send_header('Content-Type',mime);self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Content-Security-Policy',("default-src 'self'; img-src 'self' data: https://i.ytimg.com https://i9.ytimg.com https://img.youtube.com; media-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'").replace("script-src 'self'", "script-src 'self' 'unsafe-inline'") if route.startswith('/center/motion-library-drafts/') and route.endswith(('preview.html','card-preview.html')) else "default-src 'self'; img-src 'self' data: https://i.ytimg.com https://i9.ytimg.com https://img.youtube.com; media-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self'; frame-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'")
        self.send_header('Content-Length',str(max(0,last-first+1)));self.send_header('Accept-Ranges','bytes')
        if partial:self.send_header('Content-Range',f'bytes {first}-{last}/{size}')
        self.end_headers()
        if not head:
            try:
                with p.open('rb') as f:
                    f.seek(first);remaining=last-first+1
                    while remaining>0:
                        data=f.read(min(65536,remaining))
                        if not data:break
                        self.wfile.write(data);remaining-=len(data)
            except (BrokenPipeError,ConnectionResetError):pass
def main():
    global REPO
    parser=argparse.ArgumentParser();parser.add_argument('--repo',type=Path,default=DEFAULT);parser.add_argument('--port',type=int,default=8799);parser.add_argument('--index',action='store_true')
    a=parser.parse_args();REPO=a.repo.resolve()
    if not (REPO/'cast/manifest.json').is_file():raise SystemExit('NeuroOffice repo not found')
    if a.index:print(json.dumps(records(),ensure_ascii=False,indent=2));return
    server=ThreadingHTTPServer(('127.0.0.1',a.port),Handler);print(f'http://127.0.0.1:{a.port}/',flush=True);server.serve_forever()
if __name__=='__main__':main()
