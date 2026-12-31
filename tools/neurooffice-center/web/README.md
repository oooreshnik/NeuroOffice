# Нейроофис Центр / Web

## Сценарная мастерская

[Подборка «Чатик, до Нового года успеем?»](../../../editorial/shorts-66/README.md) доступна в разделе [Сценарии](http://127.0.0.1:8799/#stories). В ней 66 карточек, 11 тем и 12 рекомендаций для читки. Можно отфильтровать героев, найти реплику, открыть [пример С02](http://127.0.0.1:8799/#stories/02) или [исследование](http://127.0.0.1:8799/#stories/research). Ссылку на открытую сцену можно сохранить. Кнопки «Дальше» и «Назад» учитывают текущий отбор.

Данные лежат в `editorial/shorts-66/`. Указатель `index.json` задаёт темы, порядок и причины отбора. В каждом `theme-NN.json` шесть пакетов handoff с двухзначными ключами. Карточка позволяет скачать выбранный пакет и текст сцены в Markdown. [Все сцены для читки](../../../editorial/shorts-66/READING.md) доступны и без сервера. Саморазбор не меняет статус в origin. Если в данной рабочей копии есть локальные материалы `tools/writers-room/data/scripts-13`, они сохраняются в «Архиве». База state.json не нужна. Фильтры и просмотр ничего не записывают.

## Запуск
Локальная read-only оболочка. Канон, сценарии, выпуски, статусы читаются из локального checkout NeuroOffice. Производные каталоги читаются из соседних модулей Центра; обновление вручную, никакой публикации и команды рендера.
Запуск: двойной щелчок Start-NeuroOffice-Center.cmd или `python server.py --port 8799`. Адрес http://127.0.0.1:8799 .
Альтернативный checkout: `python server.py --repo "C:\path\NeuroOffice" --port 8799`.
API: GET /api/index; GET /repo/<explicit source path>; GET /center/<manifest/preview>; GET /audio/<manifest-cue-id>. Аудио через точный резолвер с hash-проверкой. Нет прямого доступа к конфигам, секретам, произвольным файлам, POST либо изменению checkout. Публикационные статусы являются последним снимком из editorial/REELS.md, а не live API. Манифесты движения различают ready, prototype и proposed. Не подтверждённые действия не выдаются за готовые.

Direction Lab: http://127.0.0.1:8799/#direction . The interactive example is a silent shot map for visual-only A/B control, not a finished rendered episode. Полный тест №1 включает отдельно срежиссированные озвучки с тем же диалогом и каноническими голосами. See [DIRECTION-PROFILES.md](../DIRECTION-PROFILES.md).

Browser QA: start an isolated instance with `python server.py --port 8899`, then run `node qa-direction.mjs` (Node 22+ and Chrome; optional `CHROME_PATH` and `DIRECTION_QA_URL`, loopback only).

## Lottie

[Страница библиотеки](http://127.0.0.1:8808/#lottie) · [Lottie Engine и запуск двух сервисов](../../lottie-studio/docs/ENGINE.md). Для совместного запуска используйте Start-Lottie.cmd в корне. Новая страница использует те же векторные эталоны Веры и Чатика, что и Lottie Studio, без отдельной базы копий. Обработчики Центра отдают только разрешённые статические файлы. Изменения делаются в проектах редактора на порту 8809.

Test 01: `/tests/test-01/index.html` (link on Direction Lab). Ten finished variants with up to six synchronized comparison slots, favorites and notes. The original source folder stays unchanged.

Lottie tab now embeds Test 01 directly below the character motion library. The standalone page remains available with its original controls and shared HTTP-origin localStorage. Agent context: tests/test-01/profile-library.json and tests/test-01/PROFILE-LIBRARY.md. No legacy montage demos in the working tab.
