import zlib,struct,sys
def inf(f):
    b=open(f,'rb').read();return zlib.decompress(b[41:41+struct.unpack_from('<I',b,18)[0]],-15)
D=inf('/home/claude/rev/backup/roster_original.iff')
def secs(d):
    p=40;r=[]
    while p+60<=len(d) and d[p:p+4]==b'BNDL':
        sz,t,dl,sl,nb,x6=struct.unpack_from('<6I',d,p+4);n=struct.unpack_from('<I',d,p+32)[0];r.append((p,sz,t,n,sl,nb));p+=60+sz
    return r
