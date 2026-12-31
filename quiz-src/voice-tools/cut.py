# Finds the pauses between lines, cuts, then listens to each clip on its own.
import json,sys,re,difflib,os,math
import numpy as np
from align import pcm,env,norm,SR
def gaps(d,th=-24,mn=24):
    out=[];s=None
    for k in range(len(d)+1):
        v=k<len(d) and d[k]<th
        if v and s is None: s=k
        if not v and s is not None:
            if k-s>=mn: out.append((s/200,k/200))
            s=None
    # a click or breath inside a pause doesn't end it
    m=[]
    for g in out:
        if m and g[0]-m[-1][1]<0.09: m[-1]=(m[-1][0],g[1])
        else: m.append(g)
    return m
def cut(x,lines):
    d=env(x); D=len(x)/SR; g=gaps(d)
    g=sorted(g+[a for a in gaps(d,-17,10) if not any(a[0]<b[1]+.02 and a[1]>b[0]-.02 for b in g)])
    start=g[0][1] if g and g[0][0]<0.05 else 0; end=g[-1][0] if g and D-g[-1][1]<0.05 else D
    g=[a for a in g if a[0]>start+0.3 and a[1]<end-0.3]
    say=lambda t: len(re.sub(r'\d',lambda m:'fivex',t))
    n=len(lines); C=[say(l) for _,l in lines]
    speech=(end-start)-1.05*(n-1); rate=max(speech,1)/sum(C)
    P=[(start,start)]+g+[(end,end)]; M=len(P); INF=1e18
    best=np.full((n+1,M),INF); prev=np.zeros((n+1,M),int); best[0,0]=0
    for i in range(1,n+1):
        e=C[i-1]*rate+0.15
        for b in range(1,M):
            if (b==M-1)!=(i==n): continue
            for a in range(b-1,-1,-1):
                if best[i-1,a]>=INF: continue
                t=P[b][0]-P[a][1]
                if t>4*e+6: break
                L=P[b][1]-P[b][0]
                c=best[i-1,a]+min(60,((t-e)/(0.22*e+0.25))**2)+(0 if b==M-1 else 16*max(0,0.95-L))
                if c<best[i,b]: best[i,b]=c; prev[i,b]=a
    b=M-1; cut=[]
    for i in range(n,0,-1): a=prev[i,b]; cut.append((P[a],P[b])); b=a
    cut.reverse()
    return [(id,max((p[0]+p[1])/2 if i else 0,p[1]-0.06),min((q[0]+q[1])/2 if i<n-1 else D,q[0]+0.16)) for i,((id,_),(p,q)) in enumerate(zip(lines,cut))]
if __name__=='__main__' and sys.argv[1]=='dp':
    for n in sys.argv[2:]:
        L=json.load(open(f'/home/claude/qz-batches/b{n}.json'))['lines']; c=cut(pcm(f'b{n}.mp3'),L); r=[len(l)/(b-a) for (_,a,b),(_,l) in zip(c,L)]; print(n,round(min(r),1),round(max(r),1))
elif __name__=='__main__':
    from faster_whisper import WhisperModel
    m=WhisperModel('base.en',compute_type='int8',cpu_threads=1)
    big=WhisperModel('small.en',compute_type='int8',cpu_threads=1)
    for n in sys.argv[1:]:
        lines=json.load(open(f'/home/claude/qz-batches/b{n}.json'))['lines']; x=pcm(f'b{n}.mp3'); cuts=cut(x,lines); res=[]
        for (id,a,b),(_,l) in zip(cuts,lines):
            y=np.concatenate([np.zeros(3200,np.float32),x[int(a*SR):int(b*SR)],np.zeros(8000,np.float32)])
            hear=lambda q,k: ' '.join(z.text.strip() for z in q.transcribe(y,beam_size=k,language='en',condition_on_previous_text=False,without_timestamps=True)[0])
            sc=lambda h: round(difflib.SequenceMatcher(None,norm(l),norm(h)).ratio(),2)
            tail=lambda h: norm(h)[-3:]==norm(l)[-3:] and norm(h)[:3]==norm(l)[:3]
            h=hear(m,1); r=sc(h)
            if r<0.93 or not tail(h):
                h2=hear(big,3); r2=sc(h2)
                h=h2+' / '+h; r=r2 if tail(h2) else min(r2,0.8)
            res.append((id,a,b,l,h,r))
        json.dump(res,open(f'r{n}.json','w'))
        bad=[r for r in res if r[5]<0.86]
        print(n,len(res),'doubtful',len(bad),flush=True)
        for r in bad: print('   ',r[5],round(r[2]-r[1],1),'|',r[3],'|',r[4][:120],flush=True)
