# Adds tendencies, hot zones and animations (decoded from the local rosters) to app/cards.js data.
import json
from sig import M,R,U,PL,S
from sig5 import FL,DK
import numpy as np
HZ=[2593,5904,2565,5869,2567,5871,5873,5743,5867,5902,2563,6554,1831,3912]
def allof(X):
    td=np.stack([U(X,8339+8*k,8) for k in range(99)],1);hz=np.stack([U(X,o,2) for o in HZ],1);sg=np.stack([U(X,o,n) for o,n in FL.values()],1);dk=np.stack([U(X,o,8) for o in DK],1);return td,hz,sg,dk
A={'M':allof(M),'R':allof(R)}
def rec(s,i):
    td,hz,sg,dk=(a[i] for a in A[s]);d=dk.tolist()
    while d and d[-1]==0:d.pop()
    return [''.join(chr(40+min(100,int(v))) for v in td),''.join(map(str,hz)),sg.tolist(),d]
t=json.load(open('tend.json'));t.update({'Driving Dunk':3,'Post Back Down':76,'Post Aggressive Backdown':77,'Post Up And Under':83,'Post Drive':86,'Post Spin':87,'Flashy Pass':90,'Alley Oop Pass':91})
assert len(t)==83 and len(set(t.values()))==83
an=json.load(open('anim.json'))
META=dict(T=t,F={k:list(v) for k,v in FL.items()},DK=DK,HZ=HZ,N=an['tab'],D=an['dk'])
