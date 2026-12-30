# Нейроофис Центр / Web
Локальная read-only оболочка. Канон, сценарии, выпуски, статусы читаются из локального checkout NeuroOffice. Производные каталоги читаются из соседних модулей Центра; обновление вручную, никакой публикации и команды рендера.
Запуск: двойной щелчок Start-NeuroOffice-Center.cmd или `python server.py --port 8799`. Адрес http://127.0.0.1:8799 .
Альтернативный checkout: `python server.py --repo "C:\path\NeuroOffice" --port 8799`.
API: GET /api/index; GET /repo/<explicit source path>; GET /center/<manifest/preview>; GET /audio/<manifest-cue-id>. Аудио через точный резолвер с hash-проверкой. Нет прямого доступа к конфигам, секретам, произвольным файлам, POST либо изменению checkout. Публикационные статусы являются последним снимком из editorial/REELS.md, а не live API. Манифесты движения различают ready, prototype и proposed. Не подтверждённые действия не выдаются за готовые.
