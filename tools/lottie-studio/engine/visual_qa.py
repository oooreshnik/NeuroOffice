"""Read-only, deterministic visual QA of a rendered video (never Studio screenshots).

Dependencies: imageio-ffmpeg (or explicit --ffmpeg), numpy, Pillow.
Times are seconds relative to the first decoded video frame. Findings are review
candidates, not automatic artistic rejection.
"""
from __future__ import annotations

import argparse
import bisect
import json
import hashlib
import math
import re
import statistics
import subprocess as sp
import tempfile
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

LIMITATIONS = [
    "Human review of actual playback is mandatory; a contact sheet is not approval.",
    "Black and near-static intervals are review candidates, including deliberate pauses, fades or dark scenes.",
    "The tool does not evaluate anatomy, acting, lip-sync, composition, narrative, or visual continuity automatically.",
    "Black and freeze estimates use a downsampled 96x96 raster; motion within small regions may be missed.",
    "Audio sample peaks are not true peaks or proof of clipping, and do not assess dialogue/music balance.",
    "Only the first decoded video and first audio stream are analyzed; other streams are not assessed.",
]
SCAN_SIZE = 96
MAX_FRAMES = 250_000
BLACK_LUMA = 16
BLACK_FRACTION = .98
FREEZE_MEAN = .40
FREEZE_P95 = 2.
FREEZE_SECONDS = .8
BLACK_SECONDS = .15


def executable(explicit=None):
    if explicit:
        return str(explicit)
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def read_exact(stream, size):
    parts = bytearray()
    while len(parts) < size:
        chunk = stream.read(size-len(parts))
        if not chunk:
            break
        parts.extend(chunk)
    if not parts:
        return None
    if len(parts) != size:
        raise RuntimeError(f"Incomplete decoded frame: {len(parts)}/{size} bytes")
    return bytes(parts)


def pipe_frames(command, size, callback, max_frames=MAX_FRAMES):
    """Decode bounded raw pixel records, preserve stderr without pipe deadlock."""
    with tempfile.TemporaryFile() as logs:
        with sp.Popen(command, stdout=sp.PIPE, stderr=logs, stdin=sp.DEVNULL) as proc:
            count = 0
            try:
                while (data := read_exact(proc.stdout, size)) is not None:
                    if count >= max_frames:
                        raise ValueError(f"Decoded frame limit exceeded ({max_frames})")
                    callback(count, data)
                    count += 1
            except BaseException:
                proc.kill()
                raise
            finally:
                proc.stdout.close()
            code = proc.wait()
        logs.seek(0)
        log = logs.read().decode("utf-8", errors="replace")
    if code != 0:
        tail = "\n".join(log.splitlines()[-8:])
        raise RuntimeError(f"FFmpeg decode failed ({code}):\n{tail}")
    return count, log


def parse_video_log(log, count):
    # The input stream header describes coded dimensions; showinfo describes
    # actual decoded/display dimensions, including any auto-rotation.
    input_video = next((line for line in log.splitlines()
                        if re.search(r"Stream #0:\d+.*Video:", line)), "")
    dimensions = re.search(r"\b([1-9]\d{1,4})x([1-9]\d{1,4})\b", input_video)
    nominal = re.search(r"([0-9.]+) fps\b", input_video)
    container = re.search(r"Duration:\s*(\d+):(\d+):([\d.]+)", log)
    duration = (int(container[1])*3600+int(container[2])*60+float(container[3])) if container else None
    info = {}
    for line in log.splitlines():
        if "showinfo" not in line or "pts_time:" not in line:
            continue
        row = re.search(r"\bn:\s*(\d+).*?\bpts_time:\s*([+\-\d.eE]+)", line)
        size = re.search(r"\bs:(\d+)x(\d+)", line)
        frame_duration = re.search(r"\bduration_time:\s*([+\-\d.eE]+)", line)
        if row and size:
            try:
                info[int(row[1])] = (float(row[2]), int(size[1]), int(size[2]),
                                     float(frame_duration[1]) if frame_duration else None)
            except ValueError:
                pass
    if len(info) != count or sorted(info) != list(range(count)):
        raise RuntimeError("Missing or non-sequential decoded frame timestamps; no CFR assumption made.")
    rows = [info[i] for i in range(count)]
    raw_times = [r[0] for r in rows]
    if not all(math.isfinite(x) for x in raw_times):
        raise RuntimeError("Non-finite decoded frame timestamps")
    start = raw_times[0]
    times = [max(0., t-start) for t in raw_times]
    if any(b < a-1e-8 for a,b in zip(times,times[1:])):
        raise RuntimeError("Decoded video timestamps are non-monotonic")
    deltas = [b-a for a,b in zip(times,times[1:]) if b-a>1e-8]
    median_delta = statistics.median(deltas) if deltas else None
    nominal_fps = float(nominal[1]) if nominal else None
    last_delta = rows[-1][3]
    if last_delta is None or not math.isfinite(last_delta) or last_delta<=0:
        last_delta = median_delta or (1/nominal_fps if nominal_fps and nominal_fps>0 else None)
    if last_delta is None:
        raise RuntimeError("Cannot infer final decoded frame duration")
    decoded_duration = times[-1]+last_delta
    size_pairs = sorted({(r[1],r[2]) for r in rows})
    variable = bool(deltas and any(abs(x-median_delta)>max(.0001,.02*median_delta) for x in deltas))
    if len(deltas) != max(0,count-1):
        variable = True
    metadata = {
        "decoded_frames": count,
        "decoded_duration_seconds": round(decoded_duration,6),
        "decoded_average_fps": round(count/decoded_duration,6),
        "nominal_fps_from_header": nominal_fps,
        "container_duration_seconds": duration,
        "first_frame_pts_seconds": round(start,6),
        "last_frame_duration_seconds": round(last_delta,6),
        "last_frame_duration_basis": "showinfo" if rows[-1][3] is not None and rows[-1][3]>0 else "median_or_header_estimate",
        "variable_or_irregular_frame_timing": variable,
        "coded_resolution": [int(dimensions[1]),int(dimensions[2])] if dimensions else None,
        "decoded_resolution": list(size_pairs[0]) if len(size_pairs)==1 else None,
        "decoded_resolutions": [list(x) for x in size_pairs],
    }
    return metadata, times


def intervals(flags, times, duration, min_seconds, kind):
    result = []
    start = None
    for i,yes in enumerate(flags+[False]):
        if yes and start is None:
            start = i
        elif not yes and start is not None:
            # Near-static flag belongs to the transition into frame i.
            first = max(0,start-1) if kind=="near_static" else start
            end_t = times[i] if i<len(times) else duration
            span = max(0.,end_t-times[first])
            if span >= min_seconds:
                result.append({"kind":kind,"start_frame":first,"end_frame":i-1,
                               "start_seconds":round(times[first],6),
                               "end_seconds":round(end_t,6),
                               "duration_seconds":round(span,6),
                               "assessment":"review_candidate"})
            start = None
    return result


def scan_video(path, exe):
    black, frozen = [], []
    previous = None
    def measure(_index, data):
        nonlocal previous
        rgb=np.frombuffer(data,dtype=np.uint8).reshape((SCAN_SIZE,SCAN_SIZE,3)).astype(np.float32)
        # Rec.709 approximate luminance; thresholds refer to 8-bit RGB output.
        gray=rgb[:,:,0]*.2126+rgb[:,:,1]*.7152+rgb[:,:,2]*.0722
        black.append(bool(np.mean(gray<BLACK_LUMA)>=BLACK_FRACTION))
        if previous is None:
            frozen.append(False)
        else:
            delta=np.abs(gray-previous)
            frozen.append(bool(delta.mean()<=FREEZE_MEAN and np.percentile(delta,95)<=FREEZE_P95))
        previous=gray
    cmd=[exe,"-hide_banner","-nostdin","-loglevel","info","-threads","2","-i",str(path),
         "-map","0:v:0","-an","-sn","-dn","-filter_threads","1",
         "-vf",f"showinfo=checksum=0,scale={SCAN_SIZE}:{SCAN_SIZE}:flags=area",
         "-fps_mode","passthrough","-f","rawvideo","-pix_fmt","rgb24","pipe:1"]
    count,log=pipe_frames(cmd,SCAN_SIZE*SCAN_SIZE*3,measure)
    if not count:
        raise RuntimeError("No decoded video frames")
    meta,times=parse_video_log(log,count)
    end=meta["decoded_duration_seconds"]
    findings=intervals(black,times,end,BLACK_SECONDS,"black")+intervals(frozen,times,end,FREEZE_SECONDS,"near_static")
    findings.sort(key=lambda f:(f["start_frame"],f["kind"]))
    # The complete aggregate count is retained but detailed rows are bounded.
    findings_total=len(findings)
    if findings_total>100:
        findings=sorted(sorted(findings,key=lambda f:(-f["duration_seconds"],f["start_frame"]))[:100],key=lambda f:f["start_frame"])
    meta["black_frame_fraction"]=round(sum(black)/count,6)
    meta["near_static_transition_fraction"]=round(sum(frozen)/max(1,count-1),6)
    return meta,times,findings,findings_total,bool(re.search(r"Stream #0:\d+.*Audio:",log))


def scan_audio(path,exe,present):
    if not present:
        return {"present":False,"assessment":"no_audio_stream"}
    cmd=[exe,"-hide_banner","-nostdin","-loglevel","error","-threads","2","-i",str(path),
         "-map","0:a:0","-vn","-sn","-dn","-f","f32le","-acodec","pcm_f32le","pipe:1"]
    count=near=over=0
    peak=energy=0.
    with tempfile.TemporaryFile() as logs:
        with sp.Popen(cmd,stdout=sp.PIPE,stderr=logs,stdin=sp.DEVNULL) as proc:
            carry=b""
            try:
                while (chunk:=proc.stdout.read(262144)):
                    data=carry+chunk
                    usable=len(data)//4*4
                    carry=data[usable:]
                    arr=np.frombuffer(data[:usable],dtype="<f4")
                    if not np.all(np.isfinite(arr)):
                        raise ValueError("Non-finite decoded audio samples")
                    if arr.size:
                        values=np.abs(arr)
                        count+=arr.size
                        peak=max(peak,float(values.max()))
                        near+=int(np.sum(values>=.999))
                        over+=int(np.sum(values>1.0))
                        energy+=float(np.sum(arr.astype(np.float64)**2))
                if carry:
                    raise RuntimeError("Truncated decoded audio")
            except BaseException:
                proc.kill()
                raise
            finally:
                proc.stdout.close()
            code=proc.wait()
        logs.seek(0)
        log=logs.read().decode("utf-8",errors="replace")
    if code!=0 or not count:
        raise RuntimeError("Audio decode failed: "+log[-1000:])
    db=lambda val:round(20*math.log10(val),3) if val>0 else None
    return {"present":True,"decoded_interleaved_samples":int(count),
            "peak_linear":round(peak,7),"peak_dbfs":db(peak),
            "rms_dbfs":db(math.sqrt(energy/count)),
            "near_full_scale_samples":near,"over_full_scale_samples":over,
            "near_full_scale_fraction":round(near/count,8),
            "assessment":"review_candidate_near_full_scale" if near else "no_near_full_scale_samples"}


def parse_plan(path,duration):
    if path is None:
        return []
    if path.stat().st_size>2_000_000:
        raise ValueError("Plan exceeds 2 MB")
    plan=json.loads(path.read_text(encoding="utf-8-sig"))
    if not isinstance(plan,dict):
        raise ValueError("Plan must be an object")
    if plan.get("time_unit","seconds")!="seconds":
        raise ValueError("Plan times must use seconds, relative to the first decoded frame")
    marks=[]
    def valid(value):
        if isinstance(value,bool) or not isinstance(value,(int,float)) or not math.isfinite(value) or value<0 or value>duration+.001:
            raise ValueError(f"Plan timestamp outside decoded duration: {value!r}")
        return min(float(value),duration)
    timestamps=plan.get("timestamps",[])
    scenes=plan.get("scenes",[])
    if not isinstance(timestamps,list) or not isinstance(scenes,list) or len(timestamps)+len(scenes)>1000:
        raise ValueError("Invalid or oversized plan timestamp/scenes lists")
    for x in timestamps:
        marks.append((valid(x),"plan_key","nearest"))
    for i,s in enumerate(scenes):
        if not isinstance(s,dict) or "start" not in s or "end" not in s:
            raise ValueError("Every scene requires numeric start and end")
        label=str(s.get("id",i+1))[:40].encode("ascii","backslashreplace").decode()
        a,b=valid(s["start"]),valid(s["end"])
        if b<=a:
            raise ValueError("Scene end must be after start")
        marks.extend([(a,"scene_start:"+label,"after"),((a+b)/2,"scene_mid:"+label,"nearest"),(b,"scene_end:"+label,"before")])
        keys=s.get("keyframes",[])
        if not isinstance(keys,list) or len(keys)>1000:
            raise ValueError("Invalid scene keyframes list")
        for key in keys:
            k=valid(key)
            if not a<=k<=b:
                raise ValueError("Scene keyframe outside scene range")
            marks.append((k,"scene_key:"+label,"nearest"))
        if len(marks)>5000:
            raise ValueError("Plan has too many marks")
    return marks


def select_samples(times,duration,marks,findings,limit):
    count=len(times)
    candidates={}
    priorities={}
    def add(idx,reason,priority):
        idx=max(0,min(count-1,idx))
        candidates.setdefault(idx,set()).add(reason)
        priorities[idx]=max(priorities.get(idx,0),priority)
    def locate(t,mode):
        i=bisect.bisect_left(times,t)
        if mode=="after":return min(i,count-1)
        if mode=="before":return max(0,i-1)
        if i==0:return 0
        if i==count:return count-1
        return i if times[i]-t< t-times[i-1] else i-1
    add(0,"first",4)
    add(count-1,"last",4)
    for t,reason,mode in marks:
        add(locate(t,mode),reason,3 if "mid:" not in reason else 2)
    for f in sorted(findings,key=lambda x:(-x["duration_seconds"],x["start_frame"]))[:max(1,limit//3)]:
        add((f["start_frame"]+f["end_frame"])//2,"review:"+f["kind"],3)
    for i in range(1,7):
        add(locate(duration*i/7,"nearest"),"coverage",1)
    selected=[]
    # Farthest-first within each priority gives deterministic coverage when
    # a large scene plan has more boundaries than the contact sheet budget.
    for priority in sorted(set(priorities.values()),reverse=True):
        pool={i for i,p in priorities.items() if p==priority}
        while pool and len(selected)<limit:
            i=max(pool,key=lambda x:(min((abs(x-s) for s in selected),default=count),-x))
            selected.append(i);pool.remove(i)
    return [{"frame":i,"time_seconds":round(times[i],6),
             "reasons":sorted(candidates[i])} for i in sorted(selected)],len(candidates)-len(selected)


def contact_sheet(path,exe,meta,samples,out):
    dims=meta["decoded_resolution"] or meta["decoded_resolutions"][0]
    w,h=(180,320) if dims[1]>dims[0] else (320,180)
    selection="+".join(f"eq(n\\,{x['frame']})" for x in samples)
    vf=f"select={selection},scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2:color=0x181b24"
    frames=[]
    def collect(_index,data):
        frames.append(Image.frombytes("RGB",(w,h),data))
    cmd=[exe,"-hide_banner","-nostdin","-loglevel","error","-threads","2","-i",str(path),
         "-map","0:v:0","-an","-sn","-dn","-filter_threads","1","-vf",vf,
         "-fps_mode","passthrough","-f","rawvideo","-pix_fmt","rgb24","pipe:1"]
    n,_=pipe_frames(cmd,w*h*3,collect,max_frames=len(samples)+1)
    if n!=len(samples):
        raise RuntimeError(f"Selected frame count mismatch: {n} of {len(samples)}")
    cols=min(4,n);rows=math.ceil(n/cols);gap=8;label=36
    image=Image.new("RGB",(gap+cols*(w+gap),gap+rows*(h+label+gap)),(18,21,28))
    draw=ImageDraw.Draw(image)
    for i,(frame,sample) in enumerate(zip(frames,samples)):
        x=gap+(i%cols)*(w+gap);y=gap+(i//cols)*(h+label+gap)
        image.paste(frame,(x,y))
        warning=any(r.startswith("review:") for r in sample["reasons"])
        draw.text((x+3,y+h+2),f"f{sample['frame']:06d}  {sample['time_seconds']:.3f}s",fill=(244,202,113) if warning else (235,240,246))
        tags=", ".join(sample["reasons"])
        draw.text((x+3,y+h+17),tags[:max(16,w//7-1)],fill=(175,189,207))
    with out.open("xb") as f:
        image.save(f,"JPEG",quality=88,optimize=True)
    return {"file":out.name,"width":image.width,"height":image.height,"tiles":n}


def analyze(video,out,plan=None,max_tiles=24,ffmpeg=None):
    video=Path(video);out=Path(out)
    if not video.is_file():
        raise FileNotFoundError(video)
    if not 2<=max_tiles<=36:
        raise ValueError("--max-tiles must be 2..36")
    # Exclusive directory creation; no existing report or image is overwritten.
    out.mkdir(exist_ok=False)
    report={"schema_version":1,"source":video.name,"status":"error",
            "limitations":LIMITATIONS.copy(),"errors":[]}
    try:
        exe=executable(ffmpeg)
        initial=video.stat()
        with video.open("rb") as f:
            report["source_sha256"]=hashlib.file_digest(f,"sha256").hexdigest()
        report["source_size_bytes"]=initial.st_size
        def unchanged():
            current=video.stat()
            if (current.st_size,current.st_mtime_ns)!=(initial.st_size,initial.st_mtime_ns):
                raise RuntimeError("Input file changed during analysis; result cannot be trusted")
        unchanged()
        meta,times,findings,total,audio_present=scan_video(video,exe)
        report["video"]=meta
        marks=parse_plan(Path(plan) if plan else None,meta["decoded_duration_seconds"])
        report["plan"]={"provided":bool(plan),"marks":len(marks),"time_unit":"seconds"}
        report["review_candidates"]=findings
        report["review_candidate_count"]=total
        report["thresholds"]={"black_luminance_below":BLACK_LUMA,"black_pixel_fraction":BLACK_FRACTION,
                              "black_min_seconds":BLACK_SECONDS,"freeze_mean_difference_max":FREEZE_MEAN,
                              "freeze_p95_difference_max":FREEZE_P95,"freeze_min_seconds":FREEZE_SECONDS}
        try:
            report["audio"]=scan_audio(video,exe,audio_present)
        except Exception as e:
            report["audio"]={"present":audio_present,"assessment":"decode_error","error":str(e)}
            report["errors"].append("Audio assessment failed; review sound separately.")
        samples,omitted=select_samples(times,meta["decoded_duration_seconds"],marks,findings,max_tiles)
        report["samples"]=samples
        report["omitted_sample_candidates"]=omitted
        unchanged()
        sheet=contact_sheet(video,exe,meta,samples,out/"contact-sheet.jpg")
        unchanged()
        report["contact_sheet"]=sheet
        report["status"]="review_required" if not report["errors"] else "partial_review_required"
    except Exception as e:
        report["errors"].append(str(e))
    with (out/"report.json").open("x",encoding="utf-8",newline="\n") as f:
        json.dump(report,f,ensure_ascii=False,indent=2,allow_nan=False)
        f.write("\n")
    return report


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video",type=Path)
    parser.add_argument("--out",required=True,type=Path,help="New output directory (must not exist)")
    parser.add_argument("--plan",type=Path,help="Optional JSON: scenes or timestamps, in seconds")
    parser.add_argument("--max-tiles",type=int,default=24)
    parser.add_argument("--ffmpeg",help="Optional explicit FFmpeg executable")
    args=parser.parse_args()
    try:
        report=analyze(args.video,args.out,args.plan,args.max_tiles,args.ffmpeg)
    except (OSError,ValueError) as e:
        parser.exit(2,f"visual_qa: {e}\n")
    print(json.dumps({"status":report["status"],"report":str(args.out/"report.json"),
                      "contact_sheet":str(args.out/"contact-sheet.jpg") if report.get("contact_sheet") else None},ensure_ascii=False))
    return 0 if report["status"]=="review_required" else 1


if __name__=="__main__":
    raise SystemExit(main())
