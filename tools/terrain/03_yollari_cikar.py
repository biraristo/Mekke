"""
3. adım — Hac yolu ve kervan yollarını arazi üzerinden çıkarmak.

Yollar, 60 m'lik arazi ızgarasında A* araması ile vadi tabanlarını izleyerek bulunur:
dik yokuş ve tırmanış pahalıdır, düz vadi tabanı ucuzdur. Böylece o arazide
yürünebilecek en doğal hat elde edilir. Bu, tarihî yolun santim santim izi değildir.

Girdi : ../../site/dunya/data/dem.js
Çıktı : ../../site/dunya/data/routes.js   (const ROUTES = {hac, sam, cidde, yemen, taif, hicret})
Çalıştırma: python3 03_yollari_cikar.py          (Medine: BOLGE=medine python3 03_yollari_cikar.py → data/medine/routes.js)
"""
import json,base64,gzip,numpy as np,heapq,math,os,sys
HERE=os.path.dirname(os.path.abspath(__file__))
BOLGE=os.environ.get('BOLGE','mekke');SUB='' if BOLGE=='mekke' else BOLGE
src=open(os.path.join(HERE,'..','..','site','dunya','data',SUB,'dem.js')).read()
D=json.loads(src[src.index('{'):src.rindex('}')+1])
g=D['reg'];A=np.frombuffer(gzip.decompress(base64.b64decode(g['d'])),'<u2').reshape(g['nz'],g['nx']).astype(float)/g['q']+100
x0,z0,s=g['x0'],g['z0'],g['s'];NZ,NX=A.shape
from scipy import ndimage as nd
As=nd.gaussian_filter(A,1)
gy,gx=np.gradient(As,s);SL=np.hypot(gx,gy)
def idx(x,z):return int(round((z-z0)/s)),int(round((x-x0)/s))
def astar(a,b):
    sa,sb=idx(*a),idx(*b);INF=1e18
    dist=np.full(A.shape,INF);prev=-np.ones(A.shape,dtype=np.int64)
    dist[sa]=0;h=[(0,0.0,sa)];nb=[(-1,-1),(-1,0),(-1,1),(0,-1),(0,1),(1,-1),(1,0),(1,1)]
    while h:
        f,d,(i,j)=heapq.heappop(h)
        if (i,j)==sb:break
        if d>dist[i,j]:continue
        for di,dj in nb:
            ni,nj=i+di,j+dj
            if ni<0 or nj<0 or ni>=NZ or nj>=NX:continue
            L=s*math.hypot(di,dj);dh=As[ni,nj]-As[i,j];gr=abs(dh)/L
            c=L*(1+ (gr/0.06)**2*3)+max(0,dh)*8
            nd_=d+c
            if nd_<dist[ni,nj]:
                dist[ni,nj]=nd_;prev[ni,nj]=i*NX+j
                hh=nd_+ s*math.hypot(sb[0]-ni,sb[1]-nj)*0.9
                heapq.heappush(h,(hh,nd_,(ni,nj)))
    path=[];k=sb[0]*NX+sb[1]
    while k>=0:
        i,j=divmod(k,NX);path.append((x0+j*s,z0+i*s))
        if (i,j)==sa:break
        k=prev[i,j]
    return path[::-1]
def chaikin(p,n=3):
    for _ in range(n):
        q=[p[0]]
        for a,b in zip(p[:-1],p[1:]):q+=[(0.75*a[0]+0.25*b[0],0.75*a[1]+0.25*b[1]),(0.25*a[0]+0.75*b[0],0.25*a[1]+0.75*b[1])]
        q.append(p[-1]);p=q
    return p
import sys;sys.setrecursionlimit(20000)
def rdp(p,eps):
    if len(p)<3:return p
    a,b=np.array(p[0]),np.array(p[-1]);ab=b-a;L=np.hypot(*ab) or 1
    d=[abs(ab[0]*(q[1]-a[1])-ab[1]*(q[0]-a[0]))/L for q in p[1:-1]];k=int(np.argmax(d))+1
    if d[k-1]>eps:return rdp(p[:k+1],eps)[:-1]+rdp(p[k:],eps)
    return [p[0],p[-1]]
def route(wps,start_exact=True):
    pts=[]
    for a,b in zip(wps[:-1],wps[1:]):
        seg=astar(a,b);seg[0]=a;seg[-1]=b
        pts+=seg if not pts else seg[1:]
    # cut out-and-back spurs
    i=0
    while i<len(pts):
        j=len(pts)-1
        while j>i+4:
            if math.hypot(pts[i][0]-pts[j][0],pts[i][1]-pts[j][1])<70:pts=pts[:i+1]+pts[j+1:];break
            j-=1
        i+=1
    return [(round(float(x),1),round(float(z),1)) for x,z in rdp(chaikin(pts),6)]
def low(p,r=350):
    i0,j0=idx(*p);rr=int(r/s);sub=As[max(0,i0-rr):i0+rr+1,max(0,j0-rr):j0+rr+1];k=np.unravel_index(sub.argmin(),sub.shape)
    return (x0+(max(0,j0-rr)+k[1])*s,z0+(max(0,i0-rr)+k[0])*s)
R={}
if BOLGE=='mekke':
    R['hac']=route([(0,0),(310,-1028),(4730,-40),(6952,1017),low((9098,2985)),low((11440,4301)),(14559,7663),(16340,7495)])
    R['sam']=route([(0,0),(150,-500),(310,-1028),(-5348,-4954),(-11400,-10400)])
    R['cidde']=route([(-33,0),(-900,100),(-12500,-1800)])
    R['yemen']=route([(0,600),(500,13000)])
    R['taif']=route([(16340,7495),(22600,5600)])
    # Hicret yolu (622): Sevr Mağarası'ndan batıya, sahile doğru inen yolun harita içindeki kısmı (temsilî)
    R['hicret']=route([(2382,4998),low((1400,4300)),(-12500,1500)])
elif BOLGE!='medine':
    # küçük bölgeler: yön yolları (Mekke, Medine, sahil ve komşu yerlere doğru; hatlar temsilî)
    W={'bedir':{'medine':[(0,0),(16500,-16500)],'mekke':[(0,0),(5000,16500)],'sahil':[(0,0),(-16500,2500)]},
       'hudeybiye':{'mekke':[(0,0),(14500,800)],'cidde':[(0,0),(-14800,-3000)]},
       'cirane':{'mekke':[(0,0),low((-12000,15300))],'huneyn':[(0,0),(12623, 9897)],'taif':[(12623, 9897),(27322,15807)]},
       'taif':{'mekke':[(0,0),(-14200,-12000)],'ukaz':[(0,0),(16000,-15500)]}}[BOLGE]
    for k,w in W.items():R[k]=route(w)
else:
    # Medine (başlangıç Mescid-i Nebevî). Ara noktalar kaynaklardaki yönlere göre; hatlar arazi üzerinden (temsilî)
    R['mekke']=route([(0,0),(-1226,1400),(-6895,5927),(-15500,16500)])          # Zülhuleyfe üzerinden Mekke yolu
    R['kuba']=route([(0,0),(300,1500),(618,3085)])                                # Kubâ
    R['uhud']=route([(0,0),(-100,-1400),(243,-3738)])                             # Seniyyetü'l-Vedâ üzerinden Uhud
    R['sam']=route([(-100,-1400),(-1500,-6000),(-2500,-15500)])                   # Şam yolu (kuzey)
    R['kibleteyn']=route([(0,0),(-1226,-1194),(-3253,-1858),(-6500,-2500)])       # Hendek, Kıbleteyn, Akîk yönü
for k,v in R.items():print(k,len(v),'nokta')
out=os.path.join(HERE,'..','..','site','dunya','data',SUB,'routes.js')
open(out,'w').write('/* Üretildi: tools/terrain/03_yollari_cikar.py — elle düzenlemeyin */\nconst ROUTES='+json.dumps(R)+';\n')
print('yazıldı:',os.path.normpath(out))
