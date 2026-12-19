# Lists every field of a roster section, with real names where known.
# Usage: python roster_schema.py ..\backup\roster_original.iff [section number, default 2 = players]
import zlib,struct,sys,os
def load(f):
    b=open(f,'rb').read();return zlib.decompress(b[41:41+struct.unpack_from('<I',b,18)[0]],-15)
def sections(d):
    p=40;r=[]
    while p+60<=len(d) and d[p:p+4]==b'BNDL':
        size,typ=struct.unpack_from('<II',d,p+4);r.append((p,size,typ,struct.unpack_from('<I',d,p+32)[0]));p+=60+size
    return r
def fields(d,i):
    p,size,typ,n=sections(d)[i];s=d[p+60+n:p+60+size];o=s.find(struct.pack('>I',typ))-16;r=[]
    while o+96<=len(s):
        o+=76;off,bits,kind,ty,name=struct.unpack_from('>5I',s,o);x=struct.unpack_from('>12I',s,o+20) if o+68<=len(s) else ()
        if len(x)>1 and x[1]!=len(r)+1 or kind>40:break
        r.append((off,bits,x[10] if len(x)>10 and x[2] and x[10]<5000 else 1,ty,name))
    return r
if __name__=='__main__':
    here=os.path.dirname(os.path.abspath(__file__));N={int(q[:8],16):q[9:] for q in open(os.path.join(here,'field_names.txt')).read().strip().split('|')}
    d=load(sys.argv[1]);i=int(sys.argv[2]) if len(sys.argv)>2 else 2
    if i==0:[print(k,'%08x'%t,N.get(t,''),'data bytes',n) for k,(p,s,t,n) in enumerate(sections(d))]
    else:[print(o,b,'x%d'%c,N.get(t,'?%08x'%t),N.get(n,'?%08x'%n)) for o,b,c,t,n in fields(d,i)]
