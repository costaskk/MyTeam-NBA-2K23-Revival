import numpy as np
def counts(ix,prims):
    off=0;r=[];N=len(prims);prev=6
    for i,(k,p) in enumerate(prims):
        c=p.get('Count')
        if c is None:
            nx=prims[i+1][1].get('Count') if i+1<N else None
            def ok(t,tol):
                if off+t>=len(ix):return False
                b=ix[off+t:off+t+(nx or 30)];return len(b)>0 and b.min()>ix[off:off+t].max()-tol and abs(int(b[0])-int(ix[off:off+t].max()))<30
            if i+1==N:c=prev if off+prev<=len(ix) else 6
            else:
                c=prev if ok(prev,4) else None
                for tol in(0,4):
                    if c:break
                    for t in range(3,6000,3):
                        if ok(t,tol):c=t;break
                c=c or 6
        r.append(c);off+=c;prev=c
    return r
