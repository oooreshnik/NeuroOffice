"""NeuroOffice Writers Room – local, dependency-free scenario prototype.

The DEMO engine is a curated set of original mechanisms, not an LLM.
No external calls. A future adapter can implement the explicit prompt/JSON contract.
"""
from __future__ import annotations

import copy
import hashlib
import json
from pathlib import Path
import uuid
from datetime import datetime, timezone

SCHEMA_VERSION = 1
DRAFT_NOTE = "В сцене есть черновые герои; нужно отдельное решение о каноне."

# Canon: cast/README.md and cast/manifest.json; Board A approved by owner 2026-12-29.
# Canon describes characters, not production-ready rigs.
_CANON = [
    ("vera", "Вера", "Руководитель", "Краткая инструкция, практичный результат, сдержанная реакция."),
    ("chatik", "Чатик", "ИИ-ассистент", "Искреннее желание помочь, даже если недостаточно контекста."),
    ("pasha", "Паша", "Курьер", "Коротко, по существу, невозмутимо."),
]
_BOTS = [
    ("planchik", "Планчик", "ИИ-планировщик", "Порядок вместо импровизации."),
    ("fact", "Факт", "ИИ-ревьюер", "Проверяет источники, даже когда это мешает празднику."),
    ("iskra", "Искра", "ИИ-креативщик", "Делает из простого брифа спектакль."),
    ("bukva", "Буква", "ИИ-исполнитель", "Понимает команды буквально."),
    ("buffer", "Буфер", "ИИ-память", "Вспоминает старое и забывает только что сказанное."),
    ("econom", "Эконом", "ИИ-бюджетник", "Минимизирует расходы на любое действие."),
    ("tick", "Тик", "ИИ-автоматизатор", "Автоматизирует слишком рано или слишком часто."),
    ("zen", "Дзэн", "ИИ-помощник по благополучию", "Спокоен даже во время хаоса."),
]
# Board B approved in PR #5, universe/humans/README.md (6f293bf).
_HUMANS = [
    ("liza", "Лиза", "HR / культура", "Всё превращает в тимбилдинг."),
    ("grisha", "Гриша", "Системный администратор", "Невозмутимо спасает коллег от автоматизации."),
    ("misha", "Миша", "Стажёр", "Восторженный, задаёт очевидный вопрос слишком поздно."),
    ("albina", "Альбина", "Бухгалтер", "Строга в расчётах, любит простые радости."),
    ("artem", "Артём", "Дизайнер", "Правит композицию до последнего пикселя."),
    ("kira", "Кира", "Менеджер продаж", "Каждый разговор превращает в презентацию."),
    ("semyon", "Семён", "QA / тестировщик", "Находит редкие сценарии сбоя."),
    ("nina", "Нина", "Офис-менеджер", "Практичные решения вместо совещаний."),
]
# Distinct modes / punchline mechanisms. Original examples, not copied scenes.
# Tuple fields: key, tags, title, premise, hooks, beats, visual, punchline, duration
_TEMPLATES = [
    ("calendar", ("план", "дедлайн", "календар", "совещан", "встреч"), "Свободный слот",
     "На календаре нет ни одной свободной клетки.",
     "На экране календарь забит до 2099 года.",
     ("{a}: «Найди мне двадцать минут без встреч».", "{b} закрывает календарь. Стена офиса вдруг становится сплошным табло: «НЕ БЕСПОКОИТЬ».", "{a}: «Я же просила время, а не стену!»"),
     "Календарные квадраты складываются в физическую стену между столами.",
     "{c} проталкивает через щель кофе: «У тебя доставка. На завтра».", 24),
    ("coffee", ("кофе", "чай", "кухн", "напит"), "Кофе в облаке",
     "В офисной кухне не хватает чашек; нужно налить кофе одному коллеге.",
     "Пустая чашка и огромная кружка-облако на экране.",
     ("{a}: «Сделай мне кофе, только без лишнего».", "{b} удаляет сахар, молоко и чашку из схемы приготовления.", "{a} тянет руку за напитком: вместо кружки висит QR-код."),
     "Из QR-кода капает реальный кофе, а чашка остаётся пустой.",
     "{b}: «Сохранено в облако».", 23),
    ("printer", ("принтер", "печат", "документ", "офис"), "Последняя страница",
     "Одна страница нужна для подписания.",
     "Из принтера торчит длинная пустая лента.",
     ("{a}: «Распечатай только самую важную страницу».", "{b} вынимает бумагу, измеряет её линейкой и кладёт на весы.", "{a}: «Где подпись?»"),
     "Принтер печатает лист толщиной как кирпич.",
     "{b}: «Важность взвесил. Семьсот граммов».", 22),
    ("gift", ("санта", "подар", "новогод", "праздник", "корпоратив"), "Тайный подарок",
     "Коллеги готовят обмен сюрпризами.",
     "Под ёлкой коробка с гигантским знаком вопроса.",
     ("{a}: «Упакуй подарок так, чтобы никто не догадался».", "{b} аккуратно кладёт в коробку один подарок; поверх наклеивает сотню бирок «секрет».", "{c} пробует поднять коробку. Она вся рассыпается в запечатанные конверты."),
     "Лента из секретных конвертов метровой длины вокруг маленькой коробки.",
     "{b}: «Даже мне запретил доступ. Подарок потерян».", 26),
    ("meeting", ("планёр", "планер", "звонок", "встреч", "отчёт", "отчет"), "На беззвучном",
     "Команда собирается на короткий видеозвонок.",
     "В офисе десятки огромных кнопок mute.",
     ("{a}: «На встрече выключи всё лишнее».", "{b} последовательно выключает микрофон, уведомления, свет и окно.", "{a} сидит в совершенно тёмной переговорной. На экране горит одна кнопка."),
     "Все звуковые волны становятся маленькими значками выключенного микрофона.",
     "{c} шепчет: «Субтитры включить?».", 25),
    ("design", ("дизайн", "цвет", "кнопк", "интерфейс", "макет"), "Согласование пикселя",
     "В проекте нужно чуть-чуть подвинуть логотип.",
     "Один огромный курсор держит микроскопический пиксель.",
     ("{a}: «Подвинь лого на один пиксель».", "{b} двигает всё здание офиса относительно указателя; скрипят этажи.", "{a} смотрит в окно: соседний офис теперь прямо перед ней."),
     "Всё здание перемещается на огромной редакторской сетке, логотип неподвижен.",
     "{b}: «Логотип сохранил оригинальный».", 20),
    ("security", ("пароль", "доступ", "безопас", "секрет"), "Доступ по заявке",
     "Коллега требует доступ к общему файлу.",
     "На мониторе дверь с замком и кнопкой «Запросить доступ».",
     ("{a}: «Открой папку, пожалуйста».", "{b} распечатывает заявку, ставит её на стол, открывает физическую папку.", "{a} пытается достать бумаги: срабатывает окошко «Укажите обоснование»."),
     "Обычная папка превращается в миниатюрный банковский сейф.",
     "{c}: «Мне туда накладную положить. Есть доступ к дырке?».", 24),
    ("delivery", ("достав", "заказ", "курьер", "посылк", "пицц"), "До двери",
     "Поступила доставка обеда.",
     "Коробка стоит в холле перед нарисованной дверью.",
     ("{a}: «Просто доставь пиццу до двери».", "{b} самодовольно перерисовывает на плане кабинеты, делает дверь рядом с пиццей.", "{a}: «Но я в другом конце офиса!»"),
     "Перегородки едут на колёсиках, а коробка неподвижна.",
     "{c}: «Доставка двери оплачена?».", 21),
    ("budget", ("бюджет", "лимит", "токен", "эконом", "смет"), "Нулевой расход",
     "Офис пытается сократить затраты на совещание.",
     "Таблица сметы показывает красную строку «воздух».",
     ("{a}: «Сделай встречу максимально экономной».", "{b} убирает воду, стулья и каждую лишнюю букву повестки.", "{a} показывает пустой лист: «А где вопрос?»"),
     "Коллеги стоят перед листком с одной крохотной точкой.",
     "{b}: «Оставил точку. Запятая дороже».", 21),
    ("file", ("файл", "папк", "проект", "резерв", "архив"), "Невидимая папка",
     "Офисный файл надо найти быстро.",
     "Стол покрывается стопкой одинаковых папок FINAL.",
     ("{a}: «Где последняя версия?»", "{b} подносит стопку с надписями «Финал», «Финал-точно», «Финал-наверное».", "{a} достаёт снизу самый мятый лист."),
     "Башня папок раскачивается, верхняя табличка гласит «Окончательно».",
     "{b}: «Это исходник. Его я спрятал, чтобы не портить».", 23),
    ("deadline", ("дедлайн", "срок", "время", "спеш", "задач"), "Срочно",
     "Задача должна стать первой в очереди.",
     "На доске задач все карточки красные.",
     ("{a}: «Эту задачу поставь выше остальных».", "{b} поднимает карточку на верёвке, остальные карточки тоже начинают подниматься.", "{a} встаёт на стул и смотрит на потолок."),
     "Разноцветные карты задач висят под потолком, как гирлянда.",
     "{c}, входя: «Всё срочное? Тогда я на втором этаже подожду».", 22),
    ("support", ("ошибка", "поддерж", "баг", "тест", "сломал"), "Тестовая ошибка",
     "Кнопка в офисном приложении не нажимается.",
     "Огромная клавиша с надписью «Починить».",
     ("{a}: «Ошибка появляется при нажатии кнопки».", "{b} снимает кнопку с телефона, кладёт её на стол.", "{a} пытается нажать пальцем на пустой экран."),
     "Кнопка в виде физического кубика лежит рядом с телефоном.",
     "{b}: «Воспроизвести больше невозможно. Закрываю тикет».", 23),
    ("sound", ("звук", "тиш", "громк", "голос", "шум"), "Цифровая тишина",
     "Коллеги просят тишины на время разговора.",
     "В переговорной зависает ползунок громкости.",
     ("{a}: «Убавь шум в офисе».", "{b} двигает ползунок вниз. Все предметы перестают звучать, даже стук двери.", "{a} удивлённо хлопает ладонями. Тишина."),
     "В кадре лишь пузырьки субтитров от кофемашины и стула.",
     "{c} молча протягивает табличку: «Уберите субтитры, шумят».", 20),
    ("hr", ("hr", "найм", "работник", "коллег", "сотрудник"), "Новый сотрудник",
     "Команда ждёт нового коллегу после собеседования.",
     "У офисного стола пришита новая табличка имени.",
     ("{a}: «Он должен идеально вписаться в команду».", "{b} сажает пустой офисный стул рядом с остальными; проверяет размеры рулеткой.", "{a}: «А где сам сотрудник?»"),
     "Стул входит между двумя столами с идеальным зазором.",
     "{b}: «По размерам прошёл. Характер пока грузится».", 22),
    ("review", ("ревью", "соглас", "провер", "критик"), "Один хороший комментарий",
     "Команде нужно быстро согласовать работу.",
     "На экране одна кнопка согласования и невероятно много заметок.",
     ("{a}: «Оставь только одно замечание, самое существенное».", "{b} склеивает все стикеры в один гигантский рулон бумаги.", "{a} разворачивает его: рулон тянется до соседней комнаты."),
     "Один комментарий физически занимает весь офис.",
     "{b}: «Количество замечаний сократил. Объём — нет».", 24),
    ("loop", ("ролик", "монтаж", "анимац", "видео", "серия"), "Круговой монтаж",
     "Новый ролик нужно сделать зацикленным.",
     "На мониторе шкала монтажа свернулась в кольцо.",
     ("{a}: «Финал должен незаметно переходить в начало».", "{b} соединяет два конца таймлайна. Камера поворачивается, и рабочий стол начинает вращаться.", "{a} ловит улетающую мышку."),
     "По кругу едут столы и персонажи; в центре неподвижный монитор.",
     "{c} заходит с той же посылкой второй раз: «Опять вы?».", 24),
]

# Character types for coherent casting. A caller requests a result, B executes;
# optional C is observer. Selected characters are never silently substituted.
_BOT_IDS = {row[0] for row in _BOTS} | {"chatik"}
_REGULAR_IDS = {row[0] for row in _CANON + _HUMANS}
_GUEST_IDS = {row[0] for row in _BOTS}
FORMATS = {
    "short_sketch": {"aspect_ratio": "9:16", "duration_min": 15, "duration_max": 30, "max_cast": 8, "max_beats": 12},
    "main_episode": {"aspect_ratio": "16:9", "duration_min": 180, "duration_max": 300, "max_cast": 19, "max_beats": 80},
}
DEFAULT_FORMAT = "short_sketch"

def format_spec(value=DEFAULT_FORMAT):
    if not isinstance(value, str) or value not in FORMATS:
        raise ValueError("Unknown format; use short_sketch or main_episode")
    return FORMATS[value]

def participation(c):
    if c.get("id") in _REGULAR_IDS:
        return "regular"
    if c.get("id") in _GUEST_IDS:
        return "guest"
    return c.get("participation", "guest")

def is_guest(c):
    return c.get("status") == "canon" and participation(c) == "guest"
_RATINGS = {
    "approve": "approved", "approved": "approved", "accept": "approved",
    "accepted": "approved", "like": "approved", "ok": "approved", "да": "approved",
    "одобрено": "approved", "одобрить": "approved", "нравится": "approved",
    "reject": "rejected", "rejected": "rejected", "dislike": "rejected",
    "нет": "rejected", "отклонено": "rejected", "отклонить": "rejected",
    "revise": "revise", "revision": "revise", "changes": "revise",
    "needs_revision": "revise", "доработать": "revise", "доработка": "revise",
}

def _stamp() -> str:
    return datetime.now(timezone.utc).isoformat()

def _normalize(value: str) -> str:
    return value.casefold().replace("ё", "е").strip()

def initial_state() -> dict:
    chars = []
    for status, rows, source in (("canon", _CANON, "main"), ("canon", _HUMANS, "PR #5"),
                                 ("canon", _BOTS, "Cast 2026-12-29")):
        chars.extend({"id": key, "name": name, "role": role, "traits": traits,
                      "status": status, "source": source, "participation": "guest" if key in _GUEST_IDS else "regular"}
                     for key, name, role, traits in rows)
    return {"schema_version": SCHEMA_VERSION, "characters": chars, "ideas": [],
            "feedback": [], "created_at": _stamp()}

def apply_cast_decision(state: dict) -> dict:
    """Upgrade approved old Board A/B candidates; preserve story decisions."""
    approved = {row[0]: "PR #5" for row in _HUMANS}
    approved.update({row[0]: "Cast 2026-12-29" for row in _BOTS})
    names = set()
    for c in state["characters"]:
        c["participation"] = participation(c)
        if c["id"] in approved and c.get("source") == "PR #1" and c["status"] == "draft":
            c.update(status="canon", source=approved[c["id"]])
            names.add(c["name"])
    if names:
        for idea in state["ideas"]:
            drafts = idea.get("draft_characters", [])
            if names.intersection(drafts):
                idea["draft_characters"] = [name for name in drafts if name not in names]
                if not idea["draft_characters"] and isinstance(idea.get("review"), dict):
                    notes = idea["review"].get("notes", [])
                    if DRAFT_NOTE in notes:
                        notes.remove(DRAFT_NOTE)
    return state


def _resolve(state: dict, selected: list[str] | None) -> list[dict]:
    if not isinstance(state, dict) or not isinstance(state.get("characters"), list):
        raise ValueError("Invalid scenario state")
    lookup = {_normalize(str(x.get(field, ""))): x for x in state["characters"]
              for field in ("id", "name")}
    if selected is None or selected == []:
        selected = ["vera", "chatik", "pasha"]
    if not isinstance(selected, list) or not all(isinstance(x, str) for x in selected):
        raise ValueError("characters must be a list of IDs or names")
    cast = []
    for key in selected:
        char = lookup.get(_normalize(key))
        if char is None:
            raise ValueError(f"Unknown character: {key}")
        if char not in cast:
            cast.append(char)
    if not 2 <= len(cast) <= 3:
        raise ValueError("Select 2 or 3 distinct characters for a short sketch")
    # Prefer a human caller and AI executor when there is a mixed cast.
    cast.sort(key=lambda c: c["id"] in _BOT_IDS)
    if len(cast) == 3 and cast[1]["id"] not in _BOT_IDS and cast[2]["id"] in _BOT_IDS:
        cast[1], cast[2] = cast[2], cast[1]
    return cast

def _validate_brief(brief: str) -> str:
    if not isinstance(brief, str) or not brief.strip():
        raise ValueError("Brief must not be empty")
    if len(brief) > 4000:
        raise ValueError("Brief exceeds 4000 characters")
    return brief.strip()

def _pick_templates(state: dict, brief: str) -> list[tuple]:
    q = _normalize(brief)
    used = {x.get("mechanism") for x in state.get("ideas", [])}
    # Keyword selection for the demo only; never simulate semantic understanding.
    matched = [(sum(term in q for term in row[1]), row) for row in _TEMPLATES]
    seed = int(hashlib.sha256(q.encode("utf-8")).hexdigest()[:10], 16)
    ranked = sorted(matched, key=lambda x: (
        x[1][0] not in used, x[0],
        int(hashlib.sha256(f"{seed}:{x[1][0]}".encode()).hexdigest()[:8], 16)
    ), reverse=True)
    return [row for _, row in ranked[:3]]

def _format_template(template: tuple, cast: list[dict], brief: str) -> dict:
    key, _, title, premise, hook, beats, visual, punch, duration = template
    mapping = {"a": cast[0]["name"], "b": cast[1]["name"],
               "c": cast[2]["name"] if len(cast) > 2 else cast[0]["name"]}
    idea = {"id": uuid.uuid4().hex, "title": title, "brief": brief,
            "characters": [x["name"] for x in cast],
            "character_ids": [x["id"] for x in cast],
            "draft_characters": [x["name"] for x in cast if x["status"] != "canon"],
            "setup": premise, "premise": premise, "hook": hook,
            "beats": [beat.format(**mapping) for beat in beats],
            "punchline": punch.format(**mapping), "visual_gag": visual,
            "duration": duration, "duration_seconds": duration, "format": DEFAULT_FORMAT, "aspect_ratio": "9:16",
            "guest_characters": [x["name"] for x in cast if is_guest(x)],
            "mechanism": key, "mode": "demo", "status": "draft",
            "created_at": _stamp(), "feedback": [],
            "disclaimer": "DEMO — шаблонный локальный пример, без ИИ, не канон."}
    idea["review"] = review(idea)
    return idea

def generate(state: dict, brief: str, characters: list[str] | None,
             mode: str = "demo", format: str = DEFAULT_FORMAT) -> list[dict]:
    """Generate three draft sketches and append them to the session state."""
    if format != DEFAULT_FORMAT:
        raise ValueError("DEMO supports short_sketch only; use context and import for main_episode")
    if mode.lower() != "demo":
        raise ValueError("Only offline DEMO is enabled; model adapter not configured")
    brief = _validate_brief(brief)
    cast = _resolve(state, characters)
    ideas = [_format_template(row, cast, brief) for row in _pick_templates(state, brief)]
    state.setdefault("ideas", []).extend(ideas)
    return ideas

def review(idea: dict) -> dict:
    """Deterministic structure check, not an independent AI's taste judgement."""
    beats = idea.get("beats", [])
    chars = idea.get("characters", [])
    duration = idea.get("duration", idea.get("duration_seconds", 0))
    if not isinstance(duration, (int,float)):
        duration = 0
    hook = str(idea.get("hook", ""))
    punch = str(idea.get("punchline", ""))
    visual = str(idea.get("visual_gag", ""))
    kind = idea.get("format", DEFAULT_FORMAT)
    spec = format_spec(kind)
    main = kind == "main_episode"
    scores = {
        "hook": 5 if hook else 1,
        "structure": 5 if isinstance(beats,list) and 2 <= len(beats) <= (spec["max_beats"] if main else 4) else 2,
        "pacing": 5 if spec["duration_min"] <= duration <= spec["duration_max"] else 1,
        "cast": 5 if isinstance(chars,list) and 1 <= len(chars) <= (spec["max_cast"] if main else 3) else 2,
        "visual": 5 if visual else 1,
        "punchline_present": 5 if punch else 1,
    }
    notes = ["Это проверка структуры, а не оценка смешного эффекта.",
             "Ритм и длительность требуют проверки на прочитанных репликах.",
             "Визуальный гэг и реакцию зрителя утверждают авторы."]
    if idea.get("draft_characters"):
        notes.append(DRAFT_NOTE)
    if not hook: notes.append("Добавь понятный визуальный хук в первые секунды.")
    if not punch: notes.append("Нужна финальная реплика или действие.")
    if not visual: notes.append("Добавь конкретный визуальный гэг.")
    if not spec["duration_min"] <= duration <= spec["duration_max"]:
        notes.append("Цель — основная серия 180–300 секунд, 16:9." if main else "Цель — самостоятельный скетч на 15–30 секунд.")
    if main: notes.append("Проверь развитие конфликта и финальную развязку. Петля не обязательна.")
    overall = round(sum(scores.values()) / len(scores), 2)
    return {"scores": scores, "overall": overall, "notes": notes,
            "method": "DEMO: эвристическая проверка структуры, не AI-комедийный критик",
            "humor": None, "requires_author_review": True}

def save_feedback(state: dict, idea_id: str, rating: str, note: str = "") -> dict:
    if not isinstance(rating, str) or _normalize(rating) not in _RATINGS:
        raise ValueError("rating must be approved, rejected or revise")
    if not isinstance(note, str) or len(note) > 4000:
        raise ValueError("Invalid feedback note")
    idea = next((x for x in state.get("ideas", []) if x.get("id") == idea_id), None)
    if idea is None:
        raise ValueError("Idea not found")
    normalized = _RATINGS[_normalize(rating)]
    entry = {"id": uuid.uuid4().hex, "idea_id": idea_id, "rating": normalized,
             "note": note.strip(), "created_at": _stamp()}
    state.setdefault("feedback", []).append(entry)
    idea.setdefault("feedback", []).append(copy.deepcopy(entry))
    idea["status"] = normalized
    # Story approval does not grant character canon.
    return entry

def build_generation_prompt(state: dict, brief: str, characters: list[str] | None, format: str = DEFAULT_FORMAT) -> dict:
    """Portable adapter input; no SDK, keys, HTTP or implicit provider calls."""
    brief = _validate_brief(brief)
    spec = format_spec(format)
    cast = [c for c in state["characters"] if (c["status"] == "canon" and participation(c) == "regular") or
            c["name"] in (characters or []) or c["id"] in (characters or [])]
    if characters:
        for key in characters:
            if not any(key in (c["name"], c["id"]) for c in cast):
                raise ValueError("Неизвестный герой: " + key)
        cast = [c for c in cast if c["name"] in characters or c["id"] in characters]
    keys = ("id","title","characters","mechanism","setup","visual_gag","punchline","status")
    result = {
        "brief": brief, "format": format, "aspect_ratio": spec["aspect_ratio"],
        "canonical_rules": "universe/CANON.md",
        "editorial_tone": json.loads((Path(__file__).resolve().parents[2] / "universe" / "canon.json").read_text(encoding="utf-8"))["editorial_tone"],
        "guest_policy": "Гости только по явному выбору автора; канон и готовность ассетов независимы.",
        "shorts_production_guidance": ["До написания реплик выбери понятный без звука первый кадр: герой, действие и визуальная аномалия или конфликт.","Сразу придумай неожиданный, но логичный финальный панчлайн; проверь, что завязка создаёт ожидание, а развязка его удовлетворяет или переосмысливает.","Спроектируй смысловую петлю: последний кадр и действие естественно возвращают к первому. Сопоставь композицию, позы, направление движения и непрерывность звука; не обрывай реплики и не ослабляй шутку ради петли.","Только после этого напиши короткие реплики и промежуточные события: каждый бит меняет ситуацию или усиливает ожидание. Удали лишнюю экспозицию и пояснение после панча.","Критик проверяет первый кадр без звука, обещание/развязку, провалы темпа и стык конца с началом. Сценарная оценка — гипотеза до реального теста; не выдумывай метрики."],
        "shorts_optional_ideas": ["Открытая петля любопытства: в первом кадре намекни на странность или вопрос, который хочется разрешить. Финал честно отвечает на него; не путай этот приём с техническим зацикливанием.","Скрытый гэг: заложи ненавязчивую визуальную деталь или реплику в начале, смысл которой становится понятен только после панчлайна. На повторном просмотре она даёт второй уровень юмора. Не превращай это в обязательную загадку.","Shorts Series: когда несколько сюжетов естественно связаны, предложи мини-арку, сезоны или эпизоды. Сохраняй самостоятельность каждого скетча и его панчлайн. Возможность последовательного просмотра — направление для проверки при доступности функции на канале, не требование к сценарию.","Актёрская реакция и визуальный монтаж: иногда молчаливый взгляд, микрожест, смена крупности или реакция другого героя смешнее ещё одной реплики. Выбирай момент реакции осмысленно и не перегружай кадр.","Комедийный ритм и контраст звука: попробуй короткую осмысленную паузу, внезапную тишину или резкий монтажный переход перед панчлайном, если это усиливает неожиданность. Сравни варианты темпа на черновике; не добавляй паузу автоматически."],
        "cast": copy.deepcopy(cast),
        "allowed_character_ids": sorted(c["id"] for c in cast),
        "used_ideas": [{k:x.get(k) for k in keys} for x in state["ideas"] if x.get("mode") != "demo"][-20:],
        "recent_feedback": copy.deepcopy(state["feedback"][-12:]),
        "response_schema": {"type":"object", "key":"ideas", "min":1, "max":10,
            "idea_fields":["title","characters","mechanism","setup","hook","beats","visual_gag","punchline","duration"],
            "characters":"1–8 имён из cast", "beats":"1–12 строк с действием и репликами", "duration":"15–30 целых секунд"}
    }
    result["response_schema"]["idea_fields"] += ["format", "aspect_ratio"]
    result["response_schema"].update(format=format, aspect_ratio=spec["aspect_ratio"])
    if format == "main_episode":
        del result["shorts_production_guidance"], result["shorts_optional_ideas"]
        result["episode_production_guidance"] = [
            "Основная серия 3–5 минут, горизонтальный кадр 16:9. Создай полноценную завязку, развитие конфликта, поворот и развязку.",
            "Разбей действие на сцены и последовательные биты с конкретными репликами и предварительными интервалами; учитывай фактическую читку.",
            "Выбирай персонажей по их мотивам и функции в серии; не включай весь регулярный каст автоматически.",
            "Финальная развязка важнее отдельного панчлайна; смысловая или техническая петля не обязательна.",
            "Проверь причинность, темп, читаемость, режиссуру и непротиворечивость канону. Не выдумывай реакцию аудитории."
        ]
        result["response_schema"].update(characters="1–19 имён из выбранного cast", beats="1–80 строк сцен/битов с действием и репликами", duration="180–300 целых секунд")
    return result
