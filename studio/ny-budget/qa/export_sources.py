"""Promote only full Lottie Studio renders with matching inputs. Keep displaced files locally."""
from pathlib import Path
import hashlib
import json
import shutil
import sys

studio = Path(__file__).resolve().parents[2]
work = studio / 'work'


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def read(path):
    return json.loads(path.read_text('utf8'))


def check(slug):
    folder = work / slug
    rev = read(folder / 'revisions.json')['studio']
    receipt = read(folder / (slug + '.mp4.receipt.json'))
    snapshot = folder / 'revisions' / rev['id'] / 'studio.json'
    editor = read(snapshot.with_name('editor.json'))
    assert editor['roundTrip'] and receipt['action'] == 'movie'
    assert receipt['revision'] == rev['id'] and receipt['width'] == 1080
    assert receipt['source_sha256'] == rev['sha256'] == digest(snapshot)
    assert receipt['output_sha256'] == digest(folder / (slug + '.mp4'))
    for key, path in [('brief', studio / slug / 'brief.json'),
                      ('keys', studio / slug / 'keys.json'),
                      ('audio', studio / 'media' / (slug + '.wav'))]:
        if receipt['inputs'][key] != digest(path):
            raise ValueError(f'Changed {key} for {slug}')
    for path in (studio / slug).glob('*.mjs'):
        assert receipt['inputs']['source:' + path.name] == digest(path)
    print(slug, rev['id'], rev['sha256'])
    return [(snapshot, studio / slug / (slug + '.json')),
            (folder / 'project.json', studio / 'projects' / (slug + '.json'))]


pairs = [pair for name in ('ny-ledger', 'ny-budget', 'ny-team') for pair in check(name)]
for src, dst in pairs:
    if dst.exists() and digest(src) == digest(dst):
        continue
    if '--promote' not in sys.argv:
        raise ValueError(f'{dst} differs. Inspect the change, then run with --promote.')
    if dst.exists():
        backup = work / dst.stem / 'pre-export' / dst.parent.name / (digest(dst) + '.json')
        backup.parent.mkdir(exist_ok=True, parents=True)
        if not backup.exists():
            shutil.copyfile(dst, backup)
        assert digest(backup) == digest(dst)
    shutil.copyfile(src, dst)
    assert digest(src) == digest(dst)
