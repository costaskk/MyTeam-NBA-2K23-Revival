# Writes app/look.js: every jersey, arena, ball and logo of NBA 2K23 that has a picture, and the MyTEAM coaches.
import json,re,collections
exec(open('/home/claude/dec/tbl.py').read())
L=json.load(open('/mnt/user-data/uploads/Games/MyTEAM Revival 2K23/app/look/_names.json'));A,U=json.load(open('/tmp/su.json'))
NB={0:'76ers',1:'Bucks',2:'Wizards',3:'Bulls',4:'Cavaliers',5:'Celtics',6:'Clippers',8:'Grizzlies',9:'Hawks',10:'Heat',11:'Pelicans',12:'Jazz',13:'Kings',14:'Knicks',15:'Lakers',16:'Magic',17:'Mavericks',18:'Nets',19:'Nuggets',20:'Pacers',21:'Pistons',22:'Raptors',23:'Rockets',24:'Thunder',25:'Spurs',26:'Suns',27:'Timberwolves',28:'Trail Blazers',29:'Warriors',31:'Hornets'}
OT={'eas':'East All-Stars','wes':'West All-Stars','usa':'USA','wld':'World','nba':'MyTEAM','glden':'Golden','com':'Combine','mc':'MyCAREER','ruf':'Ruffles','f2k':'Mobil 1','rus':'Rush','bcp':'Bootcamp','bgz':'Basketball Godz','sta':'Basketball Godz, alternate','pam':'Pro-Am Christmas','elea1':'2K League All-Star','tks':'2K','preb':'Pre-game B','prea':'Pre-game A','lv':'Aces','sea':'Storm','sky':'Sky','dec60':"60's All-Stars",'dec70':"70's All-Stars",'dec80':"80's All-Stars",'dec90':"90's All-Stars",'dec00':"00's All-Stars",'dec10':"10's All-Stars",
 'ehs':'East High School','bhs':'B High School','rhs':'R High School','nhs':'N High School','lhs':'L High School','fla':'Gators','gnz':'Bulldogs','ucla':'Bruins','syr':'Orange','conn':'Huskies','vill':'Wildcats','ou':'Sooners','tt':'Red Raiders','msu':'Spartans','wv':'Mountaineers','tar':'Tar Heels','hoy':'Hoyas',
 'nsh':'Nashville Stars','pit':'Pittsburgh Force','kc':'Kansas City Knights','vir':'Virginia Storm','van':'Vancouver Ravens','sd':'San Diego Surf','cin':'Cincinnati Lions','bal':'Baltimore Barons','lou':'Louisville Liberty','stl':'St. Louis Sound','bb':'Buffalo Brawlers','oa':'Omaha Airmen','hb':'Honolulu Breeze'}
pics={k:set(v) for k,v in L['look'].items()};have=set(L['u']);city=1
def grp(c,f,lab,yr):
    if c in('eas','wes','wld') or c.startswith('dec'):return 2
    if c in('usa','fla','gnz','ucla','syr','conn','vill','ou','tt','msu','wv','tar','hoy','ehs','bhs','rhs','nhs','lhs'):return 4
    if c in('lv','sea','sky','com') :return 2 if c!='com' else 4
    if c in('nsh','pit','kc','vir','van','sd','cin','bal','lou','stl','bb','oa','hb'):return 3
    if re.match(r'u0(0|1|2|3)\d',f) and int(f[1:4]) in NB:return 0 if yr=='current' and 'practice' not in f else 1 if yr!='current' else 5
    return 3
uni=[];seen=set()
for i,f,n,t in U:
    if not f or f in seen or f not in have or (f not in pics['u'] and '_city' not in f):continue
    seen.add(f);m=re.match(r'u(\d*)([a-z0-9]+?)(?:_m)?_(current|\d{4})_(.*)$',f)
    if not m:continue
    num,c,yr,v=m.groups();c2=c
    if f.startswith(('u063','u064','u882','u900','u901','u902','u903','u904')):continue
    if f=='u307chi_m_current_secondary':c=c2='sky'
    team=NB.get(int(num)) if num and int(num) in NB and c not in OT else OT.get(c,c.upper())
    lab=n or v.replace('_',' ').title()
    if lab in('Unlocked',''):lab={'home':'Home','away':'Away'}.get(v,v.replace('_',' ').title())
    if lab in('Home','Away') and yr!='current':lab+=" '"+yr[2:]
    lab=re.sub(r"(\d\d)'?\s*-\s*'","\\1-'",lab).replace("'66- '","'66-'")
    if f.startswith('u453'):team='NBA Players Association'
    if 'flex' in v:lab+=' (2)'
    if c in('fla','gnz') or True:pass
    uni.append([i,f,team,lab,grp(c,f,lab,yr)])
print(len(uni),collections.Counter(u[4] for u in uni));print([u for u in uni if u[4]==3][:70]);print([u[1:] for u in uni if u[2]=='Lakers'])
T=collections.defaultdict(list)
for i in range(N[9]):T[val(9,i,23248,32)].append((i,txt(9,i,4288,25,16),val(9,i,22224,32)))
def yr(u):
    if u>1125:return ''
    m=re.search(r'_(\d{4})_',txt(37,u,32,64));return m.group(1) if m else ''
bad=re.compile(r'Practice|Animation Lab|Rec Center|MOCAP|Reveal|UI Arena|Draft|Builder|Combine|Foot Locker|Ante-Up|King Of|Doubles|3x3|2v2|Tent Event|MyCourt|Rec Conquer|^Arena$|Character')
SUBT={'s456':'Bulls','s460':'Knicks 1992','s452':'Celtics','s453':'1988 All-Star','s451':'USA 1984','s455':'Cavaliers','s458':'Lakers','s461':'Bulls','s465':'Jazz','s800':'USA','s852':'Nashville Stars','s853':'Pittsburgh Force','s854':'Kansas City Knights','s855':'Virginia Storm','s856':'Vancouver Ravens','s857':'San Diego Surf','s858':'Cincinnati Lions','s859':'Baltimore Barons','s860':'Louisville Liberty','s861':'St. Louis Sound','s300':'WNBA','s450':'1982 final','s591':'Lakers, purple','s589':'Rockets','s700':'Orlando','s578':'Lakers','s646':'Trail Blazers','s622':'Lakers 2000'}
ar=[];sf=set()
for i,n,f,c,ty,m in A:
    fl='f'+f[1:]
    if f in sf or f not in L['s'] or fl not in pics['a'] or bad.search(n):continue
    sf.add(f);tm=T.get(i,[]);y=sorted({yr(t[2]) for t in tm if yr(t[2])});nm_=sorted({t[1] for t in tm if t[1]})
    g=0 if i<30 or i==189 else 2 if 'All-Star' in n or 30<=i<=37 else 3 if f in('s709','s710','s711','s708','s723','s614','s616','s618','s906') else 5 if f[1]=='3' and int(f[1:])<313 else 4 if 167<=i<=179 else 6 if ty==11 or f in('s700','s701','s936') else 1
    s=(nm_[0] if nm_ and len(nm_)<3 and g in(0,1,5) else '')+((' '+y[0]) if y and g==1 else '')
    if g==0:s=NB[int(f[1:])]+', '+c
    n={'s708':'MyTEAM Court','s709':'MyTEAM Rooftop Court','s710':'MyTEAM Fish Bowl','s711':'MyTEAM Fish Bowl Night','s723':'Clutch Time Court','s614':'Pro-Am Rooftop','s618':'NY Street Ball','s936':'College National Championship'}.get(f,n)
    if f=='s740':n='College Arena'
    s=SUBT.get(f,s)
    if f=='s800':n='USA Basketball Arena'
    ar.append([i,f,n.strip(),s.strip(', '),g])
print(len(ar));print(ar)
S='2k23season_2k23_season'
B=[['nba_official','Official NBA',0],['nba_official_spalding','Spalding NBA',0],['nba_playoffs','NBA Playoffs',0],['nba_draft2k23','NBA Draft',0],['wnba_official','Official WNBA',0],['default','Plain leather',0],['allstar','All-Star',0],['allstar_moneyball','All-Star Money Ball',0],['allstar_threepoint','Three-Point Contest',0],['all_nbalogos','All NBA logos',0],['2k_day','2K Day',1],['event_2k23_powersurge','Power Surge',1],['promo_lego_drive','LEGO 2K Drive',1]]+[[S+str(k),'Season %d'%k,1] for k in range(1,10)]+[['gemball_gem_darkmatter','Dark Matter',2],['gemball_gem_galaxyopal','Galaxy Opal',2],['gemball_default','Gem ball, plain',2]]+[['myteam_'+a,b,2] for a,b in(('aqua','Aqua'),('lava','Lava'),('tie_dye','Tie-Dye'),('camo_monster','Camo Monster'),('classic_kicks','Classic Kicks'),('kids_party','Kids Party'),('wrong_balls','Wrong Balls'),('wood_leaves','Wood and Leaves'),('turkey_run','Turkey Run'),('xmas1','Holiday Wrap'),('xmas_ornament','Ornament'),('xmas_snowball','Snowball'))]
TM={'000phl76ers':'76ers','004clecavaliers':'Cavaliers','008memgrizzlies':'Grizzlies','012utajazz':'Jazz','014nyknicks':'Knicks','021detpistons':'Pistons','025saspurs':'Spurs'}
B+=[['teamlogo_teamlogo_'+k,v,3] for k,v in TM.items()]+[['ornament_ornament_'+k,v+' snowflakes',3] for k,v in TM.items()]
assert {b[0] for b in B}=={k[23:-4] for k in L['sz']},{k[23:-4] for k in L['sz']}-{b[0] for b in B}
lg=[]
WN={300:'Aces',301:'Dream',302:'Fever',303:'Liberty',304:'Lynx',305:'Mercury',306:'Mystics',307:'Sky',308:'Sparks',309:'Storm',310:'Sun',311:'Wings'}
for f in sorted(pics['l']):
    m=re.match(r'logo(\d{3})(?:([a-z]+)_(\d{4}))?$',f);k=int(m[1])
    if k in NB:lg.append([f,NB[k]+(' '+m[3] if m[3] else ''),1 if m[3] else 0])
    elif k in(7,30):lg.append([f,'East All-Stars' if k==7 else 'West All-Stars',1])
    elif k in WN:lg.append([f,WN[k],2])
    elif 852<=k<=861:lg.append([f,['Nashville Stars','Pittsburgh Force','Kansas City Knights','Virginia Storm','Vancouver Ravens','San Diego Surf','Cincinnati Lions','Baltimore Barons','Louisville Liberty','St. Louis Sound'][k-852],2])
# ---- coaches: [name, gem, system, what is known: 0 = card and system named by a source, 1 = card named, system chosen from the roster ratings, 2 = NBA coach in the game, card chosen here, tag]
SY=['Balanced','Grit & Grind','Pace & Space','Perimeter Centric','Post Centric','Triangle','Seven Seconds','Defense']
G=dict(br='bronze',si='silver',go='gold',em='emerald',sa='sapphire',ru='ruby',am='amethyst',di='diamond',pd='pink',op='opal')
C=[]
def add(tag,k,g,s,names):
    for n in names.split(', '):C.append([n,G[g],SY.index(s) if isinstance(s,str) else s,k,tag])
R='2K23';P='2K22'
add(R,0,'op','Pace & Space','Don Nelson');add(R,0,'pd','Perimeter Centric','Jerry West, Sue Bird');add(R,0,'pd','Balanced','Diana Taurasi');add(R,0,'pd','Defense',"A'ja Wilson");add(R,0,'di','Defense','Dennis Rodman');add(R,0,'di','Pace & Space','Monty Williams, Sabrina Ionescu')
add(R,0,'am','Perimeter Centric','Steve Kerr');add(R,0,'am','Balanced','Jason Kidd');add(R,0,'am','Defense','Brittney Griner');add(R,0,'ru','Balanced','Nick Nurse, Mike Budenholzer')
add(P,0,'op','Defense','Gregg Popovich');add(P,0,'op','Grit & Grind','Jerry Sloan');add(P,0,'op','Triangle','Phil Jackson');add(P,0,'pd','Balanced','Larry Brown');add(P,0,'pd','Seven Seconds',"Mike D'Antoni");add(P,0,'pd','Pace & Space','Rick Adelman');add(P,0,'pd','Grit & Grind','George Karl')
add(P,0,'di','Post Centric','Bill Russell');add(P,0,'di','Balanced','Candace Parker');add(P,0,'di','Defense','K.C. Jones');add(P,0,'di','Pace & Space','Quin Snyder')
add(P,0,'ru','Balanced','Julius Erving, LeBron James, George Gervin, Elgin Baylor, Penny Hardaway, Chris Paul, Tyronn Lue');add(P,0,'ru','Pace & Space','Bob Cousy, Magic Johnson, Zion Williamson, Slick Watts, Gus Williams');add(P,0,'ru','Defense','Ben Wallace, Kawhi Leonard, David Robinson, Mike Malone, Frank Vogel');add(P,0,'ru','Grit & Grind','Bob Love, Rajon Rondo, Nate Thurmond')
add(P,0,'ru','Triangle',"Scottie Pippen, Shaquille O'Neal");add(P,0,'ru','Post Centric','Patrick Ewing, Kareem Abdul-Jabbar, Yao Ming, Tim Duncan');add(P,0,'ru','Seven Seconds','Allen Iverson, Nate Archibald, Wes Unseld')
add(P,0,'sa','Defense','Erik Spoelstra, Chauncey Billups, Tom Thibodeau');add(P,0,'em','Balanced','Ime Udoka, Taylor Jenkins');add(P,0,'em','Defense','Wes Unseld Jr.');add(P,0,'go','Balanced','Billy Donovan, Luke Walton');add(P,0,'br','Balanced','Jamahl Mosley');add(P,0,'si','Defense','J.B. Bickerstaff');add(P,0,'si','Pace & Space','Mark Daigneault')
# WNBA coach cards: the gem is documented, the system is not. Spread evenly over the eight systems, always the same way.
W=[('pd','Candace Parker:0, Breanna Stewart:2'),('di','Tamika Catchings:7, Teresa Weatherspoon:1, Skylar Diggins-Smith:6, Sylvia Fowles:4, Kelsey Plum:3'),('am','Lisa Leslie:4, Elena Delle Donne:2, Sheryl Swoopes:5, Chelsea Gray:0, Sandy Brondello:3, Dawn Staley:1, Ticha Penicheiro:6'),('ru','Sue Bird:3, Jewell Loyd:3, Yolanda Griffith:4, Katie Smith:0, DeLisha Milton-Jones:1, Nneka Ogwumike:2, Jackie Young:7, Jonquel Jones:4, Kelsey Mitchell:6, Emma Meesseman:5, Brionna Jones:7')]
for g,s in W:
    for x in s.split(', '):n,k=x.rsplit(':',1);C.append([n,G[g],int(k),1,R])
C.append(['Phil Jackson','amethyst',5,1,R])
A_,B_=json.load(open('/tmp/coach.json'));known={c[0] for c in C}
for x in A_[:30]:
    if x['n'] in known:continue
    m=max(x['sys']);C.append([x['n'],'ruby' if m>=85 else 'sapphire' if m>=80 else 'emerald' if m>=70 else 'gold',x['sys'].index(m),2,'NBA'])
TM_={x['n']:x['i'] for x in A_[:30]};TM_.update({'Phil Jackson':13,'Don Nelson':28,'Jerry Sloan':10,'Larry Brown':20,"Mike D'Antoni":24,'Rick Adelman':11,'George Karl':17,'K.C. Jones':4,'Quin Snyder':10,'Frank Vogel':13,'Ime Udoka':4,'Luke Walton':11})
W_={'Sue Bird':9,'Diana Taurasi':5,'Candace Parker':7,"A'ja Wilson":0,'Breanna Stewart':3,'Tamika Catchings':2,'Sabrina Ionescu':3,'Teresa Weatherspoon':3,'Skylar Diggins-Smith':5,'Sylvia Fowles':4,'Kelsey Plum':0,'Lisa Leslie':8,'Elena Delle Donne':6,'Brittney Griner':5,'Chelsea Gray':0,'Sandy Brondello':3,'Ticha Penicheiro':8,'Jewell Loyd':9,'Yolanda Griffith':9,'Katie Smith':4,'DeLisha Milton-Jones':8,'Nneka Ogwumike':8,'Jackie Young':0,'Jonquel Jones':3,'Kelsey Mitchell':2,'Emma Meesseman':7,'Brionna Jones':10}
for c in C:c.append('look/l/logo%d.webp'%(300+W_[c[0]]) if c[0] in W_ else 'art/logo%d.png'%TM_[c[0]] if c[0] in TM_ else '')
print(len(C),[c for c in C if c[3]==2]);assert len({(c[0],c[1],c[4]) for c in C})==len(C)
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
open('/home/claude/rev/app/look.js','w').write("'use strict';\n// Made by tools/mklook.py from the game's own tables. Jersey and arena numbers are rows of the roster; pictures are in app/look.\nconst UNI="+J(uni)+",\nARENA="+J(ar)+",\nBALLS="+J(B)+",\nLOGOS="+J(lg)+",\nCSYS="+J(SY)+",\nCOACHES="+J(C)+";\n")
