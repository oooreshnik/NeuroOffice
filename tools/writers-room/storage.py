"""Shared transactions for local CLI and optional UI."""
import json
import os
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from threading import RLock
from uuid import uuid4
import core

RATINGS = {"approve", "reject", "revise"}


@contextmanager
def exclusive(path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.with_suffix(".lock").open("a+b") as lock:
        if os.name == "nt":
            import msvcrt
            msvcrt.locking(lock.fileno(), msvcrt.LK_LOCK, 1)
        else:
            import fcntl
            fcntl.flock(lock, fcntl.LOCK_EX)
        yield  # Closing the descriptor releases the OS lock even after errors.


def check_candidate(state, idea, options, pending):
    spec = core.format_spec(idea["format"])
    if not spec["duration_min"] <= idea["duration"] <= spec["duration_max"] or not idea["hook"].strip() or not idea.get("mechanism"):
        raise ValueError("Нужны hook, mechanism и длительность %s–%s с" % (spec["duration_min"], spec["duration_max"]))
    if set(idea["draft_characters"]) - set(options.get("allow", [])):
        raise ValueError("Черновой герой требует явного выбора автора: " + str(idea["draft_characters"]))
    parent = options.get("parent")
    if parent:
        old = next((x for x in state["ideas"] if x["id"] == parent), None)
        if not old or len(options["ideas"]) != 1:
            raise ValueError("Для правки нужна одна идея и существующий ID")
        idea["parent_id"] = parent
        idea["version"] = old.get("version", 1) + 1
    else:
        idea["version"] = 1
    for other in state["ideas"] + pending:
        if all(other.get(k) == idea[k] for k in ("beats","punchline","visual_gag","characters","hook","duration")):
            raise ValueError("Такая сцена уже сохранена: " + other["id"])


class StateStore:
    def __init__(self, path: Path):
        self.path = path
        self.lock = RLock()

    def read(self):
        if not self.path.exists():
            return core.initial_state()
        state = json.loads(self.path.read_text(encoding="utf-8"))
        if not isinstance(state, dict) or state.get("schema_version") != core.SCHEMA_VERSION or any(not isinstance(state.get(k), list) for k in ("characters","ideas","feedback")):
            raise ValueError("Invalid state file; preserved without overwriting")
        return core.apply_cast_decision(state)

    def write(self, state):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(state, ensure_ascii=False, indent=2), encoding="utf-8")
        os.replace(tmp, self.path)

    def update(self, path, payload):
        with self.lock, exclusive(self.path):
            state = self.read()
            if path == "/api/generate":
                brief = payload.get("brief")
                chars = payload.get("characters", [])
                mode = payload.get("mode", "demo")
                if not isinstance(brief, str) or not brief.strip() or len(brief) > 4000:
                    raise ValueError("Укажи тему длиной до 4000 символов.")
                if not isinstance(chars, list) or len(chars) > 8 or any(not isinstance(c, str) for c in chars):
                    raise ValueError("Выбери не более восьми персонажей.")
                if mode != "demo":
                    raise ValueError("В MVP доступен только явно обозначенный демо-режим.")
                candidates = core.generate(state, brief.strip(), chars, mode=mode, format=payload.get("format", core.DEFAULT_FORMAT))
                if not isinstance(candidates, list) or not candidates:
                    raise ValueError("Нет сюжетов.")
                # Core appends candidates to state; verify it returned usable ideas.
                if any(not isinstance(i, dict) or not i.get("id") for i in candidates):
                    raise ValueError("Некорректный результат генерации.")
            elif path == "/api/import":
                items = payload.get("ideas")
                if not isinstance(items, list) or not 1 <= len(items) <= 10:
                    raise ValueError("Нужно от 1 до 10 сюжетов в поле ideas.")
                validated = []
                for item in items:
                    if not isinstance(item, dict):
                        raise ValueError("Каждый сюжет должен быть объектом.")
                    def field(name, limit=4000):
                        value = item.get(name)
                        if not isinstance(value, str) or not value.strip() or len(value) > limit:
                            raise ValueError("Некорректное поле: " + name)
                        return value.strip()
                    title = field("title", 180)
                    setup = field("setup")
                    punchline = field("punchline")
                    gag = field("visual_gag")
                    beats = item.get("beats")
                    chars = item.get("characters", [])
                    duration = item.get("duration")
                    kind = item.get("format", payload.get("format", core.DEFAULT_FORMAT))
                    spec = core.format_spec(kind)
                    aspect = item.get("aspect_ratio", spec["aspect_ratio"])
                    if aspect != spec["aspect_ratio"]: raise ValueError("Неверное соотношение сторон формата")
                    if not isinstance(beats, list) or not 1 <= len(beats) <= spec["max_beats"] or any(not isinstance(x,str) or not x.strip() or len(x)>2000 for x in beats):
                        raise ValueError("Нужно 1–%s этапов сюжета." % spec["max_beats"])
                    if not isinstance(chars, list) or not 1 <= len(chars) <= spec["max_cast"] or any(not isinstance(x,str) or not x.strip() or len(x)>120 for x in chars):
                        raise ValueError("Укажи 1–%s имён героев." % spec["max_cast"])
                    # Legacy non-agent imports without format retain their old 5–90s compatibility.
                    legacy = "format" not in item and "format" not in payload and not payload.get("agent")
                    lo, hi = (5, 90) if legacy else (spec["duration_min"], spec["duration_max"])
                    if type(duration) is not int or not lo <= duration <= hi:
                        raise ValueError("Нужна целая длительность %s–%s секунд." % (lo, hi))
                    known = {c["name"]: c for c in state.get("characters", [])}
                    if any(c not in known for c in chars):
                        raise ValueError("Неизвестный персонаж. Выбери героя из каталога, не меняя канон.")
                    guest_names = [c for c in chars if core.is_guest(known[c])]
                    allowed = payload.get("allow_guests", [])
                    if not isinstance(allowed, list) or any(not isinstance(c, str) for c in allowed):
                        raise ValueError("allow_guests must be a list of IDs or names")
                    if any(c not in allowed and known[c]["id"] not in allowed for c in guest_names):
                        raise ValueError("Гость требует явного выбора автора: " + str(guest_names))
                    hook = item.get("hook", "")
                    if not isinstance(hook, str) or len(hook)>2000:
                        raise ValueError("Некорректный хук.")
                    validated.append({"id":uuid4().hex,"title":title,"setup":setup,"premise":setup,"hook":hook,
                        "brief": str(item.get("brief") or setup)[:4000], "characters":chars,"character_ids":[known[c]["id"] for c in chars],"draft_characters":[c for c in chars if known[c]["status"]!="canon"],"beats":beats,
                        "visual_gag":gag,"punchline":punchline,"duration":duration,"duration_seconds":duration,
                        "format":kind,"aspect_ratio":aspect,"guest_characters":guest_names,
                        "mode":"agent-import","status":"proposed","review":None,"feedback":[],
                        "created_at":datetime.now(timezone.utc).isoformat()})
                    candidate = validated[-1]
                    for key in ("mechanism", "brief"):
                        if key in item:
                            candidate[key] = field(key)
                    if len(set(chars)) != len(chars):
                        raise ValueError("Повтор персонажа")
                    if payload.get("agent"):
                        check_candidate(state, candidate, payload, validated[:-1])
                    candidate["review"] = core.review(candidate)
                state["ideas"].extend(validated)
            else:
                idea_id = payload.get("idea_id")
                if not isinstance(idea_id, str):
                    raise ValueError("Нужен идентификатор сюжета.")
                idea = next((i for i in state["ideas"] if i["id"] == idea_id), None)
                if not idea:
                    raise LookupError("Сюжет не найден.")
                if path == "/api/review":
                    idea["review"] = core.review(idea)
                elif path == "critique":
                    note = payload.get("note")
                    if not isinstance(note,str) or not note.strip() or len(note)>4000:
                        raise ValueError("Нужен текст разбора до 4000 символов")
                    idea.setdefault("critiques", []).append(dict(note=note.strip(), role=payload["role"], created_at=core._stamp()))
                elif path == "/api/feedback":
                    rating = payload.get("rating")
                    note = payload.get("note", "")
                    if rating not in RATINGS or not isinstance(note, str) or len(note) > 4000:
                        raise ValueError("Некорректная оценка или заметка.")
                    core.save_feedback(state, idea_id, rating, note.strip())
                    if payload.get("author"):
                        state["feedback"][-1]["author"] = idea["feedback"][-1]["author"] = payload["author"]
                else:
                    raise LookupError("Маршрут не найден.")
            self.write(state)
            return state
