import sys,json,os,subprocess as sp,shutil
from pathlib import Path
src=Path(__file__).resolve().parent
result=src.parent; repo=result.parents[2]
sys.path.insert(0,str(repo/'studio/lottie'))
from revisions import RevisionStore,digest,atomic_json
tmp=Path(sys.argv[1]).resolve();tmp.mkdir(exist_ok=True,parents=True)
store=RevisionStore(tmp/'lottie')
inputs={str(p.relative_to(repo).as_posix()):digest(p) for p in [src/f for f in ('art.mjs','scene.mjs','plan.json','camera.json','mouth.json','score.py','cues.json')]+[result/'audio/mix.wav']+[repo/f for f in ('studio/lottie/adapter.mjs','studio/lottie/actor-rig.mjs','studio/lottie/vector.mjs','studio/src/cast/trio/chatik.cjs','tools/lottie-studio/public/library/office-kira.json','tools/lottie-studio/public/library/office-kira-gesture.json','tools/lottie-studio/lib/exports.mjs','tools/lottie-studio/engine/player.mjs','upstream/cinetic/skills/cinetic-studio/scripts/stage.py')]}
with store.lock():
 store.read()
 try: draft,rec=store.select('compile',inputs)
 except ValueError:
  token,d=store.fresh()
  sp.run(['node',src/'scene.mjs',d/'draft.json'],cwd=d,check=True)
  store.publish('compile',token,inputs)
  draft,rec=store.select('compile',inputs)
 try: verified,r=store.select('studio',inputs)
 except ValueError:
  token,d=store.fresh()
  sp.run(['node',repo/'studio/lottie/player.mjs',draft,'studio',d/'studio.json'],cwd=d,check=True)
  if json.loads(draft.read_bytes())!=json.loads((d/'studio.json').read_bytes()):raise ValueError('round trip')
  store.publish('studio',token,inputs,compile_id=rec['id'])
  verified,r=store.select('studio',inputs)
 target=result/'native/ColdCalls.json'
 shutil.copyfile(verified,target)
 assert digest(target)==r['sha256']
 atomic_json(result/'qa/roundtrip.json',{'compile':rec,'studio':r,'file':'native/ColdCalls.json','equal':True,'editorSmoke':False})
 print('Verified',digest(target))
