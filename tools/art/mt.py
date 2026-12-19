import sys;sys.path.insert(0,'/tmp')
from art import *
Z={};J={}
def lod(n):
    z=get(n);T={}
    for i in z.infolist():
        if i.filename.endswith('.TXTR') or i.filename.endswith('.SCNE'):
            try:
                q=scne(z,i.filename)
                if i.filename.endswith('.TXTR'):T.update(q if 'Binary' not in q else {i.filename:q})
                else:
                    for v in q.values():T.update(v.get('Texture',{}) if isinstance(v,dict) else {})
            except Exception:pass
    return z,{v['Binary']:v for v in T.values() if isinstance(v,dict) and 'Binary' in v}
def pic(p,name):
    z,T=p;b=[i.filename for i in z.infolist() if i.filename.startswith(name+'.') and i.filename.endswith('.dds')]
    for f in b:
        try:return fix(dd(z,f),T.get(f,{}))
        except Exception as e:err=e
    raise KeyError(name) if not b else err
