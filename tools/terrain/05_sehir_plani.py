"""
5. adım — Şehrin planı: sokaklar, ara yollar, sel yatağı ve yerleşim yoğunluğu araziden çıkarılır.

Mekke dar bir vadidedir; evler vadi tabanına ve dağ arası geçitlere (şi'b) dizilir, sokaklar vadiyi izleyerek kıvrılır.
Bu betik 8 m'lik şehir ızgarasında:
  1. Yürüme maliyeti: eğim pahalı, düz vadi tabanı ucuz (biraz düşük frekanslı gürültü: sokaklar cetvel gibi olmasın).
  2. Ana sokaklar: Kâbe'den kaynaklarda geçen yönlere (Merve–Ma'lâ–Hacûn, Ecyâd, Mesfele çarşısı, Şi'b ve Sûku'l-Leyl,
     Hazvere–Cidde yolu, Sehm–Zî Tuvâ, Safâ) en ucuz yol (A*).
  3. Ara yollar: ana sokaklardan vadi içindeki yerleşilebilir yerlere dallanan dar yollar.
  4. Sel yatağı (Vâdî İbrâhîm): Ma'lâ'dan Mesfele'ye en alçak hat.
  5. Yerleşim yoğunluğu (16 m ızgara): Kâbe'den vadi içinden yürüme uzaklığına göre azalır; yamaçta ve dağ üstünde sıfır.
Sokakların ve evlerin tek tek yerleri temsilîdir; yönleri kaynaklardaki mahalle ve yol düzenine dayanır.

Girdi : ../../site/dunya/data/dem.js
Çıktı : ../../site/dunya/data/sehir.js   (const SEHIR = {sokaklar, araliklar, sel, yerlesim})
Çalıştırma: python3 05_sehir_plani.py
"""
import base64, gzip, heapq, json, math, os
import numpy as np
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
src = open(os.path.join(HERE, '..', '..', 'site', 'dunya', 'data', 'dem.js')).read()
D = json.loads(src[src.index('{'):src.rindex('}') + 1])
g = D['city']
A = np.frombuffer(gzip.decompress(base64.b64decode(g['d'])), '<u2').reshape(g['nz'], g['nx']).astype(float) / g['q'] + 100
cs, X0, Z0 = g['s'], g['x0'], g['z0']
rng = np.random.default_rng(600)
# yalnız Kâbe çevresi ±1800 m
LIM = 1800; k0 = int((-LIM - X0) / cs); k1 = int((LIM - X0) / cs) + 1
H = A[k0:k1, k0:k1]; ox = X0 + k0 * cs; N = H.shape[0]
Hs = nd.gaussian_filter(H, 1.2)
gz_, gx_ = np.gradient(Hs, cs); SL = np.hypot(gx_, gz_)
kabe = float(H[int((0 - ox) / cs), int((0 - ox) / cs)])
floor = nd.gaussian_filter(nd.minimum_filter(Hs, size=31), 6)            # çevredeki vadi tabanı (~250 m)
above = Hs - floor                                                        # vadi tabanından yükseklik
noise = nd.gaussian_filter(rng.standard_normal(H.shape), 10); noise /= noise.std()
COST = (1 + (SL / 0.06) ** 2 * 3 + np.maximum(above - 6, 0) * 0.25) * (1 + 0.18 * noise)
COST = np.maximum(COST, 0.5)

def ij(x, z): return int(round((z - ox) / cs)), int(round((x - ox) / cs))
def xz(i, j): return ox + j * cs, ox + i * cs
NB = [(-1, -1), (-1, 0), (-1, 1), (0, -1), (0, 1), (1, -1), (1, 0), (1, 1)]

def astar(a, b, cost=COST):
    sa, sb = ij(*a), ij(*b); dist = {sa: 0.0}; prev = {}; h = [(0.0, sa)]
    while h:
        f, u = heapq.heappop(h)
        if u == sb: break
        du = dist[u]
        if f - math.hypot(sb[0] - u[0], sb[1] - u[1]) * cs * 0.5 > du + 1e-6: continue
        for di, dj in NB:
            v = (u[0] + di, u[1] + dj)
            if not (0 <= v[0] < N and 0 <= v[1] < N): continue
            L = cs * math.hypot(di, dj); c = du + L * 0.5 * (cost[u] + cost[v])
            if c < dist.get(v, 1e18):
                dist[v] = c; prev[v] = u
                heapq.heappush(h, (c + math.hypot(sb[0] - v[0], sb[1] - v[1]) * cs * 0.5, v))
    p = [sb]
    while p[-1] != sa: p.append(prev[p[-1]])
    return [xz(*q) for q in p[::-1]]

def chaikin(p, n=2):
    for _ in range(n):
        q = [p[0]]
        for a, b in zip(p[:-1], p[1:]): q += [(0.75*a[0]+0.25*b[0], 0.75*a[1]+0.25*b[1]), (0.25*a[0]+0.75*b[0], 0.25*a[1]+0.75*b[1])]
        q.append(p[-1]); p = q
    return p
def rdp(p, eps):
    if len(p) < 3: return p
    a, b = np.array(p[0]), np.array(p[-1]); ab = b - a; L = np.hypot(*ab) or 1
    d = [abs(ab[0]*(q[1]-a[1]) - ab[1]*(q[0]-a[0])) / L for q in p[1:-1]]; k = int(np.argmax(d)) + 1
    if d[k-1] > eps: return rdp(p[:k+1], eps)[:-1] + rdp(p[k:], eps)
    return [p[0], p[-1]]
def route(wps, eps=1.5):
    pts = []
    for a, b in zip(wps[:-1], wps[1:]):
        s = astar(a, b); s[0] = a; s[-1] = b; pts += s if not pts else s[1:]
    return [[round(float(x), 1), round(float(z), 1)] for x, z in rdp(chaikin(pts), eps)]

# ana sokaklar (sıra önemli: 2 numara çarşı caddesidir)
SOK = [
  {'ad': "Ma'lâ yolu (Merve, Ma'lâ, Hacûn)", 'w': 8,  'wp': [(0, -33), (51, -348), (190, -640), (310, -1028), (360, -1300)]},
  {'ad': "Mes'â (Safâ–Merve)",               'w': 12, 'wp': None, 'pts': [[144, 88], [51, -348]]},
  {'ad': 'Çarşı caddesi (Mesfele)',          'w': 16, 'wp': [(-10, 35), (-60, 330), (-120, 470), (-60, 1000)]},
  {'ad': "Şi'b ve Sûku'l-Leyl yolu",          'w': 7,  'wp': [(30, -20), (341, -199), (420, -240), (1100, -350)]},
  {'ad': 'Hazvere ve Cidde yolu',            'w': 7,  'wp': [(-33, 0), (-110, 70), (-400, 60), (-900, 100)]},
  {'ad': "Sehm ve Zî Tuvâ yolu",             'w': 6,  'wp': [(-25, -25), (-300, -250), (-600, -700)]},
  {'ad': 'Ecyâd yolu',                       'w': 6,  'wp': [(40, 40), (144, 88), (150, 330), (260, 520)]},
]
for s in SOK:
    if s['wp']: s['pts'] = route(s['wp'])
    print(f"{s['ad']}: {len(s['pts'])} nokta")

# maliyet uzaklığı Kâbe'den (yerleşim yoğunluğu için), sokaklar ucuz
road = np.zeros_like(H, bool)
def mark(pts, w):
    for (ax, az), (bx, bz) in zip(pts[:-1], pts[1:]):
        L = math.hypot(bx - ax, bz - az); n = max(1, int(L / 4))
        for t in np.linspace(0, 1, n + 1):
            i, j = ij(ax + (bx - ax) * t, az + (bz - az) * t); r = max(1, int(w / 2 / cs + 0.5))
            road[max(0, i - r):i + r + 1, max(0, j - r):j + r + 1] = True
for s in SOK: mark(s['pts'], s['w'])
C2 = np.where(road, COST * 0.6, COST)
dist = np.full(H.shape, 1e18); s0 = ij(0, 0); dist[s0] = 0; h = [(0.0, s0)]
while h:
    d, u = heapq.heappop(h)
    if d > dist[u]: continue
    for di, dj in NB:
        v = (u[0] + di, u[1] + dj)
        if not (0 <= v[0] < N and 0 <= v[1] < N): continue
        c = d + cs * math.hypot(di, dj) * 0.5 * (C2[u] + C2[v])
        if c < dist[v]: dist[v] = c; heapq.heappush(h, (c, v))

# yerleşilebilirlik: düz, vadi tabanına yakın, Kâbe'den çok yükseğe çıkmayan
hab = np.clip((0.13 - nd.gaussian_filter(SL, 1.5)) / 0.05, 0, 1) * np.clip((14 - above) / 6, 0, 1) * np.clip((kabe + 30 - Hs) / 10, 0, 1)
dens = np.where(dist < 330, 1.0, np.exp(-(dist - 330) / 300)) * (dist < 1500)
Y = hab * dens
# ara yollar: yoğun ama sokağa uzak yerlere, en yakın sokaktan dallanır
YD = nd.distance_transform_edt(~road) * cs
ARA = []
cand = np.argwhere((Y > 0.45) & (YD > 70))
rng.shuffle(cand)
def all_pts():
    return [p for s in SOK for p in s['pts']] + [p for a in ARA for p in a['pts']]
for i, j in cand:
    if len(ARA) >= 34: break
    if not road[i, j] and nd.distance_transform_edt(~road)[i, j] * cs > 70:
        tx, tz = xz(i, j); P = np.array(all_pts(), float); k = int(np.argmin(np.hypot(P[:, 0] - tx, P[:, 1] - tz)))
        sx, sz = P[k]
        if math.hypot(tx - sx, tz - sz) < 60: continue
        # yolu biraz öteye uzat (çıkmaz sokak gibi bitmesin)
        pts = route([(sx, sz), (tx, tz)], 1.2)
        ARA.append({'w': 4, 'pts': pts}); mark(pts, 4)
print('ara yollar:', len(ARA))

# sel yatağı: Ma'lâ'dan Mesfele'ye, maliyet = yükseklik (en alçak hat)
SC = np.maximum(Hs - nd.minimum_filter(Hs, size=9), 0) * 4 + 1 + (Hs - kabe).clip(0) * 0.05
def route_c(wps, cost, eps):
    pts = []
    for a, b in zip(wps[:-1], wps[1:]):
        s = astar(a, b, cost); s[0] = a; s[-1] = b; pts += s if not pts else s[1:]
    return [[round(float(x), 1), round(float(z), 1)] for x, z in rdp(chaikin(pts, 3), eps)]
sel = route_c([(330, -1150), (60, -200), (-48, 60), (-120, 470), (-120, 1300)], SC, 3)

# 16 m'lik yoğunluk ızgarası
Y16 = Y[::2, ::2]
u8 = np.clip(np.round(Y16 * 255), 0, 255).astype(np.uint8)
out = {'sokaklar': [{'ad': s['ad'], 'w': s['w'], 'pts': s['pts']} for s in SOK], 'araliklar': ARA, 'sel': sel,
       'yerlesim': {'x0': ox, 'z0': ox, 's': cs * 2, 'nx': u8.shape[1], 'nz': u8.shape[0], 'd': base64.b64encode(gzip.compress(u8.tobytes(), 9)).decode()}}
OUT = os.path.join(HERE, '..', '..', 'site', 'dunya', 'data', 'sehir.js')
with open(OUT, 'w') as f:
    f.write('/* Üretildi: tools/terrain/05_sehir_plani.py — elle düzenlemeyin */\nconst SEHIR=' + json.dumps(out, separators=(',', ':')) + ';\n')
print('yazıldı:', os.path.getsize(OUT) // 1024, 'KB sehir.js · yerleşilebilir alan', round(float((Y16 > 0.3).sum()) * 256 / 1e6, 2), 'km²')
