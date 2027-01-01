"""Cross-check the delivered edit, captions, speech keys, mouth drawings and AAC timing."""
import hashlib
import json
from pathlib import Path
import subprocess as sp
import sys

import imageio_ffmpeg as ff
import numpy as np
from scipy import signal
from scipy.io import wavfile

base = Path(__file__).resolve().parents[1]
studio = base.parent
movie = Path(sys.argv[1]).resolve()
out = Path(sys.argv[2]).resolve()
out.mkdir(parents=True, exist_ok=True)
sys.path.insert(0, str(base))
from dialogue import dialogue


def read(path):
    return json.loads(path.read_text('utf8'))


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def track(path):
    sr, samples = wavfile.read(path)
    assert sr == 48000 and samples.dtype == np.int16 and samples.shape[1] == 2
    return samples


def group(items, label):
    for item in items:
        if item.get('nm') == label:
            return item
        found = group(item.get('it', []), label)
        if found:
            return found


def opacity(drawing, frame):
    prop = drawing['it'][-1]['o']
    if not prop['a']:
        return prop['k']
    return next(k['s'][0] for k in reversed(prop['k']) if k['t'] <= frame)


def timecode(f):
    ms = round(f * 1000 / 60)
    return '00:00:%02d,%03d' % divmod(ms, 1000)


cues = read(base / 'cues.json')
lines = read(base / 'audio/tembr.json')['lines']
assert ' '.join(x[3] for x in cues) == ' '.join(x['text'] for x in lines)
assert [c[2] for c in cues] == ['vera'] * 5 + ['chatik'] * 2 + ['vera'] * 3
srt = (movie.parent / 'budget.ru.srt').read_text('utf8').strip().split('\n\n')
assert len(srt) == len(cues)
for i, (start, end, actor, text) in enumerate(cues):
    assert srt[i].splitlines() == [str(i + 1), timecode(start) + ' --> ' + timecode(end), text]

edit = read(base / 'timeline.json')['edit']
voices = dialogue()
mix = track(base / 'audio/mix.wav')
pcm = np.frombuffer(sp.check_output([ff.get_ffmpeg_exe(), '-v', 'error', '-i', movie,
                                    '-vn', '-ac', '2', '-ar', '48000', '-f', 'f32le', '-']),
                    '<f4').reshape(-1, 2)[:len(mix)]
assert pcm.shape == mix.shape == (816000, 2)
delay = {}
for name, lo, hi in [('request', .05, 5.34), ('reply', 5.43, 7.18),
                     ('snap', 9.02, 9.23), ('reaction', 11.29, 15.43)]:
    sel = slice(round(lo * 48000), round(hi * 48000))
    original = mix[sel].mean(axis=1)
    final = pcm[sel].mean(axis=1)
    corr = signal.correlate(final, original, method='fft')
    offset = int(corr.argmax()) - len(original) + 1
    assert abs(offset) < 48
    delay[name] = offset

mapped = []
checked = 0
for clip in edit:
    slug = clip['scene']
    a, b = clip['in'], clip['out']
    src = track(studio / 'media' / (slug + '.wav'))
    mapped.append(src[a * 800:b * 800])
    keys = read(studio / slug / 'keys.json')[a // 2:b // 2]
    for i, row in enumerate(keys):
        sample = clip['start'] * 800 + i * 1600
        for speaker, x in voices.items():
            segment = x[max(0, sample - 480):sample + 1280]
            m = np.sqrt(np.mean(segment ** 2))
            expected = round(min(1, max(0, (m - .008) * 5.8) ** .72), 3)
            assert row[speaker] == expected
        checked += 1
assert checked == 510 and np.array_equal(np.concatenate(mapped), mix)

source = base / 'ny-budget.json'
if movie.name == 'preview.mp4':
    rev = read(studio / 'work/ny-budget/revisions.json')['studio']
    source = studio / 'work/ny-budget/revisions' / rev['id'] / 'studio.json'
else:
    provenance = read(movie.parent / 'provenance.json')
    assert provenance['master'] == sha(movie)
    assert provenance['mix'] == sha(base / 'audio/mix.wav')
    assert provenance['edit'] == sha(base / 'timeline.json')
    assert provenance['captions'] == sha(base / 'cues.json')
    assert provenance['sharedArt'] == sha(base / 'winter.mjs')
    for slug, entry in provenance['scenes'].items():
        assert entry['roundTrip'] and entry['sha256'] == sha(studio / slug / (slug + '.json'))

layers = read(source)['layers']
face = group(next(x for x in layers if x['ind'] == 6)['shapes'], 'turn 340 383')
mouth = group(face['it'], 'mouth')
budget_keys = read(base / 'keys.json')
for i, key in enumerate(budget_keys):
    f = i * 2
    gasp = opacity(face['it'][0], f)
    jaw = opacity(mouth, f)
    visible = [opacity(d, f) * jaw / 100 for d in mouth['it'][:-1]]
    assert gasp + sum(visible) == 100, (f, gasp, visible)
    assert (sum(visible[j] for j in (0, 1, 3)) == 100) == (key['vera'] > .065)

rms = np.sqrt(np.mean(voices['vera'].reshape(-1, 240) ** 2, axis=1))
talk = np.flatnonzero(rms[2160:] > .014) + 2160
start, end = int(talk.min()) * 5 - 10800, 15800 - (int(talk.max()) + 1) * 5
assert 400 <= start <= 700 and end >= 400
result = dict(sha256=sha(movie), aligned_cues=len(srt), matching_audio_edits=len(edit),
              jaw_keys_per_voice=checked, vera_pose_checks=len(budget_keys),
              decoded_audio_offset_samples=delay, before_reaction_ms=start,
              after_reaction_ms=end, rms_threshold=.014, rms_window_ms=5)
print(result)
(out / 'sync.json').write_text(json.dumps(result, indent=2) + '\n', 'utf8')
