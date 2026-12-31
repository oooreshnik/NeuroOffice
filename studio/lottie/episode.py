"""Motion Studio direct/clock -> verified Studio JSON -> vendored SVG player -> FFmpeg."""
from pathlib import Path
import re, os, json, sys, subprocess as sp, time, wave
import imageio_ffmpeg as ff
root = Path.cwd()
slug = root.name
if not re.fullmatch('[a-z][a-z0-9-]{0,40}', slug): raise ValueError('Invalid scene id')
sys.path.insert(0, str(root.parent))
sys.path.insert(0, str(root.parent / 'lottie'))
from build import clock, validate
from direct import direct
from revisions import RevisionStore, digest, atomic_json, atomic_copy, create_copy, portable_source, dependency_path
os.chdir(root)
work = root.parent / 'work' / slug
store = RevisionStore(work)
player = root.parent / 'lottie' / 'player.mjs'
cli = root.parent.parent / 'tools' / 'lottie-studio' / 'cli.mjs'
brief_path = root / 'brief.json'
keys_path = root / 'keys.json'
brief = json.loads(brief_path.read_text(encoding='utf-8'))
if brief['id'] != slug or brief['scene'] != slug or brief['music'] != slug + '.wav':
    raise ValueError('Brief must match the episode directory')
master = brief['master']
if Path(master).name != master or not master.endswith('.mp4'): raise ValueError('Invalid master name')
asset = Path(master).stem
exported = root / (asset + '.json')
audio = root.parent / 'media' / brief['music']
duration = sum(round(30 * shot['seconds']) for shot in brief['shots'])
exe = ff.get_ffmpeg_exe()


def inputs():
    checkout = root.parent.parent
    refs = {'brief': brief_path, 'keys': keys_path, 'audio': audio,
            'scene-wrapper': root.parent / 'src' / 'scenes' / (slug + '.cjs')}
    # Conservative signature of the production compiler and its approved rig/action inputs.
    # Library preview images, unrelated clips and other episodes do not invalidate this revision.
    for relative in ('studio/direct.py', 'studio/build.py', 'upstream/cinetic/skills/cinetic-studio/scripts/stage.py',
                     'studio/lottie/compile.mjs', 'studio/lottie/adapter.mjs', 'studio/lottie/vector.mjs',
                     'studio/lottie/actor-rig.mjs', 'studio/src/cast/trio/chatik.cjs', 'studio/src/cast/trio/vera.cjs',
                     'tools/lottie-studio/public/recipes.mjs', 'tools/lottie-studio/lib/exports.mjs'):
        refs['compiler:' + relative] = checkout / relative
    library = 'tools/lottie-studio/public/library/'
    rig_inputs = [library + 'ready.json', 'tools/lottie-studio/public/references/chatik-launch-original.json']
    for actor in ('pasha','liza','grisha','misha','albina','artem','kira','semyon','nina'):
        rig_inputs.extend(library + 'office-' + actor + suffix + '.json' for suffix in ('','-gesture','-nod','-surprise'))
    for relative in rig_inputs:
        refs['dependency:' + relative] = dependency_path(checkout, relative, slug)
    for path in sorted(root.glob('*.mjs')):
        refs['source:' + path.name] = path
    return {name: digest(path) for name, path in refs.items()}


def same_inputs(expected):
    if inputs() != expected:
        raise ValueError('Production inputs changed during this step; refusing to publish')


def validate_audio(path, *, full=False):
    with wave.open(str(path), 'rb') as wav:
        if wav.getparams()[:4] != (2, 2, 48000, 1600 * duration):
            raise ValueError('Audio must match the brief (PCM16 stereo, 48 kHz, exact duration)')
        if full and not any(wav.readframes(wav.getnframes())):
            raise ValueError('Replace the silent scratch track with the production mix')


def animation(path):
    a = json.loads(Path(path).read_text(encoding='utf-8-sig'))
    if (a['w'], a['h'], a['fr'], a['ip'], a['op']) != (1080, 1920, 60, 0, 2 * duration):
        raise ValueError('This mix requires 1080x1920, 60 fps and matching duration')
    return a


def inspect(path):
    animation(path)
    sp.run(['node', cli, 'inspect', path], cwd=root, check=True)


def encode(source, name, width, samples=None, audio_path=None):
    a = animation(source)
    if not samples:
        validate_audio(audio_path, full=width == 1080)
    argv = ['node', player, source, str(width)]
    cmd = [exe, '-loglevel', 'error', '-n', '-f', 'image2pipe', '-framerate', str(a['fr']), '-c:v', 'png', '-i', '-']
    if samples:
        argv += list(map(str, samples))
        cmd += ['-vf', f'scale=216:384,tile=5x{(len(samples)+4)//5}', '-frames:v', '1', '-q:v', '2']
    else:
        cmd += ['-i', audio_path, '-vf', 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:v', 'libx264', '-preset', 'veryfast', '-threads', '4', '-crf', '15' if width == 1080 else '18', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart']
    with sp.Popen(argv, stdout=sp.PIPE, cwd=name.parent) as node:
        try:
            sp.run(cmd + [name], stdin=node.stdout, check=True)
        finally:
            node.stdout.close()
        if node.wait(): raise RuntimeError('Lottie failed')
    if not samples and ff.count_frames_and_secs(str(name))[0] != a['op']:
        raise ValueError('Encoded frame count differs from the verified source')


def render(action, source, rec, expected, *, width, samples=None, alias=None):
    token, folder = store.fresh()
    snapshot = folder / 'source.json'
    source_hash = rec['sha256'] if rec else digest(source)
    atomic_copy(source, snapshot)
    if digest(snapshot) != source_hash: raise ValueError('Source changed before render')
    audio_snapshot = None
    if samples is None:
        audio_snapshot = folder / 'audio.wav'
        atomic_copy(audio, audio_snapshot)
        if digest(audio_snapshot) != expected['audio']: raise ValueError('Audio changed before render')
    name = folder / ('poses.jpg' if samples else master if width == 1080 else 'preview.mp4')
    encode(snapshot, name, width, samples, audio_snapshot)
    same_inputs(expected)
    if digest(snapshot) != source_hash: raise ValueError('Source changed during render')
    if audio_snapshot is not None and digest(audio_snapshot) != expected['audio']:
        raise ValueError('Audio changed during render')
    receipt = {'schema': 1, 'action': 'edit' if action.startswith('edit=') else action, 'revision': rec['id'] if rec else None,
               'source': portable_source(root.parent.parent, source), 'source_snapshot': 'source.json',
               'source_sha256': source_hash, 'inputs': expected,
               'output': name.name, 'output_sha256': digest(name), 'width': width, 'samples': samples}
    atomic_json(folder / 'render.json', receipt)
    if alias is not None:
        atomic_copy(name, alias)
        atomic_json(alias.with_name(alias.name + '.receipt.json'), receipt | {'render_id': token})
    print('Render receipt:', folder / 'render.json', flush=True)
    print('Render:', alias or name, flush=True)


def run(action):
    expected = inputs()
    # The loaded brief is the same version whose hash is recorded for this action.
    if json.loads(brief_path.read_text('utf-8')) != brief:
        raise ValueError('Brief changed during invocation; rerun')
    if action == 'compile':
        store.read()  # A corrupt ledger is not silently discarded.
        validate_audio(audio)
        token, folder = store.fresh()
        project = direct(brief)
        frames, marks = clock(validate(project))
        for name, data in [('project.json', project), ('shots.json', frames), ('marks.json', marks)]:
            atomic_json(folder / name, data)
        atomic_copy(keys_path, folder / 'keys.json')
        if digest(folder / 'keys.json') != expected['keys']: raise ValueError('Keys changed during compile')
        source = folder / 'draft.json'
        sp.run(['node', root.parent / 'lottie' / 'compile.mjs', slug, folder / 'project.json', folder / 'shots.json', folder / 'keys.json', source], cwd=root, check=True)
        inspect(source)
        same_inputs(expected)
        rec = store.publish('compile', token, expected)
        for name in ('draft.json', 'shots.json', 'marks.json', 'project.json'):
            atomic_copy(folder / name, work / name)
        create_copy(folder / 'project.json', root.parent / 'projects' / (slug + '.json'))
        print('Compiled revision:', rec['id'], source, rec['sha256'], flush=True)
    elif action in ('sheet', 'proxy'):
        source, rec = store.select('compile', expected)
        samples = [i * 2 for i in brief['samples']] if action == 'sheet' else None
        render(action, source, rec, expected, width=324 if samples else 360, samples=samples,
               alias=work / ('poses.jpg' if samples else 'preview.mp4'))
    elif action in ('studio', 'studio-smoke'):
        source, rec = store.select('compile', expected)
        token, folder = store.fresh()
        out = folder / 'studio.json'
        args = ['node', player, source, 'studio', out]
        if action == 'studio-smoke': args.append('--editor-smoke')
        sp.run(args, cwd=folder, check=True)
        inspect(out)
        if animation(source) != animation(out): raise ValueError('Studio round trip changed the draft')
        same_inputs(expected)
        store.publish('studio', token, expected, compile_id=rec['id'])
        create_copy(out, exported)
        print('Studio export:', out, digest(out), flush=True)
    elif action.startswith('edit='):
        source = Path(action[5:]).resolve(strict=True)
        inspect(source)
        render(action, source, None, expected, width=1080)
    elif action in ('movie', 'preview'):
        source, rec = store.select('studio', expected)
        render(action, source, rec, expected, width=1080 if action == 'movie' else 360,
               alias=work / (master if action == 'movie' else 'preview.mp4'))
    else:
        raise ValueError(action)


with store.lock():
    for action in sys.argv[1:]:
        started = time.perf_counter()
        run(action)
        seconds = round(time.perf_counter() - started, 3)
        print(action, seconds, flush=True)
        with (work / 'times.txt').open('a') as log: print(action, seconds, file=log)
