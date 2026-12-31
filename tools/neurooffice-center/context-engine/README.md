# NeuroOffice Center / Context Engine v1

Python 3.10+, standard library only. Repo read-only; local outputs only. No git write/pull/push, provider requests or asset copying.

```
python -B context.py catalog
python -B context.py preflight --story С02 --stage scripting --character chatik --character liza --character grisha
python -B context.py preflight --episode 04-five-stars --stage motion --character vera --shot cut-01
python -B context.py build --episode 04-five-stars --stage motion --character vera --shot cut-01 --out example
python -B test_context.py
```
Use `--story С02` (Cyrillic С or Latin C) for a shared sketch from `editorial/shorts-66`. Unprefixed `01` to `13` still refer to the optional local scripts-13 archive. The checked-in catalog is a snapshot. Run the catalog command above to rebuild it locally.

`--repo PATH` before command overrides source checkout. `catalog.json` exposes actual episodes, story origins, cast and stages. `example/episode.json` defines selected source ranges/characters; `context.md` compact stage context; `preflight.json` is read-only status; `metrics.json` exact byte/whitespace-word comparison, not provider usage. `--story 01` selects an exact story envelope; proposed stays proposed. `--character` is repeatable. Episode ID/numeric story origin/character ID are stable, shot ID is scoped to source project snapshot. No inferred full roster; pass required cast. Source revision records dirty state; do not treat dirty commits as immutable published releases.

Roadmap: separate reviewed PRs after owner approval, first slim context and manifest, then scene/shot integration, motion and audio adapter integration, QA runner, finally controlled Ponytail comparison. No canonical modifications in this isolated prototype. Context omits full canon, scripts and asset data; links give on-demand access. Canonical AGENTS and author decisions prevail. Check rights before audio reuse. Prototype motions not production ready. Preserve creative freedom.

Fresh catalog and context packs include a bounded snapshot of `universe/canon.json` and source references to `universe/CANON.md` and `universe/canon.json`. The approved premise, separate 16:9 main-episode and 9:16 short-sketch targets, permanent cast and guest-only policy guide future production; they do not retroactively approve a story. Only historical episode IDs explicitly listed in `legacy_short_ids` are classified as legacy shorts. `participation` is taken from the cast manifest (or the explicit approved canon IDs for an older manifest), never inferred from the portrait. Guest selection is not explicit author approval for a new production. The shared `editorial/shorts-66` archive is identified as `short_sketch` by provenance; other historical rows remain unclassified unless their source explicitly records a format. Existing checked-in example/context/catalog snapshots are preserved, not silently rewritten.
