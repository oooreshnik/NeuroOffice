"""A-005. Rekey the short or adjust subtitles here. Rebuild under a new ID after delivery."""
from direct import direct
import json
from pathlib import Path
beats=[
 (0,'Хрум-па-па',1),
 (51,'Кто это смотрит?',1.048),
 (124,'Восемнадцать миллионов',1.03),
 (196,'Окончательно',1.064),
 (242,'На бис',1.0),
 (274,'Покажу одному',1.048),
 (358,'Всем',1),
 (411,'Победитель',1.044),
 (483,'Верхний процент',1.056),
 (566,'В отражении',1.036),
 (660,'Вам может понравиться',1)]
subs=[
 (.81,1.77,'Господи…',190),
 (1.84,4.11,'Кто вообще смотрит|эту хрень?!',761),
 (4.25,6.45,'Восемнадцать миллионов|просмотров.',753),
 (6.59,8.06,'Люди окончательно|отупели.',764),
 (9.34,11.27,'Чатик, ты только|посмотри,',774),
 (11.32,12.58,'какой пиздец!',752),
 (13.77,14.87,'Поздравляю!',758),
 (14.98,16.76,'Ты вошёл|в один процент',752),
 (16.77,18.96,'самых активных поклонников|этого автора!',765),
 (19.8,21.95,'Да вы издеваетесь…',761)]
def tc(s):
 n=round(s*1000)
 return '00:00:%02d,%03d'%(n//1000,n%1000)
p=direct(dict(id='watch-v2',title='Нейроофис · Кто это смотрит?',info='Версия 2 · 24 с · Петля',scene='watch',music='watch.wav',backdrop='watch-room.png',loop='motion',shots=[
    dict(name=label,seconds=(end-f)/30,focus=[270,480,620],push=z) for (f,label,z),end in zip(beats,[b[0] for b in beats[1:]]+[720])]))
p.update(audio=.3,captions=subs)
assert p['sourceFrames']==720
Path('projects/watch-v2.json').write_text(json.dumps(p,ensure_ascii=False,indent=2),'utf8')
Path('out/watch-v2.ru.srt').write_text(''.join(f'{i+1}\n{tc(a)} --> {tc(b)}\n'+s.replace('|','\n')+'\n\n' for i,(a,b,s,y) in enumerate(subs)),'utf8')
