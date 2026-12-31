# NeuroOffice — human character Lottie states

## V3 · 31.12.2026

Паша, Лиза, Гриша, Миша, Альбина, Артём, Кира, Семён и Нина сохраняют прежние ID.
Версия рисунка в `office-cast.json` для этих девяти равна `artVersion: 3`.
У Веры и Чатика остаются исходные шаблоны с `perform.mjs`.
[Разбор и контрольные кадры](QA-v3.md) · [SHA-256](sha256.json).

Из `tools/lottie-studio` запусти

```powershell
node scripts/human-states/build.mjs --check
node scripts/human-states/roundtrip.mjs
node scripts/human-states/validate-native-library.mjs --public=public --source-root=../..
node scripts/human-states/review.mjs ../../studio/work/human-review full
```

Для изменения рисунка открой соответствующий генератор из списка ниже и [finish.mjs](finish.mjs).
Он добавляет детали и вторичное движение внутри именованных групп в координатах исходника.
Команда `node scripts/human-states/build.mjs --write` собирает 36 документов в новой временной
папке, валидирует и обновляет только эти JSON в `public/library`. Затем выполни
`node scripts/human-states/review.mjs ../../studio/work/human-review previews` для девяти PNG.
После проверки отличий обнови контрольные суммы через `node scripts/human-states/roundtrip.mjs --update`
и повтори проверки. SHA-256 считается для UTF-8 сериализации `JSON.stringify` каждого документа в памяти.

Фоновая проверка использует изолированный Chromium и встроенный SVG-плеер Studio.
Вместо `full` для быстрой проверки поз доступен режим `keys`. После режима можно перечислить ID
через пробел. В папке проверки сохраняются PNG, номера кадров, границы и разница на стыке в `frames.json`.
Для проверки 33 ссылок на редактор добавь к валидатору `--editor-url=http://127.0.0.1:8809 --browser`
с фактическим портом Studio.

## Original pipeline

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
