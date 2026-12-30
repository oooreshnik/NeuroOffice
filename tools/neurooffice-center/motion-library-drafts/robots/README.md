Нейроофис Центр: библиотека роботов v0.1

Открыть preview.html локально. 14 исполняемых пресетов существующего рига Чатика, 120 предложений (8 канонических ботов × 15), без выдачи за готовые анимации. Планчик, Факт, Искра, Буква, Буфер, Эконом, Тик, Дзэн только референсы. Варианты C — альтернативные дизайны A, не дополнительные персонажи.

Motion Studio: const motion = require('./path/to/chatik-motion.cjs'); const cast = require('../cast/index.cjs'); motion.draw(g, 'chatik.greeting', localFrame, {cast,x:180,y:440,size:720}); для talk передать speech из огибающей. sample возвращает pose, dx/dy (доли size). svg — локальный SVG кадр, displacement отдельно. 30 FPS; циклы модульно, конечные клипы удерживают конец. blendFrom/blendFrames смешивают позу, settle принимает fromPose. Без speech нет артикуляции. Риг поясной, ограниченная амплитуда, нет ног и независимых пальцев/pitch. Перемещение — парение; кивок корпусом и глазами. Для остальных необходимы собственные риги.

node build-manifest.cjs <repo>; node test.cjs <repo>; node build-preview.cjs <repo>. preview-test.cjs запустить через Electron; тест скрытый, профиль временный. Превью 7,5 FPS из штатного Canvas, 14 маленьких PNG. Исходники 30 FPS. Никаких платных запросов, видео, музыки или изменения репозитория.

Расширение v0.2: 72 исполняемых прототипа целой утверждённой карточки у 8 роботов, отдельно от 120 предложенных риговых клипов. Открыть card-preview.html; для манифеста node build-card-prototypes.cjs <repo>. В сценах: await cardMotion.preload(repoRoot); cardMotion.draw(g, "planchik.card-idle", frame, {repoRoot,x,y,size}); preload один раз при подготовке кадра. Фон, номер, реквизит и лицо не изменяются. Это не риг, нет липсинка и суставов. manifest-native.json сохраняет первичный список.
