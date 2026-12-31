"""Offline native Lottie scene assembly; no master overwrite or implicit audio generation."""
import argparse
import hashlib
import json
import os
import re
import subprocess as sp
import tempfile
from pathlib import Path
import imageio_ffmpeg as ff

SCHEMA = "neurooffice.longform.v1"
ALLOWED_FPS = (24, 25, 30, 50, 60)

def fail(message):
    raise ValueError(message)

def sha(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()

def safe(root, rel, suffixes, exists=True):
    if not isinstance(rel, (str, Path)):
        fail("Expected project-relative path")
    name = str(rel).replace("\\", "/")
    if not name or ":" in name or name.startswith("/") or any(x in ("", ".", "..") for x in name.split("/")):
        fail("Unsafe project path")
    p = root.joinpath(*name.split("/"))
    if p.suffix.lower() not in suffixes or not p.resolve().is_relative_to(root):
        fail("Path/extension outside project scope")
    if any(q.is_symlink() for q in (p, *p.parents) if q != root and q.is_relative_to(root)):
        fail("Symlink paths are not permitted")
    if exists and not p.is_file():
        fail("Missing file: " + name)
    return p

def integer(x):
    return type(x) is int

def read_document(p, w, h, fps, frames):
    a = json.loads(p.read_text(encoding="utf-8-sig"))
    if not isinstance(a, dict) or a.get("ip") != 0 or a.get("op") != frames or a.get("fr") != fps or a.get("w") != w or a.get("h") != h:
        fail("Lottie canvas, fps or duration mismatch: " + p.name)
    if frames > min(3600, fps*60):
        fail("Scene exceeds native document limit")
    if not isinstance(a.get("layers"), list) or not a["layers"]:
        fail("Scene must have layers")
    # Use the same native validator for pre-rendered sources, not only cache misses.
    validator=Path(__file__).resolve().parents[1]/"lib"/"exports.mjs"
    code="import fs from 'node:fs'; import {pathToFileURL} from 'node:url'; const {validateAnimation}=await import(pathToFileURL(process.argv[1]).href); validateAnimation(JSON.parse(fs.readFileSync(process.argv[2],'utf8').replace(/^\\uFEFF/,'')));"
    result=sp.run(["node","--input-type=module","-e",code,str(validator),str(p)],stdout=sp.DEVNULL,stderr=sp.PIPE)
    if result.returncode: fail("Native Lottie validation failed: "+p.name)
    if any(x.get("p") or x.get("u") for x in a.get("assets", []) if isinstance(x, dict)):
        fail("External/raster assets are outside this native workflow")

def load(manifest, smoke=False):
    root = manifest.resolve().parent
    a = json.loads(manifest.read_text(encoding="utf-8-sig"))
    if not isinstance(a, dict) or a.get("schema") != SCHEMA:
        fail("Invalid longform schema")
    w,h,fps = (a.get(k) for k in ("width","height","fps"))
    if not all(integer(x) for x in (w,h,fps)) or not 16 <= w <= 3840 or not 16 <= h <= 2160 or w % 2 or h % 2 or w*9 != h*16 or fps not in ALLOWED_FPS:
        fail("Require exact even 16:9 canvas and supported integer fps")
    if not smoke and (w,h) != (1920,1080):
        fail("Production canvas must be 1920x1080")
    rows = a.get("scenes")
    if not isinstance(rows,list) or not 2 <= len(rows) <= 120:
        fail("Require 2–120 separate scenes")
    ids=set(); scenes=[]; total=0
    for row in rows:
        if not isinstance(row,dict): fail("Invalid scene")
        sid=row.get("id"); frames=row.get("frames")
        if not isinstance(sid,str) or not re.fullmatch(r"[a-zA-Z0-9][a-zA-Z0-9_-]{0,63}",sid) or sid in ids:
            fail("Invalid/duplicate scene ID")
        ids.add(sid)
        if not integer(frames) or not 1 <= frames <= min(3600,60*fps):
            fail("Invalid native scene frame count")
        p=safe(root,row.get("animation"),{".json"})
        read_document(p,w,h,fps,frames)
        digest=sha(p)
        if "animation_sha256" in row and row["animation_sha256"]!=digest: fail("Animation digest mismatch: "+sid)
        video=None
        if row.get("video") is not None:
            video=safe(root,row["video"],{".mp4"})
            if row.get("animation_sha256")!=digest or row.get("video_sha256")!=sha(video):
                fail("Explicit rendered video requires matching animation/video SHA256: "+sid)
        scenes.append({"id":sid,"source":p,"video":video,"frames":frames,"animation_sha256":digest})
        total+=frames
    seconds=total/fps
    if not ((0<seconds<=60) if smoke else (180<=seconds<=300)):
        fail("Smoke must be <=60s; production must be 180–300s")
    audio=None; mix=a.get("audio")
    if mix is not None:
        if not isinstance(mix,dict): fail("audio must be null or a file object")
        audio=safe(root,mix.get("file"),{".wav",".flac",".m4a",".mp3",".ogg"})
        if "sha256" in mix and mix["sha256"]!=sha(audio): fail("Audio digest mismatch")
    elif not smoke: fail("Production requires supplied global audio mix")
    return root,w,h,fps,total,scenes,audio

def ff_run(args, capture=False):
    command=[ff.get_ffmpeg_exe(),"-hide_banner","-nostdin",*map(str,args)]
    r=sp.run(command,stdout=sp.PIPE if capture else sp.DEVNULL,stderr=sp.PIPE,check=False)
    if r.returncode:
        raise RuntimeError("FFmpeg failed: "+r.stderr.decode(errors="replace")[-1500:])
    return (r.stdout or b"").decode(errors="replace"),r.stderr.decode(errors="replace")

def decode_video(p,w,h,fps,frames):
    progress,log=ff_run(["-v","info","-xerror","-protocol_whitelist","file,pipe","-i",p,"-map","0:v:0","-an","-vf","showinfo","-fps_mode","passthrough","-f","null","-","-progress","pipe:1","-nostats"],True)
    found=re.search(r"Stream #0:\d+[^\n]*Video:[^\n]*?\b(\d{2,5})x(\d{2,5})\b[^\n]*?([\d.]+) fps",log)
    counts=re.findall(r"(?m)^frame=(\d+)",progress)
    if not found or tuple(map(int,found.groups()[:2]))!=(w,h) or float(found[3])!=fps or not counts or int(counts[-1])!=frames:
        fail("Decoded video dimensions/fps/frame count mismatch: "+p.name)
    points=re.findall(r"\bn:\s*(\d+)\s+pts:\s*\S+\s+pts_time:\s*([\d.eE+-]+).*?\bs:(\d+)x(\d+)",log)
    if len(points)!=frames or any(int(i)!=n or abs(float(t)-n/fps)>.0005 or (int(x),int(y))!=(w,h) for n,(i,t,x,y) in enumerate(points)):
        fail("Decoded frame cadence or canvas mismatch: "+p.name)
    return int(counts[-1])

def check_audio(p,seconds,fps):
    progress,_=ff_run(["-v","error","-xerror","-protocol_whitelist","file,pipe","-i",p,"-map","0:a:0","-vn","-f","null","-","-progress","pipe:1","-nostats"],True)
    times=re.findall(r"(?m)^out_time_us=(\d+)",progress)
    if not times or abs(int(times[-1])/1_000_000-seconds)>max(.025,1/fps):
        fail("Audio duration differs from timeline by more than one frame")

def validate(manifest,smoke=False):
    root,w,h,fps,total,scenes,audio=load(manifest,smoke)
    for s in scenes:
        if s["video"]: decode_video(s["video"],w,h,fps,s["frames"])
    if audio: check_audio(audio,total/fps,fps)
    return {"schema":SCHEMA,"mode":"smoke" if smoke else "production","width":w,"height":h,"fps":fps,"frames":total,"seconds":total/fps,"scene_count":len(scenes),"audio":audio is not None}

def assemble(manifest,out,smoke=False,cache_dir=None,reencode=False):
    root,w,h,fps,total,scenes,audio=load(manifest,smoke)
    dest=safe(root,out,{".mp4"},False)
    if dest.exists() or not dest.parent.is_dir(): fail("Output exists or parent directory missing")
    if any(s["video"]==dest for s in scenes): fail("Output aliases source video")
    if audio: check_audio(audio,total/fps,fps)
    cache=None
    supplied=[s["id"] for s in scenes if s["video"]]
    for s in scenes:
        if not s["video"]:
            if cache is None:
                from scene_cache import SceneCache
                cd=root/(cache_dir or ".scene-cache")
                if not cd.resolve().is_relative_to(root): fail("Cache outside project")
                cache=SceneCache(cache_dir=cd,project_root=root)
            s["video"]=cache.render_scene(source=s["source"],width=w,height=h,fps=fps,frames=s["frames"]).path
        if sha(s["source"])!=s["animation_sha256"]: fail("Animation changed mid-build")
        decode_video(s["video"],w,h,fps,s["frames"])
    # Avoid shell quoting and concat-list injection: each path is its own arg.
    with tempfile.TemporaryDirectory(prefix=".longform-",dir=dest.parent) as temp:
        target=Path(temp)/"master.mp4"
        args=["-v","error","-xerror","-n"]
        n=len(scenes)
        if reencode:
            for s in scenes:
                args += ["-protocol_whitelist","file,pipe","-i",s["video"]]
            if audio: args+=["-protocol_whitelist","file,pipe","-i",audio]
            filt="".join(f"[{i}:v:0]setpts=PTS-STARTPTS[v{i}];" for i in range(n))+"".join(f"[v{i}]" for i in range(n))+f"concat=n={n}:v=1:a=0[v]"
            args+=["-filter_complex_threads","2","-filter_complex",filt,"-map","[v]","-c:v","libx264","-pix_fmt","yuv420p","-preset","veryfast","-crf","18","-threads","3","-r",fps]
            audio_index=n
        else:
            # Generated ASCII relative names only. Pin verified local sources via hardlinks.
            # No concat-list user strings and no implicit quality downgrade.
            listing=Path(temp)/"scenes.ffconcat"
            lines=["ffconcat version 1.0"]
            for i,s in enumerate(scenes):
                name=f"scene-{i:03d}.mp4"
                os.link(s["video"],Path(temp)/name)
                lines.append("file "+name)
            listing.write_text("\n".join(lines)+"\n",encoding="ascii")
            args+=["-protocol_whitelist","file,pipe","-f","concat","-safe","1","-i",listing]
            if audio: args+=["-protocol_whitelist","file,pipe","-i",audio]
            args+=["-map","0:v:0","-c:v","copy"]
            audio_index=1
        if audio:args+=["-map",f"{audio_index}:a:0","-c:a","aac","-ar","48000","-ac","2","-b:a","192k"]
        else:args+=["-an"]
        args+=["-movflags","+faststart",target]
        ff_run(args)
        decode_video(target,w,h,fps,total)
        if audio:check_audio(target,total/fps,fps)
        # Atomic no-clobber publication in same filesystem. Never replace a master.
        os.link(target,dest)
    return {"ok":True,"mode":"smoke" if smoke else "production","video_encoding":"reencode-crf18" if reencode else "stream-copy","source_relation":"native-cache" if not supplied else "mixed/supplied: explicit pre-rendered inputs are hashes/metadata only, not verified as render of JSON","externally_supplied_scenes":supplied,"frames":total,"seconds":total/fps,"output":str(dest),"cache":cache.stats if cache else None}

def main():
    cli=argparse.ArgumentParser(description=__doc__)
    sub=cli.add_subparsers(dest="command",required=True)
    for cmd in ("validate","assemble"):
        p=sub.add_parser(cmd);p.add_argument("manifest",type=Path);p.add_argument("--smoke",action="store_true")
        if cmd=="assemble":p.add_argument("--out",required=True);p.add_argument("--cache");p.add_argument("--reencode",action="store_true",help="Explicit lossy re-encode instead of default stream copy")
    a=cli.parse_args()
    result=validate(a.manifest,a.smoke) if a.command=="validate" else assemble(a.manifest,a.out,a.smoke,a.cache,a.reencode)
    print(json.dumps(result,ensure_ascii=False,indent=2))

if __name__=="__main__": main()
