# «Новогоднее сокращение» · редактируемая постановка

[Задание 004](../../tasks/004-new-year-budget/TASK.md) · [Мастер и отчёт](../../tasks/004-new-year-budget/result/) · `short_sketch` · 17 с · 9∶16

## Как открыть

Для просмотра достаточно `final.mp4`. Для правки импортируйте нужную композицию в Lottie Studio. Три нативных JSON содержат векторные контуры, иерархию и ключи. Картинка не зависит от веб-шрифтов, внешних картинок или сетевых сервисов. Звук подключается отдельно из `studio/media`.

| Композиция | В монтаж попадают локальные кадры при 60 fps | Редактируемый источник |
| --- | --- | --- |
| [Монитор](../ny-ledger/ny-ledger.json) | 72–143 в начало, 0–71 в конец | [Рука, сумма и курсор](../ny-ledger/scene.mjs) |
| [Кабинет](ny-budget.json) | 0–359 до общего плана, 360–659 после него | [Вера и Чатик](scene.mjs) |
| [Офис](../ny-team/ny-team.json) | Все 216 кадров. Люди видны до кадра 113 включительно | [Коллеги, кресла и щелчок](../ny-team/scene.mjs) |

[Монтаж](timeline.json) задаёт пять отрезков с исключённой правой границей. [Раскадровка](board.md) и [экспорт мастерской](board.json) относятся к постановке v1. Решение владельца о тексте зафиксировано в TASK.md. [Общие векторные элементы](winter.mjs) задают окно, гирлянду и смену формы кисти на риге Чатика. В каждом каталоге `brief.json` управляет камерой, `keys.json` хранит два канала артикуляции. Планирование в Cinetic Studio идёт при 30 Гц, JSON и монтаж используют 60 кадров/с. Проекты камеры лежат в `studio/projects/ny-*.json`.

[Три монофайла](audio/) сохранены вместе с [параметрами голосов](audio/tembr.json). Для сборки достаточно этих WAV. Файл [placement.json](audio/placement.json) хранит тройки из начальной и конечной секунд дубля и точки входа в мастер. [dialogue.py](dialogue.py) собирает голоса, [score.py](score.py) создаёт шумы и раскладывает микс по исходным композициям. `--blocking` предназначен только для раннего аниматика и перезапишет ключи и звук сцен. При изменении `winter.mjs` пересоберите все три сцены, так как две из них импортируют модуль из соседней папки.

## Воспроизведение сборки

Рабочая среда на Windows использовала Python 3.14.4, NumPy 2.4.4, SciPy 1.17.1, Pillow 13.0.0, imageio-ffmpeg 0.8.2, fontTools 4.69.1, FFmpeg и ffprobe 9.0.2, Node 22.22.2, Chrome 159 и HyperFrames 0.10.11 с GSAP 3.15.0. Для новой установки учитывайте [требования проекта](../../tools/lottie-studio/docs/HANDOFF.md) и `engines` в `studio/package.json`. Укажите путь к Chrome в `CHROME`, к каталогу установленного пакета hyperframes с подкаталогом dist в `HF_PATH`. Нужны Segoe UI и Segoe UI Black для пересборки типографики. Видеоряд хранит буквы на мониторе как готовые кривые. Пересоздать их после правки текста можно через `python studio/ny-budget/letters.py`.

Команды ниже выполняются из корня репозитория в PowerShell. Чтобы сохранить сданную версию, используйте отдельную рабочую копию. Сборка заменяет итоговые файлы. Синтез речи повторять не требуется.

```powershell
python studio/ny-budget/score.py
node studio/ny-budget/captions.mjs
foreach ($id in 'ny-ledger','ny-team','ny-budget') {
    python studio/engine.py $id compile sheet studio preview
    if ($LASTEXITCODE) { throw $id }
}
python studio/ny-budget/assemble.py preview
python studio/ny-budget/qa/analyse.py studio/work/preview.mp4 studio/work/preview-qa
python studio/ny-budget/qa/sync.py studio/work/preview.mp4 studio/work/preview-qa
```

Просмотрите черновик. Для ручной ревизии в редакторе используйте предусмотренный движком шаг `edit=<путь-к-json>`. После утверждения версии выведите соответствующие полные рендеры.

```powershell
foreach ($id in 'ny-ledger','ny-team','ny-budget') {
    python studio/engine.py $id movie
    if ($LASTEXITCODE) { throw $id }
}
python studio/ny-budget/qa/export_sources.py --promote
python studio/ny-budget/assemble.py movie
python studio/ny-budget/qa/poster.py
$movie='tasks/004-new-year-budget/result/final.mp4'
python studio/ny-budget/qa/analyse.py $movie studio/work/finalqa
python studio/ny-budget/qa/sync.py $movie studio/work/finalqa
python tools/lottie-studio/engine/visual_qa.py $movie --out studio/work/project-qa --plan studio/ny-budget/qa/events.json --max-tiles 28
node studio/ny-budget/qa/playback.mjs $movie studio/work/finalqa
```

Проверка `visual_qa.py` требует новый каталог вывода. При повторном запуске укажите другой путь. Экспорт сверяет квитанции рендера, хеши и возврат из Studio. Сменяемые JSON сохраняются в `studio/work/<id>/pre-export`. Сборка использует проверенные ревизии из `studio/work`, прозрачные титры [HyperFrames](captions.mjs) и единый [микс](audio/mix.wav). Параметры в [cues.json](cues.json) задают общие для SRT и изображения интервалы в кадрах. После пересборки сверьте сцены, прослушайте мастер и два повтора стыка, обновите отчёт и SHA-256.
