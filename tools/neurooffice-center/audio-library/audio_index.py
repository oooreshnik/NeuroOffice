"""Read-only source audio inventory; no network or playback."""
import argparse, hashlib, json, math, re, shutil, subprocess, sys, wave, os
from pathlib import Path, PurePosixPath
HERE=Path(__file__).resolve().parent
ROOTS={"repo":Path(os.environ.get("NEUROOFFICE_ROOT",str(HERE.parents[2]))),"youtube":Path(os.environ.get("NEUROOFFICE_MEDIA_ROOT",str(HERE.parent/".local-media")))}
MANIFEST=HERE/"audio-manifest.json"
VOICE_IDS="Aria Roger Sarah Laura Charlie George Callum River Liam Charlotte Alice Matilda Will Jessica Eric Chris Brian Daniel Lily Bill".split()
EPISODES={"quiet-exit":"02-quiet-exit","santa3":"03-not-a-robot","stars4":"04-five-stars","two-words":"two-words-probe","feast6":"06-feast-zip","tree6":"tree6"}
ID=re.compile(r"^[a-zA-Z0-9][a-zA-Z0-9._-]{0,119}$")
PATTERNS={"repo":[r"studio/media/(?:nochatik|novera|nopasha|nofoley|office|santa3|stars4|two-words)\.wav",r"studio/(?:quiet-exit|santa3|stars4|two-words)/audio/(?:\d{3}-stem\.wav|score\.wav|music-[\w-]+\.wav|printer\.wav)",r"tools/tembr/exports/casting-v2/[A-Za-z]+\.mp3",r"tools/tembr/exports/agent-jobs/[A-Za-z0-9_-]+/(?:\d{3}(?:-stem\.wav|\.mp3)|dialogue\.(?:wav|mp3))"],"youtube":[r"NeuroOffice-E06/studio/(?:feast6|tree6)/audio/(?:\d{3}-stem\.wav|dialogue\.wav|source\.wav)",r"NeuroOffice-E06/studio/feast6/(?:bed-15s|bed-8s|Dialogue-15s|Lines|music-review)\.wav",r"(?:Santa-Sound|Stars-Sound|Tree6-Sound)/music-[\w-]+\.wav"]}
def dump(d):return json.dumps(d,ensure_ascii=False,indent=2)
def read_json(p):return json.loads(p.read_text(encoding="utf-8-sig"))
def sha(p):
 h=hashlib.sha256()
 with p.open("rb") as f:
  for chunk in iter(lambda:f.read(1<<20),b""):h.update(chunk)
 return h.hexdigest()
def safe_asset(root,path):
 if root not in ROOTS or not isinstance(path,str) or "\\" in path or ":" in path:return None
 pp=PurePosixPath(path)
 if pp.is_absolute() or ".." in pp.parts or not any(re.fullmatch(x,path) for x in PATTERNS[root]):return None
 try:
  p=ROOTS[root].joinpath(*pp.parts)
  return p if p.resolve().is_relative_to(ROOTS[root].resolve()) and p.is_file() else None
 except (OSError,ValueError):return None
def probe(p):
 exe=shutil.which("ffprobe")
 if exe:
  try:
   q=subprocess.run([exe,"-v","error","-show_entries","format=duration:stream=codec_type,duration,sample_rate,channels","-of","json",str(p)],capture_output=True,text=True,timeout=20,check=True)
   j=json.loads(q.stdout);a=next(s for s in j.get("streams",[]) if s.get("codec_type")=="audio")
   d=float(j.get("format",{}).get("duration") or a.get("duration"))
   if math.isfinite(d) and d>0:return {"duration_sec":round(d,6),"probe":"ffprobe","sample_rate":int(a["sample_rate"]) if a.get("sample_rate") else None,"channels":a.get("channels")}
  except (ValueError,KeyError,StopIteration,subprocess.SubprocessError,OSError):pass
 if p.suffix.lower()==".wav":
  try:
   with wave.open(str(p),"rb") as f:return {"duration_sec":round(f.getnframes()/f.getframerate(),6),"probe":"wav-header-exact","sample_rate":f.getframerate(),"channels":f.getnchannels()}
  except (wave.Error,EOFError,OSError):pass
 try:
  import imageio_ffmpeg
  ff=shutil.which("ffmpeg") or imageio_ffmpeg.get_ffmpeg_exe()
  q=subprocess.run([ff,"-hide_banner","-i",str(p)],capture_output=True,text=True,errors="replace",timeout=20)
  m=re.search(r"Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)",q.stderr)
  if m and "Audio:" in q.stderr:
   d=int(m[1])*3600+int(m[2])*60+float(m[3])
   if math.isfinite(d) and d>0:return {"duration_sec":round(d,6),"probe":"ffmpeg-container-header-estimate","sample_rate":None,"channels":None}
 except (ImportError,RuntimeError,subprocess.SubprocessError,OSError):pass
 return {"duration_sec":None,"probe":"unavailable","sample_rate":None,"channels":None}
def make_manifest():
 repo=ROOTS["repo"]; youtube=ROOTS["youtube"]
 cast=read_json(repo/"cast/manifest.json")
 names={x["name"].casefold():x["id"] for x in cast["characters"]}
 entries=[]; observations=[]; warnings=[]
 def cid(s):return names.get(str(s).casefold())
 def add(id,root,path,kind,role,episode=None,character=None,voice=None,provenance="",reuse="scene_specific",reason="",timing=None,expected_hash=None):
  p=safe_asset(root,path)
  if not p:warnings.append({"id":id,"reason":"missing or outside allowlist","path":path});return
  h=sha(p);meta=probe(p)
  if expected_hash and expected_hash!=h:warnings.append({"id":id,"reason":"source manifest hash mismatch"});return
  if meta["duration_sec"] is None:warnings.append({"id":id,"reason":"duration unavailable"})
  a={"root":root,"path":path,"sha256":h,"bytes":p.stat().st_size,**meta}
  entries.append({"id":id,"type":kind,"role":role,"character_id":character,"voice":voice,"episode":episode,"asset":a,"rights":{"status":"unknown","provenance":provenance,"note":"Local project asset; prior project usage observed; license unverified."},"reuse":{"status":reuse,"reason":reason or "Scene-specific; no assumption of reuse"},"preview":{"allowed":True,"root":root,"path":path},"timing":timing})
 def obs(character,voice,source,model):
  if character and voice:
   o={"character_id":character,"voice":voice,"source":source,"model":model,"status":"observed_not_canonical"}
   if o not in observations:observations.append(o)
 for c in ("vera","chatik","pasha"):add("voice.office."+c,"repo","studio/media/no"+c+".wav","voice","dialogue_stem","01-ya-za",c,provenance="studio/recipes/sound.json + studio/office_mix.py")
 add("sound.office.foley-bed","repo","studio/media/nofoley.wav","mixed_bed","underscoring","01-ya-za",provenance="studio/recipes/sound.json + office_mix.py",reuse="review_required",reason="Mixed music and foley, not isolated effects.")
 add("sfx.printer","repo","studio/two-words/audio/printer.wav","sfx","printer","two-words-probe",provenance="studio/two-words/README.md (Sound original) + score.py",reuse="review_required",reason="Discrete candidate; rights/usage review required.",timing={"fps":30,"start_frame":0,"rms_target_db":-23,"source":"studio/two-words/score.py","derived_effect":{"start_frame":94,"rms_target_db":-27,"source_range_sec":[0.15,1.14],"transform":"reverse stride 2"}})
 for f,episode in (("office","01-ya-za"),("santa3","03-not-a-robot"),("stars4","04-five-stars"),("two-words","two-words-probe")):add("mix."+f,"repo","studio/media/"+f+".wav","mix","final_mix",episode,provenance="Motion Studio scene-bound rendered audio")
 for scene,jobname,root in [("quiet-exit","quiet.json","repo"),("santa3","job.json","repo"),("stars4","job.json","repo"),("two-words","job.json","repo"),("feast6","job.json","youtube"),("tree6","job.json","youtube")]:
  prefix=("studio/" if root=="repo" else "NeuroOffice-E06/studio/")+scene+"/audio/"
  jf=ROOTS[root]/(prefix+jobname)
  if not jf.is_file():continue
  j=read_json(jf);chars=j.get("characters",{})
  for i,l in enumerate(j.get("lines",[]),1):
   speaker=l.get("speaker");character=cid(speaker);voice=l.get("voice") or (chars.get(speaker) or {}).get("voice")
   obs(character,voice,root+":"+prefix+jobname,j.get("model"))
   path=prefix+f"{i:03}-stem.wav"
   if safe_asset(root,path):
    timing=None
    if scene=="two-words" and i in (1,2):timing={"fps":30,"start_frame":(40,112)[i-1],"rms_target_db":-19,"pan":(-.08,.08)[i-1],"source":"studio/two-words/score.py"}
    elif scene in ("santa3","stars4"):
     starts={"santa3":[1.11,5.48,8.52,17.29],"stars4":[1.86,5.18,8.14]}[scene]
     if i<=len(starts):timing={"start_sec":starts[i-1],"source":"studio/"+scene+"/score.py"}
    add(f"voice.{scene}.{i:03}",root,path,"voice","dialogue_line",EPISODES[scene],character,voice,root+":"+prefix+jobname,timing=timing)
  for f in sorted((ROOTS[root]/prefix).glob("*.wav")):
   if f.name in ("score.wav","dialogue.wav","source.wav") or f.name.startswith("music-"):
    kind="music" if f.name.startswith("music-") else "mix"
    add(f"sound.{scene}.{f.stem}",root,prefix+f.name,kind,"underscoring" if kind=="music" else "scene_mix",EPISODES[scene],provenance=root+":"+prefix+" (produced audio)")
 for directory in ("Santa-Sound","Stars-Sound","Tree6-Sound"):
  for f in sorted((youtube/directory).glob("music-*.wav")):add("music."+directory.lower()+"."+f.stem,"youtube",directory+"/"+f.name,"music","underscoring",provenance=directory+" (local Sound export; filename evidence)",reuse="review_required",reason="Existing local music; rights unverified.")
 for name in ("bed-15s","bed-8s","Dialogue-15s","Lines","music-review"):add("sound.feast6."+name.lower(),"youtube","NeuroOffice-E06/studio/feast6/"+name+".wav","mix","scene_mix","06-feast-zip",provenance="E06 produced asset")
 jobs=repo/"tools/tembr/exports/agent-jobs"
 for job in sorted(jobs.iterdir()) if jobs.exists() else []:
  jf=job/"manifest.json"
  if not job.is_dir() or not ID.fullmatch(job.name) or not jf.is_file() or not jf.resolve().is_relative_to(jobs.resolve()):continue
  j=read_json(jf);prefix="tools/tembr/exports/agent-jobs/"+job.name+"/"
  for l in j.get("lines",[]):
   i=l.get("index");f=l.get("file");voice=l.get("voice");character=cid(l.get("speaker"))
   if l.get("status")!="done" or not isinstance(i,int) or not isinstance(f,str) or not re.fullmatch(r"\d{3}-stem\.wav",f):continue
   obs(character,voice,prefix+"manifest.json",j.get("model"))
   timing={k:l[k] for k in ("start_sec","end_sec","duration_sec") if isinstance(l.get(k),(int,float))};timing["source"]=prefix+"manifest.json"
   add(f"voice.tembr.{job.name}.{i:03}","repo",prefix+f,"voice","dialogue_line",job.name,character,voice,prefix+"manifest.json",timing=timing)
  for fmt in ("wav","mp3"):
   file=j.get(fmt)
   if file==f"dialogue.{fmt}":add("mix.tembr."+job.name+"."+fmt,"repo",prefix+file,"mix","dialogue_mix",job.name,provenance=prefix+"manifest.json")
 casting=repo/"tools/tembr/exports/casting-v2/manifest.json";casting_meta=[]
 if casting.is_file():
  j=read_json(casting)
  for voice in VOICE_IDS:
   m=j.get("entries",{}).get(voice,{});status=m.get("status","missing");eid="voice.casting."+voice
   if status=="ready":
    add(eid,"repo","tools/tembr/exports/casting-v2/"+voice+".mp3","voice_reference","casting_sample",voice=voice,provenance="tools/tembr/exports/casting-v2/manifest.json",reuse="preview_only",reason="Fixed test phrase; not production dialogue.",expected_hash=m.get("sha256"))
    if not any(x["id"]==eid for x in entries):status="invalid_or_missing"
   casting_meta.append({"voice":voice,"status":status,"entry_id":eid if status=="ready" else None,"model":j.get("model"),"note":"Audition, not canonical assignment."})
 dup={}
 for e in entries:dup.setdefault(e["asset"]["sha256"],[]).append(e["id"])
 return {"schema_version":1,"title":"NeuroOffice Center audio","roots":{k:str(v) for k,v in ROOTS.items()},"entries":sorted(entries,key=lambda x:x["id"]),"casting":casting_meta,"voice_observations":observations,"duplicate_groups":[v for v in dup.values() if len(v)>1],"warnings":warnings,"policy":{"generation":"disabled","preview":"deliberate click only","reuse":"review required; no automatic reuse of unknown rights"}}
def validate(m,recheck=True):
 errs=[];ids=set()
 if m.get("schema_version")!=1:errs.append("schema version")
 for e in m.get("entries",[]):
  try:
   id=e["id"]
   if not ID.fullmatch(id) or id in ids:errs.append("duplicate/invalid id "+str(id))
   ids.add(id);a=e["asset"];p=safe_asset(a["root"],a["path"])
   if not p:errs.append(id+": missing/outside allowlist");continue
   if not re.fullmatch("[a-f0-9]{64}",a["sha256"]):errs.append(id+": invalid hash")
   if recheck and (p.stat().st_size!=a["bytes"] or sha(p)!=a["sha256"]):errs.append(id+": asset changed")
   d=a["duration_sec"]
   if d is not None and (not isinstance(d,(int,float)) or not math.isfinite(d) or d<=0):errs.append(id+": invalid duration")
   if e["rights"]["status"]!="unknown" or e["reuse"]["status"] not in ("preview_only","scene_specific","review_required"):errs.append(id+": unsupported rights/reuse")
   if e["preview"]!={"allowed":True,"root":a["root"],"path":a["path"]}:errs.append(id+": preview mismatch")
  except (KeyError,TypeError,ValueError,OSError) as exc:errs.append("malformed entry: "+str(exc))
 return errs
def resolve_preview(m,cue_id):
 if not isinstance(cue_id,str) or not ID.fullmatch(cue_id):return None
 e=next((x for x in m.get("entries",[]) if x.get("id")==cue_id),None)
 if not e or e.get("preview",{}).get("allowed") is not True:return None
 a=e["asset"];p=safe_asset(a["root"],a["path"])
 return p if p and p.stat().st_size==a["bytes"] and sha(p)==a["sha256"] else None
def main():
 p=argparse.ArgumentParser(description=__doc__);sub=p.add_subparsers(dest="cmd",required=True)
 sub.add_parser("build");sub.add_parser("validate")
 q=sub.add_parser("select");q.add_argument("--role");q.add_argument("--character");q.add_argument("--voice");q.add_argument("--episode");q.add_argument("--id");q.add_argument("--limit",type=int,default=20)
 q=sub.add_parser("preview");q.add_argument("id");args=p.parse_args()
 if args.cmd=="build":
  m=make_manifest();errors=validate(m)
  if errors:print(dump({"ok":False,"errors":errors}));return 1
  tmp=MANIFEST.with_suffix(".tmp");tmp.write_text(dump(m)+"\n",encoding="utf8");tmp.replace(MANIFEST)
  print(dump({"ok":True,"entries":len(m["entries"]),"warnings":m["warnings"],"duplicates":len(m["duplicate_groups"])}));return 0
 m=read_json(MANIFEST)
 if args.cmd=="validate":
  errs=validate(m);print(dump({"ok":not errs,"entries":len(m["entries"]),"errors":errs}));return bool(errs)
 if args.cmd=="select":
  rows=[e for e in m["entries"] if all(not v or e.get(k)==v for k,v in (("role",args.role),("character_id",args.character),("voice",args.voice),("episode",args.episode),("id",args.id)))]
  print(dump({"matches":len(rows),"entries":rows[:max(0,min(args.limit,100))],"note":"Metadata only; review rights and compatibility before production."}));return 0
 if args.cmd=="preview":
  path=resolve_preview(m,args.id);print(dump({"ok":bool(path),"path":str(path) if path else None,"note":"No playback triggered."}));return 0 if path else 1
if __name__=="__main__":sys.stdout.reconfigure(encoding="utf-8");raise SystemExit(main())
