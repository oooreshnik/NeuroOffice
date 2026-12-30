"""Original flat-vector Chatik acting studies; generates editable standalone Lottie.
No downloads, images, fonts, external assets, effects, scripts or music.
"""
from pathlib import Path
import json,math
ROOT=Path(__file__).resolve().parent.parent/'public/library'
ROOT.mkdir(parents=True,exist_ok=True)
LAST=179
INK='08283b'; DEEP='053240'; TEAL='13c7b5'; DARK='087f89'; LIGHT='82ffe0'; WHITE='edfff3'; ORANGE='ff754e'; GOLD='ffd176'; RED='c94354'; SCREEN='071d31'
def color(s):return [int(s[i:i+2],16)/255 for i in (0,2,4)]
def val(v):return v if isinstance(v,dict) and 'a' in v else {'a':0,'k':v}
def track(keys,linear=False):
    a=[]
    for i,(t,v) in enumerate(keys):
        vec=v if isinstance(v,list) else [v]
        k={'t':t,'s':vec}
        if i+1<len(keys):
            nv=keys[i+1][1];k['e']=nv if isinstance(nv,list) else [nv]
            k['o']={'x':[0.33],'y':[0.33 if linear else 0.0]}
            k['i']={'x':[0.67],'y':[0.67 if linear else 1.0]}
        a.append(k)
    return {'a':1,'k':a}
def scalar(*pairs):return track(list(pairs))
def xy(*pairs):return track([(t,[x,y]) for t,x,y in pairs])
def zoom(*pairs):return track([(t,[x,y if y is not None else x]) for t,x,y in pairs])
def tr(at=[0,0],pivot=[0,0],size=[100,100],angle=0,alpha=100):
    return {'ty':'tr','p':val(at),'a':val(pivot),'s':val(size),'r':val(angle),'o':val(alpha),'sk':val(0),'sa':val(0)}
def group(name,parts,**pose):return {'ty':'gr','nm':name,'it':list(reversed(parts))+[tr(**pose)]}
def geom(points,closed=True):
    v=[];ins=[];outs=[]
    for pt in points:
        if len(pt)==6:
            c1x,c1y,c2x,c2y,x,y=pt
            outs[-1]=[c1x-v[-1][0],c1y-v[-1][1]]
            v.append([x,y]);ins.append([c2x-x,c2y-y]);outs.append([0,0])
        else:
            x,y=pt;v.append([x,y]);ins.append([0,0]);outs.append([0,0])
    return {'ty':'sh','ks':val({'v':v,'i':ins,'o':outs,'c':closed})}
def paint(name,shape,fill=None,stroke=None,width=0,alpha=100):
    it=[shape]
    if stroke and width:it.append({'ty':'st','nm':'outline','c':val(color(stroke)),'o':val(alpha),'w':val(width),'lc':2,'lj':2})
    if fill:it.append({'ty':'fl','nm':'solid','c':val(color(fill)),'o':val(alpha),'r':1})
    return {'ty':'gr','nm':name,'it':it+[tr()]}
def path(name,pts,fill,stroke=None,width=0,alpha=100):return paint(name,geom(pts),fill,stroke,width,alpha)
def line(name,pts,stroke,width=4,alpha=100):return paint(name,geom(pts,False),None,stroke,width,alpha)
def oval(name,x,y,w,h,fill,stroke=None,width=0,alpha=100):return paint(name,{'ty':'el','p':val([x,y]),'s':val([w,h]),'d':1},fill,stroke,width,alpha)
def rect(name,x,y,w,h,r,fill,stroke=None,width=0,alpha=100):return paint(name,{'ty':'rc','p':val([x,y]),'s':val([w,h]),'r':val(r),'d':1},fill,stroke,width,alpha)
def diamond(name,x,y,r,col,alpha=100):
    return path(name,[(x,y-r),(x+r*.18,y-r*.18,x+r*.18,y-r*.18,x+r,y),(x+r*.18,y+r*.18,x+r*.18,y+r*.18,x,y+r),(x-r*.18,y+r*.18,x-r*.18,y+r*.18,x-r,y),(x-r*.18,y-r*.18,x-r*.18,y-r*.18,x,y-r)],col,alpha=alpha)
def layer(name,i,parts):
    return {'ddd':0,'ind':i,'ty':4,'nm':name,'sr':1,'ks':{'o':val(100),'r':val(0),'p':val([0,0,0]),'a':val([0,0,0]),'s':val([100,100,100])},'ao':0,'shapes':parts,'ip':0,'op':180,'st':0,'bm':0}
def antenna(mode):
    ang=scalar((0,3),(20,-8),(48,7),(79,-2),(110,5),(145,-5),(LAST,3))
    if mode=='think':ang=scalar((0,6),(26,-13),(50,-11),(87,12),(118,-2),(148,5),(LAST,6))
    if mode=='flight':ang=scalar((0,-10),(26,-22),(60,-26),(100,-9),(143,5),(LAST,-10))
    return group('antenna / spring secondary action',[
        line('steel stem',[(0,7),(0,-40)],INK,12),line('teal stem',[(0,7),(0,-40)],TEAL,6),
        line('stem reflection',[(-2,1),(-2,-30)],LIGHT,2.2),
        oval('socket',0,4,22,12,DARK,INK,3),
        oval('signal halo',0,-43,49,49,ORANGE,alpha=13),
        oval('signal rim',0,-43,31,34,ORANGE,INK,4.5),
        oval('signal highlight',-6,-50,13,12,GOLD),
        oval('signal pin',-8,-53,5,5,WHITE),
        line('signal shadow',[(8,-34),(13,-36,15,-42,14,-45)],RED,3.2)
    ],at=[4,-78],angle=ang)
def eye(side,mode):
    if mode=='ready':blink=zoom((0,100,100),(22,100,100),(27,108,8),(33,100,100),(104,100,100),(109,104,8),(116,100,100),(LAST,100,100))
    else:blink=zoom((0,100,100),(47,100,100),(53,108,8),(60,100,100),(139,100,100),(145,108,8),(152,100,100),(LAST,100,100))
    return group('eye '+str(side),[
        oval('eye light haze',0,0,29,39,'18e9bd',alpha=15),
        oval('eye luminous shape',0,0,18,29,LIGHT),
        oval('eye inner edge',1,3,13,20,'48f2c8',alpha=70),
        oval('large reflected glint',-3,-6,6,9,WHITE),
        oval('tiny glint',3,6,3,3,WHITE,alpha=85)
    ],at=[side*33,-18],size=blink)
def helmet(mode):
    gaze=xy((0,0,0),(34,0,0),(78,0,0),(LAST,0,0))
    if mode=='think':gaze=xy((0,0,0),(22,-2,1),(46,8,-9),(91,8,-9),(125,-4,-2),(LAST,0,0))
    if mode=='loading':gaze=xy((0,-6,0),(30,0,-6),(60,6,0),(90,0,5),(120,-6,0),(LAST,-6,0))
    if mode=='flight':gaze=xy((0,0,0),(30,7,-4),(90,7,-4),(142,0,0),(LAST,0,0))
    smile=line('smile',[(-13,15),(-4,28,5,28,15,14)],LIGHT,4)
    if mode=='think':
        smile=line('pondering mouth',[(-10,20),(0,17,5,17,11,19)],LIGHT,3.5)
    mouth=[smile]
    if mode in ('success','speaking'):
        if mode=='speaking':
            ms=zoom((0,100,50),(15,95,115),(27,100,30),(38,100,100),(52,90,45),(66,105,125),(80,105,55),(93,96,108),(109,105,30),(120,98,90),(143,100,118),(160,100,35),(LAST,100,50))
        else:ms=zoom((0,100,30),(33,100,30),(48,114,110),(99,108,104),(130,100,48),(LAST,100,30))
        mouth=[group('mouth acting',[
            oval('mouth outer',0,21,24,17,LIGHT),oval('inner mouth',0,20,17,10,SCREEN),
            oval('tongue',0,24,9,4,ORANGE)
        ],pivot=[0,21],at=[0,21],size=ms)]
    parts=[
        oval('left ear silhouette',-98,-11,39,55,DARK,INK,5),oval('left ear inner',-103,-11,23,39,TEAL,INK,2),
        line('left ear shine',[(-110,-28),(-114,-20,-114,-8,-112,-3)],LIGHT,3),
        rect('helmet outer shell',0,-14,195,139,41,TEAL,INK,6),
        path('shell top rim',[(-87,-37),(-87,-64,-68,-74,-33,-75),(36,-75),(63,-75,80,-64,87,-42),(67,-61,-55,-63,-80,-38)],LIGHT,alpha=86),
        line('shell white rim',[(-84,-44),(-76,-69,-59,-73,-33,-73),(18,-73)],WHITE,4.5),
        line('shell aqua glint',[(30,-73),(49,-72,59,-69,64,-66)],LIGHT,4.0),
        path('shell lower shade',[(-88,4),(-88,34,-66,49,-35,50),(38,50),(63,49,84,38,86,7),(79,24,67,35,43,35),(-42,35),(-68,34,-81,20,-88,4)],DARK),
        line('shell bottom accent',[(-69,40),(-48,47,37,48,59,40)],'43e5c4',3.3),
        rect('screen seal',0,-16,167,108,32,'026b77',INK,2.8),
        rect('deep visor',0,-17,155,100,28,SCREEN,INK,3.0),
        path('glass reflection',[(-67,-29),(-65,-50,-51,-57,-35,-58),(34,-58),(51,-58,61,-52,65,-46),(-4,-49,-35,-39,-67,-29)],'164959',alpha=94),
        line('glass top shine',[(-59,-39),(-56,-52,-44,-55,-29,-55),(23,-55)],'358b88',2.2,alpha=65),
        line('glass lower reflection',[(-46,24),(-21,32,31,32,48,24)],'15545f',2.1,alpha=70),
        group('gaze',[eye(-1,mode),eye(1,mode)],at=gaze),
        *mouth,
        line('left blush',[(-48,14),(-50,20)],ORANGE,2.3),line('left blush light',[(-42,15),(-44,20)],GOLD,1.8),
        line('right blush',[(47,14),(45,20)],ORANGE,2.3),line('right blush light',[(53,15),(51,20)],GOLD,1.8),
        oval('right ear rim',98,-11,38,55,DARK,INK,5),
        oval('right ear body',104,-11,26,43,TEAL,INK,2.5),oval('right ear inner',107,-9,14,30,'0a8e8f'),
        line('right ear specular',[(102,-29),(108,-31,112,-23,112,-16)],LIGHT,2.9),
        antenna(mode)
    ]
    if mode=='think':ang=scalar((0,0),(20,-2),(46,-9),(91,-9),(126,1),(LAST,0))
    elif mode=='flight':ang=scalar((0,0),(28,-5),(68,8),(118,-4),(LAST,0))
    else:ang=scalar((0,0),(35,-4),(68,3),(110,-2),(142,1),(LAST,0))
    return group('helmet / expressive face',parts,angle=ang,pivot=[0,38],at=[0,38])
def torso(mode):
    suit=[
        path('body silhouette',[(-57,39),(-65,75,-61,112,-36,133),(4,148,42,139,52,119),(63,97,61,62,49,39)],DARK,INK,5),
        path('white jacket',[(-48,43),(-58,72,-52,108,-29,125),(3,135,36,128,45,110),(54,96,51,67,42,43)],'d8f6e8',INK,3),
        path('jacket light',[(-40,48),(-47,76,-40,104,-25,113),(0,122,21,116,31,108),(9,117,-20,111,-40,48)],WHITE),
        line('jacket sleeve shine',[(-44,75),(-48,92,-42,104,-34,108)],WHITE,3.5),
        path('bottom teal panel',[(-38,125),(-16,139,26,140,41,119),(32,133,4,144,-20,140)],'079b99'),
        path('collar shadow',[(-46,41),(-43,60,-18,72,0,72),(20,72,42,60,47,41)],DEEP,INK,3),
        path('collar left',[(-43,44),(-15,49,-15,49,-3,58),(-21,71),(-43,53)],WHITE,INK,2.3),
        path('collar right',[(43,44),(15,49,15,49,3,58),(21,71),(43,53)],WHITE,INK,2.3),
        group('orange tie',[
            path('tie knot',[(-8,58),(8,58),(7,67),(0,72),(-7,67)],GOLD,INK,2.5),
            path('tie long',[(-5,70),(5,70),(13,101),(0,114),(-12,101)],ORANGE,INK,2.7),
            line('tie shine',[(-4,76),(-7,98)],GOLD,2.1)
        ],angle=scalar((0,0),(50,6),(100,-5),(LAST,0)),pivot=[0,61],at=[0,61])
    ]
    if mode=='flight':
        suit.extend([path('hero scarf',[(-51,41),(-56,57,-32,71,-9,75),(25,78,49,61,55,47),(42,41),(-40,36)],RED,INK,4),
                     line('scarf light',[(-41,54),(-30,65,-16,67,-6,68)],ORANGE,3),
                     oval('hero badge',0,74,27,27,GOLD,INK,3),diamond('badge spark',0,74,10,ORANGE)])
    return group('jacket and badge',suit)
def glove(side):
    return group('glove',[
        oval('cuff',side*2,9,24,18,DARK,INK,3),
        oval('orange cuff',side*2,6,23,10,ORANGE,INK,2),
        path('mitten',[(-16,-4),(-22,-7,-19,-19,-12,-20),(-13,-28,-5,-31,1,-25),(7,-32,16,-28,16,-20),(24,-20,27,-10,20,-4),(25,5,14,16,2,15),(-10,16,-18,8,-16,-4)],TEAL,INK,3.5),
        path('mitten light',[(-14,-16),(-12,-22,-5,-21,-1,-17),(6,-22,13,-21,16,-16),(5,-9,-5,-10,-14,-16)],LIGHT),
        line('finger separation',[(-8,-20),(-5,-15,-5,-13,-5,-10)],DEEP,2.2),
        line('finger separation 2',[(6,-22),(9,-17,9,-14,8,-11)],DEEP,2.2),
        line('thumb seam',[(17,-8),(9,-11,4,-6,7,1)],DEEP,2.3),
        line('glove rim shine',[(-13,-2),(-10,7,-5,9,0,9)],LIGHT,2)
    ])
def arm(side,mode):
    angle=scalar((0,0),(43,side*3),(98,-side*3),(LAST,0))
    if mode=='think' and side==1:angle=scalar((0,-10),(21,-22),(45,-55),(96,-55),(126,-22),(LAST,-10))
    if mode=='ready' and side==1:angle=scalar((0,-10),(15,-60),(37,-42),(53,-69),(69,-42),(88,-60),(113,-10),(LAST,-10))
    if mode=='success':angle=scalar((0,-side*8),(24,side*5),(45,-side*63),(80,-side*60),(119,-side*22),(LAST,-side*8))
    if mode=='flight':angle=scalar((0,-side*24),(29,-side*60),(75,-side*61),(124,-side*43),(LAST,-side*24))
    if mode=='speaking':angle=scalar((0,0),(26,-side*18),(57,-side*9),(81,-side*22),(115,-side*7),(LAST,0))
    curve=[(0,0),(side*18,16,side*37,31,side*56,32)]
    return group(('left' if side<0 else 'right')+' arm / joint',[
        line('arm outer',curve,INK,22),line('arm shadow',curve,DARK,16),line('arm front',curve,TEAL,12),
        line('arm specular',[(side*3,2),(side*18,14,side*31,24,side*44,26)],LIGHT,3.2),
        group('hand following wrist',[glove(side)],at=[side*56,32],angle=scalar((0,0),(45,-side*7),(92,side*6),(LAST,0)))
    ],at=[side*(54 if mode in ('ready','success','flight') else 47),67 if mode=='think' and side==1 else 49],angle=angle)
def cape():
    parts=[
        path('cape dark silhouette',[(25,41),(-18,50,-84,14,-134,49),(-147,57,-169,95,-160,118),(-134,108,-125,129,-113,144),(-74,151,-37,115,25,41)],RED,INK,5),
        path('cape main scarlet',[(15,48),(-26,65,-90,35,-133,60),(-141,71,-148,95,-148,112),(-121,105,-112,128,-108,134),(-83,133,-41,101,15,48)],'f85b53'),
        path('orange fold',[(-122,72),(-101,88,-76,75,-42,64),(-74,93,-103,102,-131,103),(-128,93),(-122,72)],ORANGE),
        path('cape shadow fold',[(-107,131),(-87,115,-64,95,-45,72),(-63,103,-69,126,-107,131)],'922e50'),
        line('cape stitch',[(-140,83),(-147,95,-145,106,-140,106)],GOLD,2.8)
    ]
    return group('cape / flutter',parts,pivot=[25,41],at=[25,41],angle=scalar((0,-2),(23,-15),(48,-4),(73,-18),(100,-5),(130,6),(155,-10),(LAST,-2)),size=zoom((0,100,100),(46,105,92),(100,98,108),(LAST,100,100)))
def hero(mode):
    body=[cape()] if mode=='flight' else []
    body.extend([torso(mode),arm(-1,mode),helmet(mode),arm(1,mode)] if mode in ('think','ready') else [torso(mode),helmet(mode),arm(-1,mode),arm(1,mode)] if mode in ('success','flight') else [torso(mode),arm(-1,mode),arm(1,mode),helmet(mode)])
    if mode=='flight':
        motion=xy((0,242,243),(18,224,260),(36,265,215),(66,296,187),(96,301,191),(124,279,219),(153,244,248),(LAST,242,243))
        size=zoom((0,82,82),(18,78,84),(36,85,85),(96,82,82),(153,80,81),(LAST,82,82))
        angle=scalar((0,-5),(18,-12),(36,11),(70,13),(125,3),(LAST,-5))
    elif mode=='success':
        motion=xy((0,256,247),(18,256,260),(39,256,204),(56,256,212),(90,256,236),(128,256,249),(LAST,256,247))
        size=zoom((0,105,105),(18,113,96),(39,105,110),(56,108,106),(128,107,104),(LAST,105,105))
        angle=scalar((0,0),(18,-2),(39,5),(60,-3),(LAST,0))
    else:
        motion=xy((0,256,244),(45,256,236),(90,256,244),(135,256,236),(LAST,256,244))
        size=zoom((0,105,105),(45,107,107),(90,105,105),(135,107,107),(LAST,105,105))
        angle=scalar((0,0),(60,-1),(120,1),(LAST,0))
    return group('Chatik root / acting',body,at=motion,size=size,angle=angle)
def pulse_star(name,x,y,r,col,offset=0):
    a=16+offset;b=43+offset;c=79+offset
    return group(name,[diamond('star',0,0,r,col)],at=[x,y],size=zoom((0,70,70),(a,70,70),(b,120,120),(c,72,72),(LAST,70,70)),angle=scalar((0,-8),(b,22),(c,-8),(LAST,-8)),alpha=scalar((0,55),(a,55),(b,100),(c,55),(LAST,55)))
def shadow(mode):
    return group('floor pool',[
        oval('pool outer',0,0,231,28,'11b9b1',alpha=12),oval('pool middle',0,0,184,19,'17c7b4',alpha=20),
        oval('pool luminous line',0,0,126,9,'59eed0',alpha=45)
    ],at=[256,390],size=zoom((0,100,100),(45,84,84),(90,100,100),(135,84,84),(LAST,100,100)),alpha=scalar((0,80),(45,47),(90,80),(135,47),(LAST,80)))
def thought():
    bubble=group('thought bubble',[
        path('speech tail',[(-19,22),(-24,37),(-1,27)],'133c4c',INK,2.5),
        rect('bubble shell',0,0,77,43,18,'144654',LIGHT,2.8),
        *[group('thinking dot '+str(i),[oval('dot',0,0,9,9,LIGHT)],at=[-20+i*20,0],size=zoom((0,72,72),(20+i*10,72,72),(39+i*10,123,123),(58+i*10,72,72),(LAST,72,72)),alpha=scalar((0,50),(20+i*10,50),(39+i*10,100),(58+i*10,50),(LAST,50))) for i in range(3)]
    ],at=[375,139],size=zoom((0,72,72),(19,72,72),(43,103,103),(93,100,100),(127,72,72),(LAST,72,72)),alpha=scalar((0,0),(19,0),(43,100),(95,100),(135,0),(LAST,0)))
    return [bubble,pulse_star('thought sparkle',150,146,11,GOLD,0)]
def ready():
    return [pulse_star('warm star',142,141,13,GOLD,0),pulse_star('ready star',375,183,11,LIGHT,12),pulse_star('small coral',352,322,7,ORANGE,5)]
def success():
    chips=[]
    for i in range(10):
        theta=2*math.pi*i/10
        x=256+135*math.cos(theta);y=250+126*math.sin(theta)
        sx=256+90*math.cos(theta);sy=250+80*math.sin(theta)
        col=[GOLD,TEAL,ORANGE,'c4f7ed'][i%4]
        shp=diamond('star chip',0,0,8,col) if i%2 else rect('confetti chip',0,0,6,14,2,col)
        chips.append(group('success confetti '+str(i),[shp],at=xy((0,sx,sy),(25,sx,sy),(58,x,y),(104,x+(x-256)*.12,y+15),(139,sx,sy),(LAST,sx,sy)),angle=scalar((0,i*17),(57,i*17+35),(104,i*17+80),(LAST,i*17)),alpha=scalar((0,0),(25,0),(49,100),(103,85),(139,0),(LAST,0))))
    check=group('verified check symbol',[oval('badge lower',0,0,60,60,'075a5e',INK,3),oval('badge inner',0,-1,50,50,'119e8f',LIGHT,2),line('check',[(-12,0),(-3,10),(15,-12)],WHITE,5.5)],at=[379,131],size=zoom((0,55,55),(27,55,55),(51,116,116),(65,100,100),(113,100,100),(142,55,55),(LAST,55,55)),alpha=scalar((0,0),(27,0),(51,100),(113,100),(142,0),(LAST,0)))
    return chips+[check]
def loading():
    parts=[oval('outer orbital loop',256,254,346,175,None,'117f89',1.8,alpha=68),
           oval('inner orbital loop',256,254,316,152,None,'33b2ad',1.2,alpha=42)]
    for i in range(5):
        phase=i*.32;keys=[]
        for t in (0,30,60,90,120,150,LAST):
            a=phase+2*math.pi*(t/LAST)
            keys.append((t,[round(256+173*math.cos(a),3),round(254+87.5*math.sin(a),3)]))
        parts.append(group('orbit dot '+str(i),[oval('trail halo',0,0,19-i*2,19-i*2,TEAL,alpha=25),oval('orbit core',0,0,10-i,10-i,LIGHT,alpha=100-i*15)],at=track(keys,True)))
    return parts
def flight_fx():
    parts=[]
    for i,(x,y) in enumerate(((101,153),(119,322),(387,139),(373,331),(165,101),(426,257))):
        parts.append(pulse_star('flight star '+str(i),x,y,9+i%3*3,[GOLD,LIGHT,ORANGE][i%3],i%3*9))
    for i in range(5):
        x=150-i*12;y=235+i*22
        parts.append(group('motion streak '+str(i),[line('air streak',[(-26,0),(26,0)],['1edfc6','55dfd5',GOLD][i%3],2.7-i*.2)],at=xy((0,x,y),(27,x,y),(66,x-28,y+11),(121,x-10,y+6),(LAST,x,y)),angle=-18,alpha=scalar((0,0),(27,0),(50,75),(105,30),(145,0),(LAST,0))))
    return parts
def speaking():
    parts=[]
    for side in (-1,1):
        for i in range(4):
            x=256+side*(143+i*12);y=256
            h=20+i*4
            parts.append(group('voice bar '+str(side)+' '+str(i),[rect('wave bar',0,0,5,h,2.5,LIGHT)],at=[x,y],size=zoom((0,100,42),(14+i*4,100,85),(29+i*4,100,30),(44+i*4,100,114),(57+i*4,100,47),(79+i*4,100,105),(99+i*4,100,38),(120+i*4,100,96),(142+i*4,100,50),(LAST,100,42)),alpha=scalar((0,43),(30,85),(70,59),(119,85),(LAST,43))))
    return parts
SAMPLES=[
 ('thinking','Чатик думает','Наклон головы, взгляд вверх, рука у подбородка и живые точки мысли.','thinking','think'),
 ('ready','Чатик готов','Приветственный взмах, моргание и мягкое дыхание.','ready','ready'),
 ('success','Задача выполнена','Подготовительный присед, радостный прыжок, знак готовности и конфетти.','success','success'),
 ('loading','Чатик в работе','Мягкая орбита со световыми точками, взгляд следует за движением.','loading','loading'),
 ('superhero','Чатик-супергерой','Короткий полёт с красным плащом, акцентами скорости и звёздами.','superhero','flight'),
 ('speaking','Чатик говорит','Ритмическая речь с артикуляцией, руками и векторной звуковой волной.','speaking','speaking')]
index=[]
for ident,name,desc,kind,mode in SAMPLES:
    front={'think':thought,'ready':ready,'success':success,'speaking':speaking}.get(mode)
    back={'loading':loading,'flight':flight_fx}.get(mode)
    layers=[]
    if front:layers.append(layer('Acting accents (foreground)',1,front()))
    layers.append(layer('Original Chatik mascot',2,[hero(mode)]))
    if back:layers.append(layer('Orbital / flight stage',3,back()))
    layers.append(layer('Ground light / breathing',4,[shadow(mode)]))
    j={'v':'5.12.2','fr':60,'ip':0,'op':180,'w':512,'h':512,'nm':name,'ddd':0,'assets':[],'layers':layers,'markers':[{'tm':0,'cm':'loop start','dr':0},{'tm':45,'cm':'acting accent','dr':0},{'tm':179,'cm':'loop end','dr':0}]}
    file=ROOT/(ident+'.json');file.write_text(json.dumps(j,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    index.append({'id':ident,'name':name,'description':desc,'file':'/library/'+ident+'.json','kind':kind})
# Preserve rigs, versioned clips and previews in the shared catalog.
catalog=ROOT/'index.json'
data=json.loads(catalog.read_text(encoding='utf-8')) if catalog.exists() else {'samples':[]}
by_id={row['id']:row for row in data['samples']}
for row in index:
    row['preview']='/library/'+row['id']+'-preview.png'
    if row['id'] in by_id:
        by_id[row['id']].update(row)
    else:
        data['samples'].append(row)
catalog.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print('Created',len(index),'samples')
