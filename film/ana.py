import numpy as np,subprocess
def rd(f,sr=48000):
    b=subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','2','-ar',str(sr),'-f','f32le','-'],capture_output=True).stdout;return np.frombuffer(b,np.float32).reshape(-1,2)
N='C C# D D# E F F# G G# A A# B'.split()
for f in['copy.mp3','two-moons.mp3','voice.mp3','cafe-duet.mp3','red-umbrella.wav','one-or-two.mp3']:
    a=rd('reference/4_audio/'+f).mean(1);n=16384;ch=np.zeros(12);cen=0
    for i in range(0,len(a)-n,n//2):
        S=np.abs(np.fft.rfft(a[i:i+n]*np.hanning(n)));fr=np.fft.rfftfreq(n,1/48000);k=(fr>80)&(fr<1500);p=np.round(12*np.log2(fr[k]/440)+9).astype(int)%12;np.add.at(ch,p,S[k]**2)
    ch/=ch.max();o=np.argsort(-ch);w=48000*2;e=[int(20*np.log10(np.sqrt((a[i:i+w]**2).mean())+1e-6)) for i in range(0,len(a)-w//2,w)]
    print(f,[(N[i],round(float(ch[i]),2)) for i in o[:7]]);print('   2s rms',e)
