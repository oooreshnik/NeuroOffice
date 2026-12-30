# Нейроофис Центр — человеческий каст / Motion Library v0.1

Ветка текущего эпизода не изменялась. Источник: существующая `NeuroOffice/studio/src/cast/index.cjs` (Canvas + native @napi-rs/canvas; исходные лица, одежда, реквизит). Все 10 персонажей канонические (`cast/manifest.json`); других подтвержденных людей нет. У Веры и Паши есть анимированные бюстовые риги. Остальные восемь — векторные слои портретов, теперь получают движения карточки, малые повороты головы/моргание/деформацию рта, не полноценный скелет. Реквизит остается исходным, названия характерных жестов описывают настроение, не новые независимые манипуляции руками. Нет заявлений о настоящем липсинке, ходьбе или анатомически корректном махе.

## Использование
`manifest.json` — общий формат библиотеки с ID класса `vera.idle`, `pasha.pizza-lift`, `grisha.lan-check`. `human-motions.cjs` — runtime.
```js
const motions=require('./human-motions.cjs')
const cast=require('PATH_TO_NeuroOffice/studio/src/cast/index.cjs')
const {createCanvas}=require('PATH_TO_NeuroOffice/studio/node_modules/@napi-rs/canvas')
motions.draw(ctx,'vera.talk',frame,{cast,createCanvas,x:100,y:80,size:230,speech:.6})
motions.draw(ctx,'grisha.think',frame,{cast,createCanvas,x:360,y:80,size:230})
const fromPose=motions.sample('vera.react',12)
motions.draw(ctx,'vera.transition',frame,{cast,createCanvas,fromPose,size:230})
```
Или `{root: 'полный путь checkout NeuroOffice'}`. frame — integer @30fps; циклические клипы используют modulo; разовые clamp. Transition принимает fromPose; вход/выход — перемещение карточки (не ходьба). Речь управляется амплитудой speech от 0 до 1 или синтетическим циклом; для реплики привязывайте speech к собственной аудиодорожке. Только для портрета, без автоматического запуска рендера. Для production применяйте fade/позу нейтрали согласно blend.

## Проверка
`node build-preview.cjs "PATH_TO_NeuroOffice"` без установки новых зависимостей. 120 клипов (24 native, 96 prototype), 720 native Canvas frames; каждое изображение ненулевое, кадры различаются, параметры конечны, циклы совпадают на frame 0 и frame duration. 40 предложений wave/walk/sit/turn без реального рига. Превью: `preview.html`, фильтр не нужен — клик клипа, ползунок, воспроизведение шести отрисованных кадров. `contact-sheet.png` проверен визуально: оригинальные десять персонажей, ожидаемый портретный масштаб, нейтральное и реакция. Это облегчённая карточная демонстрация, не полная 30fps оценка или анимация ног/рук.

`qa.json` содержит проверенные клипы. Формат manifest согласован с агентом роботов. Не заменять текущие actor-файлы; интегрировать как отдельную библиотеку, повторно проверить визуально в выбранных сценах, после интеграции — версия и контрольные хэши.
