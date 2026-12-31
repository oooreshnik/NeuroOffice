"""Longform checks plus genuine two-scene native Lottie smoke (offline)."""
import json
import sys
import tempfile
import unittest
import wave
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/"engine"))
import longform

def doc(color, x):
    prop=lambda v:{"a":0,"k":v}
    tr={"ty":"tr","p":prop([0,0]),"a":prop([0,0]),"s":prop([100,100]),"r":prop(0),"o":prop(100),"sk":prop(0),"sa":prop(0)}
    ks={"o":prop(100),"r":prop(0),"p":{"a":1,"k":[{"t":0,"s":[0,0,0],"e":[24,0,0],"i":{"x":[0.6],"y":[1]},"o":{"x":[0.4],"y":[0]}},{"t":6,"s":[24,0,0]}]},"a":prop([0,0,0]),"s":prop([100,100,100])}
    return {"v":"5.12.2","nm":"Smoke scene","fr":24,"ip":0,"op":6,"w":320,"h":180,"ddd":0,"assets":[],"layers":[{"ty":4,"ind":1,"nm":"Moving rectangle","ip":0,"op":6,"st":0,"sr":1,"ddd":0,"ks":ks,"shapes":[{"ty":"gr","nm":"Square","it":[{"ty":"rc","p":prop([x,90]),"s":prop([70,70]),"r":prop(8),"d":1},{"ty":"fl","c":prop(color),"o":prop(100),"r":1},tr]}]}]}

class LongformTests(unittest.TestCase):
    def setUp(self):
        self.temp=tempfile.TemporaryDirectory(prefix="neuro-longform-test-")
        self.root=Path(self.temp.name)
        self.manifest=self.root/"manifest.json"
        self.data={"schema":longform.SCHEMA,"width":320,"height":180,"fps":24,"audio":None,"scenes":[{"id":"one","animation":"one.json","frames":6},{"id":"two","animation":"two.json","frames":6}]}
        (self.root/"one.json").write_text(json.dumps(doc([1,0,0,1],90)),encoding="utf8")
        (self.root/"two.json").write_text(json.dumps(doc([0,0.2,1,1],190)),encoding="utf8")
        self.save()
    def tearDown(self):
        self.temp.cleanup()
    def save(self):
        self.manifest.write_text(json.dumps(self.data),encoding="utf8")
    def test_strict_manifest(self):
        self.assertEqual(longform.validate(self.manifest,True)["frames"],12)
        with self.assertRaises(ValueError):longform.validate(self.manifest)
        self.data["scenes"][1]["id"]="one";self.save()
        with self.assertRaises(ValueError):longform.validate(self.manifest,True)
        self.data["scenes"][1]["id"]="two";self.data["scenes"][1]["animation"]="../two.json";self.save()
        with self.assertRaises(ValueError):longform.validate(self.manifest,True)
        self.data["scenes"][1]["animation"]="two.json";self.data["scenes"][1]["frames"]=5;self.save()
        with self.assertRaises(ValueError):longform.validate(self.manifest,True)
    def test_real_native_smoke(self):
        with wave.open(str(self.root/"silence.wav"),"wb") as w:
            w.setnchannels(2);w.setsampwidth(2);w.setframerate(48000);w.writeframes(bytes(48000*2))
        self.data["audio"]={"file":"silence.wav"}
        self.save()
        result=longform.assemble(self.manifest,"smoke.mp4",True)
        self.assertEqual(result["frames"],12)
        self.assertEqual(longform.decode_video(self.root/"smoke.mp4",320,180,24,12),12)
        longform.check_audio(self.root/"smoke.mp4",.5,24)
        hashes,_=longform.ff_run(["-v","error","-i",self.root/"smoke.mp4","-map","0:v:0","-f","framemd5","-"],True)
        rows=[l.split(",")[-1].strip() for l in hashes.splitlines() if l and not l.startswith("#")]
        self.assertEqual(len(rows),12)
        self.assertNotEqual(rows[0],rows[6])
        self.assertGreater(len(set(rows)),2)
        original=longform.sha(self.root/"smoke.mp4")
        with self.assertRaises(ValueError):longform.assemble(self.manifest,"smoke.mp4",True)
        self.assertEqual(longform.sha(self.root/"smoke.mp4"),original)

if __name__=="__main__":unittest.main()
