# final sound mix: voices + the agents' own recordings + small score + synthesised environment
import numpy as np,json,subprocess
from numpy.fft import rfft,irfft,rfftfreq
SR=48000;DUR=178.6;N=int(DUR*SR);rg=np.random.default_rng(5)
T={l['id']:l for l in json.load(open('film/timeline.json'))};tt=np.arange(N)/SR
def rd(f):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout;return np.frombuffer(b,np.float32).reshape(-1,2).astype(np.float64)
db=lambda x:10**(x/20)
def filt(x,lo=0,hi=0,o=2):
    n=len(x);m=1<<int(np.ceil(np.log2(n+8192)));f=rfftfreq(m,1/SR);H=np.ones(len(f))
    if lo:H*=1/np.sqrt(1+(lo/np.maximum(f,1e-3))**(2*o))
    if hi:H*=1/np.sqrt(1+(f/hi)**(2*o))
    return irfft(rfft(x,m,axis=0)*(H[:,None] if x.ndim==2 else H),m,axis=0)[:n]
def conv(x,ir):
    n=len(x)+len(ir);m=1<<int(np.ceil(np.log2(n)));return irfft(rfft(x,m,axis=0)*rfft(ir,m,axis=0),m,axis=0)[:len(x)]
def ir(sec,hi,pre=.012):
    n=int(sec*SR);t=np.arange(n)/SR;w=rg.standard_normal((n,2))*np.exp(-6.9*t/sec)[:,None];w=filt(w,180,hi);w[:int(pre*SR)]=0;return w/np.sqrt((w**2).sum(0))
def env(pts):x,y=zip(*pts);return np.interp(tt,x,y)
def add(bus,x,at,g=1,pan=0):
    i=int(at*SR)
    if x.ndim==1:a=(pan+1)*np.pi/4;x=np.stack([x*np.cos(a),x*np.sin(a)],1)*1.0
    j=max(0,-i);i=max(0,i);x=x[j:j+N-i];bus[i:i+len(x)]+=x*g
def comp(x,th=-23,r=3.4):
    e=np.abs(x).max(1) if x.ndim==2 else np.abs(x);k=int(.012*SR);e=np.sqrt(np.convolve(e**2,np.ones(k)/k,'same'));l=20*np.log10(e+1e-6);g=-np.maximum(0,l-th)*(1-1/r);g=np.convolve(g,np.ones(2*k)/(2*k),'same');return x*(db(g)[:,None] if x.ndim==2 else db(g))
z=lambda:np.zeros((N,2))
# ---- voices
dry=z();room=z();lake=z();act=np.zeros(N);W={'n':0}
pan={'hooke':.10,'averroes':-.10,'volta':.08,'turing':-.08}
for i,l in T.items():
    x=rd('film/audio/voice2/%s.wav'%i).mean(1)[int(l['trim'][0]*SR):int(l['trim'][1]*SR)];f=int(.012*SR);x=x.copy();x[:f]*=np.linspace(0,1,f);x[-f*3:]*=np.linspace(1,0,f*3)
    x=filt(x,85 if l['w']=='N' else 120,0);x=comp(x/ (np.abs(x).max()+1e-9)*.7);rms=np.sqrt((x[np.abs(x)>.02]**2).mean());x*=db(-18.6 if l['w']=='N' else -19.6)/rms
    add(dry,x,l['start'],1.0,pan.get(l['w'],0)); 
    if l['w']!='N': add(room if l['start']<100 else lake,x,l['start'],1)
    else: add(room,x,l['start'],.16)
    act[max(0,int((l['start']-.16)*SR)):int((l['end']+.10)*SR)]=1
voice=dry*1.3+conv(room,ir(1.7,5200))*.16+conv(lake,ir(1.1,4200,.03))*.10
k=int(.42*SR);h=np.hanning(k);h/=h.sum();duck=np.convolve(act,h,'same')
def ducked(b,d):return b*db(-d*duck)[:,None]
# ---- original recordings (level, fades and distance only; never re-composed)
org=z();SONG=T['n06']['start']+(T['n06']['end']-T['n06']['start'])*.565-.75
def clip(f,a,b,at,g,fi,fo,lp=0):
    x=rd('reference/4_audio/'+f)[int(a*SR):int(b*SR)].copy();n=len(x);t=np.arange(n)/SR;e=np.minimum(1,t/max(fi,.005))*np.minimum(1,(n/SR-t)/max(fo,.005));x*=(np.sin(np.clip(e,0,1)*np.pi/2)**2)[:,None]
    if lp:x=filt(x,140,lp,1)
    return x*db(g),at
for f,a,b,at,g,fi,fo,lp,d in[('copy.mp3',0,7,SONG,2,.01,.4,0,11),('two-moons.mp3',0,20.5,46.3,1.0,.8,4,0,14.5),('two-moons.mp3',56,74.8,79.6,-2.5,1.5,2.5,0,11),
  ('red-umbrella.wav',0,23.1,113.3,-1.0,.25,2.5,0,14),('one-or-two.mp3',1,25,134.6,-10,3,8,1500,5),('two-moons.mp3',88.6,111,158.6,0.5,3.5,.1,0,13)]:
    q=z();x,at=clip(f,a,b,at,g,fi,fo,lp);add(q,x,at);org+=ducked(q,d)
# ---- score: soft pads and plucks on the pitches of Two Moons
F={'F1':-28,'C2':-21,'F2':-16,'G2':-14,'A2':-12,'C3':-9,'Eb3':-6,'F3':-4,'G3':-2,'A3':0,'Bb3':1,'C4':3,'D4':5,'Eb4':6,'F4':8,'G4':10,'A4':12,'C5':15,'Eb5':18,'F5':20,'G5':22,'A5':24,'C6':27}
hz=lambda n:440*2**((F[n]-12)/12)
pad=z();pl=z()
def P(at,dur,notes,g,a=2.0,r=2.5):
    n=int((dur+r)*SR);t=np.arange(n)/SR;e=np.minimum(1,t/a)**1.5*np.minimum(1,np.maximum(0,(dur+r-t)/r))**1.5;x=np.zeros((n,2))
    for q in notes:
        f=hz(q)
        for c in(0,1):
            for dt in(-.0016,.0011,.0023):
                ph=rg.random()*6.28;v=1+.0012*np.sin(2*np.pi*(.13+.05*c)*t+ph);p=2*np.pi*f*(1+dt*(1 if c else -1))*np.cumsum(v)/SR+ph
                x[:,c]+=np.sin(p)+.32*np.sin(2*p)*np.exp(-f/500)+.12*np.sin(3*p)
    add(pad,x*e[:,None]/len(notes)/3,at,db(g))
def K(at,note,g,pn=0,dec=2.6,br=.5):
    f=hz(note);n=int(dec*1.6*SR);t=np.arange(n)/SR;x=np.zeros(n)
    for h in range(1,9):x+=np.sin(2*np.pi*f*h*np.sqrt(1+.00025*h*h)*t+h)*np.exp(-t*(2.2+h*1.4)/dec*2)*br**(h-1)*abs(np.sin(np.pi*h*.21))
    x*=np.minimum(1,t/.004);add(pl,x,at,db(g),pn)
P(-1.5,6.2,['F2','C3','G3','A3'],-20);P(4,4.2,['F2','C3','Eb3','A3'],-20);P(7.6,4.6,['C2','G2','C3','F3','A3'],-19)
for a,n in[(.35,'C5'),(1.0,'F5'),(2.75,'G5'),(3.4,'A5'),(4.9,'F4'),(5.6,'C5'),(6.5,'Eb5'),(7.2,'G5'),(8.6,'F5'),(9.6,'A4'),(10.7,'C5'),(11.5,'G4')]:K(a,n,-23,rg.uniform(-.5,.5))
P(11.6,8.5,['F1','F2','C3'],-19);P(19.6,5,['F2','C3','G3'],-21);P(24.2,6,['F2','C3','Eb3','G3'],-20);P(29.8,5,['F2','A2','C3','G3'],-22);P(34,3.4,['F2','C3','F3'],-24,1,1.2)
seq=['F4','C5','G4','Eb5','C5','A4','F4','G4']
def pulse(a,b,g,st=.2273):
    i=0;t=a
    while t<b:
        if rg.random()<.72:K(t,seq[(i*3+i//8)%8],g+rg.uniform(-3,1)+ (0 if i%4 else 2),.7*np.sin(i*1.3),.55,.35)
        t+=st;i+=1
pulse(13,29.5,-33)
K(43.75,'C5',-20,-.2);K(43.9,'G5',-21,.2);K(44.1,'C6',-24,0);P(43.4,2.4,['F2','C3','A3'],-24,1,1.5)
P(64.8,5.4,['F2','C3','G3'],-23);P(70,3,['Eb3','G3','C4'],-23,1);P(72.6,4,['F2','C3','A3','C4','G4'],-18.5,1.2);[K(72.9+i*.21,n,-23,(-1)**i*.4) for i,n in enumerate(['C4','F4','A4','C5','G5'])];P(76.4,3.4,['F2','C3'],-23,.8,2.2)
P(97.4,4.4,['F1','C2','F2'],-17,2.5);P(100.5,4,['F2','C3','G3','A3'],-18);P(104,3.5,['C2','G2','C3','Eb3','G3'],-17);P(107,3.4,['F2','C3','F3','A3','C4'],-16.5);P(109.6,3.4,['F1','F2','C3','G3','A3','C4'],-16,1,2)
up=['F3','C4','F4','G4','A4','C5','Eb5','F5','G5','A5','C6'];t=99.0;i=0
while t<111.6:
    q=(t-99)/12.6;K(t,up[int(min(10,rg.integers(0,4)+q*8))],-29+7*q,rg.uniform(-.6,.6),2.0);t+=.455-.2*q*(i%2);i+=1
P(138.6,5.5,['F1','C2','G2'],-19,2);P(143.5,5.4,['F2','C3','G3'],-22);P(148.3,8.6,['F1','F2','C3','Eb3'],-20);pulse(150.2,156.9,-33)
p0=T['n18']['start']+(T['n18']['end']-T['n18']['start'])*.44;pd=T['n19']['start']-.55-p0
for i,n in enumerate(['G5','F5','Eb5','C5','A4','F4']):K(p0+pd*.40+i*.32+.1,n,-22,(i-2.5)*.2,2.8)
P(156.6,4.5,['F1','C2'],-21,1.5,3)
P(170,5.6,['F2','C3','G3','A3'],-22,2,2.9)
score=db(2.5)*ducked(filt(pad,45,2400,1)*.9+pl+conv(pad*.5+pl,ir(3.2,4200))*.55,5.5)
# ---- environment
def noise(lo,hi):x=filt(rg.standard_normal((N,2)),lo,hi);return x/np.sqrt((x**2).mean())
def slow(per,a,b):p=np.arange(0,DUR+per*2,per);return np.interp(tt,p,rg.uniform(a,b,len(p)))
lakeE=env([(0,1),(11.2,1),(12.6,.0),(98.4,0),(104.5,1),(178,1),(178.6,.6)]);
