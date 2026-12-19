import struct,os,sys
G=os.path.expanduser('~/mnt/common--NBA 2K23/')
h=open(G+'0A','rb').read(0x40+94*0x30+64)
n=struct.unpack_from('<I',h,0x10)[0];A={};acc=0
for i in range(n):
    b=0x30+i*0x30;sz=struct.unpack_from('<Q',h,b)[0];nm=h[b+16:b+18].decode();A[nm]=(acc,sz);acc+=sz
def get(line):
    a,n_,o,s=line.split()[:4];st,_=A[a];f=open(G+a,'rb');f.seek((int(o)-st)*8);return f.read(int(s)*8)
if __name__=='__main__':
    idx={l.split()[1]:l for l in open('mm.txt',errors='replace')}
    os.makedirs('out',exist_ok=True)
    for k in sys.argv[1:]:
        d=get(idx[k]);open('out/'+k.replace('/','_'),'wb').write(d);print(k,len(d),d[:32].hex(),d[:4])
