# Players missing from roster.iff. FACES: official scan number and skin tone (both from the game's own png####.iff), surname sound.
# DONOR: complete records of players that only exist in sandbox_myteam_roster.iff.
import json,sys,base64,re,unicodedata,zlib,struct
sys.path.insert(0,'/home/claude/dec')
key=lambda s:' '.join(re.sub('[- ]+',' ',re.sub('[^a-z0-9 -]','',''.join(c for c in unicodedata.normalize('NFD',s) if not unicodedata.combining(c)).lower())).split())
SC={'Victor Wembanyama':(8033,6),'Cason Wallace':(8036,5),'Jarace Walker':(8095,3),'Gradey Dick':(8094,8),'Amen Thompson':(8096,4),'Ausar Thompson':(8097,4),'Anthony Black':(8085,7),'Brandon Miller':(8035,3),'Cam Whitmore':(8086,4),'Marc Gasol':(1548,7),'Jimmer Fredette':(2135,9),'Sim Bhullar':(4232,8),'Deebo Samuel':(6687,3),'Jalen Ramsey':(6688,3),'Dak Prescott':(6689,7),'Jack Harlow':(6711,9),'Lil Durk':(6717,1),'Lil Wayne':(6728,1),'Lil Yachty':(6319,2),'Harold Miner':(8531,4),'Luol Deng':(1156,2),'Ron Artest':(573,4),'Metta World Peace':(573,4),'Vladimir Radmanovic':(813,8),'Steve Blake':(1048,8),'Carlos Arroyo':(1091,8),'Meyers Leonard':(2454,9),'Ruben Patterson':(8840,1),'Anthony Morrow':(1574,3),'Jamario Moon':(1469,4),'Calvin Natt':(8710,1),'Slick Watts':(8719,4),'Fernando Martin':(8724,8),"Mike D'Antoni":(5008,9),'Tim Legler':(8651,9),'Billy Knight':(8657,4),'Kermit Washington':(8683,3),'Terry Dischinger':(8684,8),'Yuta Tabuse':(8699,7),'Petur Gudmundsson':(8706,8),'Gus Gerard':(8715,8),'Jermaine Cole':(6698,5),'Eric Money':(8758,5),'Mike Bantom':(8753,5),'Seung-Jin Ha':(8726,8),'E.J. Liddell':(8230,3),'Pat Burke':(8705,8),'Tyrese Martin':(8240,7)}
# Community scans (app/faces), packed by mkface.js into slots nobody in the game uses; number and skin tone, surname sound is added by tables()
XS={'Orlando Robinson':(7869,6),'Keyonte George':(7520,5)};XF={}
WING={'victor wembanyama':96}
def tables():
    import lib,rd
    L={}
    for k in range(lib.cnt[lib.S[33][2]]):
        r=lib.rec(33,k);L[key(lib.st8(r[0][6]))]=r[1][6][0]
    F={key(n):[f,s,(lambda v:0 if v in(None,65535) else v)(L.get(key(n.split(' ',1)[1])))]+([WING[key(n)]] if key(n) in WING else []) for n,(f,s) in SC.items()}
    for n,(f,t) in XS.items():v=L.get(key(n.split(' ',1)[1]));XF[key(n)]=[f,t,0 if v in(None,65535) else v]
    d=rd.inf('/home/claude/dec/sand.iff');Z=rd.secs(d);b=(Z[2][0]+60)*8;bh=(Z[38][0]+60)*8;ba=(Z[55][0]+60)*8
    g=lambda o,n:int.from_bytes(d[o>>3:(o+n+7)>>3],'big')>>((-(o+n))%8)&((1<<n)-1)
    st=lambda o:''.join(chr(g(o+16*j,16)) for j in range(20) if g(o+16*j,16))
    e=lambda o,n:base64.b64encode((g(o,n)<<((-n)%8)).to_bytes((n+7)//8,'big')).decode()
    want={key(x) for x in "John Drew|Paul Silas|Rickey Green|Cazzie Russell|Allen Leavell|Wally Walker|Lionel Hollins|Mark Olberding|Mitch Kupchak|Joe Barry Carroll|M.L. Carr|Cedric Maxwell|Jose Calderon".split('|')};O={}
    for i in range(Z[2][3]*8//9443):
        o=b+i*9443;k=key(st(o+320)+' '+st(o))
        if k in want and k not in O:O[k]=[e(o,9443),e(bh+g(o+928,32)*361,361),e(ba+g(o+960,32)*483,483)]
    assert len(O)==13,len(O);return F,O
