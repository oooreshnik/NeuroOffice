import copy, unittest
import audio_index as a
class Tests(unittest.TestCase):
 @classmethod
 def setUpClass(cls):cls.m=a.read_json(a.MANIFEST)
 def test_manifest(self):self.assertEqual(a.validate(self.m),[])
 def test_printer(self):
  e=next(x for x in self.m["entries"] if x["id"]=="sfx.printer")
  self.assertEqual(e["type"],"sfx");self.assertEqual(e["timing"]["start_frame"],0)
  self.assertGreater(e["asset"]["duration_sec"],0)
  self.assertIsNotNone(a.resolve_preview(self.m,"sfx.printer"))
 def test_strict_path(self):
  for bad in ("../.env.local","studio/media/../.env.local","C:\\secret","tools/tembr/.env.local","/studio/media/nofoley.wav"):
   self.assertIsNone(a.safe_asset("repo",bad))
  self.assertIsNone(a.safe_asset("unknown","studio/media/nofoley.wav"))
 def test_hash_guard(self):
  m=copy.deepcopy(self.m)
  e=next(x for x in m["entries"] if x["id"]=="sfx.printer")
  e["asset"]["sha256"]="0"*64
  self.assertIsNone(a.resolve_preview(m,"sfx.printer"));self.assertTrue(a.validate(m))
 def test_duplicate(self):
  m=copy.deepcopy(self.m);m["entries"].append(m["entries"][0]);self.assertTrue(a.validate(m))
 def test_no_arbitrary_id(self):
  for bad in ("../.env","voice.casting.nonexistent","https://example.invalid/a.wav"):
   self.assertIsNone(a.resolve_preview(self.m,bad))
 def test_casting(self):
  self.assertEqual(len(self.m["casting"]),20)
  for e in self.m["entries"]:
   if e["type"]=="voice_reference":self.assertEqual(e["reuse"]["status"],"preview_only")
 def test_rights_unknown(self):
  self.assertTrue(all(e["rights"]["status"]=="unknown" for e in self.m["entries"]))
if __name__=="__main__":unittest.main()
