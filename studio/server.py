from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import json,sys,threading,traceback,re,webbrowser,urllib.parse,time
from pathlib import Path
from build import build,validate,ROOT
lock=threading.Lock()
state=dict(busy=False,progress=0,task='',error='',id='')
valid=r'[a-z][a-z0-9-]{0,40}'
def update(line):
    if line.startswith('FRAME '):
        _,a,b=line.split()
        state.update(progress=round(89*int(a)/int(b))+5)
    elif line=='CHECK':state.update(progress=95)
def render(p,mode):
    try:
        build(p,mode,update)
        state.update(progress=100)
    except Exception as e:
        traceback.print_exc()
        state.update(error=str(e) or type(e).__name__)
    finally:state.update(busy=False)
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def inventory():
    result=[]
    for path in sorted(Path('projects').glob('*.json')):
        p=read(path);name=p['id']
        if (ROOT / p['scene'] / 'scene.mjs').is_file():continue
        files={}
        for prefix in ['','-preview']:
            target=Path('out')/(name+prefix+'.mp4')
            if target.is_file():
                files[prefix or 'final']={'ts':target.stat().st_mtime_ns//1000000,'current':target.with_suffix('.json').exists() and p==read(target.with_suffix('.json'))}
        result.append(dict(project=p,files=files))
    return dict(items=result,state=state)
class API(BaseHTTPRequestHandler):
    def log_message(self,*a):pass
    def allowed(self):
        return self.headers.get('Host')==address and self.headers.get('Origin',url)==url
    def reply(self,obj,status=200):
        b=json.dumps(obj,ensure_ascii=False).encode()
        self.send_response(status);self.send_header('Content-type','application/json; charset=utf-8')
        self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(b)
    def do_GET(self):
        if not self.allowed():return self.send_error(403)
        path=urllib.parse.urlsplit(self.path).path
        if path=='/api':return self.reply(inventory())
        if path=='/status':return self.reply(state)
        if path in ('/','/app.js','/style.css'):file=Path('ui')/(path[1:] or 'index.html')
        elif re.fullmatch('/out/[a-z][a-z0-9-]{0,52}\\.(mp4|jpg|html)',path):file=Path(path[1:])
        else:return self.send_error(404)
        if not file.is_file():return self.send_error(404)
        n=file.stat().st_size;start=0;end=n-1
        part=re.fullmatch(r'bytes=(\d+)-(\d*)',self.headers.get('Range',''))
        if part:
            start=int(part[1]);end=min(int(part[2] or end),end)
            if start>end:return self.send_error(416)
        self.send_response(206 if part else 200)
        if part:self.send_header('Content-Range',f'bytes {start}-{end}/{n}')
        self.send_header('Accept-Ranges','bytes')
        self.send_header('Content-type',{'.js':'text/javascript; charset=utf-8','.css':'text/css','.html':'text/html; charset=utf-8','.mp4':'video/mp4','.jpg':'image/jpeg'}[file.suffix])
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cache-Control','no-cache')
        self.send_header('Content-Length',str(end-start+1));self.end_headers()
        try:
            with file.open('rb') as f:
                f.seek(start)
                while start<=end:
                    b=f.read(min(131072,end-start+1))
                    if not b:break
                    self.wfile.write(b);start+=len(b)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
    def do_POST(self):
        if not self.allowed() or self.headers.get('Content-Type')!='application/json':return self.send_error(403)
        try:
            length=int(self.headers.get('Content-Length',0))
            if not 0<length<250000:raise ValueError('Некорректный размер проекта')
            data=json.loads(self.rfile.read(length))
            with lock:
                if state['busy']:return self.reply({'error':'Рендер уже идёт'},409)
                name=data['id']
                if not re.fullmatch(valid,name):raise ValueError('Недопустимый ID')
                src=Path('projects')/(name+'.json');p=read(src)
                if self.path=='/copy':
                    p['id']=name.split('-')[0]+'-'+str(time.time_ns())
                    p['title']=p['title'][:66]+' · копия'
                    dest=Path('projects')/(p['id']+'.json')
                    dest.write_text(json.dumps(p,ensure_ascii=False,indent=2),encoding='utf-8')
                    return self.reply({'id':p['id']})
                if self.path not in ('/save','/render'):raise ValueError()
                # Only allow timeline settings. Asset paths and render code stay local.
                for k in ('title','audio','fx'):p[k]=data[k]
                p['cuts']=[{k:c[k] for k in ('name','from','to','length','scale','dx','dy','fade','camera')} for c in data['cuts']]
                if not isinstance(p['title'],str) or not all(isinstance(c['name'],str) and len(c['name'])<=60 and type(c['from'])==type(c['to'])==int for c in p['cuts']):raise ValueError()
                validate(p)
                mode=data.get('mode')
                if self.path=='/render' and mode not in ('proxy','full','hd'):raise ValueError()
                temp=src.with_suffix('.new')
                temp.write_text(json.dumps(p,ensure_ascii=False,indent=2,allow_nan=False),encoding='utf-8');temp.replace(src)
                if self.path=='/render':
                    state.update(busy=True,progress=1,error='',id=name,task=mode)
                    threading.Thread(target=render,args=(p,mode),daemon=True).start()
                return self.reply(state)
        except Exception as err:return self.reply({'error':str(err) or 'Проверьте параметры монтажа'},400)
if __name__=='__main__':
    port=int(sys.argv[2]);address=f'127.0.0.1:{port}';url='http://'+address
    server=ThreadingHTTPServer(('127.0.0.1',port),API)
    print('Motion Studio 1.0   '+url,flush=True)
    if sys.argv[1]=='app':webbrowser.open(url)
    server.serve_forever()
