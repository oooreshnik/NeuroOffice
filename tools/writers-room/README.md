# NeuroOffice Writers Room 0.2.0

Сценарная мастерская для работы из чата. Нужен Python 3.11+ со стандартной библиотекой. Интернет и браузер для CLI не требуются. Моделью служит агент, открывший проект. Python не вызывает модели.

Открой папку с AGENTS.md в Codex и напиши «Мастерская, придумай три разных конфликта на испытательном сроке. Один финал сделай немым. Сохрани варианты». Если клиент не читает AGENTS.md, укажи ему [инструкции](../../.agents/skills/neurooffice-writers-room/SKILL.md).

## Работа агента

Из каталога room.py используй python room.py --help и команды из ../../.agents/skills/neurooffice-writers-room/SKILL.md. Для эксперимента используй отдельное хранилище, например python room.py --data data/sandbox.json save examples/holiday.json. Общий файл CLI и локального интерфейса — data/state.json. Рабочие данные и блокировки не входят в дистрибутив. Перед обновлением сделай резервную копию данных и перезапусти старый сервер, если он открыт.

Для передачи одной версии используй handoff, для читаемой постановочной карточки — export. Копии на разных машинах не синхронизируются автоматически. Markdown ещё не является монтажным проектом Motion Studio.

Start-Writers-Room.cmd открывает необязательный локальный интерфейс. Генератор в браузере демонстрационный. Независимая оценка требует отдельного читателя. Проверки Python оценивают только форму.

## Источники идей, не кодовых заимствований
- https://github.com/talsraviv/comedy-writers-room
- https://github.com/chnjames/stephen-chow-skill
- https://github.com/sb-dev/narrative-production-skills
- https://github.com/oooreshnik/NeuroOffice/pull/1 (черновой кастинг; не канон)

## Проверки
`python -m unittest discover -v`
