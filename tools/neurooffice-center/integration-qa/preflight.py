"""Read-only episode preflight. All generated files remain inside integration-qa."""
from pathlib import Path, PurePosixPath
import argparse, hashlib, json, math, re, shutil, subprocess, wave, os
BASE=Path(__file__).resolve().parent
CENTER=BASE.parent
ID=re.compile(r'[a-z][a-z0-9-]{0,63}')
def read(p):
    return json.loads(p.read_text(encoding='utf-8'))
def dump(p,x):
    p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def sha(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return h.hexdigest()
def safe(root,relative):
    if not isinstance(relative,str) or not relative or '\\' in relative or ':' in relative:
        raise ValueError('Expected relative POSIX path')
    pp=PurePosixPath(relative)
    if pp.is_absolute() or '..' in pp.parts or '.' in pp.parts or any(x.lower().startswith('.env') or x.lower() in ('.git','.cache','.venv','node_modules','__pycache__') for x in pp.parts):
        raise ValueError('Unsafe path')
    f=(root/pp).resolve()
    if not f.is_relative_to(root.resolve()):raise ValueError('Path leaves declared root')
    return f
def integer(x,lo,hi):
    return type(x) is int and lo<=x<=hi
def number(x,lo,hi):
    return type(x) in (int,float) and math.isfinite(x) and lo<=x<=hi
def project_ranges(p):
    start=0; cuts=[]
    for i,c in enumerate(p['cuts']):
        end=start+c['length']
        cuts.append({'id':f'shot-{i+1:02d}','source':[c['from'],c['to']],'output':[start,end],'transition':{'type':'fade-in' if c['fade'] else 'cut','frames':c['fade']}})
        start=end
    return cuts
def manifest_from(repo,project,episode,characters,artifact):
    project_path=f'studio/projects/{project}.json'; p=read(safe(repo,project_path))
    return {'schema_version':1,'episode_id':episode,'context_episode_id':'episode:'+episode,'engine':'motion-studio-v1','project':project_path,
            'scene':f"studio/src/scenes/{p['scene']}.cjs",'cast_manifest':'cast/manifest.json','characters':characters,
            'fps':p['fps'],'source_frames':p.get('sourceFrames',450),'output_frames':sum(c['length'] for c in p['cuts']),
            'shots':project_ranges(p),'audio':{'mix':f"studio/media/{p['music']}",'source_offset_sec':p['offset'],'hits':p['hits'],'events':p.get('events',[])},
            'motion_clips':[],'audio_library_refs':[],'artifact':artifact,'project_sha256':sha(safe(repo,project_path))}
def validate(repo,m,center=CENTER):
    checks=[]; arts=[]
    def result(id,status,message):checks.append(dict(id=id,status=status,message=message))
    def require(id,test,message):result(id,'pass' if test else 'fail',message)
    def file(root,rel,id,required=True):
        try:
            f=safe(root,rel)
            if f.is_file() and f.stat().st_size>0:
                result(id,'pass',rel);return f
            result(id,'fail' if required else 'warn',f'Missing/empty: {rel}')
        except (ValueError,OSError,TypeError) as e:result(id,'fail',str(e))
        return None
    report={'schema_version':1,'episode_id':m.get('episode_id'),'context_episode_id':m.get('context_episode_id'),'source':{k:m.get(k) for k in ('project','scene','cast_manifest')},'checks':checks,'artifacts':arts,'render_performed':False}
    try:
        require('schema',m.get('schema_version')==1 and m.get('engine')=='motion-studio-v1' and isinstance(m.get('episode_id'),str) and bool(re.fullmatch(r'[a-z0-9][a-z0-9-]{0,63}',m['episode_id'])) and m.get('context_episode_id')=='episode:'+m['episode_id'],'Schema v1 / Motion Studio / episode ID')
        pf=file(repo,m['project'],'project-file'); scene=file(repo,m['scene'],'scene-file'); cf=file(repo,m['cast_manifest'],'cast-file')
        if not (pf and scene and cf):raise ValueError('Missing canonical input')
        p=read(pf);cast=read(cf);chars=cast['characters']; ids=[x['id'] for x in chars]
        require('cast-ids',cast.get('schema_version')==1 and cast.get('total')==len(ids)==len(set(ids)),'Canonical cast IDs unique and declared total correct')
        selected=m['characters']
        require('cast-selection',isinstance(selected,list) and len(selected)>0 and len(selected)==len(set(selected)) and all(x in ids for x in selected),'Known distinct characters')
        for x in selected:
            c=next((c for c in chars if c['id']==x),None)
            if c:
                file(repo,c['portrait'],f'portrait-{x}')
                if c['asset_state']!='animated':
                    result(f'rig-{x}','warn',f"Canonical asset_state={c['asset_state']}; no native animation inferred")
                else:
                    rig_paths=[s for s in c.get('source_files',[]) if s.endswith('.cjs') and '/cast/' in s]
                    for rp in rig_paths:file(repo,rp,f'rig-{x}')
                    if not rig_paths:result(f'rig-{x}','warn','No canonical rig source reference')
        require('project-fingerprint',m.get('project_sha256')==sha(pf),'Project bytes match manifest; regenerate if edited')
        require('scene-binding',m['scene']==f"studio/src/scenes/{p['scene']}.cjs" and ID.fullmatch(p['scene']) is not None,'Canonical scene path binding')
        n=p.get('sourceFrames',450);fps=p['fps'];cuts=p['cuts']
        require('project-frame-spec',fps==30==m['fps'] and integer(n,15,3600) and n==m['source_frames'] and 0<len(cuts)<=60,'30 fps, source frames and shot count')
        for i,c in enumerate(cuts):
            ok=integer(c['from'],0,n-1) and integer(c['to'],1,n) and c['from']<c['to'] and integer(c['length'],3,900) and integer(c['fade'],0,min(20,c['length'])) and number(c['scale'],.85,2) and number(c['dx'],-150,150) and number(c['dy'],-200,200) and len(c['camera'])==8 and all(number(v,-1999,1999) for v in c['camera'])
            require(f'shot-{i+1:02d}',ok,'Valid source/output length, transition and camera values')
        total=sum(c['length'] for c in cuts)
        require('timeline',integer(total,15,3600) and total==m['output_frames'] and m['shots']==project_ranges(p),'Exact half-open output ranges, contiguous; source cuts can repeat/reorder')
        audio=m['audio']; af=file(repo,audio['mix'],'audio-mix')
        require('audio-binding',audio['mix']==f"studio/media/{p['music']}" and audio['source_offset_sec']==p['offset'] and audio['hits']==p['hits'] and audio['events']==p.get('events',[]),'Audio/cue binding matches canonical project')
        require('audio-hit-frames',all(integer(h,0,n-1) for h in p['hits']) and number(p['offset'],0,3600),'Hit points within source timeline')
        if af:
            with wave.open(str(af),'rb') as w:
                require('audio-format',w.getparams()[:3]==(2,2,48000) and w.getnframes()>=round(p['offset']*48000)+n*1600,'PCM stereo 16bit 48kHz; covers source frames')
        if p.get('backdrop'):file(repo,'studio/media/'+p['backdrop'],'backdrop')
        for i,e in enumerate(p.get('events',[])):
            file(repo,'studio/media/'+e.get('file','fight.wav'),f'event-asset-{i}')
            require(f'event-{i}',integer(e['frame'],0,n-1) and number(e['hit'],0,3600) and number(e['src'],0,3600) and number(e['duration'],0.001,3600) and number(e['db'],-60,6) and number(e['speed'],0.01,10),'Valid source cue parameters')
        cat=file(center/'context-engine','catalog.json','context-catalog',False)
        if cat:
            catalog=read(cat)
            row=next((x for x in catalog.get('episodes',[]) if x['id']==m['context_episode_id']),None)
            require('context-binding',catalog.get('schema')=='neurooffice.context-catalog.v1' and row is not None and row.get('project')==m['project'] and row.get('duration_seconds')==total/fps and all(x in {r['character_id'] for r in catalog.get('characters',[])} for x in selected),'Exact context episode, project, duration and character IDs')
        validate_libraries(repo,center,m,ids,result,file)
        artifact=m.get('artifact')
        if artifact:
            a=file(repo,artifact,'artifact-file',False)
            row={'path':artifact,'kind':'existing-master','status':'not-checked'}
            arts.append(row)
            if a:
                row.update(bytes=a.stat().st_size,sha256=sha(a))
                if shutil.which('ffprobe'):
                    data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_streams','-of','json',str(a)],timeout=25))
                    v=next((s for s in data['streams'] if s['codec_type']=='video'),{})
                    au=next((s for s in data['streams'] if s['codec_type']=='audio'),{})
                    row['probe']={k:v.get(k) for k in ('width','height','nb_frames','r_frame_rate','codec_name')}
                    row['probe']['audio_codec']=au.get('codec_name')
                    row['probe']['audio_rate']=au.get('sample_rate')
                    ok=v.get('r_frame_rate')=='30/1' and v.get('nb_frames')==str(total) and v.get('width',0)*16==v.get('height',0)*9 and au.get('sample_rate')=='48000' and au.get('channels')==2 and abs(float(au.get('duration','nan'))-total/30)<.04
                    row['status']='verified' if ok else 'invalid'
                    require('artifact-probe',ok,'Existing master: exact frame count, 30fps, 9:16 and stereo 48kHz')
                else:result('artifact-probe','warn','ffprobe missing; no verified master claim')
            else:row['status']='missing'
        else:result('artifact-file','warn','No expected existing master selected')
    except (KeyError,TypeError,ValueError,IndexError,OSError,RuntimeError,subprocess.SubprocessError,wave.Error) as e:
        result('validation-exception','fail',f'{type(e).__name__}: {e}')
    statuses={c['status'] for c in checks}
    report['status']='invalid' if 'fail' in statuses else 'not-ready' if 'warn' in statuses or 'not-checked' in statuses else 'ready'
    return report

def validate_libraries(repo,center,m,cast_ids,result,file):
    tracks={}
    for i,b in enumerate(m.get('motion_clips',[])):
        key=f'motion-{i}'
        group=b['group']
        if group not in ('humans','robots'):
            result(key,'fail','Unknown motion library');continue
        lib=center/'motion-library-drafts'/group
        path=file(lib,'manifest.json',key+'-manifest')
        if not path:continue
        j=read(path)
        c=next((x for x in j['characters'] if x['id']==b['character_id']),None)
        if not c or c['id'] not in cast_ids or c['id'] not in m['characters']:
            result(key,'fail','Unknown/out-of-episode motion character');continue
        clip=next((x for x in c['clips'] if x['id']==b['clip_id']),None)
        rig=c.get('rig') or {}
        if clip and clip.get('status')=='prototype' and c.get('prototypeRig'):rig=c['prototypeRig']
        if not clip:
            result(key,'fail','Unknown clip ID');continue
        if j.get('schemaVersion')!=1 or rig.get('id')!=b['rig_id'] or rig.get('version')!=b['rig_version'] or clip.get('compatibility')!=b['compatibility']:
            result(key,'fail','Rig/version/clip compatibility mismatch');continue
        r=b['output']; blend=clip.get('blend') or {}
        if not (clip.get('fps')==m['fps'] and integer(clip.get('frames'),1,3600) and len(r)==2 and integer(r[0],0,m['output_frames']-1) and integer(r[1],r[0]+1,m['output_frames']) and (r[1]-r[0]<=clip['frames'] or clip.get('loop')) and integer(b.get('blend_frames',0),0,min(blend.get('inFrames',0),blend.get('outFrames',0),r[1]-r[0]))):
            result(key,'fail','Clip frame range, fps or blend mismatch');continue
        tracks.setdefault(c['id'],[]).append((r[0],r[1],clip.get('startPosture'),clip.get('endPosture'),b.get('blend_frames',0),b['clip_id']))
        state=clip.get('status')
        if state!='ready':
            result(key,'warn',f'Clip is {state}, not approved runtime')
            continue
        if not clip.get('module') or not file(lib,clip['module'],key+'-module'):
            result(key,'fail','Ready clip has no runtime module');continue
        if clip.get('preview'):file(lib,clip['preview'].split('#',1)[0],key+'-preview')
        src=rig.get('source',[])
        if isinstance(src,str):src=[src]
        for k,s in enumerate(src):
            f=file(repo,s,key+f'-rig-{k}')
            if f and len(src)==1 and str(rig.get('version','')).startswith('sha256:') and 'sha256:'+sha(f)!=rig['version']:result(key+'-rig-fingerprint','fail','Canonical rig fingerprint changed')
        result(key,'pass','Declared ready clip; matched rig version/fps/frame bounds. No injection into existing scene.')
    for actor,track in tracks.items():
        for prev,nxt in zip(sorted(track),sorted(track)[1:]):
            if prev[1]>nxt[0]:result('motion-overlap-'+actor,'fail','Same-character clip ranges overlap')
            elif prev[1]==nxt[0] and prev[3]!=nxt[2] and nxt[4]==0:result('motion-transition-'+actor,'warn','Adjacent poses differ; explicit blend required')
    for i,b in enumerate(m.get('audio_library_refs',[])):
        key=f'audio-library-{i}'
        path=file(center/'audio-library','audio-manifest.json',key+'-manifest')
        if not path:continue
        j=read(path); a=next((x for x in j['entries'] if x['id']==b['id']),None)
        if j.get('schema_version')!=1 or a is None:
            result(key,'fail','Unknown audio entry/schema');continue
        asset=a.get('asset') or {}
        if asset.get('root')!='repo':
            result(key,'warn','Non-repo audio reference metadata only; no implicit root access');continue
        f=file(repo,asset.get('path'),key+'-asset')
        if f and asset.get('sha256')!=sha(f):
            result(key,'fail','Audio hash mismatch');continue
        if not integer(b.get('source_frame'),0,m['source_frames']-1):
            result(key,'fail','Cue frame outside source');continue
        if b.get('intent')=='metadata-only':
            result(key,'pass','Metadata reference only; no additional playback or mix')
        else:
            result(key,'warn','New audio reuse requires separate rights/creative approval and actual mix')
def tiny_sheet(repo,m,report):
    """Only the original engine's explicit sheet branch; no audio rendered."""
    if report['status']!='ready':raise ValueError('Preflight not ready; refusing sheet')
    p=read(safe(repo,m['project']))
    # First frame of up to three existing shots; canonical clock at j=0.
    frames=[]
    for c in p['cuts'][:3]:
        cam=list(c['camera'][:4]);cam[0]*=c['scale'];cam[1]+=c['dx'];cam[2]+=c['dy']
        frames.append({'f':c['from'],'cam':cam,'fade':1 if c['fade'] else 0})
    d=BASE/'presets'; spec=d/'sheet-spec.json'
    dump(spec,{'project':p,'frames':frames,'mode':'sheet','dir':d.as_posix()})
    cmd=['node',str(repo/'studio/render.cjs'),str(spec)]
    subprocess.run(cmd,cwd=repo/'studio',env={**os.environ,'WIDTH':'180'},timeout=45,check=True)
    sheet=d/'sheet.jpg'
    if not sheet.is_file() or sheet.stat().st_size<100:raise RuntimeError('Missing sheet')
    report['render_performed']=True
    report['artifacts'].append({'path':'presets/sheet.jpg','kind':'actual-motion-studio-tiny-silent-sheet','status':'verified','bytes':sheet.stat().st_size,'sha256':sha(sheet),'frames':[x['f'] for x in frames]})
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--repo',required=True,type=Path); ap.add_argument('--manifest',required=True,type=Path);ap.add_argument('--sheet',action='store_true')
    a=ap.parse_args()
    m=read(a.manifest);r=validate(a.repo.resolve(),m)
    if a.sheet:
        try:tiny_sheet(a.repo.resolve(),m,r)
        except Exception as e:r['checks'].append({'id':'sheet','status':'fail','message':str(e)});r['status']='invalid'
    dump(BASE/'reports/qa-summary.json',r)
    print(r['episode_id'],r['status'],len(r['checks']),'checks; sheet',r['render_performed'])
    return {'ready':0,'not-ready':2,'invalid':1}[r['status']]
if __name__=='__main__':raise SystemExit(main())
