"""Compile a shot list into a new editable project. Each subject is x,y and height in 540x960 units."""
from build import Path,json,validate,sys,stage

def direct(brief):
    p={k:brief[k] for k in ('id','title','scene','music')}
    if 'loop' in brief:p['loop']=brief['loop']
    p.update(info=brief.get('info','Авторская сцена'),fps=30,offset=brief.get('offset',0),audio=0,fx=0,
             cuts=[],hits=[],events=[],backdrop=brief.get('backdrop'))
    cursor=0
    for shot in brief['shots']:
        n=round(30*shot['seconds'])
        if not 3<=n<=900:raise ValueError('Длина плана от 0,1 до 30 секунд')
        def focus(point):
            x,y,h=point
            scale=min(3,max(1,shot.get('fill',.62)*960/h))
            # Keep the stage within frame with a small amount of lead room.
            def center(a,d):return max(d/scale,min(d*2-d/scale,a))
            return [scale,center(x+shot.get('lead',0),270),center(y,480),shot.get('roll',0)]
        a=focus(shot['focus'])
        b=focus(shot.get('end',shot['focus']))
        if 'end' not in shot:b[0]*=shot.get('push',1.045 if p.get('loop','off')=='off' else 1)
        p['cuts'].append(dict(name=shot['name'],length=n,**{'from':cursor,'to':cursor+n},
                               scale=1,dx=0,dy=0,fade=shot.get('fade',0),camera=a+b))
        for marker in shot.get('accents',[]):
            f=cursor+round(30*marker['second'])
            if not cursor<=f<cursor+n:raise ValueError('Событие за пределами плана')
            p['hits'].append(f)
            if 'sound' in marker:p['events'].append(dict(marker['sound'],frame=f))
        cursor+=n
    p['sourceFrames']=cursor
    return validate(p)
if __name__=='__main__':
    p=direct(json.loads(Path(sys.argv[1]).read_text(encoding='utf-8')))
    out=Path('projects',p['id']+'.json')
    with out.open('x',encoding='utf-8') as w:json.dump(p,w,ensure_ascii=False,indent=2)
    print(out)
