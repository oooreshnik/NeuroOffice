# Lottie Studio · Quick Start и передача проекта

Начни с [корневых правил](../../../AGENTS.md), [канона мира](../../../universe/CANON.md), [каста](../../../cast/README.md), [редактора](../AGENTS.md) и [архитектуры](ENGINE.md). Для пакета движений достаточно первой части этой инструкции. Для выпуска сначала пройди [Writers Room](../../writers-room/README.md). Lottie обязателен по умолчанию. Motion остаётся для архива и явного резерва.

**Для агента, производящего выпуск:** [PRODUCTION.md](PRODUCTION.md). Не открывай редактор и не проверяй его скриншоты по привычке; default `studio` — проверяемый CLI round-trip. Для проверки интерфейса используй явный `studio-smoke`. Источники и итоговая ревизия закрепляются по SHA256, проверяй actual MP4 с visual_qa. Для ручной работы в редакторе и изменения его UI сохраняется инструкция ниже.

## Чистый клон

PowerShell, Git, Node 22.22+ и Chrome. При нестандартной установке укажи исполняемый файл Chromium в CHROME. Редактор и каталог работают без npm install, аккаунтов и ключей. Для серии и проверки MP4 нужен также Python 3.11+ с пакетами ниже. Проверено на Python 3.14 и Node 22.22.2 в Windows. FFmpeg входит в колесо imageio-ffmpeg для Windows.

~~~powershell
git clone https://github.com/oooreshnik/NeuroOffice.git
cd NeuroOffice
# До слияния сначала выполнить git switch experiment/lottie-ten
git switch -c animation/vera-new
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r tools/lottie-studio/engine/requirements.txt
node studio/lottie/templates.mjs
node tools/lottie-studio/server.mjs
~~~

Открой [кивок Веры](http://127.0.0.1:8786/#clip=vera-v1-gesture-nod) в новой вкладке. Для Центра и Studio вместе используй [Start-Lottie.cmd](../../../Start-Lottie.cmd) и [страницу героев](http://127.0.0.1:8808/#lottie) с редактором на 8809. Если обновил код сервера, перезапусти свой экземпляр. Для других систем см. две команды в [ENGINE](ENGINE.md).

## Открыть, изменить и экспортировать

В Studio выбери слой Веры, перемести ползунок по кадрам 0, 46, 104 и 179. В «Игре» выбери удивление и примени, поправь ключи и сохрани отдельную копию. Снова открой её из списка, проверь движение и экспортируй JSON. Для речи сначала задай жест, затем добавь чистую реплику через «Речь из файла». Повторное применение жеста сбрасывает артикуляцию. Звук хранится отдельно. База data/projects и ID локальны. Передавай файлы, не ID.

Для всей серии открой через папку [Vibro.json](../../../studio/vibro/Vibro.json), в «Кино» подключи [микс](../../../studio/media/vibro.wav), проверь на кадре 494 поворот «Вибромотора» и экспортируй MP4 под новым именем. [Мастер](../../../episodes/exp-vibro/Vibro.mp4) не заменяй.

## Единая библиотека и новый пакет

[Индекс](../public/library/index.json) содержит samples. [office-cast.json](../public/library/office-cast.json) описывает управляемые риги, а не второй каталог клипов. Исходники Веры и Чатика находятся в studio/src/cast/trio, их конвертер в studio/lottie/templates.mjs. Используй копию силуэта и групп. Дополняй игру, мимику и реквизит под сюжет, сохраняй общие находки отдельными клипами. Не меняй эталоны ради эпизода.

- Идентификатор складывается из character, v с номером версии, kind и action через дефис. Пример — [vera-v1-gesture-nod](../public/library/vera-v1-gesture-nod.json) и [превью](../public/library/vera-v1-gesture-nod-preview.png). Версия целая от 1. При несовместимой геометрии, именах групп или точках вращения повышай версию. Для другого действия дай новый action. Имена начинаются с латинской буквы, затем только строчные латинские буквы, цифры и дефис, всего до 41 знака.
- kind принимает pose, emotion, gesture или motion. [Пример метаданных](vera-nod.json) содержит name, description, compatibility и points. Укажи версию рига, размер холста, плеер, требования к звуку и формату. Ключевые точки идут по возрастанию парами [номер кадра, подпись] от 0 до op−1. У Веры 180 кадров, 60 fps, 3 с. Команда add вычисляет id, fps, frames, duration в секундах, file и preview, рисует PNG на средней по порядку точке и отказывает при совпадении ID.
- Для Кодьча или Пикселя сначала проверь cast/manifest.json и паспорт. Если героя ещё нет, оформи паспорт и утверждённые векторные исходники по правилам cast. Не выдавай переименованный чужой риг за нового героя. Самостоятельному клипу достаточно записи через add. Для встроенной «Игры» понадобятся также привязки групп в public/perform.mjs, шаблон office-ID.json, карточка office-cast.json, выбор слоя и ссылка #cast в public/app.mjs и интерфейсе, разрешение точного файла в ../../neurooffice-center/web/server.py и тест. Для программной постановки расширь actor в studio/lottie/adapter.mjs. Сейчас программный adapter поддерживает прежние процедурные риги Веры/Чатика и девять дополнительных людей через их утверждённые native actions. Перед постановкой проверь [`actorCapabilities`](../../../studio/lottie/ACTOR-RIG.md): не все каналы мимики и речь доступны у каждого героя.

Во втором терминале из корня. Команда example воссоздаёт поставленный кивок. Для нового клипа сохрани свою изменённую анимацию в studio/work/new.json. В копии метаданных замени action, название, описание, точки и совместимость по фактической игре. Оригинальный nod уже зарегистрирован.

~~~powershell
cd tools/lottie-studio
New-Item -ItemType Directory -Force ../../studio/work
node engine/catalog.mjs example ../../studio/work/nod.json
node cli.mjs inspect ../../studio/work/nod.json
Copy-Item docs/vera-nod.json ../../studio/work/new-meta.json
# После редактирования обоих файлов
node cli.mjs inspect ../../studio/work/new.json
node engine/catalog.mjs add ../../studio/work/new.json ../../studio/work/new-meta.json
node engine/catalog.mjs check
~~~

Обнови страницу библиотеки и открой #clip= с полученным ID. Сверь начало, акценты, финал и стык цикла. Проверь мобильный экран. Генератор docs/generate-library.py предназначен для шести исходных сцен, для добавления клипа он не нужен.

## Проверка без локальной базы

Из tools/lottie-studio, с активным окружением Python. Выбери свободные имена файлов для повторного прохода. Тест cinema запускает свой сервер и создаёт секундный smoke.mp4 со звуком. Последняя проверка требует обоих сервисов 8808 и 8809.

~~~powershell
node --test tests/*.test.mjs
node engine/catalog.mjs check
New-Item -ItemType Directory -Force ../../studio/work
Push-Location ../../studio/work
node ../../tools/lottie-studio/engine/player.mjs ../vibro/Vibro.json studio reopened.json
Pop-Location
node tests/cinema.mjs ../../studio/work ../../studio/vibro/Vibro.json ../../studio/media/vibro.wav
node tests/cast-center.mjs
~~~

Для отдельного клипа доступен офлайн-экспорт через python engine/render.py public/library/vera-v1-gesture-nod.json ../../studio/work/nod.webm. Параметр --audio принимает отдельную дорожку. JSON ограничен 2 МиБ, 128 слоями, 2500 фигурами и 3600 кадрами. Предпочитай автономные векторы без выражений и внешних зависимостей. Браузерный MP4 зависит от WebCodecs. TGS требует отдельной проверки. См. [форматы](FORMAT-SUPPORT.md) и [QA](QA.md).

## Производственная серия

**Внимание — новый формат:** команды ниже — проверенный короткий вертикальный маршрут. Основная серия 16:9 3–5 мин пока требует отдельных редактируемых горизонтальных сцен и финального монтажа. [Пределы и маршрут LONGFORM.md](LONGFORM.md). Сохраняй явный тип выпуска из Writers Room.

Из корня с активным окружением. Новый ID должен быть свободен.

~~~powershell
python studio/new_episode.py sample-clip "Тест постановки" --seconds 3
python studio/engine.py sample-clip compile sheet studio
python studio/engine.py vibro compile sheet
python studio/vibro/verify.py
python studio/engine.py motion office sheet --plan
~~~

В studio/sample-clip заготовка с Чатиком. Перенеси биты и планы из handoff в brief.json, поставь действия в scene.mjs. direct.py и build.validate/clock сохраняют такт 30 Гц для планов, камеры и событий. Адаптер переводит его в слои и ключи Lottie 1080×1920 при 60 fps. Результаты сборки и лист поз находятся в studio/work/sample-clip. Первое сохранение Studio создаёт совместимую копию в папке серии; последующие экспортированные версии хранятся отдельно и выбираются по проверенному `revisions.json` в work. При новом compile требуется новый studio; повреждённая или отсутствующая свежая запись останавливает movie/preview, не возвращаясь к прежней копии. Изменения в JSON не возвращаются автоматически в код.

После [Тембра](../../tembr/README.md), эффектов и сведения замени тихую заготовку studio/media/sample-clip.wav на стерео PCM16 48 кГц точно по длине, обнови keys.json по речи. Для новых запросов провайдера см. [образец окружения](../../tembr/.env.example). Секреты остаются локально. Для тестовой серии всё уже включено. По образцу [Виброрежима](../../../studio/vibro/README.md) проверь compile sheet proxy, затем выполни python studio/engine.py sample-clip studio movie. Для ручной версии из каталога серии выполни python film.py edit=cut2.json. Проверь декодированный файл, звук, синхрон, канон и стык. verify.py относится только к Виброрежиму. Для старого режима см. [архив](../../../HANDOFF.md) и явный --engine motion. Автоматического преобразования произвольной Canvas-сцены нет.

## Обязательный режиссёрский проход выпуска

Для каждой новой серии и перемонтажа сначала примени правила [AGENTS.md → Режиссёрские профили](../../../AGENTS.md#режиссёрские-профили--контекст-производства): выбери основной ID test01/A–T из [каталога](../../../tests/test-01/PROFILE-LIBRARY.md), изучи референс и добавь к брифу монтажный лист с таймкодами, крупностями, реакциями, склейками, звуком и ID. Проверь аниматик до чистового рендера, затем декодированный MP4. Сохрани профиль/монтажный лист и результаты художественной приёмки вместе с исходниками. Для отдельных пакетов движений или точечных немонтажных правок новый профиль не обязателен. Примеры прежних постановок и критерии — в корневых инструкциях.

## Передача через PR

Из корня проверь git status и git diff. Добавь только нужные файлы каталога, исходники и тесты. Исключи .env, рабочую базу, кэш и временные рендеры. Для пакета в чистой ветке после проверки списка файлов выполни следующие команды.

~~~powershell
git add -- tools/lottie-studio/public/library
git diff --cached --stat
git diff --cached --check
git commit -m "Добавить пакет движений персонажа"
git push -u origin HEAD
~~~

Открой [новый PR](https://github.com/oooreshnik/NeuroOffice/compare) на main после включения движка. Укажи ID, совместимость, ссылку на JSON и превью, проверки и ограничения. Слияние и публикация требуют отдельного решения.
