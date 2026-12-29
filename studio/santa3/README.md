# Я не робот · Motion Studio

[Мастер и материалы](../../episodes/03-not-a-robot/) · [Постановка](BRIEF.md) · [Сценарий](script.md) · [Данные сцены](brief.json) · [Текст озвучки](audio/job.json)

Чатик — Will, Гриша — Brian. Сохранены отдельные дубли Тембра. Сведение без кольцевой модуляции, дублей и изменения высоты. Фон — оригинальная подложка Sound с монтажом в петлю, эффекты синтезированы в score.py. Декорации winter.cjs адаптированы из второй серии. Версия 3 сценария ожидает авторского просмотра.

## Воспроизведение

В папке studio установите зависимости package.json. Сборка использует Node.js с поддержкой TypeScript, Python с numpy, scipy, imageio-ffmpeg и Pillow, а также ffmpeg и ffprobe в PATH. Команды выполняются здесь, в studio/santa3. На Windows использован системный Segoe UI. Повторный синтез голосов не требуется.

~~~sh
python score.py
python film.py sheet
python film.py proxy
python film.py movie
python verify.py
python ../../review.py Not-a-robot.mp4 marks.json review-new
~~~

score.py собирает WAV в ../media и ключи артикуляции. film.py компилирует brief.json через direct.py, экспортирует проект и собирает видео независимо от пилота. Для правок звука можно пересобрать только микс и запустить python film.py mux после полного локального рендера. verify.py проверяет потоки и крайние кадры, сохраняет контакты и два прохода через стык в repeat.mp4. Для каждой повторной проверки review.py задавайте новое имя папки. Контрольный мастер в папке серии обновляется отдельно.
