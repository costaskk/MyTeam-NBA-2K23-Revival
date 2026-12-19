import sys;sys.path.insert(0,'/tmp')
from fu import *
import re
A2={}
for l in open(g+'manifest',errors='replace'):
    p=l.split()
    if len(p)>=4:A2[p[1]]=(p[0],int(p[2]),int(p[3]))
M.update(A2)
from PIL import Image
if __name__=='__main__':
    for n in ('s015.iff','s709.iff','s710.iff','s557.iff','s740.iff','s800.iff','screate/arena_1.iff'):
        try:z=get(n)
        except Exception as e:print(n,e);continue
        L=[(i.filename,i.file_size) for i in z.infolist() if i.filename.endswith('.dds') and re.search('floor|court|wood|logo|decal',i.filename,re.I)]
        print(n,len(z.infolist()),L[:24])
    print([k for k in A2 if k.startswith('screate/')][:40])
