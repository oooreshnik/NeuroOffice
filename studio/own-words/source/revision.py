"""Three independent native layers. Only promote JSON after Studio round-trip."""
import sys,json,os,subprocess as sp,shutil
from pathlib import Path
src=Path(__file__).resolve().parent
result=src.parent;repo=Path(os.environ.get('NEURO_ROOT',result.parent/'Cold-Calls')).resolve()
sys.path.insert(0,str(repo/'studio/lottie'))
from revisions import RevisionStore,digest,atomic_json
tmp=Path(sys.argv[1]).resolve();tmp.mkdir(exist_ok=True,parents=True)
os.chdir(result)
def build(name,files,assets):
 store=RevisionStore(tmp/'lottie'/name)
 inputs={str(p.relative_to(result).as_posix()):digest(p) for p in [src/f for f in ('stage.mjs',name+'.mjs','plan.json','cam.json','lip.json','score.py',*files)]+[result/'audio/mix.wav']}
 inputs.update({f:digest(repo/f) for f in ('studio/lottie/adapter.mjs','studio/lottie/actor-rig.mjs','studio/lottie/vector.mjs','tools/lottie-studio/lib/exports.mjs','tools/lottie-studio/engine/player.mjs','upstream/cinetic/skills/cinetic-studio/scripts/stage.py',*assets)})
 with store.lock():
  store.read()
  try: draft,rec=store.select('compile',inputs)
  except ValueError:
   token,d=store.fresh()
   sp.run(['node',src/(name+'.mjs'),d/'draft.json'],cwd=d,check=True)
   store.publish('compile',token,inputs)
   draft,rec=store.select('compile',inputs)
  try: verified,r=store.select('studio',inputs)
  except ValueError:
   token,d=store.fresh()
   sp.run(['node',repo/'studio/lottie/player.mjs',draft,'studio',d/'studio.json'],cwd=d,check=True)
   if json.loads(draft.read_bytes())!=json.loads((d/'studio.json').read_bytes()):raise ValueError('round trip')
   store.publish('studio',token,inputs,compile_id=rec['id'])
   verified,r=store.select('studio',inputs)
  target=result/'native'/(name+'.json')
  shutil.copyfile(verified,target)
  assert digest(target)==r['sha256']
  return {'compile':rec,'studio':r,'file':'native/'+name+'.json','equal':True,'editorSmoke':False}
files={'theatre':build('theatre',[],[]),'leads':build('leads',['front.mjs'],['studio/src/cast/trio/'+x+'.cjs' for x in ('vera','chatik')]),'hall':build('hall',[],['tools/lottie-studio/public/library/office-'+x+'.json' for x in ('grisha','liza','misha')])}
atomic_json(result/'qa/roundtrip.json',files)
