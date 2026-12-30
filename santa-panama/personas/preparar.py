"""Convierte la malla base humana CC0 de MakeHuman en dos cuerpos con 27 huesos. Uso: preparar.py <makehuman/data>"""
import json,re,sys,struct,base64
D=sys.argv[1]; import numpy as np
o=open(D+'/3dobjs/base.obj').read().splitlines(); V=np.array([list(map(float,l.split()[1:4])) for l in o if l.startswith('v ')]); G={}; g=None
for l in o:
    if l.startswith('g '): g=l[2:].strip()
    elif l.startswith('f '): G.setdefault(g,[]).append([int(a.split('/')[0])-1 for a in l.split()[1:]])
sk=json.load(open(D+'/rigs/default.mhskel')); W=json.load(open(D+'/rigs/default_weights.mhw'))['weights']
def tgt(n,k):
    a=np.zeros_like(V)
    for l in open(f'{D}/targets/macrodetails/{n}.target'):
        if l[0]!='#' and l.strip(): p=l.split(); a[int(p[0])]=[float(x) for x in p[1:4]]
    return a*k
def grp(b):
    m=re.match(r'(.*)\.([LR])$',b); n,s=(m[1],m[2]) if m else (b,'')
    if s and re.match(r'finger1|metacarpal1',n): return 'thumb'+s
    if s and re.match(r'finger\d-1',n): return 'fa'+s
    if s and re.match(r'finger\d-[23]',n): return 'fb'+s
    if s and re.match(r'metacarpal|wrist',n): return 'hand'+s
    if n.startswith('lowerarm'): return 'larm'+s
    if n.startswith('upperarm'): return 'uarm'+s
    if n.startswith(('clavicle','shoulder')): return 'clav'+s
    if n.startswith('upperleg'): return 'uleg'+s
    if n.startswith('lowerleg'): return 'lleg'+s
    if n=='foot': return 'foot'+s
    if n.startswith('toe'): return 'toe'+s
    if n.startswith('neck'): return 'neck'
    if n in('root','spine05','spine04') or n.startswith('pelvis'): return 'hips'
    if n=='spine03': return 'spine'
    if n in('spine02','spine01') or n.startswith('breast'): return 'chest'
    return 'head'
B=['hips','spine','chest','neck','head']+[b+s for s in 'LR' for b in('clav','uarm','larm','hand','thumb','fa','fb','uleg','lleg','foot','toe')]
J={'hips':'root','spine':'spine03','chest':'spine02','neck':'neck01','head':'head','clav':'clavicle','uarm':'upperarm01','larm':'lowerarm01','hand':'wrist','thumb':'finger1-1','fa':'finger3-1','fb':'finger3-2','uleg':'upperleg01','lleg':'lowerleg01','foot':'foot','toe':'toe1-1'}
M=np.zeros((len(V),len(B)))
for b,L in W.items():
    k=B.index(grp(b))
    for i,w in L: M[i,k]+=w
f32=lambda a:base64.b64encode(np.asarray(a,'<f4').tobytes()).decode(); u8=lambda a:base64.b64encode(np.asarray(a,'u1').tobytes()).decode(); u16=lambda a:base64.b64encode(np.asarray(a,'<u2').tobytes()).decode()
def quads(F):
    ids=sorted({i for q in F for i in q}); m={a:i for i,a in enumerate(ids)}; return ids,[[m[i] for i in (q if len(q)==4 else q+[q[2]])] for q in F]
out={'huesos':B}
for name,T in {'delgado':[('universal-male-young-averagemuscle-minweight',.75)],'robusto':[('universal-male-young-maxmuscle-maxweight',.75),('universal-male-young-averagemuscle-averageweight',.25)]}.items():
    X=V.copy()
    for e in('african','asian','caucasian'): X+=tgt(e+'-male-young',1/3)
    for n,k in T: X+=tgt(n,k)
    y0=X[[i for q in G['body'] for i in q]][:,1].min(); X[:,1]-=y0; X*=.1
    jo=lambda n:X[sk['joints'][n]].mean(0)
    js=[jo(sk['bones'][J[b[:-1]]+'.'+b[-1] if b[-1] in 'LR' and b not in B[:5] else J[b]]['head']).round(4).tolist() for b in B]
    c={'joints':js,'tipL':jo(sk['bones']['finger3-3.L']['tail']).round(4).tolist(),'crown':float(X[:13380,1].max())}
    for part,F in {'cuerpo':G['body'],'malla':G['helper-tights'],'falda':G['helper-skirt']}.items():
        ids,Q=quads(F); w=M[ids]; k=np.argsort(-w,1)[:,:4]; ww=np.take_along_axis(w,k,1); s=ww.sum(1,keepdims=True); assert (s>0).all(),(part,int((s==0).sum()))
        c[part]={'p':f32(X[ids]),'q':u16(Q),'si':u8(k),'sw':f32(ww/s)}
    out[name]=c; print(name,round(c['crown'],3)); [print(' ',b,j) for b,j in zip(B,js) if not b.endswith('R')]; r=X[G['helper-skirt'][0][0]]; S=X[sorted({i for q in G['helper-skirt'] for i in q})]; print('  falda',S.min(0).round(2),S.max(0).round(2))
json.dump(out,open(sys.argv[2],'w'),separators=(',',':'))
