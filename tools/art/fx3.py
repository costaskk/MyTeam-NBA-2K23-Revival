import sys;sys.path.insert(0,'/tmp')
from PIL import Image
import os,numpy as np
F='/tmp/f2/';O=os.path.expanduser('~/mnt/Games/MyTEAM Revival 2K23/app/look/fx/')
def crop(n,box,out,m=700,q=88):
    im=Image.open(F+n+'.webp').convert('RGBA');w,h=im.size;im=im.crop((int(box[0]*w),int(box[1]*h),int(box[2]*w),int(box[3]*h)));im.thumbnail((m,m),Image.LANCZOS)
    if im.getchannel('A').getextrema()[0]>250:im=im.convert('RGB')
    im.save(O+out+'.webp',quality=q);print(out,im.size)
crop('asc_back',(.148,.005,.852,.995),'asc_back');crop('asc_up',(.148,.005,.852,.995),'asc_up');crop('asc_grand',(.148,.005,.852,.995),'asc_grand')
for a in('asc_img','vault','coins_s','coins_m','prize','trophy','swirl','limbg','ring'):crop(a,(0,0,1,1),a,512)
a=np.asarray(Image.open(F+'vault.webp').convert('L')).astype(int);print(a.shape,[int(x) for x in a[256,::32]],[int(x) for x in a[::32,360]])
