from render import *
def clip(c):
    d=P('references')/c['id']
    video(d/'animation.json',d/'preview.mp4',360,1)
    ids=[0,c['frames']//2,c['frames']-1]
    src=[j for lo,hi in c['ranges'] for j in range(lo,hi)]
    cuts=frames(d/'animation.json',180,ids)
    full=frames(c['original'],180,[src[i] for i in ids])
    error=[round(float(abs(np.asarray(a).astype(float)-np.asarray(b)).mean()),5) for a,b in zip(cuts,full)]
    cuts[1].save(d/'preview.jpg',quality=92)
    print(c['id'],error,flush=True)
    return dict(id=c['id'],frames=ids,originalFrames=[src[i] for i in ids],mae=error)
with ThreadPoolExecutor(2) as pool:save('qa/clips.json',list(pool.map(clip,read('references/clips.json'))))
