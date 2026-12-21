"""Refresh the dropdown inventory using the local project rosters. No game files are written."""
from pathlib import Path
import json, zipfile, collections
root=Path(__file__).resolve().parents[1]
def read(path):
    with zipfile.ZipFile(root/path) as f: return f.read(f.namelist()[0])
meta=json.loads((root/'app/cards.js').read_text(encoding='utf-8').split('\n')[0].split('=',1)[1][:-1])
fields={**meta['F'],'Upper Release':[2507,10],'Lower Base':[2529,10],'Triple Threat Style':[5380,4]}
codes={k:set() for k in [*fields,'D']}
players=json.loads((root/'tools/players.json').read_text(encoding='utf-8'))
# Match a fallback style only to an identical signature, never by name.
lookup=collections.defaultdict(set)
legends={}
for kind,file in [('M','tools/old/sandbox_myteam_roster.iff'),('R','tools/old/roster_original.iff')]:
    data=read(file)
    for row in players[kind]:
        i=row[0]
        if i<0: continue
        pos=1869*8+i*9443
        def value(off,n):
            x=pos+off
            return (int.from_bytes(data[x//8:x//8+3],'big')>>(24-n-x%8))&((1<<n)-1)
        vals=tuple(value(off,n) for off,n in fields.values())
        for key,v in zip(fields,vals): codes[key].add(v)
        dk=[value(off,8) for off in meta['DK']]
        codes['D'].update(dk)
        if kind=='M' and row[3]!=255 and ' ' in row[1]:
            # The R IDs of historical opponents index the original MyTEAM table.
            legends['R'+str(i)]=[row[9],row[5],row[7],value(8315,8)//3+25,value(8299,8)//3+25,
                                 ''.join(chr(40+min(100,value(8339+m*8,8))) for m in range(99)),
                                 ''.join(str(value(off,2)) for off in meta['HZ']),vals,dk]
        td=''.join(chr(40+min(100,value(8339+m*8,8))) for m in range(99))
        old=list(vals[:-1])
        old[1]&=511
        old[2]&=511
        lookup[(td,tuple(old))].add((vals[1],vals[2],vals[-1]))
src=json.loads(next(l for l in (root/'app/cards.js').read_text(encoding='utf-8').split('\n') if l.startswith('window.SRC=')).split('=',1)[1][:-1])
def style(r):
    v=lookup[(r[0],tuple(r[2]))]
    return next(iter(v)) if len(v)==1 else (r[2][1],r[2][2],None)
styles=list(map(style,src))
out={'legends':legends,'codes':{k:sorted(v) for k,v in codes.items()},'triple':[s[2] for s in styles],
     'shots':{i:s[:2] for i,s in enumerate(styles) if max(s[:2])>=512}}
(root/'app/animation-codes.json').write_text(json.dumps(out,separators=(',',':')),encoding='utf-8')
print('Animation options',sum(map(len,codes.values())), 'triple matches',len(src)-out['triple'].count(None),codes['Triple Threat Style'])
