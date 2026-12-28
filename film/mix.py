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
