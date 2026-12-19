import os,sys,time
from court import *
import court
from multiprocessing import Pool
OUT=os.environ['HOME']+'/mnt/Games/MyTEAM Revival 2K23/app/look/'
def dd(z,bin):
    d=blob(z,bin)
    if d[:2]==b'\x1f\x8b':d=__import__('zlib').decompressobj(31).decompress(d)
    return Image.open(io.BytesIO(d)).convert('RGBA')
def fix(im,T):
    a=np.asarray(im,np.float32)/255;lo=np.array(T.get('Min',[0,0,0,0]),np.float32);hi=np.array(T.get('Max',[1,1,1,1]),np.float32)
    c=enc(lo[:3]+a[...,:3]**2.2*(hi-lo)[:3]);al=lo[3]+a[...,3:]*(hi-lo)[3];return Image.fromarray((np.concatenate([c,np.clip(al,0,1)],2)*255).astype(np.uint8),'RGBA')
def tx(n):  # single picture files: .TXTR + .dds
    z=get(n);t=[i for i in z.namelist() if i.endswith('.TXTR')][0];J=js(z.read(t).decode('latin1'));T=J if 'Binary' in J else list(J.values())[0]
    return dd(z,T['Binary']),T
def ball(n):
    z=get(n);J=list(scne(z,'ball.SCNE').values())[0];k=[k for k in J['Texture'] if 'color' in k][0];T=J['Texture'][k];im=fix(dd(z,T['Binary']),T);t=np.asarray(im,np.float32)/255
    m=list(J['Model'].values())[0];b=z.read(m['Binary'])or blob(z,m['Binary']);i2=12+struct.unpack_from('<I',b,12)[0];ix=np.frombuffer(b,'<u2',(i2-32)//2,32);F=m['VertexFormat'];o=i2;D={}
    G={'R32G32B32_FLOAT':('<f4',3,1),'R16G16_SNORM':('<i2',2,32767.),'R16G16B16A16_SNORM':('<i2',4,32767.),'R16G16_FLOAT':('<f2',2,1),'R32G32_FLOAT':('<f4',2,1),'R10G10B10A2_UINT':('<u4',1,1),'R8G8B8A8_SNORM':('<i1',4,127.)}
    return z,J,m,b,i2,F,t
def ball_img(n,S=360,rot=(.35,.6)):
    z,J,m,b,i2,F,t=ball(n);o=i2;st={}
    ch=[]
    while o<len(b)-20:
        s=struct.unpack_from('<I',b,o)[0]
        if s<20 or o+s>len(b):s=len(b)-o
        ch.append((o,s));o+=s
    c=sum(p.get('Count',6) for p in m['Prim'].values());ix=np.frombuffer(b,'<u2',c,32).reshape(-1,3);V=int(ix.max())+1
    f=F['TEXCOORD0'];q=min(ch,key=lambda h:abs(h[1]-20-4*V));po=min(ch[1:] if ch[0][1]<8*V else ch,key=lambda h:abs(h[1]-20-8*V));pf=F['POSITION0']
    P=np.frombuffer(b,'<i2',V*4,po[0]+20).reshape(V,4)[:,:3]/32767.*np.array(pf['Scale'][:3])+np.array(pf['Offset'][:3])
    uv=np.frombuffer(b,'<i2',V*2,q[0]+20).reshape(V,2)/32767.*np.array(f.get('Scale',[1,1])[:2])+np.array(f.get('Offset',[0,0])[:2])
    P=P-(P.max(0)+P.min(0))/2;R=np.linalg.norm(P,axis=1).max();P=P/R
    cx,sx=np.cos(rot[0]),np.sin(rot[0]);cy,sy=np.cos(rot[1]),np.sin(rot[1]);P=P@np.array([[cy,0,sy],[0,1,0],[-sy,0,cy]]).T@np.array([[1,0,0],[0,cx,-sx],[0,sx,cx]]).T
    out=np.zeros((S,S,4),np.float32);Z=np.full((S,S),-9.);r=S/2-4;X=S/2+P[:,0]*r;Y=S/2-P[:,1]*r
    for T in ix:
        x,y,zz=X[T],Y[T],P[T,2]
        if zz.max()<0:continue
        d=(y[1]-y[2])*(x[0]-x[2])+(x[2]-x[1])*(y[0]-y[2])
        if abs(d)<1e-6:continue
        x0,x1,y0,y1=int(max(0,x.min())),int(min(S-1,x.max()+1)),int(max(0,y.min())),int(min(S-1,y.max()+1));yy,xx=np.mgrid[y0:y1+1,x0:x1+1]
        a=((y[1]-y[2])*(xx-x[2])+(x[2]-x[1])*(yy-y[2]))/d;g=((y[2]-y[0])*(xx-x[2])+(x[0]-x[2])*(yy-y[2]))/d;e=1-a-g;s=(a>=-1e-3)&(g>=-1e-3)&(e>=-1e-3)
        if not s.any():continue
        w=np.stack([a[s],g[s],e[s]],1);py,px=yy[s],xx[s];dz=w@zz;k=dz>Z[py,px]
        if not k.any():continue
        w,py,px,dz=w[k],py[k],px[k],dz[k];Z[py,px]=dz;u=w@uv[T];c=samp(t,u[:,0],u[:,1],1)
        nn=w@P[T];nn/=np.linalg.norm(nn,axis=1,keepdims=True);L=np.array([-.45,.65,.62]);L/=np.linalg.norm(L);df=np.clip(nn@L,0,1);sp=np.clip(nn@np.array([-.25,.36,.9]),0,1)**40
        c=c[:,:3]**2.2*(.28+1.15*df[:,None])+.14*sp[:,None];out[py,px,:3]=np.clip(c,0,1)**(1/2.2);out[py,px,3]=1
    return Image.fromarray((out*255).astype(np.uint8),'RGBA')
def job(a):
    k,n=a;f=n.rsplit('/',1)[-1][:-4]
    p=OUT+k+'/'+f.replace('ball_gameplay_official_','')+'.webp'
    if os.path.exists(p) and not os.environ.get('FORCE'):return
    try:
        if k=='u':
            im=fix(*tx(n));bb=im.getchannel('A').point(lambda v:255*(v>20)).getbbox();im=im.crop(bb);im.thumbnail((260,300),Image.LANCZOS);im.save(p,quality=82)
        elif k=='a':render(n).transpose(Image.FLIP_TOP_BOTTOM).resize((640,360),Image.LANCZOS).save(p,quality=84)
        elif k=='b':ball_img(n).resize((180,180),Image.LANCZOS).save(p,quality=86)
        elif k=='l':
            im=fix(*tx(n));bb=im.getchannel('A').point(lambda v:255*(v>10)).getbbox();im=im.crop(bb);im.thumbnail((200,200),Image.LANCZOS);im.save(p,quality=88)
    except Exception as e:return f'{k} {n} {e!r}'[:160]
def lists():
    r=[('b',n) for n in A2 if n.startswith('ball_gameplay_official_')]
    r+=[('l',n) for n in A2 if re.match(r'logo\d{3}([a-z]+_\d{4})?\.iff$',n)]
    r+=[('u',n) for n in A2 if n.startswith('frontend_uniforms/')]
    r+=[('a',n) for n in A2 if re.match(r'f\d{3}(_alt\d?)?\.iff$',n)]
    return r
if __name__=='__main__':
    t0=time.time();ks=sys.argv[1]
    for k in'abul':os.makedirs(OUT+k,exist_ok=True)
    L=[a for a in lists() if a[0] in ks]
    L=L if os.environ.get('FORCE') else [a for a in L if not os.path.exists(OUT+a[0]+'/'+a[1].rsplit('/',1)[-1][:-4].replace('ball_gameplay_official_','')+'.webp')]
    print('todo',len(L));lim=int(sys.argv[2]) if len(sys.argv)>2 else 10**6;E=[]
    with Pool(4) as p:
        for r in p.imap_unordered(job,L[:lim],4):
            if r:E.append(r)
            if time.time()-t0>160:p.terminate();break
    print(round(time.time()-t0),len(E),E[:12])
