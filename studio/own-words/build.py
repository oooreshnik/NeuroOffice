"""Verify the approved master or rebuild it in a fresh directory, leaving Git untouched."""
import argparse, hashlib, json, os, shutil, subprocess, sys, tempfile
from pathlib import Path

here = Path(__file__).resolve().parent
repo = here.parents[1]
release = repo / 'shorts' / 'own-words'
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('work', nargs='?', type=Path, help='External folder containing hf/package and g/package')
parser.add_argument('--proof', action='store_true', help='Render selected shots without audio')
args = parser.parse_args()
if args.work is None:
    if args.proof:
        parser.error('Supply a working directory for rendering')
    manifest = json.loads((here / 'qa/render.json').read_text('utf8'))['sha256']
    for name, expected in manifest.items():
        p = (release if name in ('final.mp4', 'words.ru.srt') else here) / name
        if hashlib.sha256(p.read_bytes()).hexdigest() != expected:
            sys.exit('Changed: ' + name)
    print('Verified', len(manifest), 'files including master', manifest['final.mp4'])
    sys.exit()

work = args.work.resolve()
if work.is_relative_to(repo):
    parser.error('Choose a working directory outside the repository')
for asset in ('hf/package/dist/generated/runtime-inline.js', 'g/package/dist/gsap.min.js'):
    if not (work / asset).is_file():
        sys.exit('Missing ' + asset)
dest = Path(tempfile.mkdtemp(prefix='own-words-', dir=work))
print('Build directory:', dest, flush=True)
for name in ('audio','source'):
    shutil.copytree(here / name, dest / name)
for name in ('native','qa'):
    (dest / name).mkdir()
env = dict(os.environ, NEURO_ROOT=str(repo))
cmd = [sys.executable, str(dest / 'source/movie.py'), str(work)]
subprocess.run(cmd + (['--proof'] if args.proof else []), cwd=dest, env=env, check=True)
if not args.proof:
    print('Master:', dest / 'final.mp4')
    print('SHA-256:', hashlib.sha256((dest / 'final.mp4').read_bytes()).hexdigest())
