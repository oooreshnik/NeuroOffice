# Нейроофис Центр / Интегратор и QA

## Что готово
- `preflight.py` — локальный read-only CLI на Python stdlib. Ссылки только относительно корней, запрет выхода через traversal/ссылки и служебных путей. Источник — существующие JSON Motion Studio, cast manifest и контекстный каталог, никакой новой БД.
- `manifests/five-stars.json` — производный манифест опубликованной 04 «Пять звёзд»: 480 кадров/30 fps, 7 планов (полуоткрытые source/output диапазоны), реальные Вера, Чатик, Паша; исходный WAV и hit frames; fingerprint canonical project.
- `manifests/five-stars-compatibility.json` — те же реальные данные и 3 явных проверочных кандидата idle из нативных библиотек человека/бота. Это проверка контракта, НЕ утверждение, что новые клипы уже внесены в фильм. Audio reference `mix.stars4` — исключительно проверка хэша существующей дорожки, без микширования или playback.
- `reports/qa-summary.json` — web-ready, schema_version 1, episode_id slug/context_episode_id, checks[], status ready/not-ready/invalid, artifacts[], render_performed. Проверки pass/warn/fail/not-checked: неизвестное не объявляется успешным. UI читает файл, не запускает CLI.
- `presets/sheet-spec.json` и `presets/sheet.jpg` — реальный Motion Studio render.cjs, режим sheet, 3 кадра 0/60/150 без генерации/воспроизведения звука или MP4. Изображение визуально проверено, лишние 3 пустые ячейки — формат штатного шестиколоночного листа. Существующий master ffprobe: 480 кадров, 30 fps, 9:16, stereo 48 kHz, длительность аудио соответствует. SHA256/size в отчёте.

## Запуск
Из integration-qa в PowerShell, передать путь к каноническому локальному checkout. Нужен доступный ffprobe в PATH (установленные локальные инструменты MotionKit подходят), Python и существующий Node/native Canvas Motion Studio. Ничего не устанавливается.
```powershell
python -B preflight.py --repo '../../..' --manifest manifests/five-stars-compatibility.json
python -B preflight.py --repo '../../..' --manifest manifests/five-stars-compatibility.json --sheet
python -B tests/test_preflight.py '../../..'
```
Exit code 0 ready, 1 invalid, 2 not-ready. Без --sheet CLI ничего не рендерит. Превью пишет только в presets, отчет только в reports.

## QA
51 фактическая проверка интегрированного манифеста PASS; 15 модульных сценариев PASS (позитив, дубли/неизвестные ID, запрещённые пути, изменение хэша проекта, расхождение контекста, gap/fade, выход cue за кадры, отсутствие мастера, clip rig/version/fps/frames/blend, reference prototype не становится ready, audio hash/ID/timing и запрет новой непроверенной reuse). Canonical git status до/после идентичен, текущая незакоммиченная серия не изменялась. Режим sheet не обращался к сети, API и аудио.
Результат dry-run — корректная совместимость, а НЕ автоматическая полнометражная сборка: готовые motion adapters человек/робот тестируются независимо, новый клип не инъецируется в готовую сцену. Прототипы reference-card не считаются полноценной анимацией. Существующие аудио лицензии/новое использование не подтверждены. Валидация проверяет структуру и метаданные, не художественное качество/семантическое соответствие всего фильма. Remotion/HyperFrames/Blood остаются отдельными workflow; этот контракт реально исполнен только для локального Motion Studio. Никаких платных вызовов, новых зависимостей, git push или правок canonical repo.
