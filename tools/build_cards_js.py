# Builds app/cards.js from the 2KDB card list and the players decoded from the local rosters (tools/players.json).
import json,re,unicodedata,collections,sys
from extra import rec,META
from duo import tables,hands
import faces
FC,DN=faces.tables()
IDX,PL,OUT,FACE=sys.argv[1:5]
idx=json.load(open(IDX));D=json.load(open(PL));N=D['N'];FACES=set(map(int,open(FACE).read().split()))
norm=lambda s:re.sub('[^a-z ]','',''.join(ch for ch in unicodedata.normalize('NFD',s) if not unicodedata.combining(ch)).lower()).strip()
suf=lambda s:re.sub(r' (jr|sr|ii|iii|iv)$','',s)
POS=['PG','SG','SF','PF','C'];T='76ers,Bucks,Bulls,Cavaliers,Celtics,Clippers,Grizzlies,Hawks,Heat,Hornets,Jazz,Kings,Knicks,Lakers,Magic,Mavericks,Nets,Nuggets,Pacers,Pelicans,Pistons,Raptors,Rockets,Spurs,Suns,Thunder,Timberwolves,Trail Blazers,Warriors,Wizards'.split(',')
TIER=dict(DM='dark',OPAL='opal',PD='pink',DIAMOND='diamond',AMETHYST='amethyst',RUBY='ruby',SAPPHIRE='sapphire',EMERALD='emerald',GOLD='gold',FREEAGENT='fa')
AL={'penny hardaway':'anfernee hardaway','mohamed bamba':'mo bamba','ming yao':'ming yao','ron artest':'metta world peace','cam thomas':'cameron thomas','lou williams':'louis williams','nene hilario':'nene nene'}
K=('i','n','f','t','p','q','j','w','a','b');P={k:[dict(zip(K,r)) for r in D[k]] for k in 'RM'}
by=collections.defaultdict(list);owner=collections.defaultdict(set)
for src in 'MR':
    for x in P[src]:
        x['s']=src;k=norm(x['n']);by[k].append(x);owner[x['f']].add(k)
        if suf(k)!=k:by[suf(k)].append(x)
TOPI=[0,5,6,7,9,11,12,13,14,15,18,19,22,23,24,28];BEST=lambda x:sum(sorted(x['a'][:29])[-12:])/12
cnt=lambda b:'/'.join(str(b.count(c)) for c in '1234')
def boost(a,up,cap):return [int(round(v+(99-v)*cap*up)) for v in a]
def cat(k):return 0 if k<16 else 1 if k<32 else 2 if k<48 else 3
CATA=[(0,5,22,23),(6,7,8),(9,10,11),(14,15,18,19)]
def spread(base,tot,a):
    b,s,g,h=tot;sc=[sum(a[i] for i in c)/len(c) for c in CATA]
    o=sorted(range(64),key=lambda k:(-int(base[k]),-sc[cat(k)],k));L=[0]*64
    for r,k in enumerate(o):L[k]=4 if r<h else 3 if r<h+g else 2 if r<h+g+s else 1 if r<h+g+s+b else 0
    return ''.join(map(str,L))
# a typical "best attributes" level for each overall, learnt from the exact base cards
pts=[];exact=0;out=[];sets=[];miss=collections.Counter();ex=0
lv={}
def base(n,st,bd,o,th):
    L=by.get(norm(n)) or by.get(AL.get(norm(n),'-')) or by.get(suf(norm(n))) or []
    if not L:return None,False
    t=next((i for i,x in enumerate(T) if th.endswith(x)),None)
    E=[x for x in L if x['s']=='M' and cnt(x['b'])==bd and (t is None or x['t']==t or not st.startswith("'23"))]
    if E:return E[0],True
    return None,False
for r in idx:
    b,e=base(r[1],r[4],r[8],r[2],r[4].split(' / ')[-1])
    if e:lv.setdefault(r[2],[]).append(BEST(b))
import bisect
xs=sorted(lv);ys=[sum(lv[x])/len(lv[x]) for x in xs]
def level(o):
    if o<=xs[0]:return ys[0]
    if o>=xs[-1]:return ys[-1]+(o-xs[-1])*.35
    k=bisect.bisect(xs,o);x0,x1=xs[k-1],xs[k];return ys[k-1]+(ys[k]-ys[k-1])*(o-x0)/(x1-x0)
arch={}
for p in range(5):
    L=[x for x in P['M'] if x['p']==p and 80<=BEST(x)<=86] or P['M'];arch[p]=dict(a=[round(sum(x['a'][i] for x in L)/len(L)) for i in range(35)],b='0'*64,f=0,j=0,i=-1,s='-',t=255)
for pid,n,o,tier,st,pos,ht,wt,bd in idx:
    n='Hot Rod Williams' if n=='2 Rod Williams' else n;nm='Yao Ming' if n=='Ming Yao' else n;ps=[POS.index(p) for p in pos.split('/')];grp,th=(st.split(' / ')+[''])[:2];t=next((i for i,x in enumerate(T) if th.endswith(x)),None)
    L=by.get(norm(n)) or by.get(AL.get(norm(n),'-')) or by.get(suf(norm(n))) or [];b,e=base(n,st,bd,o,th);tot=[int(x) for x in bd.split('/')]
    if e:a=b['a'];B=b['b'];ex+=1
    else:
        if L:b=min(L,key=lambda x:abs(BEST(x)-level(o)))
        else:miss[n]+=1;b=arch[ps[0]]
        # scale toward the level that cards of this overall really have
        a=b['a']
        for _ in range(14):
            d=level(o)-BEST(dict(a=a))
            if abs(d)<.5:break
            a=[int(round(v+(99-v)*min(1,d/12))) if d>0 else max(25,int(round(v+d))) for v in a]
        if th=='End Game':a=[99]*35
        B=spread(b['b'],tot,a)
    f=b['f'] or FC.get(faces.key(n),[0])[0];k=int(str(pid)[2:])
    if not f and k<10000 and k in FACES and not (owner.get(k,set())-{norm(n)}):f=k
    if st not in sets:sets.append(st)
    R=[x for x in L if x['s']=='R' and x['f']==f] or [x for x in L if x['s']=='R']
    src=min(R,key=lambda x:abs(BEST(x)-BEST(dict(a=a))))['i'] if R else -1
    c=dict(id='K%d'%pid,n=nm,o=o,g=TIER[tier],p=ps[0],t=t if t is not None else next((x['t'] for x in L if x['t']<30),255),j=b['j'] if b['j']<=99 else 0,f=f,a=a,s=sets.index(st),h=ht,w=wt,b=B,r=src,e=int(e))
    if len(ps)>1 and ps[1]!=ps[0]:c['q']=ps[1]
    hv=hands(b['s'],b['i']) if b['s']!='-' else [a[18] if ps[0]>2 else 80,a[11]]
    up=sum(a[:32])/32-sum(b['a'][:32])/32
    if not e:hv=[99,99] if th=='End Game' else [max(25,min(99,round(v+up))) for v in hv]
    c['a']=list(a)+hv
    c['_']=(b['s'],b['i'])
    out.append(c)
SRC=[];SI={}
opp=[];seen=set()
for x in P['M']:
    if x['t']==255 or ' ' not in x['n']:continue
    o=max(60,min(97,round(min(range(60,100),key=lambda q:abs(level(q)-BEST(x))) if BEST(x)>=ys[0] else 60+max(0,(BEST(x)-60)/(ys[0]-60)*(xs[0]-60)))))
    k=(x['n'],x['t'],x['i']);opp.append(dict(id='R%d'%x['i'],n=x['n'],o=o,p=x['p'],t=x['t'],j=x['j'],f=x['f'],a=x['a']))
for c in out:
    k=c.pop('_')
    if k[0]=='-':continue
    if k not in SI:SI[k]=len(SRC);SRC.append(rec(*k))
    c['x']=SI[k]
for c in opp:
    L=[x for x in by[norm(c['n'])] if x['s']=='R']
    if L:c['r']=min(L,key=lambda x:abs(BEST(x)-BEST(c)))['i']
DUOS,BOOST=tables(N)
open(OUT,'w').write('window.META='+json.dumps(META,separators=(',',':'),ensure_ascii=False)+';\nwindow.DUOS='+json.dumps(DUOS,separators=(',',':'))+';\nwindow.BOOST='+json.dumps(BOOST,separators=(',',':'))+';\nwindow.SRC='+json.dumps(SRC,separators=(',',':'),ensure_ascii=False)+';\n'+'window.FACES='+json.dumps(FC,separators=(',',':'))+';\nwindow.XFACES='+json.dumps(faces.XF,separators=(',',':'))+';\nwindow.DONOR='+json.dumps(DN,separators=(',',':'))+';\nwindow.BADGES='+json.dumps(N)+';\nwindow.SETN='+json.dumps(sets,ensure_ascii=False)+';\nwindow.CARDS='+json.dumps(out,separators=(',',':'),ensure_ascii=False)+';\nwindow.OPP='+json.dumps(opp,separators=(',',':'),ensure_ascii=False)+';\n')
print(len(out),'cards',len(sets),'sets | exact local match',ex,'| has roster source',sum(c['r']>=0 for c in out),'| no local data',sum(miss.values()),len(miss),'| no face',sum(not c['f'] for c in out),'| opp',len(opp))
print('levels',[(x,round(y,1),len(lv[x])) for x,y in zip(xs,ys)])
print('badge totals match',sum(cnt(c['b'])==r[8] for c,r in zip(out,idx)))
ATT=['Driving Layup','Post Fade','Post Hook','Post Moves','Draw Foul','Shot Close','Shot Mid','Shot 3pt','Free Throw','Ball Handle','Passing IQ','Passing Accuracy','Offensive Rebound','Defensive Rebound','Interior Defense','Perimeter Defense','Lateral Quickness','Help Defense IQ','Block','Steal','Pass Perception','Defensive Consistency','Standing Dunk','Driving Dunk','Speed','Acceleration','Speed With Ball','Vertical','Strength','Stamina','Hustle','Shot IQ','Offensive Consistency']
page=dict((m[1],int(m[2])) for m in re.finditer(r'([A-Za-z0-9 ]+?) (\d\d)(?:, |$)',"Shot Close 89, Shot Mid 79, Shot 3pt 66, Shot IQ 99, Free Throw 80, Offensive Consistency 89, Driving Layup 89, Standing Dunk 35, Driving Dunk 80, Draw Foul 89, Post Moves 82, Post Hook 82, Post Fade 82, Hands 99, Speed With Ball 79, Ball Handle 85, Passing Accuracy 85, Passing Vision 72, Passing IQ 83, Speed 82, Acceleration 82, Vertical 78, Strength 74, Stamina 89, Hustle 87, Interior Defense 70, Perimeter Defense 89, Help Defense IQ 89, Lateral Quickness 87, Pass Perception 88, Steal 84, Block 50, Defensive Consistency 89, Offensive Rebound 50, Defensive Rebound 55"))
J=next(c for c in out if c['id']=='K232357');print('Jimmy exact',J['e'],'mismatches',[(ATT[i],J['a'][i],page[ATT[i]]) for i in range(33) if ATT[i] in page and J['a'][i]!=page[ATT[i]]])
kp="98 Shot Close, 97 Shot Mid, 91 Shot 3pt, 90 Free Throw, 94 Driving Layup, 99 Standing Dunk, 99 Driving Dunk, 95 Post Hook, 87 Ball Handle, 86 Passing Accuracy, 95 Speed, 94 Strength, 94 Interior Defense, 89 Perimeter Defense, 89 Steal, 94 Block, 96 Offensive Rebound, 96 Defensive Rebound"
KE=next(c for c in out if c['id']=='K2362872');print('Kemp estimate error',[(l,KE['a'][ATT.index(l)]-int(v)) for v,l in (x.split(' ',1) for x in kp.split(', '))])
