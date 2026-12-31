"""Local revision regression; synthetic files only, no user source or paid calls."""
import json, tempfile, unittest
from pathlib import Path
from revisions import RevisionStore, atomic_json, create_copy, digest, portable_source, dependency_path


class ProductionRevisions(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.work = Path(self.temp.name) / "work"
        self.store = RevisionStore(self.work)
        self.inputs = {"brief": "a", "keys": "b", "audio": "c"}

    def publish(self, kind, value, inputs=None, parent=None):
        token, folder = self.store.fresh()
        path = folder / ("draft.json" if kind == "compile" else "studio.json")
        path.write_text(value, encoding="utf-8")
        return self.store.publish(kind, token, inputs or self.inputs, compile_id=parent), path

    def test_portable_source_and_dependency_paths(self):
        checkout = Path(self.temp.name) / "repo"
        approved = checkout / "tools/lottie-studio/public/library/office-kira.json"
        approved.parent.mkdir(parents=True)
        approved.write_text("rig")
        external = Path(self.temp.name) / "private-artist.json"
        external.write_text("manual")
        self.assertEqual(portable_source(checkout, approved), "tools/lottie-studio/public/library/office-kira.json")
        self.assertEqual(portable_source(checkout, external), "external-manual-input")
        self.assertEqual(dependency_path(checkout, portable_source(checkout, approved), "clip"), approved.resolve())
        for path in ("../private-artist.json", "studio/work/clip/draft.json", "C:/private.json", "tools/lottie-studio/public/../private.json"):
            with self.assertRaises(ValueError): dependency_path(checkout, path, "clip")

    def test_latest_cross_process_and_immutable_prior(self):
        first, draft1 = self.publish("compile", "draft1")
        studio1, old = self.publish("studio", "revision1", parent=first["id"])
        second, draft2 = self.publish("compile", "draft2")
        with self.assertRaisesRegex(ValueError, "No verified studio"):
            RevisionStore(self.work).select("studio", self.inputs)
        studio2, new = self.publish("studio", "revision2", parent=second["id"])
        path, rec = RevisionStore(self.work).select("studio", self.inputs)
        self.assertEqual((path, rec["id"], rec["sha256"]), (new, studio2["id"], digest(new)))
        self.assertEqual(old.read_text(), "revision1")
        self.assertEqual(draft1.read_text(), "draft1")
        self.assertEqual(draft2.read_text(), "draft2")
        self.assertEqual(len(self.store.read()["history"]), 4)

    def test_failed_staging_not_promoted_and_explicit_link(self):
        compile1, _ = self.publish("compile", "draft")
        saved, _ = self.publish("studio", "good", parent=compile1["id"])
        token, folder = self.store.fresh()
        (folder / "studio.json").write_text("failed candidate")
        with self.assertRaises(ValueError):
            self.store.publish("studio", token, self.inputs, compile_id="bad")
        self.assertEqual(self.store.select("studio", self.inputs)[1], saved)

    def test_inputs_file_hash_and_ledger_fail_closed(self):
        draft, _ = self.publish("compile", "draft")
        _, path = self.publish("studio", "good", parent=draft["id"])
        for key in self.inputs:
            altered = self.inputs | {key: "changed"}
            with self.assertRaisesRegex(ValueError, "changed"):
                self.store.select("studio", altered)
        path.write_text("tampered")
        with self.assertRaisesRegex(ValueError, "hash mismatch"):
            RevisionStore(self.work).select("studio", self.inputs)
        self.store.ledger.write_text("{")
        with self.assertRaisesRegex(ValueError, "fallback"):
            RevisionStore(self.work).select("studio", self.inputs)

    def test_ledger_pointer_rollback_rejected(self):
        draft, _ = self.publish("compile", "draft")
        first, _ = self.publish("studio", "old", parent=draft["id"])
        self.publish("studio", "new", parent=draft["id"])
        ledger = self.store.read()
        ledger["studio"] = first
        atomic_json(self.store.ledger, ledger)
        with self.assertRaisesRegex(ValueError, "old or inconsistent"):
            RevisionStore(self.work).select("studio", self.inputs)

    def test_missing_latest_never_uses_legacy_root(self):
        legacy = self.work.parent / "episode.json"
        legacy.write_text("legacy")
        with self.assertRaisesRegex(ValueError, "explicit edit="):
            self.store.select("studio", self.inputs)
        self.assertEqual(legacy.read_text(), "legacy")
        compile1, _ = self.publish("compile", "draft")
        _, studio = self.publish("studio", "new", parent=compile1["id"])
        studio.unlink()
        with self.assertRaisesRegex(ValueError, "hash mismatch"):
            self.store.select("studio", self.inputs)

    def test_first_compatibility_copy_is_not_original_or_overwrite(self):
        _, source = self.publish("compile", "original")
        target = self.work.parent / "root.json"
        create_copy(source, target)
        target.write_text("artist edit")
        create_copy(source, target)
        self.assertEqual(target.read_text(), "artist edit")
        self.assertEqual(source.read_text(), "original")


if __name__ == "__main__": unittest.main()
