"""Agent entry point. UTF-8 JSON in/out, no network or model dependency."""
import argparse
import json
from pathlib import Path
import sys
import core
from storage import StateStore

ROOT = Path(__file__).resolve().parent


def parser():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--data", type=Path, default=ROOT/"data/state.json")
    commands = p.add_subparsers(dest="action", required=True)
    context = commands.add_parser("context")
    context.add_argument("brief")
    context.add_argument("--cast", nargs="+")
    context.add_argument("--format", choices=core.FORMATS, default=core.DEFAULT_FORMAT)
    commands.add_parser("list")
    save = commands.add_parser("save")
    save.add_argument("file", help="UTF-8 JSON or - for stdin")
    save.add_argument("--parent")
    save.add_argument("--allow-draft", nargs="+", default=[])
    save.add_argument("--allow-guest", nargs="+", default=[])
    save.add_argument("--format", choices=core.FORMATS)
    commands.add_parser("cast")
    for name in ("show","critique","feedback","export","handoff"):
        sub = commands.add_parser(name)
        sub.add_argument("id")
        if name == "critique":
            sub.add_argument("role", choices=["reader","director","self"])
            sub.add_argument("note")
        if name == "feedback":
            sub.add_argument("rating", choices=["approve","reject","revise"])
            sub.add_argument("--author", required=True)
            sub.add_argument("--note", default="")
        if name in ("export","handoff"):
            sub.add_argument("file", type=Path)
    return p


def summary(i):
    return {k:i.get(k) for k in ("id","parent_id","title","status","duration","mode")} | {"version":i.get("version",1), "format": i.get("format", core.DEFAULT_FORMAT), "aspect_ratio": i.get("aspect_ratio", core.format_spec(i.get("format", core.DEFAULT_FORMAT))["aspect_ratio"])}


def run(args):
    db = StateStore(args.data)
    cmd = args.action
    if cmd == "save":
        raw = sys.stdin.buffer.read() if args.file == "-" else Path(args.file).read_bytes()
        doc = json.loads(raw.decode("utf-8-sig"))
        if not isinstance(doc,dict):
            raise ValueError("Ожидается объект с ключом ideas")
        payload = dict(ideas=doc.get("ideas"), agent=True, allow=args.allow_draft, allow_guests=args.allow_guest, parent=args.parent)
        if args.format: payload["format"] = args.format
        state = db.update("/api/import",payload)
        return [summary(i) | {"checks":i["review"]} for i in state["ideas"][-len(payload["ideas"]):]]
    state = db.read()
    if cmd == "list":
        return [summary(i) for i in state["ideas"]]
    if cmd == "cast":
        return state["characters"]
    if cmd == "context":
        return core.build_generation_prompt(state,args.brief,args.cast,args.format)
    idea = next((i for i in state["ideas"] if i["id"] == args.id),None)
    if not idea:
        raise ValueError("Неизвестный ID. Используй list.")
    if cmd == "show":
        return idea
    if cmd == "handoff":
        fields = ("title","brief","setup","characters","duration","beats","visual_gag","punchline","hook","mechanism")
        scene = {key:idea.get(key) for key in fields}
        scene.update(format=summary(idea)["format"], aspect_ratio=summary(idea)["aspect_ratio"])
        missing = [k for k in ("hook","mechanism") if not scene.get(k)]
        packet = {"ideas":[scene], "origin":summary(idea), "needs_completion":missing,
                  "critiques":idea.get("critiques",[]), "feedback":idea.get("feedback",[])}
        with args.file.open("x", encoding="utf-8") as out:
            json.dump(packet,out,ensure_ascii=False,indent=2)
        return {"file":str(args.file.resolve()), "needs_completion":missing}
    if cmd == "export":
        text = [f"# {idea['title']}", f"{idea['id']} · v{idea.get('version',1)} · {idea['status']} · {idea['duration']} с · {summary(idea)['format']} · {summary(idea)['aspect_ratio']}",
                ", ".join(idea["characters"]), "Черновые роли — " + (", ".join(idea.get("draft_characters",[])) or "нет"),
                "## Первый кадр", idea.get("hook") or idea["setup"], "## Сцена",
                *idea["beats"], "## Визуальный гэг", idea["visual_gag"], "## Финал", idea["punchline"]]
        with args.file.open("x", encoding="utf-8") as out:
            out.write("\n\n".join(text)+"\n")
        return {"file":str(args.file.resolve()), **summary(idea)}
    if cmd == "feedback" and not args.author.strip():
        raise ValueError("Укажи автора решения")
    path = "critique" if cmd == "critique" else "/api/feedback"
    result = db.update(path,dict(vars(args),idea_id=args.id))
    return next(summary(i) for i in result["ideas"] if i["id"] == args.id)


if __name__ == "__main__":
    sys.stdout.reconfigure(encoding="utf-8")
    try:
        print(json.dumps(run(parser().parse_args()),ensure_ascii=False,indent=2))
    except (ValueError,LookupError,OSError) as exc:
        print(json.dumps({"error":str(exc)},ensure_ascii=False))
        sys.exit(1)
