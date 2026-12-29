# Тембр — режим для агента

- Два движка, Google Gemini и ElevenLabs через AI STAR. Ключи только в .env.local.
- Запустите локальный сервер: npm run dev.
- Проверка сценария без запросов к API: python scripts/tembr_agent.py examples/neurooffice.json
- Платная генерация только при явном --execute: python scripts/tembr_agent.py examples/neurooffice.json --execute
- Сценарий JSON: id (уникальный для версии), provider, model, characters (имя → voice, опциональный style для Google), lines (speaker, text, опциональные voice/style).
- Результат в exports/agent-jobs/<id>: MP3/WAV, отдельные WAV реплик и manifest.json с порядком, таймкодами и статусом.
- Повтор с тем же id и сценарием переиспользует готовые дорожки. При изменении сценария создайте новый id. После сетевого сбоя статус uncertain: не повторяйте платный вызов, пока не проверите биллинг. --retry-uncertain разрешает явный повтор.
- План показывает число запросов и символов, оценку длительности. Стоимость зависит от тарифа, не оценивается без ставки.
- Голоса Sarah и Will проверены как тестовые, не утверждённые персонажные профили.
- AI STAR принимает MP3; Google-стили и теги не передаются. Мастеринг веб-студии доступен локально отдельно.
