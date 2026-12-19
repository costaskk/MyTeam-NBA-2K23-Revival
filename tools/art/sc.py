import sys,json;sys.path.insert(0,'/tmp')
from fs import *
import numpy as np
def js(t):
    t=t.strip();t=t if t.startswith('{') else '{'+t.rstrip(',')+'}'
    t=re.sub(r"(?<![\w\"])-?(nan|inf)(\([a-z]*\))?(?![\w\"])","0",t)
    t=re.sub(r":(\s*[,}\]])",r":{}\1",t)
    return json.loads(re.sub(r",(\s*[}\]])",r"\1",t))
def scne(z,f):return js(z.read(f).decode('latin1'))
SH={k[7:]:k for k in A2 if k.startswith('shared/')}
def blob(z,b):
    try:d=z.read(b)
    except KeyError:d=b''
    if d:return d
    k=SH.get(b) or SH.get(b+'.iff')
    return raw(k) if k else b''
def lits(b):
    r=[]
    for o in range(0,len(b)-20,4):
        if struct.unpack_from('<I',b,o)[0]==0x4002:r.append([round(float(x),4) for x in struct.unpack_from('<4f',b,o+4)])
        elif struct.unpack_from('<I',b,o)[0]==0x4001:r.append(round(float(struct.unpack_from('<f',b,o+4)[0]),4))
    return r
