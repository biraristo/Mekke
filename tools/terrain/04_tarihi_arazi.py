"""
4. adım — Tarihî araziyi kurmak (02_araziyi_hazirla.py'nin yerini alır).

Girdi : raw/mekke_copernicus30.bin   (Copernicus GLO-30 DSM, yalnız oyun bölgesi; tarayıcıda kesildi, bkz. docs/VERI_VE_DOGRULUK.md)
Çıktı : ../../site/dunya/data/dem.js        (const DEM = {reg, city})  — bölge 30 m, şehir 8 m (Kâbe çevresi ±3 km)
        ../../site/dunya/assets/harita/*.jpg (haritalar için pişirilmiş renkli kabartma)

Adımlar
  1. Bugünkü yapıların ayıklanması: vadi tabanlarında "açma" (morfolojik opening) ile binalar silinir, taban yumuşatılır.
  2. Tarihî düzeltmeler: Ebû Kubeys 420 m'lik doğal sırt olarak yeniden kurulur (20. yy'da tıraşlandı); Hira zirvesi 642 m,
     Cebel-i Rahme ovadan ~70 m; Safâ ve Merve küçük tepeler (temsilî).
  3. Akarsu gücü yasasıyla arazi evrimi (c/akarsu): dağlarda dallanan vadiler ve keskin sırtlar. Vadi tabanı sabit kalır.
     Ardından dağların büyük ölçekli yükseklikleri geri getirilir (ölçülmüş zirveler korunur).
  4. Şehirde yamaçlardaki bugünkü yapılar yumuşatılır; vadiler 16 m'de akarsu evrimiyle yeniden oyulur.
  5. Pişirme: gölge, girinti kararması, su yolları ve kum/kaya rengi → harita görüntüleri; kaya ağırlığı → dem.js.
Sonuç: dağların yeri ve yüksekliği ölçümden; dere ve sırt ayrıntıları temsilî.

Derleme: gcc -O3 -o c/akarsu c/akarsu.c -lm ; gcc -O3 -o c/erozyon c/erozyon.c -lm
Çalıştırma: python3 04_tarihi_arazi.py   (yaklaşık 1–2 dakika)
"""
import base64, gzip, json, math, os, subprocess, tempfile
import numpy as np
from scipy import ndimage as nd
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..', '..', 'site', 'dunya')
LAT0, LON0 = 21.42250, 39.82621
MX = 111320 * math.cos(math.radians(LAT0)); MZ = 110574
TMP = tempfile.mkdtemp(prefix='arazi_')
rng = np.random.default_rng(20260616)

def ll(x, z): return LAT0 - z / MZ, LON0 + x / MX
def bil(A, lat1, lon0, st, la, lo):
    i = np.clip((lat1 - la) / st, 0, A.shape[0] - 1.001); j = np.clip((lo - lon0) / st, 0, A.shape[1] - 1.001)
    i0 = i.astype(int); j0 = j.astype(int); fi = i - i0; fj = j - j0
    return A[i0, j0]*(1-fi)*(1-fj) + A[i0, j0+1]*(1-fi)*fj + A[i0+1, j0]*fi*(1-fj) + A[i0+1, j0+1]*fi*fj
b = open(os.path.join(HERE, 'raw', 'mekke_copernicus30.bin'), 'rb').read()
HD = json.loads(b[:512].decode().strip()); COP = np.frombuffer(b[512:], '<i2').reshape(HD['nr'], HD['nc']) / 10.0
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
rs = 30; x0, x1, z0, z1 = -12960, 23040, -11820, 13500
rx = np.arange(x0, x1 + 0.1, rs); rz = np.arange(z0, z1 + 0.1, rs); RX, RZ = np.meshgrid(rx, rz)
R, rbase, rmount = clean(cop(RX, RZ), rs)
def peak(A, X, Z, x, z, rad):
    m = (abs(X - x) < rad) & (abs(Z - z) < rad); k = np.argmax(np.where(m, A, -1)); return X.flat[k], Z.flat[k], A.flat[k]
for name, x, z, h, rad, s in [('Hira (Nur Dağı)', 3480, -3900, 642, 500, 80), ('Sevr', 2460, 5040, 759, 600, 90)]:
    X, Z, hh = peak(R, RX, RZ, x, z, rad); R += gb(RX, RZ, X, Z, s, max(0, h - hh)); print(f'{name}: ölçüm {hh:.0f} m → {max(h, hh):.0f} m')
plain = float(np.percentile(R[(abs(RX - 16340) < 1500) & (abs(RZ - 7495) < 1500)], 20))
X, Z, hh = peak(R, RX, RZ, 16340, 7495, 150); R += gb(RX, RZ, X, Z, 70, max(0, plain + 70 - hh)); print(f'Cebel-i Rahme: ova {plain:.0f} m, zirve {plain + 70:.0f} m')
R = R + ridged(R.shape, (1, 2, 4)) * np.clip(rmount, 0, 1) * 4
R, RA = evolve(R, rs, rmount, 0.0025, 200, 0.8)

# ------------------------------------------------------------------ şehir: 8 m, Kâbe çevresi ±3 km
cs = 8; ce = 3000; cx = np.arange(-ce, ce + 0.1, cs); CX, CZ = np.meshgrid(cx, cx)
C, cbase, cmount = clean(cop(CX, CZ), cs)
C = nd.gaussian_filter(C, 40 / cs) * cmount + C * (1 - cmount)          # yamaçlardaki bugünkü yapı ve yol yarmalarını sil
# Ebû Kubeys: kaynaklarda 420 m; kuzey-kuzeydoğu uzanan, çok tepeli doğal sırt (temsilî biçim)
th = math.radians(20); ux, uz = math.sin(th), -math.cos(th)
wx = nd.gaussian_filter(rng.standard_normal(CX.shape), 9) * 9 * 160; wz = nd.gaussian_filter(rng.standard_normal(CX.shape), 9) * 9 * 160   # kıvrımlı etek çizgisi
def lobe(c0, h, sl, sc):
    dx = CX + wx - (380 + ux * c0); dz = CZ + wz - (110 + uz * c0); a = dx * ux + dz * uz; bb = -dx * uz + dz * ux
    return h * np.exp(-(a**2) / (2 * sl**2) - (bb**2) / (2 * sc**2))
RR = np.maximum.reduce([lobe(0, 104, 160, 130), lobe(190, 86, 150, 115), lobe(-180, 80, 140, 105), lobe(345, 60, 125, 100)])
rg = ridged(CX.shape, (3, 6, 12)); RR = RR * (0.74 + 0.34 * np.clip(rg * 0.5 + 0.5, 0, 1.6))
w = np.clip((RR - 4) / 30, 0, 1); w = w * w * (3 - 2 * w)
kabe = float(C[CX.shape[0] // 2, CX.shape[1] // 2])
C = C + np.maximum(0, kabe + RR - C) * w; cmount = np.maximum(cmount, w)
C += gb(CX, CZ, 144, 88, 22, 6) + gb(CX, CZ, 51, -348, 26, 8)                    # Safâ, Merve (temsilî)
C = C + ridged(C.shape, (2, 4, 8)) * cmount * 2
# 16 m'de akarsu evrimi, farkı 8 m'ye taşı
C16 = C[::2, ::2]; L16, A16 = evolve(C16, 16, cmount[::2, ::2], 0.006, 200, 0.25)
C = C + nd.zoom(nd.gaussian_filter(L16 - C16, 0.8), 2, order=3)[:C.shape[0], :C.shape[1]]   # ızgara izlerini yumuşat
# Not: damla erozyonu (c/erozyon) denendi; vadilerde yılan gibi izler bıraktığı için kullanılmıyor.
CDEP = None
CA = nd.zoom(A16, 2, order=1)[:C.shape[0], :C.shape[1]]

# şehri bölgeye kenarı yumuşak yerleştir
wb = np.clip((ce - 200 - np.maximum(abs(RX), abs(RZ))) / 400, 0, 1)
ii = np.clip((RZ + ce) / cs, 0, C.shape[0] - 1.001); jj = np.clip((RX + ce) / cs, 0, C.shape[1] - 1.001)
i0 = ii.astype(int); j0 = jj.astype(int); fi = ii - i0; fj = jj - j0
cv = C[i0, j0]*(1-fi)*(1-fj) + C[i0, j0+1]*(1-fi)*fj + C[i0+1, j0]*fi*(1-fj) + C[i0+1, j0+1]*fi*fj
R = R * (1 - wb) + cv * wb
# şehir kenarı da bölgeye otursun
wc = np.clip((np.maximum(abs(CX), abs(CZ)) - (ce - 400)) / 350, 0, 1)
C = C * (1 - wc) + nd.map_coordinates(R, [(CZ - z0) / rs, (CX - x0) / rs], order=3) * wc

# ------------------------------------------------------------------ pişirme
def bake(Hm, cell, area, dep=None):
    gz, gx = np.gradient(Hm, cell); sl = nd.gaussian_filter(np.hypot(gx, gz), 14 / cell)   # kaya/kum sınırı titremesin
    rel = Hm - nd.gaussian_filter(nd.minimum_filter(Hm, size=int(400 / cell) | 1), 100 / cell)
    rock = np.clip((sl - 0.16) / 0.22, 0, 1) * np.clip((rel - 4) / 10, 0, 1)
    cav = nd.gaussian_filter(Hm, 12 / cell) - nd.gaussian_filter(Hm, 60 / cell)
    ao = np.clip(1 + cav / 25, 0.55, 1.12)
    wash = np.clip((np.log(np.maximum(area, 1)) - math.log(4e5)) / 3, 0, 1) * (1 - rock)
    fan = np.clip(dep / 1.2, 0, 1) if dep is not None else 0 * Hm
    return rock, ao, wash, fan, gx, gz
def colorize(Hm, cell, area, dep, light, ex):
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
    # düzlükler hep aynı aydınlıkta; yamaçlar ışığa göre (gölge yüzü koyu, güneş yüzü açık); kayada girinti kararması
    lit = 1 + (shr - 1) * 0.6                                        # yumuşak gölge: gölge yüzü kararmaz, kahverengileşir
    lit = lit * (1 - rock * (1 - ao))
    return np.clip(col * lit[..., None], 0, 255).astype(np.uint8), rock
os.makedirs(os.path.join(SITE, 'assets', 'harita'), exist_ok=True)
cimg, crock = colorize(C, cs, CA, CDEP, (-0.55, 0.75, -0.45), 1.8)       # kuzeybatıdan ışık (kuzey yukarı haritalar)
rimg, rrock = colorize(R, rs, RA * (rs / 16) ** 2, None, (-0.55, 0.75, -0.45), 2.4)
# şehir haritası: Kâbe çevresi ±1600 m, 2 m/piksel (8 m veriden kübik büyütülerek gölgelenir)
pc = (np.arange(1600) * 2 + 1 - 1600 + ce) / cs; PI, PJ = np.meshgrid(pc, pc, indexing='ij')     # piksel merkezleri, ızgara koordinatında
Cz = nd.map_coordinates(C, [PI, PJ], order=3); CAz = nd.map_coordinates(CA, [PI, PJ], order=1)
zimg, _ = colorize(Cz, 2, CAz, None, (-0.55, 0.75, -0.45), 1.8)
Image.fromarray(zimg).save(os.path.join(SITE, 'assets', 'harita', 'sehir.jpg'), quality=85)
# 3B arazi için ayrıntı dokusu (±3000 m, 8 m): R,G = yüzey eğimi (normal), B = girinti kararması
gz_, gx_ = np.gradient(C, cs); nl_ = np.sqrt(gx_**2 + gz_**2 + 1)
cav_ = nd.gaussian_filter(C, 1.0) - nd.gaussian_filter(C, 4.0); ao_ = np.clip(0.5 + cav_ / 12, 0, 1)
nimg = np.dstack([(-gx_ / nl_) * 0.5 + 0.5, (-gz_ / nl_) * 0.5 + 0.5, ao_])
Image.fromarray(np.clip(np.round(nimg * 255), 0, 255).astype(np.uint8)).save(os.path.join(SITE, 'assets', 'harita', 'sehir_ayrinti.png'), optimize=True)
Image.fromarray(rimg).save(os.path.join(SITE, 'assets', 'harita', 'bolge.jpg'), quality=86)

def enc(A, q, off=100):
    u = np.clip(np.round((A - off) * q), 0, 65535).astype('<u2'); return base64.b64encode(gzip.compress(u.tobytes(), 9)).decode()
def enc8(A): return base64.b64encode(gzip.compress(np.clip(np.round(A * 255), 0, 255).astype(np.uint8).tobytes(), 9)).decode()
out = {'reg': {'x0': x0, 'z0': z0, 's': rs, 'nx': len(rx), 'nz': len(rz), 'q': 2, 'd': enc(R, 2), 'rk': enc8(rrock)},
       'city': {'x0': -ce, 'z0': -ce, 's': cs, 'nx': len(cx), 'nz': len(cx), 'q': 8, 'd': enc(C, 8), 'rk': enc8(crock)},
       'harita': {'sehir': {'x0': -1600, 'z0': -1600, 'w': 3200, 'h': 3200}, 'ayrinti': {'x0': -ce - cs / 2, 'z0': -ce - cs / 2, 'w': 2 * ce + cs, 'h': 2 * ce + cs, 's': cs}, 'bolge': {'x0': x0 - rs / 2, 'z0': z0 - rs / 2, 'w': x1 - x0 + rs, 'h': z1 - z0 + rs}}}
OUT = os.path.join(SITE, 'data', 'dem.js')
with open(OUT, 'w') as f:
    f.write('/* Üretildi: tools/terrain/04_tarihi_arazi.py — elle düzenlemeyin */\nconst DEM=' + json.dumps(out) + ';\n')
print(f'Kâbe zemini {C[C.shape[0]//2, C.shape[1]//2]:.1f} m · Ebû Kubeys {C[(CZ > -100) & (CZ < 400) & (CX > 150) & (CX < 650)].max():.0f} m')
print('yazıldı:', os.path.getsize(OUT) // 1024, 'KB dem.js; haritalar assets/harita/')
np.save(os.path.join(TMP, 'C.npy'), C); print('ara dosyalar:', TMP)
