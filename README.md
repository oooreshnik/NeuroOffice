![Нейроофис](branding/banner.jpg)

# Нейроофис · Студия

**[Сейчас в работе](memory/CURRENT.md) · [Серии](editorial/REELS.md) · [Герои](studio/NEUROOFFICE.md) · [Сборка](HANDOFF.md) · [Motion Studio](.agents/skills/motion-studio/SKILL.md) · [Редактор сценариев](.agents/skills/reels-editor/SKILL.md)**

## Серии

[01 · Я за!](episodes/pilot/) · [02 · Тихо уйти, PR №7](https://github.com/oooreshnik/NeuroOffice/pull/7) · [03 · Я не робот](Серия%203/) · [04 · Пять звёзд](Серия%204/)

### 04 · Пять звёзд

[![Кадры четвёртой серии](Серия%204/frames.jpg)](Серия%204/Five-Stars.mp4)

[Мастер MP4](Серия%204/Five-Stars.mp4?raw=true) · [Обложка](Серия%204/cover.png) · [Текст выпуска](Серия%204/YOUTUBE.md) · [Сборка](studio/stars4/)

### 03 · Я не робот

[![Кадры третьей серии](Серия%203/frames.jpg)](Серия%203/Not-a-robot.mp4)

[Мастер MP4](Серия%203/Not-a-robot.mp4?raw=true) · [Обложка](Серия%203/cover.png) · [Текст выпуска](Серия%203/YOUTUBE.md) · [Сборка](studio/santa3/)

## 01　Я за!

Вера отправляет Чатика на планёрку с одной инструкцией. Что может пойти не так, если коллеги всего лишь выбирают кофе?

[![Кадры пилота](episodes/pilot/frames.jpg)](episodes/pilot/office.mp4)

**[Скачать мастер MP4](episodes/pilot/office.mp4?raw=true)**　·　[Обложка](episodes/pilot/cover-ya-za.png)　·　[Субтитры](episodes/pilot/office.ru.srt)　·　[Оставить замечание](episodes/pilot/FEEDBACK.md)

## Кто в кадре

[Шаблоны восьми людей для Motion Studio · код, SVG и PNG](universe/humans/templates/README.md)

[Люди 09–16 · портреты, характеры и пробы голосов](universe/humans/README.md) · [Пример сценария озвучки](tools/tembr/examples/humans.json)

### Пилот

![Вера, Чатик и Паша](universe/office-cast.png)

| Задача | Где искать |
| --- | --- |
| Написать сценарий | [reels-editor](.agents/skills/reels-editor/SKILL.md) · Пример запроса — «Используй $reels-editor. Предложи два разных финала для истории с Чатиком и выбери один. Без рендера». |
| Изменить мимику и жесты | [Рисовка](studio/src/scenes/office-cast.cjs) и [постановка](studio/src/scenes/office.cjs) |
| Пересобрать звук | [Реплики и голоса](studio/recipes/sound.json) и [микшер](studio/office_mix.py) |
| Изменить монтаж | [Проект](studio/projects/office.json) |
| Оформить канал | [Аватар и баннер](branding/) |
| Передать работу | [Правила агентов](AGENTS.md) и [память проекта](memory/CURRENT.md) |

## Первый обмен

Откройте корень NeuroOffice в Codex. Попросите агента прочитать AGENTS.md и memory/CURRENT.md. Для проверки создайте ветку review/pilot, добавьте одно наблюдение с таймкодом и откройте Pull Request. Второй автор сможет обсудить его до изменения мастера.


## Тембр — студия озвучки

[Тембр v0.1.2](tools/tembr/README.md): локальная студия TTS и CLI для агентов.
