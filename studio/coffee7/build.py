"""Rebuild episode 07 offline in a private, ignored work directory."""
import argparse
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

HERE = Path(__file__).resolve().parent
STUDIO = HERE.parent
args = argparse.ArgumentParser(description=__doc__)
args.add_argument("--cover-only", action="store_true")
options = args.parse_args()
base = STUDIO / "work"
base.mkdir(exist_ok=True)
work = Path(tempfile.mkdtemp(prefix="coffee7-", dir=base))
print("Output:", work / "out", flush=True)
for directory in ("media", "out", "src/scenes"):
    (work / directory).mkdir(parents=True, exist_ok=True)
for name in ("stage.cjs", "toon.ts", "motion.ts"):
    shutil.copy2(STUDIO / "src" / name, work / "src")
shutil.copytree(STUDIO / "src/cast", work / "src/cast")
for name, dest in [("kira.cjs", "src/cast/kira.cjs"),
                   ("chatik.cjs", "src/cast/trio/chatik.cjs"),
                   ("scene.cjs", "src/scenes/coffee.cjs")]:
    shutil.copy2(HERE / name, work / dest)
for name in ("mix.py", "cover.cjs", "render.cjs"):
    shutil.copy2(HERE / name, work)
shutil.copytree(HERE / "audio", work / "audio")
shutil.copy2(STUDIO / "media/nofoley.wav", work / "media/bed.wav")
env = dict(os.environ, WIDTH="1080", PYTHONUTF8="1")

def run(*cmd):
    subprocess.run(cmd, check=True, cwd=work, env=env)

run(sys.executable, "-B", "mix.py")
run("node", "cover.cjs")
if not options.cover_only:
    spec = dict(project={"scene": "coffee"}, mode="hd", dir="out",
                frames=[dict(f=i, fade=0) for i in range(660)])
    (work / "spec.json").write_text(json.dumps(spec), encoding="utf-8")
    run("node", "render.cjs", "spec.json")
    print("SHA256:", hashlib.sha256((work / "out/coffee.mp4").read_bytes()).hexdigest())
