import json
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parent


class Workflow(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.db = self.folder/"test.json"
        self.items = json.loads((ROOT/"examples/holiday.json").read_text(encoding="utf8"))["ideas"]

    def cli(self, *args, items=None, fail=False):
        result = subprocess.run([sys.executable, str(ROOT/"room.py"), "--data", self.db, *args],
            cwd=self.folder, input=json.dumps({"ideas":items},ensure_ascii=False).encode(),capture_output=True)
        self.assertEqual(result.returncode, int(fail), result.stdout + result.stderr)
        return json.loads(result.stdout)

    def test_shorts_production_guidance(self):
        context = self.cli("context", "Shorts")
        guidance = context["shorts_production_guidance"]
        self.assertEqual(len(guidance), 5)
        self.assertIn("первый кадр", guidance[0])
        self.assertIn("панчлайн", guidance[1])
        self.assertIn("петлю", guidance[2])
        ideas = context["shorts_optional_ideas"]
        self.assertEqual(len(ideas), 5)
        self.assertIn("любопытства", ideas[0])
        self.assertIn("Скрытый гэг", ideas[1])
        self.assertIn("Shorts Series", ideas[2])
        self.assertIn("реакция", ideas[3])
        self.assertIn("тишину", ideas[4])
        self.assertFalse(self.db.exists())

    def test_roundtrip(self):
        self.assertEqual(len(self.cli("context","планёрка")["cast"]),11)
        self.assertFalse(self.db.exists())
        first = self.cli("save","-",items=self.items)[0]["id"]
        self.cli("critique",first,"self","Сократить паузу")
        self.cli("feedback",first,"revise","--author","Автор","--note","Убрать отчёт")
        self.items[0]["beats"].pop()
        second = self.cli("save","-","--parent",first,items=self.items[:1])[0]
        self.assertEqual((second["version"],second["parent_id"],second["status"]),(2,first,"proposed"))
        old = self.cli("show",first)
        self.assertEqual(old["status"],"revise")
        self.assertEqual(old["critiques"][0]["role"],"self")
        self.assertEqual(self.cli("context","Ещё")["recent_feedback"][0]["author"],"Автор")
        self.cli("export",second["id"],"script.md")
        self.assertIn(old["punchline"],(self.folder/"script.md").read_text(encoding="utf8"))
        self.cli("export",first,"script.md",fail=True)

    def test_atomic(self):
        self.items[1]["characters"] = ["Кира","Неизвестный"]
        self.cli("save","-",items=self.items,fail=True)
        self.assertFalse(self.db.exists())
        self.items[1]["characters"] = ["Кира","Факт"]
        self.cli("save","-",items=self.items,fail=True)
        self.cli("save","-","--allow-guest","Факт",items=self.items)
        before = self.db.read_bytes()
        self.cli("save","-",items=self.items[:1],fail=True)
        self.assertEqual(before,self.db.read_bytes())

    def test_old_local_state(self):
        from core import initial_state, generate, save_feedback
        old = initial_state()
        for c in old["characters"]:
            if c["source"] in ("PR #5", "Cast 2026-12-29"):
                c.update(status="draft", source="PR #1")
        item = generate(old,"Праздник",["Кира","Факт"])[0]
        save_feedback(old,item["id"],"revise","Пауза")
        self.db.write_text(json.dumps(old),encoding="utf8")
        self.assertEqual(len(self.cli("context","Праздник")["cast"]),11)
        scene = self.cli("show",item["id"])
        self.assertEqual(scene["draft_characters"],[])
        self.assertEqual(scene["status"],"revise")
        self.assertEqual(scene["feedback"][0]["note"],"Пауза")
        self.items[0]["characters"] = ["Семён","Альбина"]
        self.cli("save","-",items=self.items[:1])
        self.assertEqual(len(self.cli("context","Праздник")["cast"]),11)

    def test_transfer(self):
        first = self.cli("save","-",items=self.items[:1])[0]["id"]
        self.cli("feedback",first,"approve","--author","Автор")
        self.cli("handoff",first,"transfer.json")
        self.db = self.folder/"other.json"
        received = self.cli("save","transfer.json")[0]
        self.assertNotEqual(first,received["id"])
        self.assertEqual(received["status"],"proposed")
        self.assertEqual(self.cli("show",received["id"])["beats"],self.items[0]["beats"])

    def test_main_episode_and_guests(self):
        ctx = self.cli("context","История","--format","main_episode")
        self.assertEqual((ctx["format"],ctx["aspect_ratio"],len(ctx["cast"])),("main_episode","16:9",11))
        self.assertNotIn("shorts_production_guidance",ctx)
        self.assertEqual(len(self.cli("context","История","--cast","Вера","Факт")["cast"]),2)
        self.assertEqual(len(self.cli("cast")),19)
        item = self.items[0] | {"format":"main_episode","aspect_ratio":"16:9","duration":240,"characters":["Вера","Факт"],"beats":["Сцена %s"%i for i in range(20)]}
        self.cli("save","-",items=[item],fail=True)
        self.assertFalse(self.db.exists())
        saved = self.cli("save","-","--allow-guest","fact",items=[item])[0]
        self.assertEqual(saved["format"],"main_episode")
        self.assertEqual(saved["checks"]["scores"]["pacing"],5)
        self.cli("handoff",saved["id"],"main.json")
        self.assertEqual(json.loads((self.folder/"main.json").read_text("utf8"))["ideas"][0]["aspect_ratio"],"16:9")
        self.db = self.folder/"new.json"
        self.cli("save","main.json",fail=True)
        self.cli("save","main.json","--allow-guest","Факт")
        item["duration"] = 179
        self.cli("save","-","--allow-guest","Факт",items=[item],fail=True)
        item["duration"] = 300
        item["aspect_ratio"] = "9:16"
        self.cli("save","-","--allow-guest","Факт",items=[item],fail=True)

    def test_parallel(self):
        with ThreadPoolExecutor(4) as pool:
            list(pool.map(lambda i:self.cli("save","-",items=[i]),self.items))
        self.assertEqual(len(self.cli("list")),len(self.items))
