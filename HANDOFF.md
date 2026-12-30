# Запуск пилота

Для новой работы начни с [корневых правил](AGENTS.md) и [передачи Lottie](tools/lottie-studio/docs/HANDOFF.md). Ниже — только исторический пилот и явно запрошенный резерв.

Для просмотра достаточно скачать [видео первой серии](episodes/01-ya-za/office.mp4). Для монтажа клонируйте репозиторий целиком. Нужны Node.js 24+, Python 3.12, FFmpeg и ffprobe в PATH. В PowerShell из корня проекта выполните

~~~powershell
cd studio
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
npm install
.\.venv\Scripts\python.exe build.py office sheet
~~~

Проверьте out/office-sheet.jpg. Вместо sheet используйте proxy для черновика или full для мастера. Для запуска редактора из studio выполните .\.venv\Scripts\python.exe server.py. В комплекте только проект пилота. Примеры других фильмов и локальные программы запуска из исходной документации не включены.

Исходный микс уже приложен. После правок реплик запустите office_mix.py тем же Python. Личные голоса Sound и авторизация не переносятся.

## Обновление навыка

Вносите изменения в .agents/skills/motion-studio целиком в отдельной ветке. Укажите в Pull Request, что изменилось и как проверили. После слияния в чистой рабочей копии на main выполните git pull --ff-only и откройте новый чат в корне. Проверьте путь к SKILL.md, особенно если есть одноимённая личная копия.

## Сценарная мастерская

[Writers Room 0.2.0](tools/writers-room/) · [Инструкции для агента](.agents/skills/neurooffice-writers-room/SKILL.md)

Откройте корень проекта в Codex и попросите «Запусти сценарную мастерскую. Предложи три разных сюжета и сохрани варианты». Браузер и ключи API не нужны. Для передачи одной версии другому автору попросите агента подготовить пакет handoff.
