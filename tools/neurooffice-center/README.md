# NeuroOffice Center

Portable source snapshot of the local NeuroOffice production center. Original desktop installation remains unchanged.

## Start from repository root
```sh
python tools/neurooffice-center/web/server.py --port 8799
```
Open http://127.0.0.1:8799/ (local only). Python 3.10+ and existing repository assets are required. The server uses the repository root automatically; optionally set NEUROOFFICE_ROOT or --repo. It does not publish content or call paid APIs.

## Modules
- web/ — local dashboard, episodes, scripts, cast, motion, audio, context, QA and YouTube views.
- context-engine/ — minimal scene context, catalog, reproducible pilot, benchmark and tests. The recorded byte reduction is not provider token usage.
- motion-library-drafts/ — native Chatik/Vera/Pasha motion, portrait prototypes, manifests, previews and tests; draft motions are not full rigs.
- audio-library/ — catalog and rights/availability metadata; no local copyrighted audio is copied. Optional NEUROOFFICE_MEDIA_ROOT points to authorized external project media. Missing external files remain unavailable.
- integration-qa/ — compatibility manifest, preflight, tests and silent contact sheet.
- CENTER-PLAN.md — center plan.
- [DIRECTION-PROFILES.md](DIRECTION-PROFILES.md) — proposed directing profiles, reusable agent brief, A/B protocol and QA. In the web dashboard open `#direction`.

## Optional local integrations
Set NEUROOFFICE_MEDIA_DB to the path of the authorized Media Control Center SQLite database; YouTube analytics read it only, without Google API calls. If absent, the analytics shows unavailable. No database, credentials, browser profile, cache, logs, or analytics screenshots are included. Audio records referencing external media require the owner to supply that media locally; do not claim remote assets are accessible.

## Testing
From repository root: python tools/neurooffice-center/context-engine/test_context.py and python tools/neurooffice-center/web/test_web.py. Some integration tests require existing episode media and optional authorized local media. They must report missing assets rather than fabricate results. Node tests use the studio dependencies already defined in this repo; see motion module README files.

This directory is intentionally self-contained and not a rewrite of the animation engine. Preserve existing episodes and use a separate pull request for Ponytail/context optimizations.
