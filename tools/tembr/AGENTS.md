# AGENTS.md — Тембр

Версия 0.1.2. Это локальная утилита озвучки. Сначала читать README.md и AGENT-MODE.md. Не менять канон Нейроофиса.
- По умолчанию работайте через CLI, не UI. Убедитесь, что локальный сервер запущен, /api/health возвращает нужный provider.
- Для нового эпизода создать JSON с уникальным id, provider, model, characters и lines. Согласовать голоса с авторами: Sarah/Will — тестовые, не канон.
- Выполнять сначала dry-run: `.venv/Scripts/python.exe scripts/tembr_agent.py examples/neurooffice.json` (в Unix использовать Python среды).
- Только когда человек авторизовал платную генерацию, запускать ту же команду с `--execute`.
- Не повторять запросы со статусом uncertain автоматически; сначала проверить биллинг и запросить явное разрешение на повтор. Не удалять готовые stems.
- Результаты: exports/agent-jobs/<id>/{manifest.json,dialogue.wav,dialogue.mp3,###-stem.wav}; manifest хранит start_sec/end_sec. Перед публикацией прослушать экспорт.
- Никогда не читать или печатать значение API-ключа в чате/логах/коммитах. Не передавать ключ другому провайдеру. .env.local создаётся setup.py локально.
- Проверить npm run lint, npm run build; тестировать без платного API по умолчанию. При обновлении менять package.json/lock, VERSION и CHANGELOG.

Для новых людей 09–16 используй src/data/humans.json и examples/humans.json. У Лизы выбран Sarah. Это отдельное назначение, демонстрационные голоса Веры и Чатика не переносятся в канон.
