import numpy as np
S=9443; NB=1869*8   # last-name bit offset of player 0
def load(x,n=None):
    d=np.frombuffer(open(x,'rb').read(),np.uint8);B=np.unpackbits(d)
    out=[];i=0
    base=NB
    cnt=n or 9999
    rows=[]
    for i in range(cnt):
        o=base+i*S
        if o+S>len(B):break
        rows.append(B[o:o+S])
    return np.array(rows)
def U(B,o,n):return (B[:,o:o+n].astype(np.int64)*(1<<np.arange(n-1,-1,-1))).sum(1)
def st(B,o,n=20):
    by=np.packbits(B[:,o:o+n*16],axis=1);r=[]
    for b in by:
        s=''
        for j in range(n):
            c=int(b[2*j])|int(b[2*j+1])<<8
            if c==0:break
            s+=chr(c)
        r.append(s)
    return r
