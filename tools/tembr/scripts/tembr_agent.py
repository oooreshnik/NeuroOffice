"""Tembr agent mode. Dry run by default; --execute is billable."""
import argparse, base64, hashlib, json, pathlib, re, subprocess, sys, urllib.request, urllib.error, wave
ROOT=pathlib.Path(__file__).resolve().parents[1]
STAR_VOICES=set("Aria Roger Sarah Laura Charlie George Callum River Liam Charlotte Alice Matilda Will Jessica Eric Chris Brian Daniel Lily Bill".split())
GOOGLE_VOICES=set("Kore Puck Charon Fenrir Zephyr Aoede Leda Orus Callirrhoe Enceladus Algieba Sulafat".split())
STAR_MODELS={"elevenlabs-tts-v4-turbo","elevenlabs-tts-v4"}
GOOGLE_MODELS={"gemini-3.8-flash-lite-tts","gemini-3.8-flash-tts"}
BASE="http://127.0.0.1:3000"
def fail(s): raise ValueError(s)
def load_job(file):
 j=json.loads(file.read_text(encoding="utf-8-sig"))
 if not isinstance(j,dict):fail("JSON object required")
 name=j.get("id","")
 if not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}",name):fail("id: ASCII letters, numbers, - or _")
 provider=j.get("provider","starimg")
 if provider not in ("starimg","google"):fail("unknown provider")
 models=STAR_MODELS if provider=="starimg" else GOOGLE_MODELS
 voices=STAR_VOICES if provider=="starimg" else GOOGLE_VOICES
 model=j.get("model","elevenlabs-tts-v4-turbo" if provider=="starimg" else "gemini-3.8-flash-lite-tts")
 if model not in models:fail("model not supported")
 profiles=j.get("characters",{})
 if not isinstance(profiles,dict):fail("characters must be an object")
 lines=j.get("lines")
 if not isinstance(lines,list) or not 1<=len(lines)<=60:fail("1–60 lines required")
 norm=[]
 for i,line in enumerate(lines):
  if not isinstance(line,dict):fail(f"invalid line {i+1}")
  speaker=line.get("speaker","")
  if not isinstance(speaker,str) or not speaker or len(speaker)>40:fail(f"invalid speaker {i+1}")
  profile=profiles.get(speaker,{})
  if not isinstance(profile,dict):fail(f"invalid profile {speaker}")
  voice=line.get("voice",profile.get("voice"))
  text=line.get("text","")
  if voice not in voices or not isinstance(text,str) or not text.strip() or len(text)>8000:fail(f"invalid voice/text line {i+1}")
  style=line.get("style",profile.get("style",""))
  if not isinstance(style,str):fail(f"invalid style line {i+1}")
  if provider=="starimg":
   text=re.sub(r"<[^>]+>|\|[^|]+\|"," ",text).strip()
   if not text:fail(f"empty speech after tag removal line {i+1}")
   style=""
  norm.append({"speaker":speaker,"voice":voice,"text":text.strip(),"style":style[:800]})
 chars=sum(len(l["text"]) for l in norm)
 if chars>10000:fail("max 10000 characters")
 return {"id":name,"provider":provider,"model":model,"lines":norm,"characters_count":chars}
def write_json(path,obj):
 tmp=path.with_suffix(".tmp");tmp.write_text(json.dumps(obj,ensure_ascii=False,indent=2),encoding="utf-8");tmp.replace(path)
def request(path,payload):
 req=urllib.request.Request(BASE+path,data=json.dumps(payload,ensure_ascii=False).encode(),headers={"Content-Type":"application/json"})
 with urllib.request.urlopen(req,timeout=110) as r:return r.read()
def synth(job,line):
 if job["provider"]=="starimg":
  result=json.loads(request("/api/starimg/tts",{"model":job["model"],"lines":[{"voice":line["voice"],"text":line["text"]}]}))
  return base64.b64decode(result["audio"][0]),"mp3"
 return request("/api/tts",{"mode":"single","model":job["model"],"voice":line["voice"],"text":line["text"],"language":"ru-RU","style":line["style"]}),"wav"
def run(job,execute,retry):
  folder=ROOT/"exports"/"agent-jobs"/job["id"]; manifest=folder/"manifest.json"
  digest=hashlib.sha256(json.dumps(job,sort_keys=True,ensure_ascii=False).encode()).hexdigest()
  state=json.loads(manifest.read_text(encoding="utf-8")) if manifest.exists() else {"revision":1,"id":job["id"],"fingerprint":digest,"provider":job["provider"],"model":job["model"],"lines":[{"index":i+1,"speaker":l["speaker"],"voice":l["voice"],"chars":len(l["text"]),"status":"pending"} for i,l in enumerate(job["lines"])]}
  if state["fingerprint"]!=digest:fail("Job ID already exists with different content. Use a new id.")
  pending=[item for item in state["lines"] if item["status"]!="done"]
  plan={"job":job["id"],"provider":job["provider"],"model":job["model"],"requests_total":len(job["lines"]),"requests_remaining":len(pending),"characters_remaining":sum(i["chars"] for i in pending),"characters_total":job["characters_count"],"estimated_seconds":round(job["characters_count"]/13.5),"warning":"Provider pricing varies. --execute permits paid requests; no automatic retry."}
  if not execute:print(json.dumps(plan,ensure_ascii=True,indent=2));return
  import imageio_ffmpeg
  ff=imageio_ffmpeg.get_ffmpeg_exe()
  health=json.load(urllib.request.urlopen(BASE+"/api/health",timeout=10))
  if not health.get("providers",{}).get(job["provider"]):fail("Selected provider not configured")
  folder.mkdir(parents=True,exist_ok=True)
  lock=folder/".run.lock"
  try: handle=lock.open("x")
  except FileExistsError:fail("Job is locked. Stop the other runner before manually clearing the lock.")
  try:
   write_json(manifest,state)
   for i,(line,item) in enumerate(zip(job["lines"],state["lines"])):
    if item["status"]=="done":
     if not (folder/item["file"]).is_file():fail("Completed stem missing; not resynthesizing automatically.")
     continue
    if item["status"] in ("requesting","uncertain") and not retry:fail(f"Line {i+1} may already be billed. Inspect provider first; --retry-uncertain explicitly permits another request.")
    item["status"]="requesting";write_json(manifest,state)
    try:
     data,ext=synth(job,line); name=f"{i+1:03d}.{ext}"
     raw=folder/name; raw.write_bytes(data)
     wav=folder/f"{i+1:03d}-stem.wav"
     subprocess.run([ff,"-hide_banner","-loglevel","error","-y","-i",str(raw),"-ac","1","-ar","44100","-c:a","pcm_s16le",str(wav)],check=True)
     with wave.open(str(wav),"rb") as w:duration=w.getnframes()/w.getframerate()
     item.update(status="done",file=wav.name,source=name,duration_sec=round(duration,4));write_json(manifest,state)
    except Exception:
     item["status"]="uncertain";write_json(manifest,state);raise
   dest=folder/"dialogue.wav";stems=[folder/i["file"] for i in state["lines"]]
   start=0
   with wave.open(str(dest),"wb") as w:
    w.setparams((1,2,44100,0,"NONE","not compressed"))
    for n,(stem,item) in enumerate(zip(stems,state["lines"])):
     with wave.open(str(stem),"rb") as r:frames=r.readframes(r.getnframes())
     item["start_sec"]=round(start,4);w.writeframes(frames);start+=len(frames)/88200;item["end_sec"]=round(start,4)
     if n<len(stems)-1:w.writeframes(b"\0"*22050);start+=.25
   mp3=folder/"dialogue.mp3";subprocess.run([ff,"-hide_banner","-loglevel","error","-y","-i",str(dest),"-b:a","192k",str(mp3)],check=True)
   state.update(status="done",wav=dest.name,mp3=mp3.name,duration_sec=round(start,3));write_json(manifest,state)
   print(json.dumps({"status":"done","manifest":str(manifest),"seconds":round(start,3)},ensure_ascii=True))
  finally:
   handle.close();lock.unlink(missing_ok=True)
if __name__=="__main__":
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument("job",type=pathlib.Path);parser.add_argument("--execute",action="store_true");parser.add_argument("--retry-uncertain",action="store_true");a=parser.parse_args()
 try:run(load_job(a.job),a.execute,a.retry_uncertain)
 except Exception as e:print("Tembr agent:",str(e),file=sys.stderr);sys.exit(1)
