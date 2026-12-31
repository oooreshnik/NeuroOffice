# NeuroOffice — human character Lottie states

This library extends the existing Vera and Chatik native Lottie examples with the other nine human characters. It does not change robot assets or the existing two rigs.

- 9 character base documents, 27 distinct, editable action documents.
- 724 × 724 transparent canvas, 60 fps, 180 frames (3 seconds), neutral pose at the start/end.
- Native vector paths and named editable shape groups; original cast designs, role-specific gesture, nod and surprise. Not full-body IK or phoneme-specific speech; existing Vera/Chatik voice rig remains unchanged.
- Open the Center Lottie tab and choose a character's action. Download the native JSON or open it in Lottie Studio through its edit link. Native actions can also be added to scenes and switched in the inspector.

## Reproduction from repository root
Use an empty output directory per group. No writes to the original cast drawings.
```sh
node tools/lottie-studio/scripts/human-states/build-acting.mjs --cast-dir studio/src/cast --vector studio/lottie/vector.mjs --studio tools/lottie-studio --out human-states-acting-out
node tools/lottie-studio/scripts/human-states/build-editing.mjs . human-states-editing-out tools/lottie-studio
node tools/lottie-studio/scripts/human-states/build-remaining.mjs . studio/lottie/vector.mjs human-states-remaining-out
```
The three generators preserve the canonical named drawing routines and add pose-specific animation. For the editing group, vector.mjs is the existing repository converter supplied alongside its generator. Generated native assets are checked in under public/library.

## Verification
```sh
cd tools/lottie-studio
npm test
node scripts/human-states/validate-native-library.mjs --public=public --source-root=../..
```
The standalone cast-center test accepts QA_CENTER and QA_STUDIO environment variables for live test servers.
