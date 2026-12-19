# Dynamic duos: duos.json = 122 pairs of 2KDB card ids, boosts.txt = the boosts read so far (the rest are learnt by pasting).
import json,re
from sig import M,U
ATT=['Driving Layup','Post Fade','Post Hook','Post Moves','Draw Foul','Shot Close','Shot Mid','Shot 3pt','Free Throw','Ball Handle','Passing IQ','Passing Accuracy','Offensive Rebound','Defensive Rebound','Interior Defense','Perimeter Defense','Lateral Quickness','Pass Perception','Block','Steal','Defensive Consistency','Help Defense IQ','Standing Dunk','Driving Dunk','Speed','Speed With Ball','Acceleration','Vertical','Strength','Stamina','Hustle','Shot IQ','Offensive Consistency','Intangibles','','Hands','Passing Vision']
nk=lambda s:re.sub('[^a-z0-9]','',s.lower())
def tables(N):
    an={nk(x):i for i,x in enumerate(ATT) if x};bn={nk({'HandDownManDown':'GuardUp','PostDropStepper':'Dropstepper'}.get(x,x)):i for i,x in enumerate(N)};B={}
    assert not set(an)&set(bn)
    for l in open('boosts.txt'):
        i,*r=l.split();o={'a':{},'b':{}}
        for x in r:
            k,v=x.split('=');k=nk(k);t='a' if k in an else 'b';o[t][(an if t=='a' else bn)[k]]=int(v)
        B['K'+i]=o
    D=[['K%d'%a,'K%d'%b] for a,b in json.load(open('duos.json'))]
    assert all(any(k in d for d in D) for k in B)
    return D,B
# Hands and Passing Vision sit apart from the other attributes, at bits 8315 and 8299
def hands(s,i):
    from sig import R
    X=(M if s=='M' else R)[[i]];return [int(U(X,o,8)[0])//3+25 for o in (8315,8299)]
