"""Synthetic-only tests for decoded-video QA. No user media or audio playback."""
from __future__ import annotations

import hashlib
import json
import subprocess as sp
import tempfile
import unittest
from pathlib import Path
import sys

ENGINE=Path(__file__).resolve().parents[1]/"engine"
sys.path.insert(0,str(ENGINE))
from visual_qa import analyze, executable

class VisualQA(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp=tempfile.TemporaryDirectory(prefix="no-visual-qa-")
        cls.root=Path(cls.tmp.name)
        cls.exe=executable()
        cls.video=cls.root/"synthetic.mp4"
        cmd=[cls.exe,"-hide_banner","-loglevel","error","-nostdin","-n",
             "-f","lavfi","-i","color=c=black:s=320x180:r=20:d=0.4",
             "-f","lavfi","-i","color=c=red:s=320x180:r=20:d=1.2",
             "-f","lavfi","-i","testsrc2=s=320x180:r=20:d=1.0",
             "-filter_complex","[0:v][1:v][2:v]concat=n=3:v=1:a=0[v]",
             "-map","[v]","-c:v","libx264","-pix_fmt","yuv420p","-threads","2",str(cls.video)]
        sp.run(cmd,check=True)
        cls.silent=cls.root/"synthetic-silent.mp4"
        sp.run([cls.exe,"-hide_banner","-loglevel","error","-nostdin","-n","-i",str(cls.video),
                "-f","lavfi","-i","anullsrc=r=48000:cl=mono","-map","0:v:0","-map","1:a:0",
                "-c:v","copy","-c:a","aac","-shortest",str(cls.silent)],check=True)

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_decoded_frames_review_and_sheet(self):
        plan=self.root/"plan.json"
        plan.write_text(json.dumps({"scenes":[{"id":"transition","start":.4,"end":1.6,"keyframes":[1.]}]}),"utf8")
        before=hashlib.sha256(self.video.read_bytes()).digest()
        out=self.root/"review"
        r=analyze(self.video,out,plan,max_tiles=12)
        self.assertEqual(r["status"],"review_required",r)
        self.assertEqual(r["video"]["decoded_frames"],52)
        self.assertAlmostEqual(r["video"]["decoded_duration_seconds"],2.6,places=2)
        self.assertAlmostEqual(r["video"]["decoded_average_fps"],20,places=2)
        self.assertEqual(r["video"]["decoded_resolution"],[320,180])
        self.assertFalse(r["audio"]["present"])
        self.assertEqual({x["kind"] for x in r["review_candidates"]},{"black","near_static"})
        self.assertTrue(any(x["frame"]==8 and "scene_start:transition" in x["reasons"] for x in r["samples"]))
        self.assertTrue(any(x["frame"]==31 and "scene_end:transition" in x["reasons"] for x in r["samples"]))
        self.assertLessEqual(len(r["samples"]),12)
        self.assertEqual(r["samples"][0]["frame"],0)
        self.assertEqual(r["samples"][-1]["frame"],51)
        self.assertGreater((out/"contact-sheet.jpg").stat().st_size,1000)
        self.assertEqual(before,hashlib.sha256(self.video.read_bytes()).digest())
        self.assertEqual(r["source_sha256"],before.hex())
        self.assertEqual(r,json.loads((out/"report.json").read_text("utf8")))
        with self.assertRaises(FileExistsError):analyze(self.video,out)

    def test_silence_track_and_deterministic_sampling(self):
        first=analyze(self.silent,self.root/"silent-first",max_tiles=8)
        second=analyze(self.silent,self.root/"silent-second",max_tiles=8)
        self.assertEqual(first["status"],"review_required",first)
        self.assertEqual(second["status"],"review_required",second)
        self.assertTrue(first["audio"]["present"])
        self.assertEqual(first["audio"]["near_full_scale_samples"],0)
        self.assertLess(first["audio"]["peak_linear"],.001)
        self.assertEqual(first["samples"],second["samples"])
        digest=lambda file:hashlib.sha256(file.read_bytes()).digest()
        self.assertEqual(digest(self.root/"silent-first/contact-sheet.jpg"),digest(self.root/"silent-second/contact-sheet.jpg"))

    def test_bad_input_and_bad_plan(self):
        invalid=self.root/"invalid.mp4";invalid.write_text("not a video","utf8")
        r=analyze(invalid,self.root/"bad")
        self.assertEqual(r["status"],"error")
        self.assertTrue(r["errors"])
        self.assertFalse((self.root/"bad/contact-sheet.jpg").exists())
        plan=self.root/"badplan.json";plan.write_text('{"timestamps":[500]}',"utf8")
        r=analyze(self.video,self.root/"badplan-out",plan)
        self.assertEqual(r["status"],"error")
        self.assertIn("outside decoded duration",r["errors"][0])

if __name__=="__main__":
    unittest.main(verbosity=2)
