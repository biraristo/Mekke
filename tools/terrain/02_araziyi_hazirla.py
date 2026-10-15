"""
2. adım — Ham SRTM verisinden oyunun kullandığı arazi ızgaralarını üretmek.

Girdi : raw/genis_bolge_z13.json        (W: 36 × 25 km bölge)
        raw/sehir_ve_bolge_z13_z14.json (C: Kâbe çevresi 3 × 3 km, daha ince)
Çıktı : ../../site/dunya/data/dem.js     (const DEM = {reg, city})

Koordinat sistemi: Kâbe (21.42250 K, 39.82621 D) başlangıç noktası;
x doğuya, z güneye doğru metre. Yükseklikler deniz seviyesinden metre.

Yapılan düzeltmeler (ayrıntısı docs/VERI_VE_DOGRULUK.md'de):
  1. Şehirde bina yükseklikleri ayıklanır (250 m çevredeki en alçak %5'lik ölçümler).
  2. Terrarium karolarındaki basamaklanma hafifçe yumuşatılır.
  3. Hira (642 m) ve Sevr (759 m) zirveleri bilinen yüksekliklerine getirilir.
  4. Cebel-i Rahme ovadan ~70 m yükselecek şekilde düzeltilir.
  5. 20. yüzyılda tıraşlanan Ebû Kubeys, 420 metrelik sırt olarak yeniden kurulur.
  6. Safâ ve Merve'ye küçük tepe biçimleri verilir (temsilî).

Gereken paketler: numpy, scipy
Çalıştırma: python3 02_araziyi_hazirla.py
"""
import base64, gzip, json, math, os
import numpy as np
from scipy import ndimage as nd

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, '..', '..', 'site', 'dunya', 'data', 'dem.js')

LAT0, LON0 = 21.42250, 39.82621                     # Kâbe
MX = 111320 * math.cos(math.radians(LAT0)); MZ = 110574
def ll(x, z): return LAT0 - z / MZ, LON0 + x / MX    # yerel metre → enlem/boylam

def decode(g):
    a = np.frombuffer(gzip.decompress(base64.b64decode(g['b'])), np.int16).reshape(g['nr'], g['nc']).astype(np.int32)
    return np.cumsum(a, axis=1) / g['q']

def bil(A, lat1, lon0, st, la, lo):
    i = np.clip((lat1 - la) / st, 0, A.shape[0] - 1.001); j = np.clip((lo - lon0) / st, 0, A.shape[1] - 1.001)
    i0 = i.astype(int); j0 = j.astype(int); fi = i - i0; fj = j - j0
    return A[i0, j0]*(1-fi)*(1-fj) + A[i0, j0+1]*(1-fi)*fj + A[i0+1, j0]*fi*(1-fj) + A[i0+1, j0+1]*fi*fj

def disk(rx, ry):
    y, x = np.ogrid[-ry:ry+1, -rx:rx+1]; return (x/rx)**2 + (y/ry)**2 <= 1

def gb(X, Z, cx, cz, s, h): return h * np.exp(-((X-cx)**2 + (Z-cz)**2) / (2*s*s))

def enc(A, q):
    u = np.clip(np.round((A - 100) * q), 0, 65535).astype('<u2')
    return base64.b64encode(gzip.compress(u.tobytes(), 9)).decode()

# ---------------------------------------------------------------- şehir (10 m)
raw = json.load(open(os.path.join(HERE, 'raw', 'sehir_ve_bolge_z13_z14.json')))
cg = raw['C']; C = decode(cg)
P5 = nd.gaussian_filter(nd.percentile_filter(C, 5, footprint=disk(22, 20)), 4)          # vadi tabanı tahmini
base = nd.gaussian_filter(nd.minimum_filter(P5, footprint=disk(45, 40)), 10)
zone = nd.gaussian_filter(np.clip(1 - ((P5 - base) - 22) / 12, 0, 1), 5)                 # yalnız vadide uygula
CF = nd.gaussian_filter(P5 * zone + nd.gaussian_filter(C, 1.5) * (1 - zone), 1.5)
cx = np.arange(-1500, 1500.1, 10); CX, CZ = np.meshgrid(cx, cx)
CITY = bil(CF, cg['lat1'], cg['lon0'], cg['step'], *ll(CX, CZ))
CITY += gb(CX, CZ, 144, 88, 22, 6) + gb(CX, CZ, 51, -348, 26, 8)                         # Safâ, Merve (temsilî)

# Ebû Kubeys: 420 m'ye ulaşan, kuzey-kuzeydoğu yönlü, çok tepeli sırt
rng = np.random.default_rng(7)
th = math.radians(20); ux, uz = math.sin(th), -math.cos(th)
def lobe(c, h, sl, sc):
    dx = CX - (380 + ux*c); dz = CZ - (110 + uz*c); a = dx*ux + dz*uz; b = -dx*uz + dz*ux
    return h * np.exp(-(a**2) / (2*sl**2) - (b**2) / (2*sc**2))
R = np.maximum.reduce([lobe(0, 120, 120, 85), lobe(170, 85, 110, 80), lobe(-160, 70, 100, 75), lobe(300, 50, 90, 70)])
n = sum(nd.gaussian_filter(rng.standard_normal(CX.shape), s) * s for s in (2, 4, 8)); n /= np.abs(n).max()
R = R * (1 + 0.10 * n)
w = np.clip((R - 4) / 26, 0, 1); w = w*w*(3 - 2*w)
CITY = CITY + np.maximum(0, 300 + R - CITY) * w

# ---------------------------------------------------------------- bölge (60 m)
wg = json.load(open(os.path.join(HERE, 'raw', 'genis_bolge_z13.json')))['W']
W = nd.gaussian_filter(decode(wg), 1.0)
rs = 60; x0, x1, z0, z1 = -12960, 23040, -11820, 13500
rx = np.arange(x0, x1 + 0.1, rs); rz = np.arange(z0, z1 + 0.1, rs); RX, RZ = np.meshgrid(rx, rz)
REG = bil(W, wg['lat1'], wg['lon0'], wg['step'], *ll(RX, RZ))

def peak(x, z, rad):
    m = (abs(RX - x) < rad) & (abs(RZ - z) < rad); k = np.argmax(np.where(m, REG, -1))
    return RX.flat[k], RZ.flat[k], REG.flat[k]
for name, x, z, h, rad, s in [('Hira', 3646, -3932, 642, 500, 70), ('Sevr', 2434, 5009, 759, 700, 90)]:
    X, Z, hh = peak(x, z, rad); REG += gb(RX, RZ, X, Z, s, h - hh); print(f'{name}: zirve ({X:.0f}, {Z:.0f}) {hh:.0f} m → {h} m')
rhx, rhz = 16340, 7495                                                                   # Cebel-i Rahme
plain = float(np.percentile(REG[(abs(RX - rhx) < 1500) & (abs(RZ - rhz) < 1500)], 20))
i = int(round((rhz - z0) / rs)); j = int(round((rhx - x0) / rs))
REG += gb(RX, RZ, rhx, rhz, 60, plain + 70 - REG[i, j]); print(f'Cebel-i Rahme: ova {plain:.0f} m, zirve {plain + 70:.0f} m')

# şehir ızgarasını bölgeye yumuşakça yerleştir
wb = np.clip((1500 - np.maximum(abs(RX), abs(RZ))) / 250, 0, 1)
ii = np.clip((RZ + 1500) / 10, 0, 299.999); jj = np.clip((RX + 1500) / 10, 0, 299.999)
i0 = ii.astype(int); j0 = jj.astype(int); fi = ii - i0; fj = jj - j0
cv = CITY[i0, j0]*(1-fi)*(1-fj) + CITY[i0, j0+1]*(1-fi)*fj + CITY[i0+1, j0]*fi*(1-fj) + CITY[i0+1, j0+1]*fi*fj
REG = REG * (1 - wb) + cv * wb

print(f'Kâbe zemini {CITY[150, 150]:.1f} m · Ebû Kubeys zirvesi {CITY[130:200, 160:230].max():.0f} m')
out = {'reg': {'x0': x0, 'z0': z0, 's': rs, 'nx': len(rx), 'nz': len(rz), 'q': 2, 'd': enc(REG, 2)},
       'city': {'x0': -1500, 'z0': -1500, 's': 10, 'nx': 301, 'nz': 301, 'q': 10, 'd': enc(CITY, 10)}}
os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w') as f:
    f.write('/* Üretildi: tools/terrain/02_araziyi_hazirla.py — elle düzenlemeyin */\nconst DEM=' + json.dumps(out) + ';\n')
print('yazıldı:', os.path.normpath(OUT), os.path.getsize(OUT) // 1024, 'KB')
