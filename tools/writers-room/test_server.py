import json
import tempfile
import threading
import unittest
from pathlib import Path
from urllib.request import urlopen, Request
from urllib.error import HTTPError
from server import make_server

class ApiTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.path = Path(self.temp.name) / "state.json"
        self.server = make_server(0,self.path)
        self.thread = threading.Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_address[1]}"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.temp.cleanup()

    def get(self, path="/api/state"):
        with urlopen(self.base+path) as response:
            return json.load(response)

    def post(self,path,payload):
        req=Request(self.base+path, data=json.dumps(payload).encode(),headers={"Content-Type":"application/json"})
        with urlopen(req) as response:
            return json.load(response)["state"]

    def test_generate_review_feedback(self):
        state=self.get()
        self.assertTrue(state["characters"])
        characters=[c["name"] for c in state["characters"] if c.get("status")=="canon"][:2]
        state=self.post("/api/generate",{"brief":"РќРѕРІС‹Р№ РѕС„РёСЃРЅС‹Р№ СЂРµРіР»Р°РјРµРЅС‚","characters":characters,"mode":"demo"})
        self.assertGreaterEqual(len(state["ideas"]),1)
        idea=state["ideas"][0]
        self.assertEqual(len({i["id"] for i in state["ideas"]}),len(state["ideas"]))
        state=self.post("/api/review",{"idea_id":idea["id"]})
        self.assertTrue(next(i for i in state["ideas"] if i["id"]==idea["id"])["review"])
        state=self.post("/api/feedback",{"idea_id":idea["id"],"rating":"revise","note":"РљРѕСЂРѕС‡Рµ С„РёРЅР°Р»"})
        self.assertTrue(state["feedback"])
        self.assertEqual(state, self.get())
        self.assertEqual(json.loads(self.path.read_text(encoding="utf-8")),state)

    def test_import(self):
        chosen=self.get()["characters"][0]["name"]
        state=self.post("/api/import",{"ideas":[{"title":"РўРµСЃС‚РѕРІС‹Р№ СЃСЋР¶РµС‚","setup":"РќР°С‡Р°Р»Рѕ","beats":["Р Р°Р±РѕС‚Р°"],"visual_gag":"Р“СЌРі","punchline":"Р¤РёРЅР°Р»","characters":[chosen],"duration":20}]})
        idea=state["ideas"][0]
        self.assertEqual(idea["mode"],"agent-import")
        self.assertEqual(idea["status"],"proposed")
        self.assertEqual(idea["characters"],[chosen])
        self.assertEqual(self.get(),state)

    def test_reject_invalid(self):
        for path,payload in [("/api/generate",{"brief":" ","characters":[]}),("/api/import",{"ideas":[]}),("/api/review",{"idea_id":"missing"})]:
            with self.assertRaises(HTTPError) as error: self.post(path,payload)
            error.exception.close()
        self.assertFalse(self.path.exists())
        req=Request(self.base+"/api/state",headers={"Origin":"http://example.org"})
        with self.assertRaises(HTTPError) as e: urlopen(req)
        e.exception.close()
        self.assertEqual(e.exception.code,403)

if __name__=="__main__":
    unittest.main()
