import json,sys,re,subprocess,difflib,os
import numpy as np
from faster_whisper import WhisperModel
SR=16000
def pcm(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True,check=True).stdout,np.float32)
def norm(s): return re.sub(r"[^a-z0-9]",'',s.lower())
def env(x):
    h=80; n=len(x)//h; r=np.sqrt((x[:n*h].reshape(n,h)**2).mean(1)+1e-12)
    d=20*np.log10(np.convolve(r,np.ones(5)/5,'same')); return d-np.percentile(d,95)
def quiet(d,a,b):
    # the longest quiet stretch between two times; -26 dB below normal speech
    i,j=max(0,int(a*200)),min(len(d),int(b*200)); best=(0,0,0)
    for th in (-34,-28,-22):
        s=None
        for k in range(i,j+1):
            v=k<j and d[k]<th
            if v and s is None: s=k
            if not v and s is not None:
                if k-s>best[0]: best=(k-s,s/200,k/200)
                s=None
        if best[0]>=30: break
    return best[1:] if best[0]>=16 else None
def align(model,mp3,lines):
    x=pcm(mp3); segs,_=model.transcribe(x,word_timestamps=True,beam_size=1,language='en',condition_on_previous_text=False)
    W=[(norm(w.word),w.start,w.end) for s in segs for w in s.words if norm(w.word)]
    T=[(norm(t),i) for i,(_,l) in enumerate(lines) for t in re.split(r'[\s-]+',l) if norm(t)]
    sm=difflib.SequenceMatcher(None,[t for t,_ in T],[w for w,_,_ in W],autojunk=False)
    hit={a+k:b+k for a,b,n in sm.get_matching_blocks() for k in range(n)}
    first={};last={};tot={};ok={}
    for k,(t,i) in enumerate(T):
        tot[i]=tot.get(i,0)+1
        if k in hit:
            ok[i]=ok.get(i,0)+1; first.setdefault(i,W[hit[k]][1]); last[i]=W[hit[k]][2]
    d=env(x); D=len(x)/SR; cuts=[]; notes=[]
    loud=np.where(d>-28)[0]; edge=[(0,max(0,loud[0]/200-.04))]
    for i in range(len(lines)-1):
        a=last.get(i,first.get(i+1,0)-0.5); b=first.get(i+1,a+0.5)
        c=quiet(d,min(a,b)-0.8,max(a,b)+0.8)
        if not c: notes.append(('NO PAUSE',i,a,b)); edge.append((a,b)); continue
        edge.append(c)
    edge.append((loud[-1]/200+.04,D))
    for i,(id,l) in enumerate(lines):
        s0,s1=edge[i]; e0,e1=edge[i+1]
        a=max((s0+s1)/2 if i else 0,s1-0.06); b=min((e0+e1)/2 if i<len(lines)-1 else D,e0+0.16)
        cuts.append((id,a,b)); 
        r=ok.get(i,0)/tot[i]; cps=len(l)/(b-a)
        if r<0.8:
            sg,_=model.transcribe(np.concatenate([np.zeros(4800,np.float32),x[int(a*SR):int(b*SR)],np.zeros(8000,np.float32)]),beam_size=5,language='en',condition_on_previous_text=False)
            h2=' '.join(z.text for z in sg); r=difflib.SequenceMatcher(None,norm(l),norm(h2)).ratio()
        else: h2=''
        if r<0.8 or not 7<cps<26: notes.append((round(r,2),round(cps,1),l,'HEARD',h2 or' '.join(w for w,s,e in W if s>=a-.1 and e<=b+.1)))
    return cuts,notes,sorted(round(float(e[1]-e[0]),2) for e in edge[1:-1])[:6]
if __name__=='__main__':
    m=WhisperModel('base.en',compute_type='int8')
    for n in sys.argv[1:]:
        lines=json.load(open(f'/home/claude/qz-batches/b{n}.json'))['lines']
        cuts,notes,gap=align(m,f'b{n}.mp3',lines)
        json.dump(cuts,open(f'b{n}.cuts','w')); print(n,len(cuts),'shortest pause',gap)
        for x in notes: print('   ',x)
