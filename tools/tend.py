from sig import *
LAB="Crash|Pass Interception|On Ball Steal|Contest Shot|Block Shot|Foul|Hard Foul|Take Charge|Triple Threat Pump Fake|Triple Threat Jab Step|Triple Threat Idle|Triple Threat Shoot|Setup With Sizeup|Setup With Hesitation|No Setup Dribble|Drive|Attack Strong On Drive|Drive Right|Dish To Open Man|Flashy Pass|Alley Oop Pass|Driving Layup|Standing Dunk|Driving Dunk|Flashy Dunk|Alley Oop|Spin Layup|Hop Step Layup|Euro Step Layup|Floater|Shot Close|Shot Mid|Spot Up Shot Mid|Off Screen Shot Mid|Shot 3pt|Spot Up Shot 3pt|Off Screen Shot 3pt|Contested Jumper 3pt|Contested Jumper Mid|Stepback Jumper 3pt|Stepback Jumper Mid|Spin Jumper|Transition Pull Up 3pt|Drive Pull Up 3pt|Drive Pull Up Mid|Use Glass|Post Shimmy Shot|Post Face Up|Post Back Down|Post Aggressive Backdown|Shoot From Post|Post Hook Left|Post Hook Right|Post Fade Left|Post Fade Right|Post Up And Under|Post Hop Shot|Post Step Back Shot|Post Drive|Post Spin|Post Drop Step|Post Hop Step|Step Through Shot|Driving Crossover|Driving Spin|Driving Step Back|Driving Half Spin|Driving Double Crossover|Driving Behind The Back|Driving Dribble Hesitation|Driving In And Out|No Driving Dribble Move|Spot Up Drive|Off Screen Drive|Touches|Post Up|Roll Vs Pop|Transition Spot Up|Iso Vs Elite Defender|Iso Vs Good Defender|Iso Vs Average Defender|Iso Vs Poor Defender|Play Discipline".split('|')
V={'2315304':"30 70 76 60 29 48 15 58 15 5 50 30 30 60 10 85 75 45 89 75 70 65 0 5 0 8 70 80 95 95 30 20 76 29 100 90 75 95 60 85 80 35 75 75 14 55 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 97 60 30 55 25 20 25 40 30 80 85 85 95 0 0 55 3 28 43 85 2",
'2315621':"35 69 31 90 26 31 55 55 75 75 5 75 25 50 25 86 85 25 95 75 65 65 65 97 90 85 65 55 25 25 75 55 60 52 70 35 45 56 55 25 55 40 8 20 40 35 15 25 40 70 75 8 13 85 50 15 20 65 25 40 25 15 64 35 5 10 5 10 5 35 5 10 70 82 99 55 75 25 25 55 78 97 25",
'2315763':"5 60 33 89 89 39 80 0 55 0 75 0 10 12 81 40 80 65 20 0 0 85 100 85 85 95 52 56 53 56 86 6 33 89 0 0 0 0 6 0 6 60 0 0 0 54 10 0 100 100 99 50 60 0 0 40 0 0 5 45 99 50 53 0 0 0 0 0 0 0 0 75 40 40 99 99 99 0 2 19 29 58 99",
'2361143':"45 75 65 75 20 70 35 20 65 95 5 40 10 35 30 90 60 75 80 45 85 75 0 95 95 50 75 70 70 40 70 52 60 50 0 30 30 30 85 25 30 40 12 10 60 65 0 0 32 25 15 0 0 33 39 10 25 5 55 25 0 0 36 85 40 35 20 10 35 70 50 80 70 70 85 20 30 0 45 45 55 80 40",
'2361355':"5 99 99 99 99 5 5 0 5 5 50 0 0 25 0 55 75 75 25 5 10 40 75 100 100 50 0 0 0 5 30 15 40 30 30 70 35 36 36 30 35 0 0 0 0 20 0 0 10 0 65 3 8 0 0 0 0 0 0 0 0 0 0 15 0 10 0 0 0 15 0 75 55 55 60 20 55 0 0 0 10 20 99"}
V={k:list(map(int,v.split())) for k,v in V.items()};assert all(len(v)==83 for v in V.values())
ix={i:MI[(C[i]['n'],C[i]['b'],tuple(C[i]['a']))] for i in V}
T={i:[int(U(M[[x]],8339+8*k,8)[0]) for k in range(102)] for i,x in ix.items()}
m={}
for q,l in enumerate(LAB):
    h=[k for k in range(102) if all(T[i][k]==V[i][q] for i in V)];m[l]=h
bad={l:h for l,h in m.items() if len(h)!=1};print('ambiguous',bad)
used={h[0] for h in m.values() if len(h)==1};print('unused',[k for k in range(99) if k not in used and not any(k in h for h in bad.values())])
json.dump({l:h[0] for l,h in m.items() if h},open('tend.json','w'))
print({h[0]:l for l,h in sorted(m.items(),key=lambda x:x[1]) if h and h[0]<47})
