"""Run python source/check.py in result after encoding final.mp4.
Requires imageio-ffmpeg, numpy and Pillow. No ffprobe, network or editor needed.
"""
from pathlib import Path
import hashlib
import json
import re
import subprocess
import wave

import imageio_ffmpeg as ff
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / "final.mp4"
QA = ROOT / "qa"
FF = ff.get_ffmpeg_exe()
FPS, N, SR = 60, 1104, 48000
T = N / FPS
SAMPLES = round(T * SR)
W, H = 270, 480
PICKS = [0, 94, 184, 216, 248, 280, 312, 344, 376, 408, 440, 520, 605, 709, 868, 1103]


def run(args):
    p = subprocess.run([FF, "-hide_banner", "-nostdin", "-xerror", "-y", *args],
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
    log = p.stderr.decode("utf8", errors="replace")
    if p.returncode:
        raise RuntimeError(log[-1800:])
    return p.stdout, log


def video(path, contact=False):
    """Decode every frame once. Use area reduction only after H.264 decoding."""
    reader = ff.read_frames(
        str(path), input_params=["-xerror", "-threads", "4"],
        output_params=["-vf", f"scale={W}:{H}:flags=area", "-fps_mode", "passthrough"])
    meta = next(reader)
    if tuple(meta["size"]) != (W, H):
        raise ValueError(f"Unexpected thumbnail sample dimensions: {meta['size']}")
    sheet = Image.new("RGB", (W*4, (H+24)*4), "#112139") if contact else None
    if sheet is not None:
        pen = ImageDraw.Draw(sheet)
    low, changes, blank = [], [], []
    probes = {}
    prev = None
    for i, raw in enumerate(reader):
        rgb = np.frombuffer(raw, np.uint8).reshape(H, W, 3)
        thumb = rgb[::4, ::4].astype(np.int16)
        # Flag flat frames, including a full white/black or flat-color image.
        spread = float(thumb.std(axis=(0, 1)).mean())
        low.append(spread)
        if spread < 2:
            blank.append(i)
        if prev is not None:
            changes.append(float(np.abs(thumb-prev).mean()))
        prev = thumb
        if i in (0, 1, N-2, N-1, 149, 150, 449, 450):
            probes[i] = thumb
        if sheet is not None and i in PICKS:
            k = PICKS.index(i)
            x, y = (k % 4) * W, (k // 4) * (H + 24)
            sheet.paste(Image.fromarray(rgb), (x, y))
            pen.text((x+8, y+H+5), f"{i:04d}   {i/FPS:.3f}s", fill="white")
    if sheet is not None:
        sheet.save(QA / "frames.jpg", quality=92, subsampling=0)
    if not low:
        raise ValueError("No decoded frames")
    if contact:
        boundaries = [(N-1, 0), (0, 1), (N-2, N-1)]
    else:
        boundaries = [(149, 150), (449, 450)]
    mae = {f"{a}->{b}": round(float(np.abs(probes[a]-probes[b]).mean()), 5)
           for a,b in boundaries if a in probes and b in probes}
    return {
        "codec": meta.get("codec"), "source_size": list(meta["source_size"]),
        "fps": meta["fps"], "duration_s": meta["duration"],
        "frames": len(low), "blank_frames": blank,
        "min_spatial_std_rgb": round(min(low), 4),
        "boundary_frame_mae_0_to_255": mae,
        "adjacent_mae_p95": round(float(np.percentile(changes, 95)), 4) if changes else None,
    }


def pcm(path):
    # Honor edit lists, source offsets and AAC priming. Do not normalize amplitude.
    data, log = run(["-i", str(path), "-map", "0:a:0", "-vn",
                     "-af", f"aresample={SR}:async=1:first_pts=0",
                     "-ac", "2", "-ar", str(SR), "-c:a", "pcm_f32le", "-f", "f32le", "-"])
    audio = re.search(r"Audio:\s*([\w.-]+).*?(\d+)\s*Hz,\s*([^,\n]+)", log)
    if not audio:
        raise ValueError("No audio stream metadata")
    samples = np.frombuffer(data, "<f4").reshape(-1, 2).astype(np.float64)
    stats = {
        "codec": audio[1], "sample_rate": int(audio[2]), "channels": audio[3].strip(),
        "samples_per_channel_before_trim": len(samples),
        "sample_peak_dbfs": round(float(20*np.log10(max(1e-12, np.abs(samples).max()))), 3),
    }
    return samples, stats


def sync(ref, decoded):
    """Cross-correlation; a positive lag means decoded audio starts later."""
    length = min(len(ref), len(decoded))
    a = ref[:length].mean(axis=1)
    b = decoded[:length].mean(axis=1)
    # Downsample for a broad search and refine to a sample at the source rate.
    step = 8
    aa = a[:length//step*step].reshape(-1, step).mean(axis=1)
    bb = b[:length//step*step].reshape(-1, step).mean(axis=1)
    size = 1 << (2*len(aa)-1).bit_length()
    corr = np.fft.irfft(np.fft.rfft(bb, size)*np.conj(np.fft.rfft(aa, size)), size)
    limit = min(int(.30 * SR / step), len(aa)-1)
    center = (int(np.argmax(np.r_[corr[-limit:],corr[:limit+1]]))-limit)*step
    def coefficient(lag):
        x = a[max(0,-lag):length-max(0,lag)]
        y = b[max(0,lag):length-max(0,-lag)]
        return float(np.sum(x*y)/max(1e-18, np.sqrt(np.sum(x*x)*np.sum(y*y))))
    best, lag = max((coefficient(j),j) for j in range(center-step,center+step+1))
    return {"delay_samples": lag, "delay_ms": round(lag*1000/SR, 3),
            "normalized_correlation": round(best, 6)}


def boundary(a, k):
    gap = np.abs(a[k] - a[k-1])
    local = np.sqrt(np.mean(np.diff(a[k-2400:k+2400],axis=0)**2,axis=0))
    return {"at_sample": k, "jump": gap.round(6).tolist(),
            "jump_over_local_difference_rms": (gap/np.maximum(local, 1e-9)).round(3).tolist()}


def build_loop():
    # Keep both ends from the encoded master. No fades, retiming or gap repair.
    # Cache only the scaled 5 s segment while repeating it once.
    fx = (
        "[0:v]trim=end_frame=150,setpts=PTS-STARTPTS,scale=540:960:flags=lanczos,setsar=1[v0];"
        "[1:v]trim=end_frame=150,setpts=PTS-STARTPTS,scale=540:960:flags=lanczos,setsar=1[v1];"
        "[0:a]aresample=48000,atrim=end_sample=120000,asetpts=PTS-STARTPTS[a0];"
        "[1:a]aresample=48000,atrim=end_sample=120000,asetpts=PTS-STARTPTS[a1];"
        "[v0][v1]concat=n=2:v=1:a=0,loop=loop=1:size=300:start=0,setpts=N/(60*TB)[v];"
        "[a0][a1]concat=n=2:v=0:a=1,aloop=loop=1:size=240000:start=0,asetpts=N/SR/TB[a]"
    )
    path = QA / "loop.mp4"
    run(["-ss", "15.9", "-t", "2.5", "-threads", "3", "-i", str(MASTER),
         "-t", "2.5", "-threads", "3", "-i", str(MASTER), "-filter_complex", fx,
         "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-threads", "4",
         "-crf", "17", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-r", "60",
         "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", str(path)])
    return path


def main():
    if not MASTER.is_file():
        raise FileNotFoundError(MASTER)
    QA.mkdir(exist_ok=True)
    with MASTER.open("rb") as f:
        sha = hashlib.sha256(f.read()).hexdigest()
    pic = video(MASTER, contact=True)
    audio, info = pcm(MASTER)
    with wave.open(str(ROOT / "audio" / "mix.wav"), "rb") as w:
        assert (w.getframerate(), w.getnchannels(), w.getsampwidth(), w.getnframes()) == (SR,2,2,SAMPLES)
        ref = np.frombuffer(w.readframes(SAMPLES), "<i2").reshape(-1,2).astype(float)/32768
    info["timing_vs_mix"] = {
        name:sync(ref[a:b], audio[a:b]) for name,a,b in [
            ("full", 0, SAMPLES), ("open", 0, SR*3),
            ("friend", SR*12, SR*17)]}
    aud = audio[:SAMPLES]
    info["boundary"] = boundary(np.vstack([aud[-SR:], aud[:SR]]), SR)
    loop = build_loop()
    loopvideo = video(loop)
    loop_pcm, loopaudio = pcm(loop)
    loopaudio["boundaries"] = [boundary(loop_pcm, k) for k in (120000, 360000)]
    checks = {
        "video_contract": pic["source_size"] == [1080,1920] and pic["codec"]=="h264"
            and abs(pic["fps"]-FPS)<.01 and abs(pic["duration_s"]-T)<.04,
        "frames": pic["frames"]==N and not pic["blank_frames"],
        "audio_contract": info["codec"]=="aac" and info["sample_rate"]==SR
            and info["channels"]=="stereo" and abs(len(audio)-SAMPLES)<1025,
        "voice_sync_vs_mix": all(abs(t["delay_samples"])<=SR//FPS
            and t["normalized_correlation"]>.94 for t in info["timing_vs_mix"].values()),
        "decoded_sample_peak_below_0_dbfs": info["sample_peak_dbfs"]<0,
        "loop_decodes": loopvideo["frames"]==600 and not loopvideo["blank_frames"]
            and abs(len(loop_pcm)-10*SR)<1025,
        "no_boundary_outlier": max(info["boundary"]["jump_over_local_difference_rms"])<6,
    }
    report = {
        "master": MASTER.name, "sha256": sha, "video":pic, "audio":info,
        "contact_sheet_frames": PICKS, "loop_video":loopvideo, "loop_audio":loopaudio,
        "checks": checks, "passed": all(checks.values()),
        "scope": "Decoded stream checks only. Inspect frames.jpg and play loop.mp4 with and without sound. Frame MAE measures motion; it cannot judge expressive continuity.",
    }
    path = QA/"verification.json"
    path.write_text(json.dumps(report,indent=2,ensure_ascii=False)+"\n", encoding="utf-8")
    print(json.dumps(report,indent=2,ensure_ascii=False))
    if not report["passed"]:
        raise SystemExit("Failed checks: "+", ".join(k for k,v in checks.items() if not v))


if __name__ == "__main__":
    main()
