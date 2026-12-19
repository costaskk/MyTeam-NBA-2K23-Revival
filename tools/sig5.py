from sig import *
FL={'Release Timing':(5931,3),'Upper Release':(2508,9),'Lower Base':(2530,9),'Contested':(2559,4),'Free Throw':(5342,10),'Leaner':(5934,6),'Spin Jumper':(2688,5),'Hop Jumper':(5819,6),'Post Fade':(2680,8),'Post Hook':(2576,6),'Post Hop Shot':(2595,4),'Post Spin Shot':(2599,4),'Dribble Style':(6411,6),'Signature Size Up':(6417,9),'Size Up Escape Packages':(6426,7),'Moving Crossover':(5796,8),'Moving Behind The Back':(5733,5),'Moving Stepback':(2569,7),'Moving Spin':(1800,5),'Moving Hesitation':(5352,4),'Motion Style':(6405,6),'Dominant Hand':(1377,1),'Dominant Dunk Hand':(1378,2),'Layup Package':(3782,6)}
DK=[5748,5756,5764,5725]+[5184+8*k for k in range(8)]+[5384,5392,5400]
if __name__=='__main__':
    ids=list(CAL);ix=[MI[(C[i]['n'],C[i]['b'],tuple(C[i]['a']))] for i in ids];X=M[ix]
    tab={};
    for l,(o,n) in FL.items():
        c=U(X,o,n);t={}
        for i,v in zip(ids,c):
            if t.setdefault(int(v),CAL[i]['a'][l])!=CAL[i]['a'][l]:print('CONFLICT',l,v)
        tab[l]=t
    dk={}
    for i,x in zip(ids,ix):
        d=CAL[i]['a']['Dunks'];d=[] if d=='None' else d if isinstance(d,list) else [d]
        for k,nm in enumerate(d):dk[int(U(M[[x]],DK[k],8)[0])]=nm.replace('о','o')
    E=[c for c in C.values() if c['e'] and (c['n'],c['b'],tuple(c['a'])) in MI];ie=[MI[(c['n'],c['b'],tuple(c['a']))] for c in E]
    allr=[x[0] for x in PL['R']]
    for l,(o,n) in FL.items():
        c=U(M[ie],o,n);r=U(R[allr],o,n);cnt=collections.Counter(c.tolist())
        miss=[v for v in cnt if v not in tab[l]];print(l.ljust(24),'codes',len(cnt),'known',len(tab[l]),'cards named %.0f%%'%(100*np.mean([v in tab[l] for v in c])),'roster %.0f%%'%(100*np.mean([v in tab[l] for v in r])),'max',c.max())
    a=np.stack([U(M[ie],o,8) for o in DK],1);nz=a[a>0];print('dunks known',len(dk),'codes',len(set(nz.tolist())),'named %.0f%%'%(100*np.mean([v in dk for v in nz])))
    json.dump(dict(tab=tab,dk=dk),open('anim.json','w'))
