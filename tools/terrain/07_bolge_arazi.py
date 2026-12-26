"""
7. adım — Küçük bölgelerin arazisi: Bedir, Hudeybiye, Ci'râne ve Huneyn, Tâif (Medine'deki 5. adımın genel hâli).

Girdi : raw/bolgeler_copernicus30.bin   (Copernicus GLO-30 DSM; dört bölge tek dosyada: 2048 baytlık JSON başlık + desimetre Int16)
Çıktı : ../../site/dunya/data/<bölge>/dem.js ve ../../site/dunya/assets/harita/<bölge>/ (harita görüntüleri, ayrıntı dokusu)
Bugünkü yapılar ayıklanır, dağlarda akarsu evrimiyle dere ve sırtlar oyulur (ayrıntı temsilî).
Çalıştırma: python3 07_bolge_arazi.py bedir   (ya da hudeybiye, cirane, taif; hiçbiri verilmezse hepsi sırayla)
"""
import sys
BOLGELER = {   # başlangıç noktası (lat, lon) ve şehir ızgarasının yarı genişliği (m)
    'bedir': (23.7792, 38.7914, 4000),       # Bedir kuyuları
    'hudeybiye': (21.4440, 39.6110, 3500),   # Hudeybiye (eş-Şümeysî)
    'cirane': (21.5690, 39.9480, 3500),      # Ci'râne (Mekke'nin kuzeydoğusunda, vadi tabanı)
    'taif': (21.2703, 40.4158, 3500),        # Tâif
}
if len(sys.argv) < 2:
    import subprocess as _sp
    for k in BOLGELER: _sp.run([sys.executable, __file__, k], check=True)
    sys.exit(0)
BOLGE = sys.argv[1]
import base64, gzip, json, math, os, subprocess, tempfile
import numpy as np
from scipy import ndimage as nd
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..', '..', 'site', 'dunya')
LAT0, LON0, CE = BOLGELER[BOLGE]
MX = 111320 * math.cos(math.radians(LAT0)); MZ = 110574
TMP = tempfile.mkdtemp(prefix='arazi_')
rng = np.random.default_rng(20261016)

def ll(x, z): return LAT0 - z / MZ, LON0 + x / MX
def bil(A, lat1, lon0, st, la, lo):
    i = np.clip((lat1 - la) / st, 0, A.shape[0] - 1.001); j = np.clip((lo - lon0) / st, 0, A.shape[1] - 1.001)
    i0 = i.astype(int); j0 = j.astype(int); fi = i - i0; fj = j - j0
    return A[i0, j0]*(1-fi)*(1-fj) + A[i0, j0+1]*(1-fi)*fj + A[i0+1, j0]*fi*(1-fj) + A[i0+1, j0+1]*fi*fj
b = open(os.path.join(HERE, 'raw', 'bolgeler_copernicus30.bin'), 'rb').read()
HD = json.loads(b[:2048].decode().strip())['bolgeler'][BOLGE]; HD['adim_derece'] = 1 / 3600
COP = np.frombuffer(b[2048 + HD['ofset']:2048 + HD['ofset'] + HD['nr'] * HD['nc'] * 2], '<i2').reshape(HD['nr'], HD['nc']) / 10.0
def cop(X, Z):
    la, lo = ll(X, Z); st = HD['adim_derece']
    return bil(COP, HD['lat_kuzey'] - st / 2, HD['lon_bati'] + st / 2, st, la, lo)
def disk(r): return np.hypot(*np.mgrid[-r:r+1, -r:r+1]) <= r
def gb(X, Z, cx, cz, s, h): return h * np.exp(-((X-cx)**2 + (Z-cz)**2) / (2*s*s))
def ridged(shape, scales):
    r = sum((1 - np.abs(nd.gaussian_filter(rng.standard_normal(shape), s) * s * 1.6)) * 1.0 for s in scales)
    return (r - r.mean()) / r.std()
def run(prog, *a): subprocess.run([os.path.join(HERE, 'c', prog)] + [str(x) for x in a], check=True)

def clean(Hm, cell):
    """Vadi tabanında bugünkü binaları ve dolgu/kazıları ayıklar; dağları olduğu gibi bırakır."""
    Hs = nd.gaussian_filter(Hm, max(0.6, 8 / cell))
    base = nd.gaussian_filter(nd.minimum_filter(Hs, size=int(640 / cell) | 1), 160 / cell)
    rel = nd.gaussian_filter(Hs, 30 / cell) - base
    mount = nd.gaussian_filter(np.clip((rel - 14) / 20, 0, 1), 24 / cell)
    op = nd.grey_opening(Hs, footprint=disk(max(2, int(round(70 / cell)))))
    floor = nd.gaussian_filter(np.minimum(op, nd.gaussian_filter(op, 60 / cell) + 1.5), 40 / cell)
    return Hs * mount + floor * (1 - mount), base, mount

def evolve(Hm, cell, mount, K, steps, kd):
    """Akarsu gücü evrimi; ardından büyük ölçekli kabartma geri getirilir."""
    n0, n1 = Hm.shape; mk = (mount > 0.35).astype(np.uint8) * 255
    Hm.astype('<f4').tofile(f'{TMP}/i.f32'); mk.tofile(f'{TMP}/m.u8')
    run('akarsu', f'{TMP}/i.f32', f'{TMP}/o.f32', n1, n0, cell, steps, K, 0.5, kd, f'{TMP}/m.u8')
    L = np.fromfile(f'{TMP}/o.f32', '<f4').reshape(n0, n1).astype(float); A = np.fromfile(f'{TMP}/o.f32.alan', '<f4').reshape(n0, n1)
    base = nd.gaussian_filter(nd.minimum_filter(Hm, size=int(500 / cell) | 1), 120 / cell)
    s = nd.gaussian_filter(np.maximum(Hm - base, 0), 90 / cell) / np.maximum(nd.gaussian_filter(np.maximum(L - base, 0), 90 / cell), 1)
    L2 = base + (L - base) * np.clip(s, 1, 1.8)
    w = nd.gaussian_filter(mount, 20 / cell)
    return L2 * w + Hm * (1 - w), A


# ------------------------------------------------------------------ bölge: 30 m
rs = 30
_xa = (HD['lon_bati'] - LON0) * MX + 300; _xb = (HD['lon_bati'] + HD['nc'] / 3600 - LON0) * MX - 300
_za = (LAT0 - HD['lat_kuzey']) * MZ + 300; _zb = (LAT0 - (HD['lat_kuzey'] - HD['nr'] / 3600)) * MZ - 300
x0, x1, z0, z1 = int(_xa // rs * rs + rs), int(_xb // rs * rs), int(_za // rs * rs + rs), int(_zb // rs * rs)
rx = np.arange(x0, x1 + 0.1, rs); rz = np.arange(z0, z1 + 0.1, rs); RX, RZ = np.meshgrid(rx, rz)
R, rbase, rmount = clean(cop(RX, RZ), rs)
R = R + ridged(R.shape, (1, 2, 4)) * np.clip(rmount, 0, 1) * 4
R, RA = evolve(R, rs, rmount, 0.0025, 200, 0.8)

# ------------------------------------------------------------------ şehir: 10 m, başlangıç noktası çevresi ±CE
cs = 10; ce = CE; cx = np.arange(-ce, ce + 0.1, cs); CX, CZ = np.meshgrid(cx, cx)
C, cbase, cmount = clean(cop(CX, CZ), cs)
C = nd.gaussian_filter(C, 40 / cs) * cmount + C * (1 - cmount)
C = C + ridged(C.shape, (2, 4, 8)) * cmount * 2
C16 = C[::2, ::2]; L16, A16 = evolve(C16, 20, cmount[::2, ::2], 0.006, 200, 0.25)
C = C + nd.zoom(nd.gaussian_filter(L16 - C16, 0.8), 2, order=3)[:C.shape[0], :C.shape[1]]
CA = nd.zoom(A16, 2, order=1)[:C.shape[0], :C.shape[1]]
wb = np.clip((ce - 200 - np.maximum(abs(RX), abs(RZ))) / 400, 0, 1)
cv = nd.map_coordinates(C, [np.clip((RZ + ce) / cs, 0, C.shape[0] - 1), np.clip((RX + ce) / cs, 0, C.shape[1] - 1)], order=1)
R = R * (1 - wb) + cv * wb
wc = np.clip((np.maximum(abs(CX), abs(CZ)) - (ce - 400)) / 350, 0, 1)
C = C * (1 - wc) + nd.map_coordinates(R, [(CZ - z0) / rs, (CX - x0) / rs], order=3) * wc

# ------------------------------------------------------------------ harra bu bölgelerde yok
RH = np.zeros_like(R); CH = np.zeros_like(C)   # harra yok


def bake(Hm, cell, area, dep=None):
    gz, gx = np.gradient(Hm, cell); sl = nd.gaussian_filter(np.hypot(gx, gz), 14 / cell)   # kaya/kum sınırı titremesin
    rel = Hm - nd.gaussian_filter(nd.minimum_filter(Hm, size=int(400 / cell) | 1), 100 / cell)
    rock = np.clip((sl - 0.16) / 0.22, 0, 1) * np.clip((rel - 4) / 10, 0, 1)
    cav = nd.gaussian_filter(Hm, 12 / cell) - nd.gaussian_filter(Hm, 60 / cell)
    ao = np.clip(1 + cav / 25, 0.55, 1.12)
    wash = np.clip((np.log(np.maximum(area, 1)) - math.log(4e5)) / 3, 0, 1) * (1 - rock)
    fan = np.clip(dep / 1.2, 0, 1) if dep is not None else 0 * Hm
    return rock, ao, wash, fan, gx, gz
def colorize(Hm, cell, area, dep, light, ex, hr=None):
    rock, ao, wash, fan, gx, gz = bake(Hm, cell, area, dep)
    L = np.array(light, float); L /= np.linalg.norm(L); nx, nz = -gx * ex, -gz * ex; nl = np.sqrt(nx*nx + 1 + nz*nz)
    sh = np.clip((nx * L[0] + L[1] + nz * L[2]) / nl, 0, 1)
    flat = (L[1] / math.sqrt(1)) ; shr = np.clip(sh / max(flat, 1e-3), 0, 1.6)        # düzlüğe göre aydınlık oranı
    lowf = nd.gaussian_filter(rng.standard_normal(Hm.shape), 40 / cell); lowf /= lowf.std()
    sand = np.array([224, 200, 158.])[None, None] * (1 + 0.025 * lowf[..., None])
    fanc = np.array([236, 216, 178.]); washc = np.array([202, 182, 150.]); rkc = np.array([150, 128, 106.])
    col = sand * (1 - fan[..., None] * 0.7) + fanc * fan[..., None] * 0.7
    col = col * (1 - wash[..., None] * 0.5) + washc * wash[..., None] * 0.5
    col = col * (1 - rock[..., None]) + rkc * rock[..., None]
    if hr is not None:   # harra: kara bazalt
        hrc = np.array([88, 78, 72.]) * (1 + 0.06 * lowf[..., None]); col = col * (1 - hr[..., None] * 0.85) + hrc * hr[..., None] * 0.85
    # düzlükler hep aynı aydınlıkta; yamaçlar ışığa göre (gölge yüzü koyu, güneş yüzü açık); kayada girinti kararması
    lit = 1 + (shr - 1) * 0.6                                        # yumuşak gölge: gölge yüzü kararmaz, kahverengileşir
    lit = lit * (1 - rock * (1 - ao))
    return np.clip(col * lit[..., None], 0, 255).astype(np.uint8), rock

D = os.path.join(SITE, 'assets', 'harita', BOLGE); os.makedirs(D, exist_ok=True); os.makedirs(os.path.join(SITE, 'data', BOLGE), exist_ok=True)
L0 = (-0.55, 0.75, -0.45)
cimg, crock = colorize(C, cs, CA, None, L0, 1.8, CH)
rimg, rrock = colorize(R, rs, RA * (rs / 16) ** 2, None, L0, 2.4, RH)
crock = np.maximum(crock, CH * 0.9); rrock = np.maximum(rrock, RH * 0.9)
HW = min(2400, CE - 400)   # şehir haritası: ±2400 m, 2 m/piksel
pc = (np.arange(HW) * 2 + 1 - HW + ce) / cs; PI, PJ = np.meshgrid(pc, pc, indexing='ij')
Cz = nd.map_coordinates(C, [PI, PJ], order=3); CAz = nd.map_coordinates(CA, [PI, PJ], order=1); CHz = nd.map_coordinates(CH, [PI, PJ], order=1)
zimg, _ = colorize(Cz, 2, CAz, None, L0, 1.8, CHz)
Image.fromarray(zimg).save(os.path.join(D, 'sehir.jpg'), quality=84)
gz_, gx_ = np.gradient(C, cs); nl_ = np.sqrt(gx_**2 + gz_**2 + 1)
cav_ = nd.gaussian_filter(C, 1.0) - nd.gaussian_filter(C, 4.0); ao_ = np.clip(0.5 + cav_ / 12, 0, 1)
nimg = np.dstack([(-gx_ / nl_) * 0.5 + 0.5, (-gz_ / nl_) * 0.5 + 0.5, ao_])
Image.fromarray(np.clip(np.round(nimg * 255), 0, 255).astype(np.uint8)).save(os.path.join(D, 'sehir_ayrinti.png'), optimize=True)
Image.fromarray(rimg).save(os.path.join(D, 'bolge.jpg'), quality=86)
def enc(A, q, off=100):
    u = np.clip(np.round((A - off) * q), 0, 65535).astype('<u2'); return base64.b64encode(gzip.compress(u.tobytes(), 9)).decode()
def enc8(A): return base64.b64encode(gzip.compress(np.clip(np.round(A * 255), 0, 255).astype(np.uint8).tobytes(), 9)).decode()
out = {'reg': {'x0': x0, 'z0': z0, 's': rs, 'nx': len(rx), 'nz': len(rz), 'q': 2, 'd': enc(R, 2), 'rk': enc8(rrock)},
       'city': {'x0': -ce, 'z0': -ce, 's': cs, 'nx': len(cx), 'nz': len(cx), 'q': 8, 'd': enc(C, 8), 'rk': enc8(crock)},
       'harita': {'klasor': 'assets/harita/' + BOLGE + '/', 'sehir': {'x0': -HW, 'z0': -HW, 'w': 2 * HW, 'h': 2 * HW},
                  'ayrinti': {'x0': -ce - cs / 2, 'z0': -ce - cs / 2, 'w': 2 * ce + cs, 'h': 2 * ce + cs, 's': cs},
                  'bolge': {'x0': x0 - rs / 2, 'z0': z0 - rs / 2, 'w': x1 - x0 + rs, 'h': z1 - z0 + rs}},
       'koken': {'lat': LAT0, 'lon': LON0}}
OUT = os.path.join(SITE, 'data', BOLGE, 'dem.js')
with open(OUT, 'w') as f:
    f.write('/* Üretildi: tools/terrain/07_bolge_arazi.py — elle düzenlemeyin */\nconst DEM=' + json.dumps(out) + ';\n')
print(f'{BOLGE}: başlangıç zemini {C[C.shape[0]//2, C.shape[1]//2]:.1f} m · bölge {x0}..{x1}, {z0}..{z1}')
print('yazıldı:', os.path.getsize(OUT) // 1024, 'KB')
