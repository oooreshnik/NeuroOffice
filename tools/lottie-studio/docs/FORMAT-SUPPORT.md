# Lottie Studio · Format support

The service generates real, self-contained vector animation formats, not renamed files.

| Format | Output | Verified local scope |
| --- | --- | --- |
| Lottie JSON | UTF-8 JSON | Original safe animation object, no destructive conversion |
| dotLottie 2.0 | ZIP (DEFLATE + CRC32) | manifest.json (version "2") and a/animation.json, one self-contained animation |
| Telegram animated sticker | GZIP Bodymovin JSON (.tgs, tgs:1) | strict local subset, 512×512, 60 FPS, 1–180 frames, ≤65536 compressed bytes |

Validation is not a full implementation of every Lottie renderer or official Telegram backend. The local safety profile rejects external image/font/audio URLs, executable expressions/scripts, malformed/nonfinite input, cycles/prototypes/accessors, 3D, masks/effects/remap, unsupported complex shapes, and excessive JSON/depth/node/shape/vertex/timeline size. General JSON/dotLottie accepts supported 2D shapes, solids, null layers and bounded internal vector precomps; no remote fetching or embedding arbitrary resources.

TGS is deliberately narrower: standalone two-dimensional shape layers visible for the full loop, no parent, time stretch/remap, external assets/images/solids/text/3D/masks/effects/star/repeater/merge/gradient strokes. The validator checks actual keyframe endpoint continuity (not merely a loop flag), bounded temporal easing, geometric control hulls and transform bounds; uncertain spatial tangents/skew, complex timeline or precomp cannot be exported as TGS. A conservative bounds failure may reject a visually valid complex animation; export JSON or dotLottie rather than relax the check blindly. Native Telegram upload/playback is not performed or guaranteed. No account, external server or Telegram token is used.

Imports: safe JSON is the primary editable source. Strict .tgs import requires bounded gzip and the same TGS validation. Strict .lottie import supports a single v2 animation with only manifest and a/<id>.json, safe literal filenames, bounded compressed/decompressed data, matching local+central ZIP records and CRC; no extraction to disk. v1 archives, multi-animation containers, embedded resources/themes/state machines and encrypted or streaming ZIP records are rejected with an honest error. Original files are not changed.

API exports from lib/exports.mjs:
- validateAnimation(animation) -> width,height,fps,frames,duration,layerCount,shapeCount,bytes,version
- validateTgs(animation) -> same metadata plus tgs:true,compressedBytes
- exportJson / exportLottie / exportTgs -> Buffer
- importTgs / importLottie -> validated plain animation object, or FormatError with safe code/message.

Sources:
- https://core.telegram.org/stickers#animated-stickers-and-emoji
- https://core.telegram.org/api/stickers#animated-stickers
- https://github.com/TelegramMessenger/bodymovin-extension
- https://dotlottie.io/spec/2.0/
- https://lottie.github.io/lottie-spec/dev/specs/format/

Tests: node --test tests/exports.test.mjs. Includes native GZIP decode and independent Python ZIP reader check, rejection fixtures and round-trip. No heavy software packages were installed.
