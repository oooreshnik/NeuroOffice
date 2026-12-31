"""Project-local content-addressed silent Lottie scene cache.

Only the actual Studio native vector renderer populates entries. Cache hits verify
bytes and stream/decode metadata. Source and rendered masters are never modified.
"""
from __future__ import annotations

import hashlib
import json
import os
import re
import shutil
import stat
import subprocess as sp
import sys
import tempfile
import threading
import time
from contextlib import contextmanager
from dataclasses import dataclass
from pathlib import Path

ENGINE = Path(__file__).resolve().parent
STUDIO = ENGINE.parent
SCHEMA = "neurooffice.scene-cache.v1"
MAX_SOURCE = 2 * 1024 * 1024
ENCODING = {"container": "mp4", "codec": "h264", "encoder": "libx264",
            "preset": "veryfast", "crf": 16, "pixel_format": "yuv420p",
            "movflags": "+faststart", "threads": 3, "audio": False}


def _digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def _sha(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for b in iter(lambda: f.read(1024 * 1024), b""):
            h.update(b)
    return h.hexdigest()


def _json_bytes(obj) -> bytes:
    return json.dumps(obj, ensure_ascii=False, sort_keys=True,
                      separators=(",", ":"), allow_nan=False).encode("utf-8")


def _link(path: Path) -> bool:
    try:
        s = path.lstat()
        return (stat.S_ISLNK(s.st_mode) or
                bool(getattr(s, "st_file_attributes", 0) &
                     getattr(stat, "FILE_ATTRIBUTE_REPARSE_POINT", 0x400)))
    except FileNotFoundError:
        return False


def _inside(path: Path, root: Path) -> Path:
    p = Path(os.path.abspath(os.fspath(path)))
    if not p.is_relative_to(root):
        raise ValueError("Cache/source path must be inside the project root")
    for item in (p, *p.parents):
        if item == root:
            break
        if _link(item):
            raise ValueError("Symlinks and reparse points are not allowed in cache/source paths")
    if p.resolve() != p:
        raise ValueError("Non-canonical cache/source path")
    return p


def _run(args, **kw):
    return sp.run([os.fspath(a) for a in args], check=True, **kw)


def _ffmpeg():
    import imageio_ffmpeg
    return imageio_ffmpeg


def _chrome():
    candidates = [os.environ["CHROME"]] if os.environ.get("CHROME") else [
        "C:/Program Files/Google/Chrome/Application/chrome.exe",
        "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
        "/usr/bin/chromium", "/usr/bin/google-chrome",
        "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"]
    for raw in candidates:
        p = Path(raw)
        if p.is_file():
            return p.resolve()
        found = shutil.which(raw)
        if found:
            return Path(found).resolve()
    raise RuntimeError("Renderer Chromium is missing; set CHROME")


class RenderDependencies:
    """Hash local renderer sources and versioned runtime inputs, not filenames alone."""
    def __init__(self):
        self._binary_memo = {}

    def _binary(self, p):
        p = Path(p).resolve()
        s = p.stat()
        key = (str(p), s.st_size, s.st_mtime_ns, s.st_ctime_ns)
        if key not in self._binary_memo:
            self._binary_memo[key] = _sha(p)
        return self._binary_memo[key]

    def __call__(self):
        files = [ENGINE / "render.py", ENGINE / "player.mjs", ENGINE / "chromium.mjs",
                 ENGINE / "requirements.txt", Path(__file__), STUDIO / "cli.mjs",
                 STUDIO / "server.mjs", STUDIO / "package.json",
                 STUDIO / "public" / "vendor" / "lottie_light.min.js",
                 STUDIO / "public" / "recipes.mjs", *sorted((STUDIO / "lib").glob("*.mjs"))]
        code = {p.relative_to(STUDIO).as_posix(): _sha(p) for p in files if p.is_file()}
        for p in files[:9]:
            if not p.is_file():
                raise FileNotFoundError(p)
        node = shutil.which("node")
        if not node:
            raise RuntimeError("Node is missing")
        ff = _ffmpeg()
        exe = ff.get_ffmpeg_exe()
        ffpath = Path(shutil.which(exe) or exe).resolve()
        chrome = _chrome()
        # Windows Chromium launcher relies on a sibling version directory.
        chrome_modules = {}
        for folder in [chrome.parent, *sorted(chrome.parent.glob("[0-9]*"))]:
            if folder.is_dir():
                for name in ("chrome.dll", "msedge.dll", "libEGL.dll", "libGLESv2.dll"):
                    m = folder / name
                    if m.is_file():
                        chrome_modules[folder.name + "/" + name] = self._binary(m)
        ff_version = _run([ffpath, "-version"], capture_output=True, text=True,
                          timeout=20).stdout.splitlines()[0]
        node_version = _run([node, "--version"], capture_output=True, text=True,
                            timeout=20).stdout.strip()
        return {"source_sha256": code, "node_version": node_version,
                "node_binary": self._binary(node), "python": sys.version,
                "imageio_ffmpeg": getattr(ff, "__version__", "unknown"),
                "ffmpeg_version": ff_version, "ffmpeg_binary": self._binary(ffpath),
                "chromium_binary": self._binary(chrome), "chromium_modules": chrome_modules,
                "platform": sys.platform}


def _validate(source):
    _run(["node", STUDIO / "cli.mjs", "inspect", source],
         capture_output=True, timeout=60)


def _render(source, target):
    _run([sys.executable, ENGINE / "render.py", source, target],
         timeout=3600)


def _probe(path):
    """Decode all frames using the same offline FFmpeg package; no ffprobe required."""
    exe = _ffmpeg().get_ffmpeg_exe()
    p = _run([exe, "-hide_banner", "-loglevel", "info", "-xerror", "-i", path,
              "-map", "0:v:0", "-an", "-fps_mode", "passthrough", "-f", "null", "-",
              "-progress", "pipe:1", "-nostats"],
             capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=600)
    streams = re.findall(r"^\s*Stream #0:[^\r\n]*?:\s*(Video|Audio|Subtitle|Data|Attachment):\s*([^\r\n]+)",
                         p.stderr.split("Stream mapping:", 1)[0].split("Output #", 1)[0], re.MULTILINE)
    if len(streams) != 1 or streams[0][0] != "Video":
        raise ValueError("Cache scene must contain exactly one video stream, no audio/data")
    info = streams[0][1]
    codec = re.match(r"[a-zA-Z0-9_]+", info)
    dims = re.search(r"\b([1-9]\d*)x([1-9]\d*)\b", info)
    fps = re.search(r"\b(\d+(?:\.\d+)?)\s+fps\b", info)
    pixel = re.search(r"\byuv420p\b", info)
    frames = re.findall(r"^frame\s*=\s*(\d+)\s*$", p.stdout, re.MULTILINE)
    if not all((codec, dims, fps, pixel, frames)) or "progress=end" not in p.stdout:
        raise ValueError("Cannot verify silent MP4 stream metadata")
    return {"codec": codec.group(0), "width": int(dims.group(1)),
            "height": int(dims.group(2)), "fps": float(fps.group(1)),
            "frames": int(frames[-1]), "pixel_format": pixel.group(0), "audio": False}


@contextmanager
def _lock(path, timeout=3600):
    """Kernel lock released on exception/termination; persistent file is not a stale lock."""
    if _link(path):
        raise ValueError("Unsafe lock file")
    deadline = time.monotonic() + timeout
    with path.open("a+b") as f:
        if path.stat().st_size == 0:
            f.write(b"\0")
            f.flush()
        while True:
            try:
                f.seek(0)
                if os.name == "nt":
                    import msvcrt
                    msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
                else:
                    import fcntl
                    fcntl.flock(f.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
                break
            except OSError:
                if time.monotonic() >= deadline:
                    raise TimeoutError("Scene cache lock timeout")
                time.sleep(0.1)
        try:
            yield
        finally:
            f.seek(0)
            if os.name == "nt":
                msvcrt.locking(f.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                fcntl.flock(f.fileno(), fcntl.LOCK_UN)


@dataclass(frozen=True)
class CacheResult:
    path: Path
    hit: bool
    key: str
    seconds: float


class SceneCache:
    def __init__(self, *, cache_dir, project_root, renderer=None, probe=None,
                 dependencies=None, validator=None, lock_timeout=3600):
        self.project_root = Path(project_root).resolve(strict=True)
        if not self.project_root.is_dir():
            raise ValueError("project_root must be a directory")
        cache_dir = Path(cache_dir)
        if not cache_dir.is_absolute():
            cache_dir = self.project_root / cache_dir
        self.cache_dir = _inside(cache_dir, self.project_root)
        if self.cache_dir == self.project_root:
            raise ValueError("Use a separate project-local scene cache directory")
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        _inside(self.cache_dir, self.project_root)
        self._project_id = _digest(os.path.normcase(str(self.project_root)).encode("utf-8"))
        self._renderer = renderer or _render
        self._probe = probe or _probe
        self._dependencies = dependencies or RenderDependencies()
        self._validator = validator or _validate
        self._timeout = lock_timeout
        self.stats = {"hits": 0, "misses": 0, "renders": 0, "invalid": 0,
                      "render_seconds": 0.0, "hit_seconds": 0.0}
        self._stats_lock = threading.Lock()

    def _bump(self, **updates):
        with self._stats_lock:
            for k, v in updates.items():
                self.stats[k] += v

    def _metadata(self, path, expected):
        if _link(path) or not path.is_file() or path.stat().st_nlink != 1:
            raise ValueError("Not a regular private cache scene")
        actual = self._probe(path)
        fields = {"codec": "h264", "pixel_format": "yuv420p", "audio": False,
                  **expected}
        if any(actual.get(k) != v for k, v in fields.items()):
            raise ValueError("Cached scene stream metadata mismatch")
        return {"bytes": path.stat().st_size, "sha256": _sha(path), "stream": fields}

    def render_scene(self, *, source, width, height, fps, frames):
        start = time.monotonic()
        expected = {"width": width, "height": height, "fps": fps, "frames": frames}
        if any(type(v) is not int or v < 1 for v in expected.values()):
            raise ValueError("width, height, fps, frames must be positive integers")
        if (width > 2048 or height > 2048 or width % 2 or height % 2 or
                fps > 120 or frames > 3600 or frames / fps > 60):
            raise ValueError("Native scene exceeds Studio limits or has odd dimensions")
        src = Path(source)
        if not src.is_absolute():
            src = self.project_root / src
        src = _inside(src, self.project_root)
        if src.is_relative_to(self.cache_dir) or src.suffix.lower() != ".json":
            raise ValueError("Expected project native Lottie JSON outside cache")
        if not src.is_file() or src.stat().st_size > MAX_SOURCE:
            raise ValueError("Native source is missing or exceeds Studio JSON limit")
        content = src.read_bytes()
        if len(content) > MAX_SOURCE:
            raise ValueError("Native source exceeds Studio JSON limit")
        doc = json.loads(content)
        if not isinstance(doc, dict) or (doc.get("w"), doc.get("h"), doc.get("fr"),
                doc.get("ip"), doc.get("op")) != (width, height, fps, 0, frames):
            raise ValueError("Native source dimensions/timeline do not match requested parameters")
        dependencies = self._dependencies()
        identity = {"schema": SCHEMA, "project": self._project_id,
                    "source_sha256": _digest(content), "render": {**expected, **ENCODING},
                    "dependencies": dependencies}
        key = _digest(_json_bytes(identity))
        entry = _inside(self.cache_dir / key, self.project_root)
        lock = _inside(self.cache_dir / (key + ".lock"), self.project_root)
        with _lock(lock, self._timeout):
            entry.mkdir(exist_ok=True)
            _inside(entry, self.project_root)
            video = _inside(entry / "scene.mp4", self.project_root)
            metadata = _inside(entry / "metadata.json", self.project_root)
            # Snapshot exact bytes once, validate from the same immutable input used to render.
            with tempfile.TemporaryDirectory(prefix="stage-", dir=entry) as temp:
                tmp = Path(temp)
                snapshot = tmp / "source.json"
                snapshot.write_bytes(content)
                self._validator(snapshot)
                if video.exists() or metadata.exists():
                    try:
                        if _link(metadata) or not metadata.is_file() or metadata.stat().st_size > MAX_SOURCE:
                            raise ValueError("Invalid metadata file")
                        saved = json.loads(metadata.read_bytes())
                        if saved.get("key") != key or saved.get("identity") != identity:
                            raise ValueError("Cache identity mismatch")
                        if saved.get("output") != self._metadata(video, expected):
                            raise ValueError("Cache bytes or stream mismatch")
                    except (OSError, ValueError, TypeError, AttributeError, sp.SubprocessError):
                        self._bump(invalid=1)
                    else:
                        seconds = time.monotonic() - start
                        self._bump(hits=1, hit_seconds=seconds)
                        return CacheResult(video, True, key, seconds)
                self._bump(misses=1)
                pending = tmp / "scene.mp4"
                r0 = time.monotonic()
                self._renderer(snapshot, pending)
                output = self._metadata(pending, expected)
                # If software changed mid-render, do not publish under an obsolete key.
                if self._dependencies() != dependencies:
                    raise RuntimeError("Renderer dependency changed during render; retry")
                staged_meta = tmp / "metadata.json"
                staged_meta.write_bytes(_json_bytes({"schema": SCHEMA, "key": key,
                                                    "identity": identity, "output": output}))
                for p in (pending, staged_meta):
                    with p.open("r+b") as handle:
                        os.fsync(handle.fileno())
                # Each file replaced atomically, metadata last. Crashes before metadata
                # publish cannot create a hit with mismatched integrity information.
                os.replace(pending, video)
                os.replace(staged_meta, metadata)
                self._bump(renders=1, render_seconds=time.monotonic() - r0)
                return CacheResult(video, False, key, time.monotonic() - start)
