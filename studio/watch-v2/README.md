# «Кто это смотрит?» · Огурец V2 · НЕ ДОДЕЛАНО

**Черновик для правок. Публикация не согласована.** Ветка `episodes/watch-v2-wip`. Локальный ID A-005 не задаёт номер в общем каталоге. Серия 05 уже занята. Кодыч, Риска и Огурец взяты из локального оригинала. Их статус в общем касте не менялся.

[Видео для сравнения](../../episodes/watch-v2/watch-v2.mp4?raw=true) · [Кадры](../../episodes/watch-v2/watch-v2-sheet.jpg) · [Постановка V2](BRIEF-v2.md) · [Исходный сценарий](SCRIPT-v1.md) · [Контроль звука](../../episodes/watch-v2/checks/master.json) · [Стык](../../episodes/watch-v2/checks/stats.json)

## Что делать следующему агенту

1. Открой ветку с этим файлом и посмотри контрольный MP4 два раза подряд. В нём уже вшиты субтитры. Сохрани этот экспорт для сравнения. Новый рендер попадёт в `out/`.
2. Владелец отметил, что серия не закончена. Конкретный список правок пока не передан. Ниже указаны точки для просмотра, а не утверждённые дефекты.
3. Проверь на экране телефона, виден ли повтор на 7,9–9,3 с, не перекрывают ли титры жест Чатика и медаль на 13,7–18,9 с, хватает ли паузы Кодычу на 18,9–19,8 с. После свайпа на 22–24 с Огурец должен продолжать танец на первом кадре без остановки и фейда. Счётчики в сюжете вымышлены.
4. В реплике Кодыча на 11–13 с сохранён мат. При изменении фразы синхронно обновить звук, мимику и титры. Отдельно согласовать лексику и результат с автором до выхода.

## Где менять

| Задача | Файлы |
| --- | --- |
| Монтаж, сцены, камера | [watch.cjs](src/scenes/watch.cjs), [watch_direct.py](watch_direct.py) |
| Поющий Огурец, свет, награда | [watch-show.cjs](src/scenes/watch-show.cjs) |
| Экран, повторы, рассылка | [watch-phone.cjs](src/scenes/watch-phone.cjs) |
| Роботы, мимика, позы, телефон | [watch-art.cjs](src/scenes/watch-art.cjs), [duo-cast.cjs](src/scenes/duo-cast.cjs), [Чатик](src/cast/trio/chatik.cjs) из main на feac5908 |
| Звук и движение рта | [watch_mix.py](watch_mix.py), [исходники Sound и фон](media/) |
| Обложка | [cover-v2.cjs](cover-v2.cjs) |

В миксе plum — Кодыч, lemon — Риска, chatik — Чатик, star — Огурец. Файлы watch-wa и watch-wk содержат голос Кодыча, watch-wb и watch-wr — Риски, watch-wc — Чатика, watch-wo — Огурца. Музыка в watch-wm, эффекты в watch-wx и kassa-fx. Исходные WAV приложены, синтез и ключи не нужны. Сведение создаёт watch.wav, watch-bed.wav, watch-mouth.json и раздельные дорожки в work/watch.

## Как повторить сборку

Все команды выполняются **в этой папке**. Сборщик Motion Studio с поддержкой петли и необходимые скрипты Cinetic и Claude Animated Shorts лежат здесь же вместе с лицензиями. Сборщик использует локальные review.py и upstream. Общую студию менять не требуется. Нужны Node.js 24, Python 3.12, FFmpeg и ffprobe в PATH, шрифты Segoe UI и Segoe UI Black. Для точного совпадения используйте Windows.

~~~powershell
cd studio/watch-v2
npm install
python -m pip install numpy Pillow
New-Item -ItemType Directory -Force work/watch,out
python watch_mix.py
python watch_direct.py
python build.py watch-v2 sheet
python build.py watch-v2 proxy
~~~

Проверьте out/watch-v2-preview.mp4. watch_direct.py перезаписывает projects/watch-v2.json и SRT. Правки тайминга вносите в генератор. При ручном редактировании JSON пропустите вызов генератора. Версия без встроенных титров хранится в отдельном projects/watch-v2-clean.json, её монтаж надо обновлять синхронно.

~~~powershell
python build.py watch-v2 full
python build.py watch-v2-clean hd
node cover-v2.cjs
python loopcheck.py out/watch-v2.mp4 --bed media/watch-bed.wav
python verify.py
~~~

Контрольный экспорт длится 24 с, 720 кадров, 1440 × 2560, 30 fps, H.264, AAC 48 кГц, стерео. verify.py проверяет эти параметры и сравнивает звук с чистой версией при её наличии. После изменения длительности обновите проверку, границы стыка и длину микса. Проверьте два повтора в out/watch-v2-x2.mp4, отдельные переходы видео, микса и музыки в out/watch-v2-loop/. Каталог episodes содержит переданный черновик, не заменяйте его до проверки нового варианта.
