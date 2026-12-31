# Scene cache — native silent Lottie scenes

The cache is incremental, local to one project and opt-in through the longform assembler.
It does not replace the authored native JSON, scene master, sound track or final master.

```python
from scene_cache import SceneCache
cache = SceneCache(project_root=project_root, cache_dir=".scene-cache")
result = cache.render_scene(source=animation_json, width=1920, height=1080,
                            fps=60, frames=360)
# result.path: verified private cached silent H.264 MP4
# result.hit, result.key, result.seconds; cache.stats has measured counters
```

The cache accepts exact native Lottie JSON (zero-based integer frame count,
matching width, height and fps, within Studio limits). Studio's own CLI validates
the immutable byte snapshot; the existing offline renderer exports it only on a
miss. Keys include the full source hash, dimensions/fps/frame count, fixed silent
H.264 encoding parameters, renderer/validator/CLI/vendor source hashes, Node,
Python, imageio-ffmpeg, FFmpeg and Chromium binary identity. Binary hashes use a
per-instance stat-keyed memo; renderer source is hashed every lookup. Source edits,
dependency updates or render parameter changes produce a new key, never overwrite
a previous scene. The key is scoped to the canonical project root.

Each key is a private directory with scene.mp4 and metadata.json. A per-key OS
lock serializes publishers; staged render and metadata are replaced atomically,
metadata last. Crash, missing metadata, corrupted bytes or stream mismatch
can't be a hit. Every hit checks SHA-256, file size, a real FFmpeg full decode,
stream count, codec, resolution, pixel format, fps and frames. No audio streams
are accepted. Corruption in an ordinary cache entry triggers re-render; symlinks,
junctions and files outside the project are rejected. No project sources or final
masters are overwritten.

Counters measure cache hits/misses, actual successful native renders, invalid
entries, hit seconds and render seconds. Cache validation (especially decoding)
does cost time; it does not claim zero cost, token savings or a particular
speedup. Generated cache folders and lock files should remain local and untracked.
Delete unused cache data only when no render or assembly process is using it.

Tests (no renderer dependency): `python -B tools/lottie-studio/tests/test_scene_cache.py`.
The unit tests inject synthetic renderer/probe functions strictly for deterministic
cache behavior, not as visual/render QA. For an actual render use the existing
Studio Python environment with imageio-ffmpeg, Node and Chromium available.
