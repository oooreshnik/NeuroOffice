# Нейроофис Центр: локальная библиотека звука

**Только инвентаризация и просмотр по желанию.** Не вызывает Tembr API, Sound, Gemini, ElevenLabs; не скачивает, не генерирует и не воспроизводит звук автоматически. Исходники репозитория и файлы медиа неизменны. В реестре только известные папки проекта, привязанные к явному allowlist; ключи и .env не читаются.

## Запуск (Python 3.11+)
```powershell
cd "tools/neurooffice-center/audio-library"
python -X utf8 audio_index.py build
python -X utf8 audio_index.py validate
python -X utf8 audio_index.py select --role printer
python -X utf8 audio_index.py select --character chatik --role dialogue_line --limit 4
python -X utf8 audio_index.py preview sfx.printer
python -X utf8 -m unittest -v test_audio_index.py
```

Последняя команда preview **выводит только разрешённый путь**, звука не включает. Веб-интерфейс по клику пользователя ищет точный ID в манифесте, затем использует `resolve_preview(m, cue_id)`; только после успешной проверки может отдать локальный аудиофайл. Не принимать путь от браузера. Не загружать аудио до клика; используйте controls, preload=none, без autoplay. Сервер только localhost. При изменении SHA или пропаже файла preview недоступен до нового build.

## Контракт
`audio-manifest.json` — schema_version 1, entries: id, type, role, character_id, episode, voice, asset{root,path,sha256,bytes,duration_sec,probe,sample_rate,channels}, rights{status,provenance,note}, reuse{status,reason}, preview{allowed,root,path}, timing (null если не известен). roots — локальная серверная конфигурация; не раскрывать абсолютные пути в публичном UI. В preview используйте относительный идентификатор, а не абсолютный путь.

- `sfx.printer`: реальный дискретный эффект; существующий Sound-оригинал из эпизодной ветки two-words, тайминг и RMS target взяты из score.py. Это кандидат к переиспользованию после проверки прав.
- `sound.office.foley-bed`: смешанный фон/эффекты, не вычлененные SFX. Не считать отдельные cue-позиции автоматически независимыми ресурсами.
- `voice.casting.<Voice>`: тестовая фраза для кастинга, preview_only; список 20 голосов и сохранённые статусы ready/failed/missing. Не использовать фразу как реплику другой сцены.
- `voice.tembr.<job>.<номер>` и `voice.<scene>.<номер>`: реальные scene-bound WAV. Тайминг из экспортного manifest или явного score.py. observed voice character map — доказательство использования, не утверждённый канон. 
- `mix.*`, `sound.*`, `music.*`: финальные/рабочие смеси и уже имеющиеся локальные WAV, не извлекаем музыку. 
- SHA-группы показывают повторяющиеся байты, файл не копируется и не удаляется. Все права `unknown`; допускается локальный просмотр предоставленных пользователем файлов, не автоматическое включение в коммерческий материал.

ffprobe ищется в PATH. На текущем ПК не найден. WAV измеряются точно по заголовкам (sample frames / sample rate), сжатые MP3 — контейнерная длительность существующим ffmpeg из imageio_ffmpeg. Метод указан для каждой записи; нет придуманных значений. Начальный build: 68 записей, 5 групп одинаковых SHA, 0 предупреждений.

## Когда агент готовит эпизод
1. Запроси select по role/character/episode и передай в контекст только нужный ID, хэш, выбранный источник и тайминг, не весь манифест.
2. Проверь, что голос и реплика подходят конкретному сценарию и согласованы; кастинг не канон. Для новой реплики подготовь существующий Tembr job.json без сетевого запроса: id, provider, model, characters, lines; не пытайся заменить текст другой фразой.
3. Tembr находится в checkout `tools/tembr`. Существующий dry-run документирован в `AGENT-MODE.md`: python scripts/tembr_agent.py examples/neurooffice.json (без --execute). **Индекс не запускает его даже в dry-run.** При готовом job можно проверить manifest и SHA; uncertain/failed требуют ручной проверки, не повторной генерации. Макет тестов использует только статические данные.
4. Перед любым production use — отдельное подтверждение прав и сцены. Не смешивать общий bed с голосом, если не подтверждён его состав; не переносить исходную громкость как универсальную. Сохранять канонические решения в контролируемой ветке, не менять текущий рабочий checkout.
