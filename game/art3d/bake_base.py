"""Turns base.vrm (pixiv, VRM Public License 1.0) into the compact mesh the game forges every character from."""
import json,struct,numpy as np,base64,os
D=os.path.dirname(os.path.abspath(__file__))
b=open(D+'/src/base.vrm','rb').read(); n=struct.unpack('<I',b[12:16])[0]; J=json.loads(b[20:20+n]); B=b[20+n+8:]
CT={5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def raw(bv,off,ct,cnt,nc):
    v=J['bufferViews'][bv]; dt=np.dtype(CT[ct]); st=v.get('byteStride') or dt.itemsize*nc; o=v.get('byteOffset',0)+off
    return np.ndarray((cnt,nc),dt,B,o,(st,dt.itemsize)).copy()
def acc(i):
    a=J['accessors'][i]; nc=NC[a['type']]
    r=raw(a['bufferView'],a.get('byteOffset',0),a['componentType'],a['count'],nc) if 'bufferView' in a else np.zeros((a['count'],nc),CT[a['componentType']])
    if 'sparse' in a:
        s=a['sparse']; ix=raw(s['indices']['bufferView'],s['indices'].get('byteOffset',0),s['indices']['componentType'],s['count'],1)[:,0]; r[ix]=raw(s['values']['bufferView'],s['values'].get('byteOffset',0),a['componentType'],s['count'],nc)
    if a.get('normalized'): r=r.astype('f4')/np.iinfo(r.dtype).max
    return r
N=J['nodes']; par={c:i for i,x in enumerate(N) for c in x.get('children',[])}
def world(i):
    m=np.eye(4)
    while i is not None:
        x=N[i]; t=np.eye(4)
        if 'matrix' in x: t=np.array(x['matrix']).reshape(4,4).T
        else:
            q=x.get('rotation',[0,0,0,1]); X,Y,Z,W=q; R=np.array([[1-2*(Y*Y+Z*Z),2*(X*Y-Z*W),2*(X*Z+Y*W)],[2*(X*Y+Z*W),1-2*(X*X+Z*Z),2*(Y*Z-X*W)],[2*(X*Z-Y*W),2*(Y*Z+X*W),1-2*(X*X+Y*Y)]]); t[:3,:3]=R*np.array(x.get('scale',[1,1,1])); t[:3,3]=x.get('translation',[0,0,0])
        m=t@m; i=par.get(i)
    return m
hum=[i for i,x in enumerate(N) if (x['name'].startswith('J_Bip') and not x['name'].endswith('_end') and x['name']!='J_Bip_C_Head_end')]
order=[]
def walk(i):
    if i in hum: order.append(i)
    for c in N[i].get('children',[]): walk(c)
walk([i for i,x in enumerate(N) if x['name']=='Root'][0])
def bip(i):
    x=N[i]['name']
    if x in('J_Roll_L_UpperArm','J_Roll_R_UpperArm','J_Roll_L_UpperLeg','J_Roll_R_UpperLeg'): return next(k for k in order if N[k]['name']==x.replace('Roll','Bip'))
    while i not in hum: i=par[i]
    return i
idx={k:a for a,k in enumerate(order)}
bones=[[N[k]['name'].replace('J_Bip_',''), idx.get(next((p for p in iter_par(k) if p in idx),None),-1) if False else 0, 0,0,0] for k in order]
for a,k in enumerate(order):
    p=par.get(k)
    while p is not None and p not in idx: p=par.get(p)
    w=world(k)[:3,3]; bones[a]=[N[k]['name'].replace('J_Bip_',''), -1 if p is None else idx[p], *[round(float(v),5) for v in w]]
print(len(bones),bones[:8])
def prim(m,pi,morph=None):
    node=next(i for i,x in enumerate(N) if x.get('mesh')==m); W=world(node); p=J['meshes'][m]['primitives'][pi]; a=p['attributes']; sk=J['skins'][N[node]['skin']]
    # bind-space vertices are already in world for VRoid exports (inverse bind = -translation)
    ibm=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); j=acc(a['JOINTS_0']).astype(int); w=acc(a['WEIGHTS_0']).astype('f8'); v=acc(a['POSITION']).astype('f8')
    vh=np.c_[v,np.ones(len(v))]; WM=np.array([world(q) for q in sk['joints']]); M=WM@ibm; vv=np.einsum('vk,vkab,vb->va',w,M[j],vh)[:,:3]
    if m!=1 and pi==0: print('bind delta',np.abs(vv-v).max())
    bj=np.array([idx[bip(q)] for q in sk['joints']])[j]
    # merge equal joints
    J2=np.zeros_like(bj); W2=np.zeros_like(w)
    for q in range(len(bj)):
        d={}
        for x,y in zip(bj[q],w[q]):
            if y>0: d[x]=d.get(x,0)+y
        for z,(x,y) in enumerate(sorted(d.items(),key=lambda t:-t[1])): J2[q,z]=x; W2[q,z]=y
    I=acc(p['indices'])[:,0]
    return vv,acc(a['TEXCOORD_0']).astype('f8'),J2,W2/W2.sum(1,keepdims=True),I,p
out={};blobs=[];off=0
def put(name,arr):
    global off
    d=arr.tobytes(); d+=b'\0'*((-len(d))%4); out[name]=[off,arr.dtype.str[1:],arr.size]; blobs.append(d); off+=len(d)
def q16(v,s): return np.round(v/s*32767).clip(-32767,32767).astype('<i2')

# The source file leaves the chest open under its shirt: rebuild it from the shirt surface and stitch it shut.
from collections import defaultdict
def weld(v,j,w,I,q=4):
    key={};m=[];keep=[]
    for i,p in enumerate(np.round(v,q)):
        k=tuple(p)
        if k not in key: key[k]=len(key); keep.append(i)
        m.append(key[k])
    m=np.array(m); T=m[I].reshape(-1,3); T=T[(T[:,0]!=T[:,1])&(T[:,1]!=T[:,2])&(T[:,0]!=T[:,2])]; return v[keep].copy(),j[keep],w[keep],T
def dense(j,w):
    o=np.zeros((len(j),len(order)))
    for k in range(4): np.add.at(o,(np.arange(len(j)),j[:,k]),w[:,k])
    return o
def sparse(o):
    j=np.argsort(-o,1)[:,:4]; w=np.take_along_axis(o,j,1); return j,w/w.sum(1,keepdims=True)
def loops(T):
    E={}
    for t in T:
        for a,b in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])): E[(a,b)]=1
    nx={a:b for a,b in E if (b,a) not in E}; out=[]
    while nx:
        s=next(iter(nx)); L=[s]; c=nx.pop(s)
        while c!=s and c in nx: L.append(c); c=nx.pop(c)
        out.append(L)
    return out
def norms(v,T):
    n=np.zeros_like(v); c=np.cross(v[T[:,1]]-v[T[:,0]],v[T[:,2]]-v[T[:,0]])
    for k in range(3): np.add.at(n,T[:,k],c)
    return n/np.linalg.norm(n,axis=1,keepdims=True)
def loop_subdiv(v,W,T):
    E=defaultdict(list)
    for t in T:
        for k in range(3): E[tuple(sorted((t[k],t[(k+1)%3])))].append(t[(k+2)%3])
    nv=[];nw=[];ix={}
    for (a,b),o in E.items():
        ix[(a,b)]=len(v)+len(nv)
        nv.append(.375*(v[a]+v[b])+.125*(v[o[0]]+v[o[1]]) if len(o)==2 else .5*(v[a]+v[b])); nw.append(.5*(W[a]+W[b]))
    nb=defaultdict(set); bd=defaultdict(set)
    for (a,b),o in E.items():
        nb[a].add(b);nb[b].add(a)
        if len(o)==1: bd[a].add(b);bd[b].add(a)
    v2=v.copy()
    for i in nb:
        if i in bd: q=list(bd[i]); v2[i]=.75*v[i]+.125*(v[q[0]]+v[q[-1]])
        else: n=len(nb[i]); be=3/(8*n) if n>3 else 3/16; v2[i]=(1-n*be)*v[i]+be*v[list(nb[i])].sum(0)
    e=lambda a,b: ix[tuple(sorted((a,b)))]; T2=[]
    for a,b,c in T: x,y,z=e(a,b),e(b,c),e(c,a); T2+=[[a,x,z],[x,b,y],[z,y,c],[x,y,z]]
    return np.vstack([v2,nv]),np.vstack([W,nw]),np.array(T2)
bv,buv,bj,bw,bI,_=prim(0,0); bv,bj,bw,bT=weld(bv,bj,bw,bI); bW=dense(bj,bw)
tv,_,tj,tw,tI,_=prim(0,3); tv,tj,tw,tT=weld(tv,tj,tw,tI); tv,tW,tT=loop_subdiv(tv,dense(tj,tw),tT)
BL=[L for L in loops(bT) if len(L)>15 and bv[L][:,1].max()<1.33]; print('body loops',[len(l) for l in BL])
n=norms(tv,tT); pts=np.vstack([bv[L] for L in BL]); gap=[]
for q in pts: d=np.linalg.norm(tv-q,axis=1); i=np.argsort(d)[:4]; gap.append(np.mean([(tv[k]-q)@n[k] for k in i]))
gap=np.clip(np.array(gap),0,.03); print('gap',gap.min(),gap.mean(),gap.max())
for i in range(len(tv)): d=np.linalg.norm(pts-tv[i],axis=1); k=1/(d+.004)**3; tv[i]-=n[i]*(k@gap/k.sum())
def side(p):  # >0 inside the hole, 14 mm clear of the body loops
    x=abs(p[0]); a=np.array([.075,1.308]); b=np.array([.139,1.234]); d=(b-a)/np.linalg.norm(b-a); arm=-( (x-a[0])*(-d[1]) - (p[1]-a[1])*(-d[0]) ); return min(p[1]-1.116, 1.283-p[1] if x<.07 else 9, -((x-a[0])*(-d[1])+(p[1]-a[1])*d[0])-.012)
keep=np.array([side(p)>0 for p in tv]); tT=tT[keep[tT].all(1)]; u=np.unique(tT); r=-np.ones(len(tv),int); r[u]=np.arange(len(u)); tv=tv[u]; tW=tW[u]; tT=r[tT]
TL=[L for L in loops(tT) if len(L)>6]; print('chest loops',[(len(l),tv[l].mean(0).round(3)) for l in TL])
neck=max((l for l in BL),key=lambda l:bv[l][:,1].mean())
for A in [l for l in BL if abs(bv[l][:,0].mean())>.05]:
    nA,nN=len(A),len(neck); _,i,k=min((np.linalg.norm(bv[A[i]]-bv[neck[(k+1)%nN]])+np.linalg.norm(bv[A[(i+1)%nA]]-bv[neck[k]]),i,k) for i in range(nA) for k in range(nN)); a0,a1,n0,n1=A[i],A[(i+1)%nA],neck[k],neck[(k+1)%nN]; bT=np.vstack([bT,[[a1,a0,n1],[a1,n1,n0]]])
BL=[L for L in loops(bT) if len(L)>15 and bv[L][:,1].max()<1.33]; print('merged',[len(l) for l in BL])
o=len(bv); V=np.vstack([bv,tv]); WW0=np.vstack([bW,tW]); T=[*map(list,bT),*map(list,tT+o)]
for L in BL:
    c=V[L].mean(0); M=min(TL,key=lambda l:np.linalg.norm(tv[l].mean(0)-c)); A=L[::-1]; Bm=[q+o for q in M]
    # both walked in the same direction: greedy strip
    i0=min(range(len(Bm)),key=lambda k:np.linalg.norm(V[Bm[k]]-V[A[0]])); Bm=Bm[i0:]+Bm[:i0]
    dirA=V[A[len(A)//4]]-V[A[0]]
    if np.linalg.norm(V[Bm[len(Bm)//4]]-V[A[len(A)//4]])>np.linalg.norm(V[Bm[-len(Bm)//4]]-V[A[len(A)//4]]): print('warn dir')
    a=b=0; nA,nB=len(A),len(Bm)
    while a<nA or b<nB:
        pa,pb=A[a%nA],Bm[b%nB]; qa,qb=A[(a+1)%nA],Bm[(b+1)%nB]
        if b>=nB or (a<nA and np.linalg.norm(V[qa]-V[pb])<=np.linalg.norm(V[qb]-V[pa])): T.append([pa,qa,pb][::1]); a+=1
        else: T.append([pa,qb,pb]); b+=1
T=np.array(T)
rest=loops(T); print('open after stitch',[len(l) for l in rest])
# relax the seam
nb=defaultdict(set)
for t in T:
    for k in range(3): nb[t[k]].add(t[(k+1)%3]); nb[t[(k+1)%3]].add(t[k])
seam=set(q for L in BL for q in L)|set(q+o for l in TL for q in l); ring=set(seam)
for _ in range(2): ring|={x for q in list(ring) for x in nb[q]}
fix=set(q for l in rest for q in l)
for it in range(14):
    V2=V.copy(); W2=WW0.copy()
    for q in ring:
        if q in fix: continue
        N_=list(nb[q]); V2[q]=V[q]*.5+V[N_].mean(0)*.5; W2[q]=WW0[q]*.5+WW0[N_].mean(0)*.5
    V=V2; WW0=W2
v=V; j,w=sparse(WW0); I=T.reshape(-1)
put('bp',q16(v,2.0)); put('bj',j.astype('u1')); put('bw',np.round(w*255).astype('u1')); put('bi',I.astype('<u2'))
names=[s.split('Fcl_')[1] for s in J['meshes'][1]['extras']['targetNames']]
EX={'blink':{'EYE_Close':1},'smile':{'BRW_Fun':.7,'EYE_Fun':.45,'MTH_Fun':.9},'angry':{'BRW_Angry':1,'EYE_Angry':1,'MTH_Angry':.8},'shout':{'BRW_Angry':1,'EYE_Angry':.8,'MTH_A':.75,'MTH_Large':.5,'MTH_Angry':.4},'hurt':{'BRW_Sorrow':.6,'BRW_Angry':.5,'EYE_Close_R':.9,'EYE_Angry':.3,'MTH_I':.75,'MTH_Down':.4},'sad':{'BRW_Sorrow':1,'EYE_Sorrow':.9,'MTH_Sorrow':.9},'smirk':{'BRW_Angry':.45,'EYE_Fun':.35,'EYE_Angry':.4,'MTH_Fun':.6,'MTH_Up':.3},'A':{'MTH_A':.8},'O':{'MTH_O':.8},'I':{'MTH_I':.7},'wide':{'EYE_Surprised':1,'BRW_Surprised':.8},'narrow':{'EYE_Fun':.7}}
P=[('mouth',0),('iris',1),('skin',2),('white',3),('line',4),('brow',5),('high',6)]
V=[];U=[];JJ=[];WW=[];II=[];K=[];MO={k:[] for k in EX};base=0
for k,(nm,pi) in enumerate(P):
    v,uv,j,w,I,p=prim(1,pi); V.append(v);U.append(uv);JJ.append(j);WW.append(w);II.append(I+base);K.append(np.full(len(v),k,'u1')); base+=len(v)
    T=[acc(t['POSITION']).astype('f8') for t in p['targets']]
    for e,mix in EX.items(): MO[e].append(sum(T[names.index(a)]*c for a,c in mix.items()))
    print(nm,len(v),uv.min(0),uv.max(0))
V=np.concatenate(V); put('fp',q16(V,2.0)); put('fu',np.round(np.concatenate(U)*65535).clip(0,65535).astype('<u2')); put('fj',np.concatenate(JJ).astype('u1')); put('fw',np.round(np.concatenate(WW)*255).astype('u1')); put('fi',np.concatenate(II).astype('<u2')); put('fk',np.concatenate(K))
for e in EX:
    d=np.concatenate(MO[e]); ix=np.where(np.abs(d).max(1)>2e-5)[0]; put('mi_'+e,ix.astype('<u2')); put('md_'+e,q16(d[ix],.05)); print(e,len(ix),np.abs(d).max())
hd=json.dumps({'bones':bones,'at':out,'ex':list(EX)},separators=(',',':')).encode(); hd+=b' '*((-len(hd))%4)
data=struct.pack('<I',len(hd))+hd+b''.join(blobs); open(D+'/build/base.bin','wb').write(data); print(len(data))
