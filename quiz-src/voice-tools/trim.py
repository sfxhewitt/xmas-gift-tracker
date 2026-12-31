import json,subprocess,os,re,difflib
from verify import *
DROP='juniper|Hurricane|pork pies|Nether portal|gracias|opened first|Old Trafford|Dragons Den|Roblox|highwayman|Greek alphabet|Coronation Street|Liver Birds|is hotter|so fetch|capital of China|one of the weapons|Earth’s atm|Romeo|Charmander|^Which film is this\?$|British teenager|capital of|seventh letter|Bakewell|invented first|Crawley|Red Red|film Kes|Parklife|right angle|three goals|shuttlecock|greater good|Olympic flag'
todo={}
for f in ('v0','v1','w0','w1'):
    for i,t,h,g in json.load(open(f+'.json')):
        if re.search(DROP,t): todo[i]=t
C=V+'clips.json'; clips=json.load(open(C)); kept=[];gone=[]
for i,t in todo.items():
    p=V+i+'.mp3'; x=pcm(p); d=env(x); ok=False
    _,W=hear(big,x,3,True); want=norm(re.split(r'[\s-]+',t)[-1])
    k=[w for w in W if norm(w.word) and difflib.SequenceMatcher(None,norm(w.word),want).ratio()>.7]
    ends=[k[-1].end-.2] if k else []
    for e in ends:
        a,b=int((e-.12)*200),min(len(d),int((e+.25)*200))
        if b-a<8: continue
        c=(a+int(np.argmin(d[a:b])))/200+.02
        y=x[:int(c*SR)]; h,_=hear(big,y,3); g,_=hear(base,y)
        st=lambda q:len(q)<=len(norm(t))+1 and q[-4:]==norm(t)[-4:] and q[:5]==norm(t)[:5]
        if st(h) and st(g):
            subprocess.run(['ffmpeg','-v','error','-y','-i',p,'-t',f'{c:.3f}','-af',f'afade=t=out:st={c-.05:.3f}:d=0.05','-ac','1','-ar','44100','-b:a','48k','/tmp/t.mp3'],check=True); os.replace('/tmp/t.mp3',p) if False else subprocess.run(['cp','/tmp/t.mp3',p])
            clips[i]=round(c*1000); ok=True; break
    (kept if ok else gone).append(t)
    if not ok: os.remove(p); clips.pop(i,None)
json.dump(clips,open(C,'w'),separators=(',',':')); print(len(kept),'trimmed'); print('silent:',gone); print(len(clips))
