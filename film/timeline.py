# trims silence from each take, lays lines on the film timeline, exports phoneme cues for lip sync
import json,re,wave,array
D='film/audio/voice2/'; m=json.load(open(D+'meta.json')); s=open('film/script.js').read()
def load(p):
    b=open(p,'rb').read(); import struct
    fmt=struct.unpack('<HHIIHH',b[20:36]); i=b.find(b'data')+8
    if fmt[0]==3: a=array.array('f'); 
    else: a=array.array('h')
    a.frombytes(b[i:i+(len(b)-i)//a.itemsize*a.itemsize]); return a,fmt[2],fmt[0]
t=0; out=[]
for i,w,g in re.findall(r"id:'(\w+)',w:'(\w+)',gap:([\d.]+)",s):
    a,sr,k=load(D+i+'.wav'); mx=max(abs(x) for x in a); th=mx*.012; h=sr//200
    on=next(x for x in range(0,len(a),h) if max(abs(v) for v in a[x:x+h])>th)
    off=next(x for x in range(len(a)-h,0,-h) if max(abs(v) for v in a[x:x+h])>th)+h
    on=max(0,on/sr-.03); off=min(len(a)/sr,off/sr+.08)
    t+=float(g); st=t; t+=off-on
    du=m[i]['du']; tot=sum(du); L=len(a)/sr; c=0; ph=[]
    for p,d in zip(m[i]['ph'],du):
        ph.append([p,round(st-on+c/tot*L,3),round(d/tot*L,3)]); c+=d
    out.append(dict(id=i,w=w,start=round(st,3),end=round(t,3),trim=[round(on,3),round(off,3)],ph=ph if w!='N' else None))
json.dump(out,open('film/timeline.json','w'))
for o in out: print(o['id'],o['w'],o['start'],o['end'])
print('voice sum',round(sum(o['end']-o['start'] for o in out),1),'film',round(t,1))
