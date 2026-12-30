import os
import sqlite3,json,re,datetime as dt
from pathlib import Path
from urllib.parse import urlsplit
DB=Path(os.environ.get("NEUROOFFICE_MEDIA_DB",str(Path(__file__).resolve().parents[1]/".local-media"/"media.sqlite3")))
ACCOUNT=("neuro-yt","neuro","youtube","@neuro_office","https://www.youtube.com/@neuro_office")
TZ=dt.timezone(dt.timedelta(hours=3))
def parse(s):
    try:
        t=dt.datetime.fromisoformat(s.replace("Z","+00:00"))
        return t.astimezone(TZ) if t.tzinfo else None
    except (ValueError,AttributeError):return None
def thumbnail(s,vid):
    try:
        p=urlsplit(s)
        return s if p.scheme=="https" and p.netloc in ("i.ytimg.com","i9.ytimg.com","img.youtube.com") and p.path.startswith("/vi/"+vid+"/") and not p.query and not p.fragment else None
    except (ValueError,TypeError):return None
def aggregate(rows,field):
    return sum(x[field] for x in rows) if rows and all(isinstance(x[field],int) for x in rows) else None
def read_youtube(db=DB,now=None):
    now=now or dt.datetime.now(TZ)
    base={"source":"Media Control Center / сохранённые YouTube Data API snapshots","account_id":ACCOUNT[0],"handle":ACCOUNT[3],"channel_url":ACCOUNT[4],"channel_id":None,"query_time":now.isoformat(),"videos":[],"runs":[],"latest":None}
    try:
        with sqlite3.connect(Path(db).resolve().as_uri()+"?mode=ro",uri=True,timeout=2) as d:
            d.row_factory=sqlite3.Row
            d.execute("PRAGMA query_only=ON")
            if not d.execute("SELECT id FROM accounts WHERE id=? AND project_id=? AND platform=? AND handle=? AND url=?",ACCOUNT).fetchone():
                return base|{"status":"unavailable","reason":"Аккаунт NeuroOffice не подтверждён."}
            vids=[]
            for v in d.execute("SELECT v.id,v.external_id,v.title,m.thumbnail,m.published_at FROM videos v JOIN video_meta m ON m.video_id=v.id WHERE v.account_id=? AND m.published_at IS NOT NULL ORDER BY m.published_at DESC",(ACCOUNT[0],)):
                if re.fullmatch(r"[A-Za-z0-9_-]{11}",v["external_id"]) and parse(v["published_at"]):
                    vids.append({"id":v["id"],"external_id":v["external_id"],"title":v["title"],"thumbnail":thumbnail(v["thumbnail"],v["external_id"]),"published_at":v["published_at"],"url":"https://www.youtube.com/watch?v="+v["external_id"]})
            ids={v["id"] for v in vids}
            snaps={s["id"]:dict(s) for s in d.execute("SELECT id,video_id,at,views,likes,comments,followers FROM snapshots WHERE account_id=? AND source='api' ORDER BY at,id",(ACCOUNT[0],)) if s["video_id"] is None or s["video_id"] in ids}
            runs=[]
            for r in d.execute("SELECT r.id,r.at,r.status,l.snapshot_ids FROM runs r LEFT JOIN run_links l ON l.run_id=r.id WHERE r.account_id=? ORDER BY r.at,r.id",(ACCOUNT[0],)):
                t=parse(r["at"])
                if not t:continue
                try:links=json.loads(r["snapshot_ids"] or "[]")
                except ValueError:links=[]
                if not isinstance(links,list):links=[]
                selected=[snaps[i] for i in dict.fromkeys(i for i in links if isinstance(i,int)) if i in snaps]
                channel=[s for s in selected if s["video_id"] is None]
                by_vid={s["video_id"]:s for s in selected if s["video_id"] is not None}
                expected={v["id"] for v in vids if parse(v["published_at"])<=t}
                complete=bool(expected) and set(by_vid)==expected
                row={"id":r["id"],"at":t.isoformat(),"status":r["status"],"covered":len(by_vid),"expected":len(expected),"complete":complete,"followers":channel[-1]["followers"] if channel else None}
                for f in ("views","likes","comments"):row[f]=aggregate(list(by_vid.values()),f) if complete else None
                row["membership"]=sorted(by_vid) if complete else [];row["by_video"]=by_vid;runs.append(row)
            last=None
            for r in runs:
                r["delta_views"]=r["views"]-last["views"] if last and r["views"] is not None and last["views"] is not None and r["membership"]==last["membership"] else None
                if r["views"] is not None:last=r
            latest=next((r for r in reversed(runs) if r["by_video"] or r["followers"] is not None),None)
            for v in vids:v["measurement"]=next((r["by_video"][v["id"]] for r in reversed(runs) if v["id"] in r["by_video"]),None)
            clean=lambda r:{k:v for k,v in r.items() if k not in ("by_video","membership")}
            base.update(videos=vids,runs=[clean(r) for r in runs],latest=clean(latest) if latest else None)
            if not latest:return base|{"status":"unavailable","reason":"Нет связанных API-снимков канала."}
            age=max(0,(now-parse(latest["at"])).total_seconds())
            return base|{"status":"stale" if age>7200 else "ok","age_seconds":int(age)}
    except (sqlite3.Error,OSError,ValueError):return base|{"status":"unavailable","reason":"Хранилище MCC недоступно. Новый Google API-запрос не выполнялся."}
