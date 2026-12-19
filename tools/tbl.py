import sys;sys.path.insert(0,'/home/claude/dec')
from lib import *
import numpy as np
wid={7:38880,37:2652,20:2429,68:910,9:33325,53:890}
def val(k,i,o,w):return bits(D,base(k)+i*wid[k]+o,w)
def txt(k,i,o,n,w=8):
    s=''
    for j in range(n):
        c=val(k,i,o+j*w,w)
        if not c:break
        s+=chr(c)
    return s
N={k:cnt[S[k][2]] for k in wid}
