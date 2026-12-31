# Native human actor adapter (production staging)

`actor(id, pose, speech)` in `adapter.mjs` supports the nine additional regular humans: Pasha, Liza, Grisha, Misha, Albina, Artem, Kira, Semyon, Nina. Vera and Chatik retain their historical procedural rig, pose channel and speech behavior. `actorCapabilities(id)` distinguishes these two paths before staging; it is not a promise of universal facial or skeletal control.

```js
import { actor, actorCapabilities } from './adapter.mjs'

// For a 30 fps authoring shot: gesture at 0.5–3.5 s, then neutral.
const id = 'albina'
const cap = actorCapabilities(id)
const shapes = actor(id, {
  actions: [{ action: 'gesture', start: 15, end: 105 }]
}, [])
// Existing stage API; position, scale and rotation belong to the outer layer.
layer('Albina', shapes, { a: cap.pivot, p: [270, 480], s: [62, 62] })
```

### Native timing and capabilities

- `gesture`, `nod`, `surprise`: the corresponding character-specific authored editable Lottie files in `tools/lottie-studio/public/library/office-ID-ACTION.json`. `idle`: base native clip. No action array (or empty array) means the exact neutral drawing from its first frame, not an automatic idle loop. Several bases are static; `idle` does not promise motion for every actor.
- Source canvas 724 × 724; anchor 362,362. Source clips are 180 frames at 60 fps. `start` and exclusive `end` are integers in the **30 fps authoring** timebase used by `compile`, not output fps. `compile` doubles their time for 60 fps. Frames outside scheduled actions show neutral.
- Each window maps the complete authored clip, preserving its easing, editable vector geometry and prop connections. Typical duration is 90 frames / 3 seconds. Choose a suitable window based on performance; very compressed clips are technically possible but are not an acting recommendation. Overlapping or unordered actions are rejected. The adapter does not blend two independent character drawings.
- Repeating an action reuses its drawing with retimed native keys. A distinct action adds its own drawing; complex multi-character shots can hit the existing validation budgets for vector shapes/nodes/vertices. In particular Pasha's three different action drawings together exceed the current shape budget. Stage shorter independent shots with one action per actor where needed; do not disable resource checks. Validate the complete composition, not only individual characters.
- Arbitrary `blink`, `look`, `brow`, `tilt`, arm/hand transform, speech visemes, walk cycle and body IK are **not exposed as independent native channels** for these nine. They exist only where baked into specific library actions. Requests to animate unsupported channels throw an error rather than secretly applying a generic motion to the artwork. For a required new gesture/angle, make and approve a dedicated versioned native source in Lottie Studio; never counterfeit articulation by rotating unrelated shapes.
- Nonzero `speech` throws because there is no approved per-character mouth articulation. `speechPolicy:'ignore'` is an explicit opt-out only for a silent-mouth reaction shot or intentionally offscreen voice; it does not produce lip sync. Use Vera/Chatik where the existing amplitude-envelope mouth rig suits the scene, or commission new authored mouth variants for these humans before a close speaking shot. Independent audio still belongs to the episode's audio track.

### QA

Run from the repository root:

```sh
node studio/lottie/actor-rig.test.mjs
node studio/lottie/actor-rig-render.mjs /path/outside/repo/actor-rig-contact.png
```

The structural suite validates all nine neutral poses, all 27 actions plus idle selection, repeated-action timing, clear errors and both legacy rigs. The rendering check uses the repository's vendored Lottie SVG renderer in isolated headless Chromium and compares actual sampled frames with the native library files, including before/after neutral frames. It does not modify the source library or use external generation services. For each new final shot still inspect actual anatomy, prop grips, proportions, pose silhouettes and reactions with the scene's framing and audio.
