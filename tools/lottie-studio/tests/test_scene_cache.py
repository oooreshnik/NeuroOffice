"""Scene cache unit and offline integration tests (python -B test_scene_cache.py)."""
import json
from pathlib import Path
import sys
import tempfile
import threading
import time
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "engine"))
from scene_cache import SceneCache

PARAMS = dict(width=32, height=32, fps=30, frames=3)
STREAM = dict(**PARAMS, codec="h264", pixel_format="yuv420p", audio=False)


class SceneCacheTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name).resolve()
        self.dep = "renderer-v1"
        self.calls = []
        self.mutex = threading.Lock()
        self.src_a = self.source("a.json", 1)
        self.src_b = self.source("b.json", 2)
        self.cache = self.make_cache()

    def source(self, name, revision):
        p = self.root / name
        p.write_text(json.dumps({"w": 32, "h": 32, "fr": 30, "ip": 0, "op": 3,
                                 "revision": revision}), encoding="utf-8")
        return p

    def render(self, source, target):
        with self.mutex:
            self.calls.append(source.read_bytes())
        time.sleep(0.035)
        target.write_text(json.dumps(STREAM), encoding="utf-8")

    def make_cache(self):
        return SceneCache(cache_dir=".scene-cache", project_root=self.root,
                          renderer=self.render, probe=lambda p: json.loads(p.read_bytes()),
                          dependencies=lambda: {"renderer": self.dep},
                          validator=lambda p: json.loads(p.read_bytes()))

    def get(self, source=None):
        return self.cache.render_scene(source=source or self.src_a, **PARAMS)

    def test_exact_incremental(self):
        a, b = self.get(), self.get(self.src_b)
        self.assertFalse(a.hit)
        self.assertFalse(b.hit)
        self.assertEqual(len(self.calls), 2)
        self.assertEqual(self.get().path, a.path)
        self.assertTrue(self.get(self.src_b).hit)
        old_a = a.path.read_bytes()
        self.source("a.json", 3)
        new_a = self.get()
        self.assertFalse(new_a.hit)
        self.assertNotEqual(new_a.key, a.key)
        self.assertTrue(self.get(self.src_b).hit)
        self.assertEqual(a.path.read_bytes(), old_a)
        self.assertEqual(len(self.calls), 3)
        self.assertEqual(self.cache.stats["renders"], 3)
        self.assertEqual(self.cache.stats["hits"], 3)

    def test_corruption_and_missing_metadata(self):
        a = self.get()
        a.path.write_bytes(b"corrupt")
        repaired = self.get()
        self.assertFalse(repaired.hit)
        self.assertEqual(a.key, repaired.key)
        meta = repaired.path.with_name("metadata.json")
        meta.unlink()
        self.assertFalse(self.get().hit)
        self.assertEqual(self.cache.stats["invalid"], 2)

    def test_dependency_changes(self):
        a = self.get()
        self.dep = "renderer-v2"
        b = self.get()
        self.assertFalse(b.hit)
        self.assertNotEqual(a.key, b.key)
        self.assertTrue(self.get().hit)

    def test_wrong_output_no_publish(self):
        self.cache._renderer = lambda s, t: t.write_text(
            json.dumps(dict(STREAM, frames=2)), encoding="utf-8")
        with self.assertRaises(ValueError):
            self.get()
        self.assertEqual(self.cache.stats["renders"], 0)
        self.assertFalse(list((self.root / ".scene-cache").glob("*/scene.mp4")))
        self.cache._renderer = self.render
        self.assertFalse(self.get().hit)

    def test_concurrent_single_render(self):
        out, errors = [], []
        def work():
            try:
                # Two independent instances, same cache key and kernel lock.
                out.append(self.make_cache().render_scene(source=self.src_a, **PARAMS))
            except Exception as e:
                errors.append(e)
        workers = [threading.Thread(target=work) for _ in range(3)]
        for t in workers:
            t.start()
        for t in workers:
            t.join(timeout=10)
        self.assertEqual(errors, [])
        self.assertEqual(len(out), 3)
        self.assertEqual(len(self.calls), 1)
        self.assertEqual(sum(r.hit for r in out), 2)

    def test_scope_and_identity(self):
        with tempfile.TemporaryDirectory() as external:
            ext = Path(external).resolve()
            other = ext / "a.json"
            other.write_bytes(self.src_a.read_bytes())
            with self.assertRaises(ValueError):
                self.get(other)
            with self.assertRaises(ValueError):
                SceneCache(cache_dir=ext, project_root=self.root)
            second = SceneCache(cache_dir=".scene-cache", project_root=ext,
                                renderer=self.render, probe=lambda p: json.loads(p.read_bytes()),
                                dependencies=lambda: {"renderer": self.dep}, validator=lambda p: None)
            self.assertNotEqual(self.get().key,
                                second.render_scene(source=other, **PARAMS).key)
        with self.assertRaises(ValueError):
            self.cache.render_scene(source=self.src_a, **dict(PARAMS, fps=60))



    def test_ffmpeg_probe_real(self):
        import subprocess
        try:
            import imageio_ffmpeg
        except ImportError:
            self.skipTest("imageio-ffmpeg not installed")
        from scene_cache import _probe
        p = self.root / "probe.mp4"
        subprocess.run([imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error",
                        "-f", "lavfi", "-i", "color=blue:s=32x32:r=30", "-frames:v", "3",
                        "-c:v", "libx264", "-pix_fmt", "yuv420p", str(p)], check=True)
        self.assertEqual(_probe(p), STREAM)

if __name__ == "__main__":
    unittest.main()
