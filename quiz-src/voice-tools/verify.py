import json,glob,sys,difflib,re,os
import numpy as np
from align import pcm,norm,env,SR
from faster_whisper import WhisperModel
big=WhisperModel('small.en',compute_type='int8',cpu_threads=1); base=WhisperModel('base.en',compute_type='int8',cpu_threads=1)
V='/home/claude/xmas-gift-tracker/quiz/voice/'
def hear(m,y,k=1,w=False):
    y=np.concatenate([np.zeros(3200,np.float32),y,np.zeros(8000,np.float32)])
    s=list(m.transcribe(y,beam_size=k,language='en',condition_on_previous_text=False,word_timestamps=w)[0])
    return norm(' '.join(z.text for z in s)),[q for z in s for q in (z.words or [])]
num={'fifty':'50'}
def clean(l,h):
    l=norm(l); return difflib.SequenceMatcher(None,l,h).ratio()>=.8 and len(h)<=len(l)+3 and (h[-4:]==l[-4:] or difflib.SequenceMatcher(None,l[-9:],h[-9:]).ratio()>=.75) and h[:4]==l[:4]
if __name__=='__main__':
    T={}
    for f in sorted(glob.glob('/home/claude/qz-batches/b*.json')):
        for i,t in json.load(open(f))['lines']: T[i]=t
    ids=sorted(T)[int(sys.argv[1])::2]; bad=[]
    for n,i in enumerate(ids):
        y=pcm(V+i+'.mp3'); h,_=hear(big,y); g,_=hear(base,y)
        if not(clean(T[i],h) and clean(T[i],g)): bad.append([i,T[i],h,g])
        if n%50==0: json.dump(bad,open(f'v{sys.argv[1]}.json','w')); print(n,len(bad),flush=True)
    json.dump(bad,open(f'v{sys.argv[1]}.json','w')); print('done',len(bad),flush=True)
