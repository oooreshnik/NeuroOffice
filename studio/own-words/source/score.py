"""Own Words • 22s • 48 kHz stereo. No network or generation at render time."""
import os,json,wave,sys,subprocess as sp
from pathlib import Path
import numpy as np
root=Path(__file__).resolve().parents[1]
src=root/'source'
repo=Path(os.environ.get('NEURO_ROOT',root.parent/'Cold-Calls')).resolve()
sys.path.insert(0,str(repo/'upstream/cinetic/skills/cinetic-studio/scripts'))
import stage
os.chdir(root)
R=48000;F=660;L=F*1600;t=np.arange(L)/R
rng=np.random.default_rng(815)
def read(n):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i','audio/'+n+'.wav','-ar','48000','-ac','2','-f','f32le','-']),'<f4').reshape(-1,2).astype(float)
db=lambda a:10**(np.array(a)/20)
def level(x,d):return x*(db(d)/np.max(abs(x)))
def save(name,y):
 with wave.open('audio/'+name+'.wav','wb') as w:
  w.setparams((2,2,R,0,'NONE',''));w.writeframes((np.clip(y,-1,1)*32766).astype('<i2').tobytes())
def edge(x,a=120,b=480):
 y=x.copy(); y[:a]*=np.linspace(0,1,a).reshape((-1,)+(1,)*(x.ndim-1));y[-b:]*=np.linspace(1,0,b).reshape((-1,)+(1,)*(x.ndim-1));return y
def extract(x,a,b,rate=1):
 t=x[round(a*R):round(b*R)]
 return np.stack([np.interp(np.arange(0,len(t)-1,rate),np.arange(len(t)),p) for p in t.T],axis=1)
vera=read('veraB')
D=np.zeros((L,2));fx=D.copy();lip={}
def say(name,f,x,d,pa=0):
 v=level(edge(x.mean(1)),d);i=int(f*1600)
 a=np.zeros(L);a[i:i+len(v)]=v
 u=np.sqrt(np.mean(a.reshape(F,1600)**2,axis=1))
 lip[name]=np.maximum(lip.get(name,0),np.minimum(1,np.convolve(u,[.15,.72,.13],'same')/.135))
 y=np.stack([a,a],axis=1)
 # Soft stereo reflections. The first phrase is amplified, the asides stay close.
 for j,(offset,m) in enumerate([(624,.12),(1210,.083),(2000,.078),(3284,.055),(4991,.036),(7605,.021),(11130,.014)]):
  for c in range(2):
   y[:,c]+=np.roll(a,offset+((c+j)%2)*131)*m*pa
 D[:]+=y
say('vera',69,extract(vera,0,3.32),-4.1,1.3)
# v2. Both asides are continuous Sound performances, at their recorded speed.
# No artificial room taps when speaking behind the microphone.
say('vera',214,read('question'),-7.9)
answer=read('answer')
# Trim the single plosive peak with a smooth gain change, no peak saturation.
answer*=db(np.interp(np.arange(len(answer))/R,[0,.081,.099,.12,.143,.17], [0,0,-2.5,-2.5,-.35,0]))[:,None]
say('chatik',301,answer,-5.7)
say('vera',337,np.concatenate((extract(vera,6.86,7.77),extract(vera,7.92,9.8))),-5)
(src/'lip.json').write_text(json.dumps({k:v.round(2).tolist() for k,v in lip.items()}))
hall=read('hall')
hall=.5*hall+.5*hall.mean(1,keepdims=True)
def place(f,x,d,p=0):
 y=level(x,d)
 if y.ndim==1:y=y[:,None]*[1-p*.5,1+p*.5]
 fx[(np.arange(len(y))+round(1600*f))%L]+=y
def air(f,dur,d,p=0,n=17):
 x=rng.normal(size=int(R*dur));x=np.convolve(x,np.ones(n)/n,'same')
 place(f,x*np.sin(np.linspace(0,np.pi,len(x)))**2,d,p)
def pip(f,h,k,d,dur=.15,p=0):
 s=np.arange(int(R*dur))/R;u=s/dur; ph=2*np.pi*(s*h+(k-h)*s*u/2)
 place(f,(np.sin(ph)+.25*np.sin(2*ph))*(1-u)**3*np.minimum(1,s*400),d,p)
# Camera shutter at the loop is one sound, split at sample zero.
for f,p,d in [(657,-.37,-9),(13,.55,-19),(69,-.8,-22),(444,.7,-24),(511,.2,-24),(633,.8,-20)]:
 place(f-1.6,edge(extract(hall,2.748,3.21,1.06),260,2600),d,p)
 air(f-.4,.032,d-5,p,4);air(f+1.5,.04,d-6,p,4)
 pip(f,1360,630,d-13,.075,p)
# Duck, cut to the auditorium, lean into the mic.
for f,dur,d,pan in [(4,.22,-26,.6),(27,.24,-23,.3),(36,.34,-18,.4),(62,.19,-24,-.3),(160,.17,-24,-.5),(205,.25,-26,.5),(296,.20,-26,.5),(332,.20,-25,-.2),(407,.33,-21,.6),(422,.49,-18,-.4),(440,.28,-23,.4),(537,.17,-30,.2),(599,.15,-28,-.45),(611,.25,-25,.45)]:
 air(f,dur,d-10 if f in (296,332) else d,pan)
pip(9,765,1730,-18,.19,.3);pip(12,1040,2700,-23,.13,.36)
pip(36,690,138,-18,.32,.5);pip(45,133,81,-13,.25,.24)
air(45,.083,-20,.4,42)
# Opening applause, replaced by the one clap at f564.
crowd=extract(hall,3.22,7.94)
crowd*=np.interp(np.arange(len(crowd))/R,[0,.15,1.65,2.35,2.64,4.72],[0,1,1,.08,.04,0])[:,None]
place(157,edge(crowd),-9)
place(561.6,edge(extract(hall,10.70,12.67),180,5400),-7.3)
air(577,.48,-34,-.6,68)
pip(581,263,112,-35,.34,-.55)
for f in [214,215.4,336]:
 pip(f,288,104,-24 if f==336 else -32,.10);air(f,.027,-28 if f==336 else -37,0,6)
pip(299,555,880,-30,.115,.3)
for i in range(7):
 air(424+i*2,.087,-25,.6-i*.2,6)
 pip(424+i*2,1390-i*156,970-i*109,-25,.16,.65-i*.2)
pip(446,190,71,-13,.39);air(446,.18,-24,-.35,37)
for f in [485,489]:
 pip(f,1730,2450,-27,.16);pip(f+.1,2830,2790,-30,.14)
pip(614,395,1180,-21,.30,.34)
# Room tone remains during the pause. The cue plays through frame 659 into 0.
rt=extract(hall,.05,1.88)
amb=np.tile(rt,(14,1))[:L];amb*=db(np.interp(t,[0,3,7,9,13,16,19,21,22],[-47,-51,-53,-50,-51,-45,-46,-47,-47]))[:,None]/np.std(amb)
fx+=amb
mus=read('music')
u=(t+1.6)%22
bed=mus[(np.arange(L)+int(1.6*R))%L].copy()
vol=np.interp(u,[0,.18,1.5,2.8,3.85,4.4,7,7.5,8,8.65,11.45,12.8,14.55,15.3,16.12,16.45,17.4,22],[-78,-23,-21,-21,-23,-31,-31,-23,-22,-29,-29,-29,-29,-19,-25,-66,-90,-90])
bed*=db(vol)[:,None]/np.std(mus)
save('bed',bed);save('dialogue',D);save('fx',fx)
# Keep the two close voices linear, using the original bus elsewhere.
bus=D+bed+fx
aside=np.interp(t*30,[212,216,332,335],[0,1,1,0])[:,None]
mix=(1-aside)*.92*np.tanh(1.56*bus)+aside*1.39*bus
assert abs(mix[216*1600:332*1600]).max()<.81
save('mix',mix)
def tc(f):return '00:00:%02d,%03d'%(f//30,round(f%30*1000/30))
with open('words.ru.srt','w',encoding='utf8',newline='\n') as out:
 for n,(f,b,s,c) in enumerate(json.loads((src/'cues.json').read_text('utf8')),1):
  print(n,tc(f)+' --> '+tc(b),s,'',sep=chr(10),file=out)
# Cinetic camera in the 540 x 960 stage. Each change of POV has its own lens.
shots=[
 (0,65, 1,1.135,270,480,273,465,0),
 (65,146, 1.33,1.49,249,503,249,496,-1),
 (146,165, 1.62,1.58,251,492,251,492,0),
 (165,211, 1.04,1.13,270,470,269,478,0),
 (211,300, 1.29,1.38,278,504,288,516,1),
 (300,336, 1.98,2.19,365,542,370,545,-2),
 (336,411, 1.46,1.54,247,492,247,490,-1),
 (411,446, 1.3,1.0,304,432,270,480,0),
 (446,539, 1,1.068,270,480,270,435,0),
 (539,563, 1.12,1.20,270,474,267,485,0),
 (563,602, 1.17,1.13,268,479,268,479,0),
 (602,646, 1.04,1.11,270,480,270,469,0),
 (646,660, 1.11,1,270,469,270,480,0)]
frames=[]
for a,b,l,z,x,y,X,Y,r in shots:
 for i in range(a,b):
  k=stage.travel(i,a,b,1.7)
  bounce=(stage.settle(i,a,a+9)-1) if a in [165,300,563] and i<a+10 else 0
  frames.append(dict(f=i,cam=[round(stage.zoom(l,z,k)-.041*bounce,5),round(x+(X-x)*k,3),round(y+(Y-y)*k-6*bounce,3),round(r*(1-k)+1.2*bounce,3)]))
(src/'cam.json').write_text(json.dumps(frames,separators=(',',':')))
