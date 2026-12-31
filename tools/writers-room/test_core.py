import unittest
import copy
from core import initial_state, generate, review, save_feedback, build_generation_prompt

class TestCore(unittest.TestCase):
    def setUp(self):
        self.state = initial_state()

    def test_canon_source(self):
        self.assertEqual([x["name"] for x in self.state["characters"] if x["status"] == "canon"],
                         ["Вера", "Чатик", "Паша", "Лиза", "Гриша", "Миша", "Альбина",
                          "Артём", "Кира", "Семён", "Нина", "Планчик", "Факт", "Искра",
                          "Буква", "Буфер", "Эконом", "Тик", "Дзэн"])
        self.assertEqual({x["id"] for x in self.state["characters"] if x["status"] == "draft"},
                         set())

    def test_main_is_not_demo(self):
        with self.assertRaises(ValueError):
            generate(self.state,"Main",[],format="main_episode")
        self.assertEqual(len(build_generation_prompt(self.state,"Main",[],"main_episode")["cast"]),11)
        self.assertEqual(sum(x["participation"]=="guest" for x in self.state["characters"]),8)

    def test_generate_demo_three(self):
        ideas = generate(self.state, "Кофе на кухне", ["Вера", "Чатик", "Паша"])
        self.assertEqual(len(ideas), 3)
        self.assertEqual(len(self.state["ideas"]), 3)
        self.assertEqual(len(set(x["id"] for x in ideas)), 3)
        self.assertEqual(len(set(x["mechanism"] for x in ideas)), 3)
        self.assertIn("coffee", [x["mechanism"] for x in ideas])
        for idea in ideas:
            self.assertEqual(idea["mode"], "demo")
            self.assertEqual(idea["status"], "draft")
            self.assertTrue(15 <= idea["duration"] <= 30)
            self.assertTrue(idea["punchline"])
            self.assertIsNone(idea["review"]["humor"])
            self.assertTrue(idea["review"]["requires_author_review"])

    def test_avoid_repeat_when_available(self):
        a = generate(self.state, "новогодний корпоратив", [])
        b = generate(self.state, "новогодний корпоратив", [])
        self.assertFalse(set(x["mechanism"] for x in a) & set(x["mechanism"] for x in b))

    def test_draft_does_not_change_canon(self):
        self.state["characters"].append({"id":"future","name":"Будущий","role":"Кандидат","traits":"Новый","status":"draft","source":"test"})
        ideas = generate(self.state, "план задач", ["vera","future"])
        self.assertEqual(ideas[0]["draft_characters"], ["Будущий"])
        self.assertTrue(all(x["characters"] == ["Вера", "Будущий"] for x in ideas))
        save_feedback(self.state, ideas[0]["id"], "approve", "Нравится.")
        self.assertEqual(ideas[0]["status"], "approved")
        self.assertEqual(next(x for x in self.state["characters"]
                              if x["id"]=="future")["status"],"draft")
        self.assertEqual(len(self.state["feedback"]), 1)
        self.assertEqual(len(ideas[0]["feedback"]), 1)

    def test_review_missing_fields(self):
        result = review({"duration": 120, "characters": ["Вера"]})
        self.assertLess(result["overall"], 3)
        self.assertIsNone(result["humor"])

    def test_invalid_input_atomic(self):
        before = copy.deepcopy(self.state)
        for args in [("", ["vera","chatik"]),("x", ["missing", "chatik"]),
                     ("x", ["vera"]),("x", ["vera","chatik","pasha","planchik"])]:
            with self.assertRaises(ValueError):
                generate(self.state, *args)
        with self.assertRaises(ValueError):
            generate(self.state, "Кофе", [], "llm")
        with self.assertRaises(ValueError):
            save_feedback(self.state, "missing", "approve")
        self.assertEqual(before, self.state)

    def test_editorial_tone_both_formats(self):
        import json
        from pathlib import Path
        expected = json.loads((Path(__file__).resolve().parents[2] / "universe" / "canon.json").read_text(encoding="utf-8"))["editorial_tone"]
        for kind in ("short_sketch", "main_episode"):
            self.assertEqual(build_generation_prompt(self.state, "Test", [], kind)["editorial_tone"], expected)

    def test_adapter_contract(self):
        prompt = build_generation_prompt(self.state, "Файл", ["vera","chatik"])
        self.assertEqual(prompt["allowed_character_ids"], ["chatik","vera"])
        self.assertEqual(prompt["response_schema"]["key"],"ideas")

if __name__ == "__main__":
    unittest.main()
