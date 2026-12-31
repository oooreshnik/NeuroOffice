"""Read-only stage context builder for NeuroOffice Center (stdlib Python)."""
from __future__ import annotations
import argparse, hashlib, json, os, re, subprocess, sys
from pathlib import Path, PurePosixPath

SCHEMA = "neurooffice.context-catalog.v1"
PACK = "neurooffice.context-pack.v1"
EPISODE_SCHEMA = "neurooffice.episode.v1"
ENGINE = Path(__file__).resolve().parent
DEFAULT_REPO = Path(os.environ.get("NEUROOFFICE_ROOT", str(ENGINE.parents[2])))
CANON_REFS = ["universe/CANON.md", "universe/canon.json", "editorial/TONE.md"]
BASELINE = ["AGENTS.md","memory/CURRENT.md","cast/README.md","cast/manifest.json",*CANON_REFS]
MODES = {
 "scripting": ("Сценарий","scripting.md",["tools/writers-room/README.md",".agents/skills/neurooffice-writers-room/SKILL.md"]),
 "scene": ("Постановка","scene.md",["studio/README.md","studio/NEUROOFFICE.md"]),
 "motion": ("Анимация","motion.md",[".agents/skills/motion-studio/SKILL.md","studio/src/cast/index.cjs"]),
 "audio": ("Звук","audio.md",["tools/tembr/AGENT-MODE.md","studio/recipes/sound.json"]),
 "qa": ("QA / экспорт","qa.md",[".agents/skills/motion-studio/SKILL.md","studio/README.md","editorial/REELS.md"])
}
ALLOWED_TOP={"AGENTS.md","HANDOFF.md","README.md","memory","cast","studio","episodes","editorial","tools",".agents","universe","branding","ideas"}
TEXT_SUFFIX={".md",".json",".cjs",".js",".ts",".py",".txt",".srt"}
MAX_TEXT=1_000_000

def sha(b): return hashlib.sha256(b).hexdigest()
def safe(root:Path, rel:str)->Path:
    if not isinstance(rel,str) or not rel or chr(92) in rel or ":" in rel:
        raise ValueError("Expected repository-relative POSIX path")
    parts=PurePosixPath(rel).parts
    if not parts or ".." in parts or PurePosixPath(rel).is_absolute() or parts[0] not in ALLOWED_TOP:
        raise ValueError("Unsafe source: "+rel)
    if any(p.lower() in {".git",".cache",".venv","node_modules","__pycache__"} or p.lower().startswith(".env") for p in parts):
        raise ValueError("Sensitive/generated source forbidden: "+rel)
    path=(root / Path(*parts)).resolve()
    if not path.is_relative_to(root.resolve()):
        raise ValueError("Source escapes repository: "+rel)
    return path

class Repo:
    def __init__(self, root):
        self.root=Path(root).resolve()
        self.reads={}
        if not (self.root/"cast/manifest.json").is_file(): raise ValueError("Invalid NeuroOffice checkout")
    def exists(self, rel):
        try: return safe(self.root,rel).is_file()
        except ValueError: return False
    def bytes(self, rel):
        path=safe(self.root,rel)
        if path.suffix.lower() not in TEXT_SUFFIX or path.stat().st_size>MAX_TEXT:
            raise ValueError("Not bounded text: "+rel)
        b=path.read_bytes()
        self.reads[rel]={"bytes":len(b),"sha256":sha(b)}
        return b
    def text(self, rel): return self.bytes(rel).decode("utf-8-sig")
    def data(self, rel): return json.loads(self.text(rel))
    def ref(self, rel):
        path=safe(self.root,rel)
        return {"path":rel,"exists":path.is_file(),"bytes":path.stat().st_size if path.is_file() else None}
    def revision(self):
        env=dict(os.environ,GIT_OPTIONAL_LOCKS="0")
        def get(*args):
            try:
                p=subprocess.run(["git","--no-optional-locks","-C",str(self.root),*args],capture_output=True,text=True,encoding="utf-8",errors="replace",env=env,timeout=10)
                return p.stdout.strip() if p.returncode==0 else None
            except (OSError,subprocess.TimeoutExpired): return None
        dirty=get("status","--porcelain","--untracked-files=no")
        return {"commit":get("rev-parse","HEAD"),"branch":get("branch","--show-current"),"tracked_changes":None if dirty is None else bool(dirty),"worktree":"read-only snapshot of local checkout; not necessarily main"}

def canon(repo):
    """Current approved universe only; old checkouts may lack these files."""
    if not repo.exists("universe/canon.json"):
        return None
    d=repo.data("universe/canon.json")
    if d.get("status")!="approved_foundation":
        return None
    fields=("schema_version","decision_date","status","source","premise","permanent_cast_ids",
            "reserved_guest_ids","guest_policy","formats","legacy_short_ids","development_draft","production_engine","editorial_tone")
    result={k:d[k] for k in fields if k in d}
    result["references"]=[repo.ref(p) for p in CANON_REFS]
    return result


def story_format(i, rel):
    """Do not classify old archives or finished footage by length alone."""
    if rel.startswith("editorial/shorts-66/"):
        return {"format":"short_sketch","format_source":"editorial/shorts-66/index.json",
                "aspect_ratio":i.get("aspect_ratio")}
    fmt=i.get("format")
    return {"format":fmt if isinstance(fmt,str) else None,
            "format_source":rel if isinstance(fmt,str) else None,
            "aspect_ratio":i.get("aspect_ratio")}


def links(text): return re.findall(r"\[([^\]]+)\]\(([^\s)]+)\)",text)
def strip_anchor(path): return path.split("?",1)[0].split("#",1)[0]
def episodes(repo):
    result=[]
    legacy_shorts=set((canon(repo) or {}).get("legacy_short_ids",[]))
    journal=repo.text("editorial/REELS.md") if repo.exists("editorial/REELS.md") else ""
    for line in repo.text("episodes/README.md").splitlines():
        cells=[s.strip() for s in line.strip("|").split("|")]
        if len(cells)<5 or not re.match(r"\[\d\d ",cells[0]): continue
        label,folder=links(cells[0])[0]; folder=strip_anchor(folder).strip("/")
        if not re.fullmatch(r"\d\d-[a-z0-9-]+",folder):continue
        prefix="episodes/"+folder
        paths=[]
        for cell in cells[1:4]:
            for _,rel in links(cell):
                rel=strip_anchor(rel)
                if rel.startswith(folder+"/"): paths.append("episodes/"+rel)
        source=None
        for _,rel in links(cells[4]):
            rel=strip_anchor(rel).rstrip("/")
            if rel.startswith("../studio/"):source=rel[3:]
        project=None; workdir=None
        if source:
            if source.endswith(".json"):project=source
            else:
                workdir=source
                candidate="studio/projects/"+PurePosixPath(source).name+".json"
                if repo.exists(candidate):project=candidate
        notes=next((ln.strip("|").split("|")[-1].strip() for ln in journal.splitlines() if "(../"+prefix+"/)" in ln and len(ln.split("|"))==5),None)
        duration_search=re.search(r"(\d+)\s*с",cells[1])
        duration=int(duration_search.group(1)) if duration_search else None
        row={"id":"episode:"+folder,"slug":folder,"title":label,"duration_seconds":duration,"format":"short_sketch" if folder in legacy_shorts else None,"format_source":"universe/canon.json" if folder in legacy_shorts else None,"publication_status":notes,"publication_source":"editorial/REELS.md" if notes else None,"source_directory":workdir,"project":project,"readme":repo.ref(prefix+"/README.md"),"materials":[repo.ref(x) for x in paths],"sources_state":"project" if project else ("directory" if workdir else "not transferred")}
        result.append(row)
    return result

def packets(repo, code=None):
    if code is None:
        for path in sorted((repo.root/"tools/writers-room/data/scripts-13").glob("[0-9][0-9].json")):
            rel = path.relative_to(repo.root).as_posix()
            yield rel, rel[:-5]+".md", repo.data(rel)
    folder = "editorial/shorts-66"
    index = f"{folder}/index.json"
    if not repo.exists(index):
        return
    for block in repo.data(index)["blocks"]:
        if code is not None and code not in block["items"]:
            continue
        if not re.fullmatch(r"theme-[0-9]{2}\.json", block["file"]):
            raise ValueError("Invalid story file")
        rel = f"{folder}/{block['file']}"
        group = repo.data(rel)
        for key in block["items"]:
            if code is None or key == code:
                yield rel, f"{folder}/READING.md", group[key]

def stories(repo):
    out=[]
    for rel, markdown, d in packets(repo):
        origin=d.get("origin",{}); ideas=d.get("ideas",[])
        if not origin.get("id") or not isinstance(origin.get("version"),int) or len(ideas)!=1:raise ValueError("Invalid story envelope: "+rel)
        i=ideas[0]; sid=origin["id"]; v=origin["version"]
        out.append({"id":f"story:{sid}:v{v}","origin_id":sid,"version":v,"title":i.get("title"),"duration_seconds":i.get("duration"),"status":origin.get("status","unknown"),"characters":i.get("characters",[]),"source":rel,"markdown":repo.ref(markdown),"feedback_count":len(d.get("feedback",[])),"needs_completion":d.get("needs_completion",[]),**story_format(i,rel)})
    return out

def characters(repo):
    out=[]
    approved=canon(repo) or {}
    for c in repo.data("cast/manifest.json")["characters"]:
        participation=c.get("participation")
        if participation is None:
            # Older manifest against the approved canon: these IDs are explicit, not guessed.
            if c["id"] in approved.get("permanent_cast_ids",[]):participation="regular"
            elif c["id"] in approved.get("reserved_guest_ids",[]):participation="guest"
        out.append({"id":"character:"+c["id"],"character_id":c["id"],"name":c["name"],"role":c.get("role"),"group":c.get("group"),"participation":participation,"status":c.get("status","unknown"),"asset_state":c.get("asset_state","unknown"),"summary":c.get("summary"),"passport":repo.ref(c["page"]),"portrait":repo.ref(c["portrait"]),"source_files":[repo.ref(s.split("#",1)[0]) for s in dict.fromkeys(c.get("source_files",[])) if not s.startswith("http")],"voice":c.get("voice")})
    return out

def read_motion(root:Path, character_id:str):
    found=[]
    for group in ["robots","humans"]:
        p=root/"motion-library-drafts"/group/"manifest.json"
        if not p.is_file():continue
        if not p.resolve().is_relative_to(root.resolve()) or p.stat().st_size>MAX_TEXT:continue
        try:
            data=json.loads(p.read_text("utf-8")); chars=data.get("characters",{})
            item=chars.get(character_id,{}) if isinstance(chars,dict) else next((x for x in chars if x.get("id")==character_id or x.get("character_id")==character_id),{})
            clips=item.get("clips",[]) if isinstance(item,dict) else []
            if isinstance(clips,list) and clips:
                found.append({"source":p.relative_to(root).as_posix(),"character_id":character_id,"clips":[{"id":x.get("id"),"status":x.get("status","unknown"),"duration_frames":x.get("duration_frames",x.get("durationFrames",x.get("frames"))),"fps":x.get("fps"),"module":x.get("module"),"compatibility":x.get("compatibility")} for x in clips if isinstance(x,dict) and isinstance(x.get("id"),str)]})
        except (OSError,ValueError,TypeError):continue
    return found

def catalog(repo):
    return {"schema":SCHEMA,"source_revision":repo.revision(),"source_root":".","canon":canon(repo),"episodes":episodes(repo),"stories":stories(repo),"characters":characters(repo),"stages":[{"id":"stage:"+k,"key":k,"label":v[0],"instructions":"instructions/"+v[1],"sources":[repo.ref(p) for p in v[2]]} for k,v in MODES.items()],"limitations":["Local checkout only; no publish/approval inference or provider calls.","Stories are proposed unless their source origin explicitly states otherwise.","Motion/voice readiness comes from cast manifest, not inferred from portraits.","02 has standalone source directory; 05 has no transferred editable sources.","Publication states are verbatim dated journal, not live platform checks."]}

def selected(repo, episode, story, stage, char_ids, shot):
    if not (episode or story or char_ids):raise ValueError("Choose --episode, --story, or --character")
    # A numeric scene code reads only the archive file or the matching thematic block.
    current_canon=canon(repo)
    ep=next((e for e in episodes(repo) if episode in {e["slug"],e["id"]}),None) if episode else None
    if episode and not ep:raise ValueError("Unknown episode; use catalog")
    chars=characters(repo)
    wanted=[]
    for cid in char_ids:
        row=next((c for c in chars if cid in {c["id"],c["character_id"],c["name"]}),None)
        if not row:raise ValueError("Unknown character: "+cid)
        if row not in wanted:wanted.append(row)
    story_row=None
    if story:
        if re.fullmatch(r"[01][0-9]",story):
            rel=f"tools/writers-room/data/scripts-13/{story}.json"
            d=repo.data(rel)
        else:
            code = story[1:] if re.fullmatch(r"[СC][0-9]{2}",story) else None
            for rel, _, d in packets(repo, code):
                origin = d["origin"]
                if code or story in (origin["id"], f"story:{origin['id']}:v{origin['version']}"):
                    break
            else:
                raise ValueError("Unknown story")
        o=d["origin"];i=d["ideas"][0]
        story_row={"id":f"story:{o['id']}:v{o['version']}","status":o.get("status"),"source":rel,"title":i.get("title"),"duration":i.get("duration"),"hook":i.get("hook"),"beats":i.get("beats"),"punchline":i.get("punchline"),**story_format(i,rel)}
    project=None;cuts=[];clip_refs=[];refs=[]
    def ref(p):
        if p and p not in [r["path"] for r in refs]:refs.append(repo.ref(p))
    for p in ["AGENTS.md","memory/CURRENT.md","cast/manifest.json",*MODES[stage][2]]:ref(p)
    for p in CANON_REFS:
        if repo.exists(p):ref(p)
    if ep:
        ref(ep["readme"]["path"])
        for p in ep["materials"]:ref(p["path"])
        if ep["project"] and repo.exists(ep["project"]):
            p=repo.data(ep["project"]);ref(ep["project"])
            project={k:p.get(k) for k in ["id","scene","title","fps","sourceFrames","music","backdrop"]}
            project["path"]=ep["project"]
            project["cast_manifest"]="cast/manifest.json"
            raw=p.get("cuts",[])
            cuts=[{"id":f"cut-{n:02}","name":c.get("name"),"from":c.get("from"),"to":c.get("to"),"length":c.get("length"),"camera":c.get("camera")} for n,c in enumerate(raw,1)]
            scene=p.get("scene")
            if isinstance(scene,str) and re.fullmatch(r"[a-zA-Z0-9-]+",scene):
                project["scene_path"]="studio/src/scenes/"+scene+".cjs";ref(project["scene_path"])
        if ep["source_directory"]:
            candidates=["README.md","BRIEF.md","script.md","brief.json"] if stage in {"scene","scripting","motion"} else ["README.md","audio/job.json","audio/quiet.json","score.py"] if stage=="audio" else ["README.md","verify.py"]
            for name in candidates:
                p=ep["source_directory"]+"/"+name
                if repo.exists(p):ref(p)
    if shot:
        cuts=[c for c in cuts if c["id"]==shot]
        if not cuts:raise ValueError("Unknown shot or no editable project")
    if story_row:
        ref(story_row["source"])
        if story_row["format_source"]:ref(story_row["format_source"])
    for c in wanted:
        ref(c["passport"]["path"]);ref(c["portrait"]["path"])
        for f in c["source_files"]:
            p=f["path"]
            if (stage in {"motion","scene"} and p.endswith((".cjs",".svg"))) or (stage=="audio" and p.endswith((".wav",".mp3",".json"))):ref(p)
        if stage=="motion":clip_refs+=read_motion(ENGINE.parent,c["character_id"])
    problems=[]
    if ep and stage in {"scene","motion"} and not ep["project"]:problems.append("No editable project JSON mapped; consult exact source directory; do not recreate missing source.")
    if story_row and stage!="scripting" and story_row.get("status")!="approved":problems.append("Story not approved in source; require author confirmation before production.")
    for c in wanted:
        if stage=="motion" and c["asset_state"]!="animated":problems.append(c["character_id"]+": canonical asset "+str(c["asset_state"])+"; do not claim arbitrary rig motions.")
    for r in refs:
        if not r["exists"]:problems.append("Missing source: "+r["path"])
    if stage=="motion" and wanted and not clip_refs:problems.append("No matching motion registry entry; native motion availability not verified.")
    for clipset in clip_refs:
        if not any(c["status"]=="ready" for c in clipset["clips"]):problems.append(clipset["character_id"]+": no ready draft motion clips; proposed ≠ ready.")
    # Versioned episode manifest: hashes only for source texts already read; raw media unchanged.
    revision=repo.revision()
    manifest={"schema":EPISODE_SCHEMA,"episode_id":ep["id"] if ep else None,"version":"snapshot:"+revision["commit"][:12] if revision["commit"] else "unversioned","approved_story_id":story_row["id"] if story_row and story_row["status"]=="approved" else None,"canon":current_canon,"format":story_row["format"] if story_row else (ep["format"] if ep else None),"story":story_row,"stage":stage,"cast_ids":[c["character_id"] for c in wanted],"cast_participation":{c["character_id"]:c["participation"] for c in wanted},"duration_frames":project.get("sourceFrames") if project else None,"fps":project.get("fps") if project else None,"resolution":None,"project":project,"shots":cuts,"motion_registry":clip_refs,"sources":refs,"source_revision":revision,"limitations":["Cast selection is explicit, not full episode roster.","No guessed resolution or story approval.","Draft clips need integration/author QA.","Historical format only if explicitly classified by approved canon or source; no approval inference.","Guest selection is not author approval for a new production."]}
    return manifest,wanted,problems

def render_context(manifest, chars, problems):
    stage=manifest["stage"]
    lines=["# NeuroOffice stage context v1",f"Этап: {MODE_NAMES[stage]}","Материалы: локальный снимок; сверить canonical AGENTS.md и свежую память перед правками. Не менять текущую ветку, мастера, канон, не публиковать, не вызывать платные сервисы.","", (ENGINE/"instructions"/MODES[stage][1]).read_text("utf-8").strip(),""]
    current=manifest.get("canon")
    if current:
        lines.append("## Current approved universe (not story approval)")
        lines.append("Canon: universe/CANON.md; machine-readable rules: universe/canon.json")
        lines.append("Premise: "+str(current.get("premise","")))
        if current.get("editorial_tone"):
            lines.append("Editorial tone: "+json.dumps(current["editorial_tone"],ensure_ascii=False,separators=(",",":")))
        lines.append("Formats: "+json.dumps(current.get("formats",{}),ensure_ascii=False,separators=(",",":")))
        lines.append("Permanent cast IDs: "+", ".join(current.get("permanent_cast_ids",[])))
        lines.append("Reserved guests, episodic only and requiring explicit approval: "+", ".join(current.get("reserved_guest_ids",[])))
        lines.append("Guest policy: "+str(current.get("guest_policy",""))+". Selection is not approval; preserve archived story statuses.")
        lines.append("Selected format: "+str(manifest.get("format") or "unknown / not recorded; do not infer"))
        lines.append("")
    if manifest["episode_id"]:lines.append("Выпуск: "+manifest["episode_id"])
    if manifest["story"]:lines.append("Сценарий (исходный статус): "+json.dumps(manifest["story"],ensure_ascii=False,separators=(",",":")))
    if manifest["project"]:lines.append("Проект: "+json.dumps(manifest["project"],ensure_ascii=False,separators=(",",":")))
    if manifest["shots"]:lines.append("Выбранные планы: "+json.dumps(manifest["shots"],ensure_ascii=False,separators=(",",":")))
    for c in chars:
        lines.append("Персонаж: "+json.dumps({k:c.get(k) for k in ["character_id","name","role","participation","status","asset_state","summary","voice"] if k!="voice" or stage=="audio"},ensure_ascii=False,separators=(",",":")))
    for clips in manifest["motion_registry"]:
        ready=[c["id"] for c in clips["clips"] if c["status"]=="ready"]
        lines.append(f"Библиотека {clips['character_id']} (черновой исходник {clips['source']}): ready: "+(", ".join(ready) or "нет; только proposed"))
    lines+=["","Открывай исходники точечно по задаче:"]+[f"- {r['path']}"+(" (нет)" if not r["exists"] else "") for r in manifest["sources"]]
    if problems:lines+=["","Блокеры:"]+["- "+p for p in problems]
    return "\n".join(lines)+"\n"

MODE_NAMES={k:v[0] for k,v in MODES.items()}
def counts(b):return {"bytes":len(b),"words_whitespace":len(b.decode("utf-8-sig").split())}
def metrics(repo, context):
    available=[p for p in BASELINE if repo.exists(p)]
    baseline=b"\n".join(repo.bytes(p) for p in available)
    base=counts(baseline); out=counts(context.encode("utf-8"))
    return {"baseline":base,"baseline_files":available,"emitted_context":out,"byte_reduction_percent":round((1-out["bytes"]/base["bytes"])*100,2) if base["bytes"] else None,"word_reduction_percent":round((1-out["words_whitespace"]/base["words_whitespace"])*100,2) if base["words_whitespace"] else None,"provider_tokens":None,"provider_savings":None,"note":"Comparison of exact text bytes and whitespace words only; baseline is broad context and available current canon files, not actual provider prompt, and referenced follow-up reads are excluded from emitted context."}

def output_path(path):
    path=Path(path).resolve()
    if not path.is_relative_to(ENGINE):raise ValueError("Outputs must remain inside context-engine")
    return path

def save(path,obj):
    path=output_path(path);path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_name(path.name+".tmp")
    tmp.write_text(json.dumps(obj,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    tmp.replace(path)

def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo",default=str(DEFAULT_REPO))
    sub=p.add_subparsers(dest="command",required=True)
    cat=sub.add_parser("catalog");cat.add_argument("--output",default=str(ENGINE/"catalog.json"))
    for name in ["build","preflight"]:
        q=sub.add_parser(name);q.add_argument("--episode");q.add_argument("--story");q.add_argument("--stage",choices=MODES,required=True);q.add_argument("--character",action="append",default=[]);q.add_argument("--shot");q.add_argument("--out",default=str(ENGINE/"example"))
    a=p.parse_args(argv);repo=Repo(a.repo)
    if a.command=="catalog":
        d=catalog(repo);save(a.output,d);print(json.dumps({"episodes":len(d["episodes"]),"stories":len(d["stories"]),"characters":len(d["characters"]),"output":str(a.output)},ensure_ascii=False));return 0
    m,c,problems=selected(repo,a.episode,a.story,a.stage,a.character,a.shot)
    report={"schema":"neurooffice.preflight.v1","mode":"read-only dry-run","ok":not problems,"blockers":problems,"inputs":m["sources"],"source_revision":m["source_revision"],"reads":dict(repo.reads),"side_effects":"none in canonical checkout; no rendering/provider call"}
    if a.command=="preflight":print(json.dumps(report,ensure_ascii=False,indent=2));return 0 if not problems else 2
    out=output_path(a.out);out.mkdir(parents=True,exist_ok=True)
    ctxt=render_context(m,c,problems)
    save(out/"episode.json",m);save(out/"preflight.json",report);save(out/"metrics.json",metrics(repo,ctxt))
    (out/"context.md").write_text(ctxt,encoding="utf-8")
    print(json.dumps({"output":str(out),"blockers":problems,"context_bytes":len(ctxt.encode("utf-8"))},ensure_ascii=False))
    return 0 if not problems else 2

if __name__=="__main__":
    try: sys.exit(main())
    except (ValueError,OSError,KeyError,TypeError,json.JSONDecodeError) as e:
        print("ERROR:",e,file=sys.stderr);sys.exit(1)
