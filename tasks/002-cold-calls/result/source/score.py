from pathlib import Path
import sys,json,wave,subprocess as sp
import numpy as np
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root.parents[2]/'upstream/cinetic/skills/cinetic-studio/scripts'))
import stage
R=48000; N=24*R; t=np.arange(N)/R; a=root/'audio'
rng=np.random.default_rng(108)
def src(name):
 return np.frombuffer(sp.check_output(['ffmpeg','-v','error','-i',str(a/(name+'.wav')),'-ar','48000','-ac','2','-f','f32le','-']),'<f4').reshape(-1,2).astype(float)
def save(name,y):
 with wave.open(str(a/(name+'.wav')),'wb') as w:
  w.setparams((2,2,R,0,'NONE',''));w.writeframes((np.clip(y,-1,1)*32766).astype('<i2').tobytes())
def db(v):return 10**(np.array(v)/20)
def curve(x,p):return np.interp(x,*zip(*p))
def norm(x,d):return x*(db(d)/(np.max(np.abs(x))+.00001))
voice=np.zeros((N,2));fx=voice.copy(); lips={}
def say(name,at,start,end,rate=1,level=-4):
 x=src(name)[round(start*R):round(end*R)].mean(1)
 y=norm(np.interp(np.arange(0,len(x)-1,rate),np.arange(len(x)),x),level)
 y[:160]*=np.linspace(0,1,160);y[-480:]*=np.linspace(1,0,480)
 z=round(at*R/30)
 env=np.zeros(N);env[z:z+len(y)]=y
 vals=np.sqrt(np.mean(env.reshape(720,-1)**2,axis=1))
 lips[name]=np.maximum(lips.get(name,0),np.minimum(1,np.convolve(vals,[.18,.69,.13],'same')/.14))
 if name=='fridge':env=env*.93+np.roll(env,735)*.12+np.roll(env,1408)*.055
 if name=='chatik':env=env*.89+np.roll(env,394)*.13+np.roll(env,621)*.08
 voice[:]+=env[:,None]
say('kira',68,0,3.04,.98)
say('kira',462,3.25,4.87,.94)
say('chatik',164,0,2.88,1.13,-4.8)
say('fridge',544,0,2.64,.98,-3.6)
(root/'source/mouth.json').write_text(json.dumps({k:v.round(2).tolist() for k,v in lips.items()}))
# Phone sequence cycles through frame zero, including the reverb.
def place(frame,y,d=-18,p=0):
 i=(np.arange(len(y))+round(frame*R/30))%N
 fx[i]+=norm(y,d)[:,None]*[1-p*.45,1+p*.45]
def tone(f,h,l=.14,d=-19,p=0,end=None):
 x=np.arange(int(l*R))/R
 w=2*np.pi*(h*x+.5*((end or h)-h)*x*x/l)
 place(f,(np.sin(w)+.23*np.sin(2*w)+.085*np.sin(3*w))*np.exp(-3.6*x/l)*np.minimum(1,x*320)*np.minimum(1,(l-x)*350),d,p)
def air(f,l,d,span=18,p=0):
 x=np.arange(int(l*R))/R
 s=np.convolve(rng.normal(size=len(x)),np.ones(span)/span,'same')
 place(f,s*np.sin(np.pi*x/l)**2,d,p)
def ring(f,d=-18):
 for j,h in enumerate([831,1109,1397,1109]):
  tone(f+j*2.7,h,.25,d,-.25)
  tone(f+j*2.7+.3,h*1.011,.19,d-7,.32)
for f in [714,23,48]:ring(f)
for f in [12,26,38,53,64,237,251,264,344,388,424]:
 tone(f,490,.16,-16,.15,1150);tone(f+1,1580,.1,-23)
for f in [72,158,228,275,312,444,536,626,701]:air(f-4,.24,-29,18)
tone(204,1230,.33,-23);tone(231,440,.5,-18,.1,1760)
for i in range(7):tone(239+i*4,460*2**(i/7),.12,-26)
air(299,.57,-15,42)
for f,h in [(313,97),(317,64),(347,122),(392,123),(538,111)]:
 tone(f,h,.5,-11 if f==313 else -20,0,h*.53)
 air(f-.55,.09,-19,8)
tone(237,810,.108,-17,0,1240);tone(264,1460,.32,-24)
for f in (338,379,414):
 tone(f,432,.15,-24,-.2);tone(f+3,538,.16,-22,.2)
for f in (314,598,606,614,634):
 air(f,.54,-24,3)
 for i in range(7):
  tone(f+rng.uniform(0,8),rng.choice([1320,1760,2217,2637,3520]),rng.uniform(.09,.43),-29,rng.uniform(-1,1))
for f in [475,514,529,670,677]:
 air(f,.042,-21,5);tone(f,655,.057,-23,0,321)
place(312,np.sin(2*np.pi*71*t[:R*13])*curve(t[:R*13],[(0,0),(.35,1),(3,.95),(4,0),(7.2,0),(7.6,.47),(10,.6),(11,0)]),-34)
raw=src('score');n=int(.25*R)
# Overlap the last quarter-second with a matching phrase from the next cycle.
bed=raw[:N].copy();w=np.linspace(0,1,n)[:,None];bed[:n]=bed[:n]*w+raw[N:N+n]*(1-w)
bed*=db(curve(t,[(0,-21),(2,-21),(2.28,-28),(5.4,-27),(7.6,-26),(8,-19),(9.1,-21),(9.5,-47),(10.38,-47),(10.46,-18),(14.6,-19),(15.3,-29),(17,-30),(17.36,-56),(20.8,-51),(21,-24),(22.5,-22),(24,-21)]))[:,None]/np.std(bed)
save('bed',bed);save('fx',fx);save('dialogue',voice)
save('mix',.92*np.tanh(1.38*(voice+bed+fx)))
plan=json.loads((root/'source/plan.json').read_text('utf8'))
# Camera targets and subject scale. Reset on the exact cut frame.
moves=[(1,1.07,270,480,0),(1.18,1.25,278,453,-2),(1.04,1.12,270,460,1),(1.08,1.24,270,445,0),(1.72,1.89,278,385,-2),(1.02,1.10,270,480,0),(1.24,1.37,280,438,1),(1.14,1.24,270,440,0),(1,1.028,270,480,0),(1,1,270,480,0)]
frames=[]
for (f,b,_name,_desc),(z,Z,x,y,r) in zip(plan['beats'],moves):
 for i in range(f,b):
  u=stage.travel(i,f,b,1.5)
  k=0
  if f==313:k=stage.settle(i,313,327)-1
  if 365<=i<405:
   z,Z,x,y,r,u=1.36,1.43,262,434,-2,stage.travel(i,365,405)
  elif 405<=i<444:
   z,Z,x,y,r,u=1.06,1.028,270,480,0,stage.travel(i,405,444)
  elif i==313: k=-.9
  frames.append({'cam':[round(stage.zoom(z,Z,u)-.19*k,5),x,round(y-16*k,3),round(r*(1-u)+3*k,3)],'f':i})
(root/'source/camera.json').write_text(json.dumps(frames,separators=(',',':')))
def tc(f):return '00:00:%02d,%03d'%(f//30,round(f%30*1000/30))
with (root/'cold-calls.ru.srt').open('w',encoding='utf8') as out:
 for n,(f,b,s,c) in enumerate(json.loads((root/'source/cues.json').read_text('utf8')),1):
  print(n,tc(f)+' --> '+tc(b),s.replace('|',chr(10)),'',sep=chr(10),file=out)
