from rd import *
S=secs(D)
def schema(i,d=D,SS=None):
    p,sz,t,n,sl,nb=(SS or S)[i];sc=d[p+60+n:p+60+sz]
    # root entry: ..., total bits, flag, struct type, section type; locate by section type BE
    k=sc.find(struct.pack('>I',t));tot=struct.unpack_from('>Q',sc,k-16)[0] if k>=16 else None
    tot=struct.unpack_from('>I',sc,k-12)[0];st=struct.unpack_from('>I',sc,k-4)[0]
    F=[];o=k-16;ent=0
    while o+76<=len(sc) :
        o+=76
        if o+20>len(sc):break
        off,size,ty,th,nh=struct.unpack_from('>5I',sc,o);rest=struct.unpack_from('>12I',sc,o+20) if o+68<=len(sc) else ()
        if len(rest)>1 and rest[1]!=len(F)+1 or size>200000 or ty>40:break
        F.append((off,size,ty,th,nh,rest))
    return tot,st,F,sc,k
if __name__=='__main__':
    for i in (1,2):
        tot,st,F,sc,k=schema(i);print(i,'bits',tot,hex(st),'k',k,'fields',len(F));
        for f in F[:60]:print(f[0],f[1],f[2],hex(f[3]),hex(f[4]),[hex(x) if x>9 else x for x in f[5]])
