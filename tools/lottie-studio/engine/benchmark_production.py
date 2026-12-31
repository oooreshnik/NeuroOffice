"""Reproducible A/B for a native five-second Kira gesture (no audio or model calls)."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path, PurePosixPath
import re
import stat
import subprocess as sp
import sys
import time
import zipfile

import imageio_ffmpeg as ff

ENGINE = Path(__file__).resolve().parent
REPO = ENGINE.parents[2]


def digest(path):
    h = hashlib.sha256()
    with Path(path).open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def write_json(path, data):
    with path.open("x", encoding="utf-8", newline="\n") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)
        f.write("\n")


def archive_baseline(base, out):
    if not re.fullmatch(r"[a-fA-F0-9]{40}", base):
        raise ValueError("Use a full existing Git commit SHA")
    archive = out / "baseline.zip"
    sp.run(["git", "-C", str(REPO), "archive", "--format=zip", "-o",
            str(archive), base, "--", "tools/lottie-studio"], check=True, timeout=180)
    root = out / "baseline"
    root.mkdir()
    with zipfile.ZipFile(archive) as z:
        for entry in z.infolist():
            rel = PurePosixPath(entry.filename)
            if rel.is_absolute() or ".." in rel.parts or "\\" in entry.filename or ":" in entry.filename:
                raise ValueError("Unsafe archive entry")
            if stat.S_ISLNK(entry.external_attr >> 16):
                raise ValueError("Unexpected archive symlink")
        z.extractall(root)
    return root / "tools/lottie-studio/engine"


def fixture(old_engine, dest):
    source = old_engine.parent / "public/library/office-kira-gesture.json"
    data = json.loads(source.read_text(encoding="utf-8"))
    if data["ip"] != 0:
        raise ValueError("Expected zero-based native gesture")
    ratio = 150 / data["op"]

    def scale(obj):
        if isinstance(obj, dict):
            for k, v in obj.items():
                if k in ("t", "ip", "op", "st") and type(v) in (float, int):
                    obj[k] = v * ratio
                else:
                    scale(v)
        elif isinstance(obj, list):
            for item in obj:
                scale(item)

    scale(data)
    data.update(fr=30, ip=0, op=150)
    write_json(dest, data)
    return data


def run_one(engine, src, dest):
    dest.mkdir()
    times = {}

    def stage(name, args):
        with (dest / (name + ".log")).open("x", encoding="utf-8") as log:
            start = time.perf_counter()
            sp.run(args, cwd=dest, stdout=log, stderr=log, check=True, timeout=240)
            times[name + "_seconds"] = round(time.perf_counter() - start, 3)

    exported = dest / "export.json"
    video = dest / "clip.mp4"
    stage("studio", ["node", str(engine / "player.mjs"), str(src), "studio", str(exported)])
    if json.loads(src.read_text("utf-8")) != json.loads(exported.read_text("utf-8")):
        raise RuntimeError("Roundtrip changed scene JSON")
    stage("render", [sys.executable, str(engine / "render.py"), str(exported), str(video)])
    screenshots = list(dest.glob("editor-*.png"))
    rows = [x for x in sp.check_output([
        ff.get_ffmpeg_exe(), "-v", "error", "-i", str(video), "-map", "0:v:0",
        "-f", "framemd5", "-"], text=True, timeout=120).splitlines() if not x.startswith("#")]
    if len(rows) != 150:
        raise RuntimeError("Expected exactly 150 decoded video frames")
    metrics = {**times, "screenshots": len(screenshots),
               "screenshot_bytes": sum(x.stat().st_size for x in screenshots),
               "clip_sha256": digest(video), "decoded_frames": len(rows),
               "decoded_frame_digest": hashlib.sha256("\n".join(rows).encode()).hexdigest()}
    write_json(dest / "metrics.json", metrics)
    return metrics, rows


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", required=True, help="Full local Git commit SHA")
    parser.add_argument("--out", required=True, type=Path, help="New isolated output directory")
    args = parser.parse_args()
    out = args.out.resolve()
    out.mkdir(exist_ok=False)
    old_engine = archive_baseline(args.baseline, out)
    src = out / "fixture.json"
    data = fixture(old_engine, src)
    a, af = run_one(old_engine, src, out / "old")
    b, bf = run_one(ENGINE, src, out / "new")
    result = {"scope": "native silent benchmark, sequential same-machine stages",
              "source_sha256": digest(src), "width": data["w"], "height": data["h"],
              "fps": data["fr"], "frames": data["op"], "old": a, "new": b,
              "decoded_frames_identical": af == bf, "provider_tokens": None,
              "limitations": "Wall-clock varies with CPU load; screenshot bytes are not token counts."}
    write_json(out / "comparison.json", result)
    print(json.dumps(result, indent=2))
    if af != bf or b["screenshots"]:
        raise SystemExit(1)


if __name__ == "__main__":
    main()
