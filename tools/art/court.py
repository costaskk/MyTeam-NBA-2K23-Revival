import os
from sc import *
from cnt import counts
import gzip
from PIL import ImageFile
W,H=1280,720;SX=W/3420.;LO=(-1710.,0)
def tex(z,J,name,big=1024):
    T=J['Texture'][name];d=blob(z,T['Binary'])
    if d[:2]==b'\x1f\x8b':d=__import__('zlib').decompressobj(31).decompress(d)
    im=Image.open(io.BytesIO(d)).convert('RGBA')
    if max(im.size)>big:im=im.resize((big,max(1,big*im.size[1]//im.size[0])) if im.size[0]>=im.size[1] else (max(1,big*im.size[0]//im.size[1]),big),Image.BOX)
    a=np.asarray(im,np.float32)/255;lo=np.array(T.get('Min',[0,0,0,0]),np.float32);hi=np.array(T.get('Max',[1,1,1,1]),np.float32);a=np.concatenate([a[...,:3]**2.2,a[...,3:]],2);return lo+a*(hi-lo)
def samp(t,u,v,wrap):
    h,w=t.shape[:2];
    if not wrap:ok=(u>=0)&(u<=1)&(v>=0)&(v<=1)
    x=u*w-.5;y=v*h-.5;x0=np.floor(x);y0=np.floor(y);fx=(x-x0)[:,None];fy=(y-y0)[:,None];x0=x0.astype(int);y0=y0.astype(int)
    f=(lambda i,n:i%n) if wrap else (lambda i,n:np.clip(i,0,n-1))
    r=(t[f(y0,h),f(x0,w)]*(1-fx)+t[f(y0,h),f(x0+1,w)]*fx)*(1-fy)+(t[f(y0+1,h),f(x0,w)]*(1-fx)+t[f(y0+1,h),f(x0+1,w)]*fx)*fy
    if not wrap:r=r*ok[:,None]
    return r
def enc(c):c=np.clip(c,0,1);return np.where(c<=.0031308,c*12.92,1.055*c**(1/2.4)-.055)
def tint(z,J,m):
    T=J['Effect'][m['Effect']]['Technique'];k='Simple' if 'Simple' in T else None
    if not k:return np.array([.5,.5,.5]),0
    s=list(T[k]['Pass'].values())[0].get('PS',{}).get('Binary');L=[x for x in lits(z.read(s)) if isinstance(x,list)]
    if not L:return np.array([1.,1,1]),0
    return np.abs(np.array(L[0][:3])),len(L)
def render(n,uvb=0,uvl=2,dbg=0):
    z=get(n);J=list(scne(z,'floor.SCNE').values())[0];out=np.zeros((H,W,3),np.float32)+.02
    for mn,m in J['Model'].items():
        b=z.read(m['Binary']) or blob(z,m['Binary']);i2=12+struct.unpack_from('<I',b,12)[0]
        ix=np.frombuffer(b,'<u2',(i2-32)//2,32);o2=i2+struct.unpack_from('<I',b,i2)[0]
        F=m['VertexFormat'];V=(o2-i2-20)//12;P=np.frombuffer(b,'<f4',V*3,i2+20).reshape(V,3)
        ts=len([1 for k in F if k.startswith('TEXCOORD')]);uv=[];o=o2
        for t in range(ts):
            s=struct.unpack_from('<I',b,o)[0];s=s if t<ts-1 else len(b)-o;V=min(V,(s-20)//4);f=F['TEXCOORD%d'%t];uv.append(np.frombuffer(b,'<i2',V*2,o+20).reshape(-1,2)/32767.*np.array(f.get('Scale',[1,1])[:2])+np.array(f.get('Offset',[0,0])[:2]));o+=s
        off=0
        for (k,p),c in zip(m['Prim'].items(),counts(ix.astype(int),list(m['Prim'].items()))):
            I=ix[off:off+c];off+=c
            M=J['Material'].get(p.get('Material',k))or{}
            if not M:
                if dbg:print('no mat',k,p)
                continue
            R={a:r.get('Pixelmap') for a,r in M['Resource'].items()};t0,nl=tint(z,J,M)
            B=R.get('BaseTexture');L=R.get('LogoTexture');N=R.get('LineTexture')
            if not(L) and not B and not N and nl==0:continue
            tb=tex(z,J,B,256) if B and B in J['Texture'] else None;tl=tex(z,J,L or N,1024) if (L or N) and (L or N) in J['Texture'] else None
            if B and not L:t0=t0/.75
            if not L and not N and not B:t0=t0/.75
            I=I[:len(I)//3*3].reshape(-1,3);I=I[(I<V).all(1)]
            for T in I:
                q=P[T];x=(q[:,2]-LO[0])*SX;y=H/2+q[:,0]*SX
                x0,x1=int(max(0,np.floor(x.min()))),int(min(W-1,np.ceil(x.max())));y0,y1=int(max(0,np.floor(y.min()))),int(min(H-1,np.ceil(y.max())))
                if x1<x0 or y1<y0:continue
                d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
                if abs(d)<1e-6:continue
                yy,xx=np.mgrid[y0:y1+1,x0:x1+1];a=((y[1]-y[2])*(xx-x[2])+(x[2]-x[1])*(yy-y[2]))/d;g=((y[2]-y[0])*(xx-x[2])+(x[0]-x[2])*(yy-y[2]))/d;c_=1-a-g
                s=(a>=-1e-4)&(g>=-1e-4)&(c_>=-1e-4)
                if not s.any():continue
                w=np.stack([a[s],g[s],c_[s]],1);py,px=yy[s],xx[s];sol=np.repeat(t0[None],len(py),0)
                if tb is not None:u=w@uv[min(uvb,ts-1)][T];sol=samp(tb,u[:,0],u[:,1],1)[:,:3]*t0
                al=1.
                if tl is not None:
                    u=w@uv[min(uvl,ts-1)][T];e=samp(tl,u[:,0],u[:,1],bool(N))
                    if N:al=e[:,3:];
                    else:sol=sol*(1-e[:,3:])+e[:,:3]*e[:,3:]
                out[py,px]=out[py,px]*(1-al)+sol*al
    return Image.fromarray((enc(out)*255).astype(np.uint8))
if __name__=='__main__':
    import time
    S=Image.new('RGB',(1290,740*((len(sys.argv))//2)))
    for i,n in enumerate(sys.argv[1:]):
        t=time.time()
        try:S.paste(render(n,dbg=1).resize((640,360),Image.LANCZOS),((i%2)*650,(i//2)*370))
        except Exception as e:print(n,repr(e))
        print(n,round(time.time()-t,1))
    S.crop((0,0,1290,370*((len(sys.argv))//2))).save(os.environ['HOME']+'/mnt/Games/MyTEAM Revival 2K23/app/look/'+os.environ.get('SH','_s3')+'.jpg',quality=85)
