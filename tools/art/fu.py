import os
import os,struct,io,zipfile,re,sys
g=os.environ['HOME']+'/mnt/common--NBA 2K23/'
h=open(g+'0A','rb').read(0x30+0x30*200);n=struct.unpack_from('<I',h,0x10)[0];A={};st=0
for i in range(n):
    e=h[0x30+i*0x30:0x60+i*0x30];s=struct.unpack_from('<Q',e)[0];A[e[16:].split(b'\0')[0].decode()]=st;st+=s
M={}
for l in open(g+'manifest',errors='replace'):
    p=l.split()
    if len(p)>=4 and (p[1].startswith(('frontend_uniforms/','ball_gameplay_','u')) and not p[1].startswith(('uniformcreator','unlock'))):M[p[1]]=(p[0],int(p[2]),int(p[3]))
def raw(nm):
    a,o,s=M[nm];f=open(g+a,'rb');f.seek((o-A[a])*8);return f.read(s*8)
def get(nm):return zipfile.ZipFile(io.BytesIO(raw(nm)))
