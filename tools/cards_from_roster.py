import sys;sys.path.insert(0,'..')
from roster_fields import *
import collections,json
R=load('roster.rdat',4202);M=load('sandbox_myteam_roster.rdat',0xbda);M2=load('myteam_roster.rdat',0xb8e);W=load('wnba_roster.rdat',0x231)
nm=lambda X:[a+' '+b for a,b in zip(st(X,320),st(X,0))]
A=lambda X:np.array([U(X,7883+8*k,8)/3+25 for k in range(35)]).T
rn=nm(R);ra=A(R);rp=U(R,1355,8)
K={'Stephen Curry':96,'Giannis Antetokounmpo':97,'LeBron James':96,'Kevin Durant':96,'Nikola Jokic':96,'Joel Embiid':96,'Luka Doncic':95,'Kawhi Leonard':94,'Jimmy Butler':93,'Jayson Tatum':93,'Ja Morant':93,'Trae Young':90,'Devin Booker':91,'Anthony Davis':90,'Damian Lillard':89,'Paul George':89,'Chris Paul':90,'Rudy Gobert':88,'DeMar DeRozan':89,'James Harden':89,'Donovan Mitchell':88,'Kyrie Irving':88,'Karl-Anthony Towns':89,'Zach LaVine':88,'Bradley Beal':87,'Zion Williamson':87,'Bam Adebayo':87,'Klay Thompson':88,'Jaylen Brown':87,'Brandon Ingram':86,'Khris Middleton':86,'Jrue Holiday':86,'Darius Garland':87,'LaMelo Ball':87,'Pascal Siakam':86,'Dejounte Murray':86,'Anthony Edwards':86,'Domantas Sabonis':86,'Shai Gilgeous-Alexander':87,'Cade Cunningham':84,'Nikola Vucevic':84,'Draymond Green':83,'Jarrett Allen':85,'Kyle Lowry':82,'Russell Westbrook':78,'Evan Mobley':80,'Myles Turner':82,'Clint Capela':84,'Marcus Smart':82,'Jordan Poole':83,'Andrew Wiggins':84,'Mikal Bridges':83,'CJ McCollum':85,"De'Aaron Fox":84,'Fred VanVleet':83,'Gary Payton II':76,'Tyler Herro':82,'Buddy Hield':77,'Boban Marjanovic':74,'Alex Caruso':77,'Georges Niang':74,'Furkan Korkmaz':71,'Cedi Osman':74,'Thanasis Antetokounmpo':68,'Robin Lopez':76,'Matisse Thybulle':75,'Seth Curry':77,'Duncan Robinson':75,'Patrick Beverley':77,'P.J. Tucker':74,'Paolo Banchero':78,'Jabari Smith Jr.':78,'Keegan Murray':76,'Jaden Ivey':77,'Bennedict Mathurin':76,'Blake Wesley':69,'Malik Fitts':67,'Sam Merrill':68,'Udoka Azubuike':71,'Kevin Love':79,'Al Horford':82,'Deandre Ayton':85,'Jonas Valanciunas':82,'Tobias Harris':80,'Montrezl Harrell':79}
k=[n for n in K if n in rn];ix=[rn.index(n) for n in k];y=np.array([K[n] for n in k],float)
def feat(a,p):
    big=((p>=3)*1.0)[:,None];s=np.sort(a[:,:29],1)
    z=(a-70)/15
    return np.hstack([z,z[:,[0,5,7,12,13,14,15,18,22,9]]*big*.7,big,(s[:,-8:].mean(1)[:,None]-85)/6,(s[:,-15:].mean(1)[:,None]-80)/6])
X=feat(ra[ix],rp[ix])
def fit(X,y,l):
    m=y.mean();b=np.linalg.solve(X.T@X+l*np.eye(X.shape[1])+len(y)*0,X.T@(y-m)) if 0 else None
    X1=np.hstack([X,np.ones((len(X),1))]);D=l*np.eye(X1.shape[1]);D[-1,-1]=0
    return np.linalg.solve(X1.T@X1+D,X1.T@y)
pr=lambda X,w:np.hstack([X,np.ones((len(X),1))])@w
best=None
for l in(1,3,6,10,20,40):
    e=[pr(X[i:i+1],fit(np.delete(X,i,0),np.delete(y,i),l))[0]-y[i] for i in range(len(y))]
    q=(np.mean(np.abs(e)),l);print('ridge',l,'LOO MAE',round(q[0],2));best=min(best or q,q)
w=fit(X,y,best[1])
if __name__=='__main__':
    ids=set(map(int,open('../ids.txt')));wn=set(nm(W)[:18]+['Ronnie Singh','Jordan Ducey','J Smith'])
    out=[];seen=set()
    for src,X0 in (('mt',M),('mt',M2),('nba',R)):
        n=nm(X0);a=A(X0);f=U(X0,792,16);p=U(X0,1355,8);t=U(X0,752,8);j=U(X0,836,8);o=pr(feat(a,p),w)
        for i in range(len(n)):
            if int(f[i])<2 or int(f[i]) not in ids or n[i] in wn or n[i].strip()=='' or 'MyC' in n[i] or 'None' in n[i]:continue
            at=[int(round(x)) for x in a[i]]
            key=(n[i],tuple(at[:29]))
            if key in seen or p[i]>4:continue
            seen.add(key);out.append(dict(n=n[i],a=at,f=int(f[i]),p=int(p[i]),t=int(t[i]),j=int(j[i]),o=float(round(o[i],1)),s=src,i=i))
    print(len(out),collections.Counter(c['s'] for c in out))
    for w_ in('LeBron James','Stephen Curry','Michael Jordan',"Shaquille O'Neal"):print(w_,[(c['o'],c['t'],c['s']) for c in out if c['n']==w_])
    mt=[c for c in out if c['s']=='mt'];print(np.percentile([c['o'] for c in mt],[0,5,25,50,75,90,97,100]));print(sorted([(c['o'],c['n']) for c in mt])[-25:]);print(len({c['n'] for c in out}),[c['n'] for c in mt[::90]])
    print('teams',collections.Counter(c['t'] for c in mt).most_common(45))
    json.dump(out,open('../cards_raw.json','w'))
