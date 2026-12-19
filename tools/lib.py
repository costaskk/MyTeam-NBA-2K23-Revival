from sch import *
import re
NM={}
try:
    for q in open('names.txt').read().strip().split('|'):
        a,b=q.split('=',1);NM[int(a,16)]=b
except FileNotFoundError:pass
nm=lambda h:NM.get(h,'?%08x'%h)
cnt={}
for q in range(102,102+75*8,8):
    h,c=struct.unpack_from('>II',D,q);cnt[h]=c
SC={i:schema(i) for i in range(1,76)}
ST={}
for i,(tot,st,F,sc,k) in SC.items():
    if F:ST.setdefault(st,[]).append(i)
def bits(d,o,n):
    a=o>>3;b=(o+n+7)>>3;return int.from_bytes(d[a:b],'big')>>(b*8-o-n)&((1<<n)-1)
base=lambda i:(S[i][0]+60)*8
def RL(i):return SC[i][0]//cnt[S[i][2]]
def dim(f):
    r=f[5]
    if len(r)>=12 and r[2] and r[10]<5000:return r[10]
    return 1
def rec(i,k,d=D):
    b=base(i)+k*RL(i);o=[]
    for f in SC[i][2]:
        n=dim(f);w=f[1]//n;o.append((f[0],w,n,f[2],nm(f[3]),nm(f[4]),[bits(d,b+f[0]+j*w,w) for j in range(n)]))
    return o
def st8(v):return ''.join(chr(c) for c in v if 0<c<0x3000)
def pname(k,d=D):
    b=base(2)+k*9443;g=lambda o:st8([bits(d,b+o+16*j,16) for j in range(20)]);return (g(320)+' '+g(0)).strip()
