"""Local, immutable production revision receipts. No master or artist source is replaced."""
from contextlib import contextmanager
from pathlib import Path, PurePosixPath
import hashlib, json, os, re, shutil, uuid

SCHEMA = 1
ID = re.compile(r"[0-9a-f]{32}")


def digest(path):
    with Path(path).open("rb") as stream:
        h = hashlib.sha256()
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(block)
    return h.hexdigest()



def portable_source(checkout, source):
    """Never disclose workstation paths in portable receipts."""
    checkout, source = Path(checkout).resolve(), Path(source).resolve()
    return source.relative_to(checkout).as_posix() if source.is_relative_to(checkout) else "external-manual-input"


def dependency_path(checkout, relative, episode_id):
    """Dependency keys are checkout-relative, bounded to compile source directories."""
    if not isinstance(relative, str) or "\\" in relative or ":" in relative:
        raise ValueError("Invalid compile dependency")
    p = PurePosixPath(relative)
    if p.is_absolute() or ".." in p.parts or p.as_posix() != relative or p.suffix not in {".json", ".mjs", ".cjs", ".js", ".svg"}:
        raise ValueError("Invalid compile dependency")
    prefixes = ("studio/src/", "studio/lottie/", "studio/" + episode_id + "/", "tools/lottie-studio/public/", "tools/lottie-studio/lib/")
    if not relative.startswith(prefixes): raise ValueError("Unapproved compile dependency")
    checkout = Path(checkout).resolve()
    path = checkout.joinpath(*p.parts)
    if path.resolve() != path or not path.is_file(): raise ValueError("Compile dependency missing or unsafe: " + relative)
    return path

def atomic_json(path, data):
    path = Path(path)
    temp = path.with_name(path.name + "." + uuid.uuid4().hex + ".tmp")
    try:
        with temp.open("x", encoding="utf-8") as out:
            json.dump(data, out, ensure_ascii=False, indent=2)
            out.flush()
            os.fsync(out.fileno())
        os.replace(temp, path)
    finally:
        if temp.exists(): temp.unlink()


def atomic_copy(source, target):
    """The destination is a disposable work alias, never a master/source."""
    target = Path(target)
    temp = target.with_name(target.name + "." + uuid.uuid4().hex + ".tmp")
    try:
        shutil.copyfile(source, temp)
        os.replace(temp, target)
    finally:
        if temp.exists(): temp.unlink()


def create_copy(source, target):
    """Install first compatibility copy without overwriting an existing file."""
    target = Path(target)
    if target.exists(): return
    temp = target.with_name(target.name + "." + uuid.uuid4().hex + ".tmp")
    try:
        shutil.copyfile(source, temp)
        # Link the complete *copy*, not the immutable original. Never replace target.
        try: os.link(temp, target)
        except FileExistsError: pass
    finally:
        if temp.exists(): temp.unlink()


class RevisionStore:
    def __init__(self, work):
        self.work = Path(work).resolve()
        self.work.mkdir(parents=True, exist_ok=True)
        self.ledger = self.work / "revisions.json"
        self.folder = self.work / "revisions"
        self.folder.mkdir(exist_ok=True)
        if self.folder.resolve() != self.folder or self.ledger.is_symlink():
            raise ValueError("Revision store must remain inside episode work directory")

    @contextmanager
    def lock(self):
        # OS locks release on process exit; keep the lock file, never unlink it.
        lock_path = self.work / "revisions.lock"
        if lock_path.is_symlink(): raise ValueError("Unsafe revision lock")
        with lock_path.open("a+b") as f:
            if os.name == "nt":
                import msvcrt
                if f.tell() == 0: f.write(b"0"); f.flush()
                f.seek(0)
                msvcrt.locking(f.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(f.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            yield

    def fresh(self):
        token = uuid.uuid4().hex
        path = self.folder / token
        path.mkdir()
        return token, path

    def _record_path(self, rec):
        if not isinstance(rec, dict) or not isinstance(rec.get("id"), str) or not ID.fullmatch(rec["id"]):
            raise ValueError("Malformed revision ID")
        kind = rec.get("kind")
        if kind not in ("compile", "studio"):
            raise ValueError("Malformed revision kind")
        expected = "draft.json" if kind == "compile" else "studio.json"
        path = self.folder / rec["id"] / expected
        if path.resolve() != path or not path.is_file() or digest(path) != rec.get("sha256"):
            raise ValueError("Revision missing or hash mismatch: " + rec["id"])
        return path

    def read(self):
        if not self.ledger.exists():
            return {"schema": SCHEMA, "compile": None, "studio": None, "history": []}
        try:
            state = json.loads(self.ledger.read_text("utf-8"))
        except (OSError, ValueError) as exc:
            raise ValueError("Revision ledger unreadable; refusing automatic fallback") from exc
        if not isinstance(state, dict) or state.get("schema") != SCHEMA or not isinstance(state.get("history"), list) or set(state) != {"schema", "compile", "studio", "history"}:
            raise ValueError("Malformed revision ledger; refusing automatic fallback")
        latest_compile = latest_studio = None
        seen = set()
        for entry in state["history"]:
            if not isinstance(entry, dict) or not isinstance(entry.get("id"), str) or not ID.fullmatch(entry["id"]) or entry["id"] in seen or not isinstance(entry.get("inputs"), dict):
                raise ValueError("Malformed revision history")
            seen.add(entry["id"])
            if entry.get("kind") == "compile":
                latest_compile, latest_studio = entry, None
            elif entry.get("kind") == "studio" and latest_compile and entry.get("compile_id") == latest_compile["id"] and entry.get("inputs") == latest_compile["inputs"]:
                latest_studio = entry
            else:
                raise ValueError("Malformed revision history linkage")
        if state["compile"] != latest_compile or state["studio"] != latest_studio:
            raise ValueError("Revision ledger points to an old or inconsistent revision")
        for key in ("compile", "studio"):
            rec = state[key]
            if rec is not None:
                if rec.get("kind") != key or rec not in state["history"]:
                    raise ValueError("Revision ledger does not match history")
                self._record_path(rec)
        if state["studio"] is not None and (state["compile"] is None or state["studio"].get("compile_id") != state["compile"].get("id")):
            raise ValueError("Studio revision is not linked to latest compile")
        return state

    def publish(self, kind, token, inputs, compile_id=None):
        state = self.read()
        if kind == "studio" and (state["compile"] is None or state["compile"]["id"] != compile_id or state["compile"]["inputs"] != inputs):
            raise ValueError("Studio export is not linked to current compiled inputs")
        path = self.folder / token / ("draft.json" if kind == "compile" else "studio.json")
        rec = {"id": token, "kind": kind, "sha256": digest(path), "inputs": inputs}
        if kind == "studio": rec["compile_id"] = compile_id
        self._record_path(rec)
        state[kind] = rec
        if kind == "compile": state["studio"] = None
        state["history"].append(rec)
        atomic_json(self.ledger, state)
        return rec

    def select(self, kind, inputs):
        state = self.read()
        rec = state[kind]
        if rec is None:
            raise ValueError("No verified %s revision; run %s first (legacy JSON must use explicit edit=)" % (kind, kind))
        if rec.get("inputs") != inputs:
            raise ValueError("Brief/keys/audio/scene changed since verified revision; compile and studio again")
        return self._record_path(rec), rec
