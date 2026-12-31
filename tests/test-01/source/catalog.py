from sound import *
draft='--working' in sys.argv
def loadpath(f):
    if not draft:assert P(f).is_file() and P(f).stat().st_size>0,f
    return str(f).replace('\\','/')
def check(p):
    folder=P(p['folder'])
    src=folder/'source'
    qa=P('qa')/p['id']
    t=read(src/'timing.json')
    shots=read(src/'final-shots.json')
    doc=read(src/'editor.json')
    r=read(qa/'checks.json') if (qa/'checks.json').exists() else None
    pl=read(qa/'playback.json') if (qa/'playback.json').exists() else None
    if not draft:
        assert r and pl and len(pl)==2 and all(u['ended'] for u in pl)
        assert r['sha256']==hashlib.sha256((folder/'final.mp4').read_bytes()).hexdigest()
        assert r['frames']==t['frames']
    for i,line in enumerate(t['lines']):
        loadpath(line['take'])
        assert line['text']==texts[i]
        key=P(line['take']).parent.name
        assert hashlib.sha256(P(line['take']).read_bytes()).hexdigest()==line['sha256']
        batch,slot=next((k,row.index(key)) for k,row in enumerate(('ABCDE','FGHIJX','KLMNO','PQRST'),1) if key in row)
        override={'L6':2,'O7':4,'T7':5}.get(key+str(i+1))
        take=(read('source/takes-5.json')['lines'][override-1] if override else
              read(f'source/takes-{batch}.json')['lines'][slot*7+i])
        plain=lambda t:''.join(c.lower() for c in t if c.isalpha())
        assert plain(take['text'])==plain(line['text']) and take['speaker']==line['role']
    files={f:loadpath(folder/f) for f in ['animation.json','final.mp4','source/editor.json','source/timing.json','source/mouth.json','source/mix.json','source/board.json','source/animatic.mp4','source/storyboard.jpg','source/shots.json','source/final-shots.json','source/edit.lottie','source/poster.jpg']}
    return dict(**p,frames=t['frames'],seconds=round(t['frames']/30,4),cuts=len(shots['cuts'])-1,beats=t['beats'],events=t['events'],lines=t['lines'],studio={'id':doc['id'],'revision':doc['revision'],'roundTrip':doc['roundTrip']},files=files,stems={x:loadpath(folder/'stems'/(x+'.wav')) for x in ['chatik','vera','vo','sfx','music','mix']},checks={x:loadpath(qa/x) for x in ['checks.json','playback.json','levels.txt','whole.jpg','speech.jpg','seam.jpg','loop.mp4']},metrics=r,playback=pl,status='checked' if r and pl else 'in progress')
refs=read('references/clips.json')
for c in refs:c['files']=[loadpath('references/'+c['id']+'/'+x)for x in ['animation.json','build.mjs','source/edit.lottie','source/clip.json','preview.mp4','preview.jpg']]
manifest=dict(title='А можно подробнее?',test='01 — Общий',version=1,date='2026-12-31',base='integration/direction-scripts-20261231 @ 092f7df',branch='tests/01-general',state='in progress' if draft else 'local review',winner=None,published=False,centerIntegrated=False,format={'width':1080,'height':1920,'fps':30,'audio':'AAC stereo 44100'},origin=read('source/C39.json')['origin'],adaptation=read('source/handoff.json')['origin'],code=['source/'+x for x in ['engine.mjs','stage.mjs','acting.mjs','camera.mjs','player.mjs','render.py','sound.py','verify.py','screen.mjs','references.mjs','catalog.py']],sources=dict(script='source/script.md',proposal='source/handoff.json',shots='source/profiles.json',voice=['source/takes-1.json','source/takes-2.json','source/select.json'],provider='Тембр · AI STAR · elevenlabs-tts-v4-turbo · Will, Sarah',music='../../studio/quiet-exit/audio/music-22s-0a74b2b2daad.wav',musicSha256='f80db6c24acd6ad367a8bfcb16a8e2c89c687cda19760e5eb1d373d6009e9a2e',sfx='source/sound.py',studio='NeuroOffice Lottie Studio 1.0 + Engine @ 87d5e07',art='references/visual-style/manifest.json',reports='qa/README.md',rights='Собственные сцены, материалы проекта и разрешённые записи для локальной работы. Публичная лицензия голосов отдельно не проверялась.'),profiles=[check(p) for p in profiles],references=refs)
manifest.update(version=2,base='feature/lottie-direction-context-20261231 @ cac3ad9',
                branch='feature/lottie-library-kt',centerIntegrated=True)
manifest['sources'].update(voice=[f'source/takes-{i}.json' for i in range(1,6)]+['source/select.json'],
                           library='profile-library.json',review='qa/KT.md')
manifest['code'].append('source/audit.mjs')
library=read('profile-library.json')
library['profiles']=[item for item in library['profiles'] if item['short_id'] in 'ABCDEFGHIJ']
for p in manifest['profiles'][10:]:
    letter=p['id']
    root='tests/test-01/'
    folder=root+p['folder']+'/'
    assets={k:root+p['files'][v] for k,v in dict(video='final.mp4',animation='animation.json',
        editor='source/editor.json',timing='source/timing.json',shots='source/final-shots.json',
        mouth='source/mouth.json',dotlottie='source/edit.lottie',animatic='source/animatic.mp4').items()}
    assets.update(qa=root+p['checks']['checks.json'],stems=folder+'stems/')
    library['profiles'].append(dict(id='test01/'+letter,short_id=letter,name=p['name'],source_folder=folder,
        montage=p['edit'],acting=p['acting'],use_when=p['use_when'],guardrail=p['guardrail'],
        test_metrics=dict(frames=p['frames'],seconds=p['seconds'],hard_cuts=p['cuts'],fps=30,gaps_frames=p['gaps']),
        beats=p['beats'],events=p['events'],assets=assets))
assert len(set(i['id'] for i in library['profiles']))==len(profiles)
save('profile-library.json',library)
save('manifest.json',manifest)
P('source/catalog.js').write_text('const TEST='+json.dumps({k:manifest[k] for k in ['profiles','references']},ensure_ascii=False,separators=(',',':'))+';\n','utf8')
print('profiles',len(profiles),'reference clips',len(refs),'frames',sum(p['frames'] for p in manifest['profiles']))
