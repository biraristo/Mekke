"""
6. adım — Hicaz haritası (açılış ve bölgeler arası geçiş ekranı).

Girdi : raw/hicaz_glo90_tam.bin             (Copernicus GLO-90 DSM tam çözünürlük, enlem 19–30, boylam 34–43;
                                             08_hicaz_tarayicida_indir.js ile tarayıcıda indirilir, depoya konmaz)
        ../../site/dunya/icerik/bolgeler.js  (yerler ve yolların ara noktaları; elle yazılır)
Çıktı : ../../site/dunya/assets/harita/hicaz/{z}/{x}_{y}.webp  (karo piramidi; en ince düzey ≈ 46 m/piksel)
        ../../site/dunya/assets/harita/hicaz.jpg                (genel görünüm; karolar yüklenene kadar)
        ../../site/dunya/data/hicaz.js                          (const HICAZ = {harita: kapsam ve karo bilgisi, yollar})

Yollar ara noktalar arasında arazi üzerinden en az zahmetli hat olarak bulunur (dik yokuş pahalı, deniz geçilmez).
Bu, tarihî yolun santim santim izi değildir; Hicret yolu ayrıca "temsilî" diye işaretlidir.
Çalıştırma: python3 06_hicaz.py   (node gerekir: bolgeler.js okunur; birkaç dakika sürer)
"""
import json, math, os, subprocess, gzip, shutil
import numpy as np
from scipy import ndimage as nd
from PIL import Image
from skimage.graph import MCP_Geometric

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..', '..', 'site', 'dunya')
def oku(ad):
    b_ = open(os.path.join(HERE, 'raw', ad), 'rb').read(); hd = json.loads(b_[:2048].decode().strip()); return hd, b_
# tam ızgara: enlem 19–37, boylam 29–43, 1/1200° (Hicaz parçası + kuzey parçası + batı parçası)
RST = 1 / 1200; RLATN, RLONW = 37, 29
RAW = np.zeros((18 * 1200, 14 * 1200), np.int16)
def yerlestir(hd, arr):
    r0 = int(round((RLATN - hd['lat_kuzey']) * 1200)); c0 = int(round((hd['lon_bati'] - RLONW) * 1200))
    RAW[r0:r0 + arr.shape[0], c0:c0 + arr.shape[1]] = arr
hd, b_ = oku('hicaz_glo90_tam.bin')
yerlestir(hd, np.frombuffer(gzip.decompress(b_[2048:]), '<i2').reshape(hd['nr'], hd['nc'])); del b_
hd, b_ = oku('sam_misir_glo90_tam.bin')
for pr in hd['parcalar']:
    arr = np.frombuffer(gzip.decompress(b_[2048 + pr['ofset']:2048 + pr['ofset'] + pr['boy']]), '<i2').reshape(pr['nr'], pr['nc'])
    yerlestir(pr, arr)
del b_
# yol bulmak için 6 kat seyreltilmiş ızgara (≈ 550 m)
A = RAW.reshape(RAW.shape[0] // 6, 6, RAW.shape[1] // 6, 6).mean(axis=(1, 3))
st = RST * 6; LATN, LONW = RLATN, RLONW
B = json.loads(subprocess.check_output(['node', '-e', "require(process.argv[1]);console.log(JSON.stringify(MEKKE_BOLGELER))",
                                         os.path.join(SITE, 'icerik', 'bolgeler.js')]))
Y = {y['id']: y for y in B['yerler']}

# harita kapsamı (kuzey yukarı, boylam orta enlemin kosinüsüyle ölçeklenir): İskenderiye ve Halep'ten Tâif'in güneyine
LAT0, LAT1, LON0, LON1 = 19.8, 37.0, 29.0, 42.3
KX = math.cos(math.radians((LAT0 + LAT1) / 2))
RES = 2400                                   # en ince düzeyde derece başına piksel (≈ 46 m)
HPX = int(round((LAT1 - LAT0) * RES)); WPX = int(round((LON1 - LON0) * RES * KX))
T = 512; ZMAX = int(math.ceil(math.log2(max(WPX, HPX) / T)))
def rc(lat, lon): return (LATN - lat) / st - 0.5, (lon - LONW) / st - 0.5

# --- yollar: zahmet = 1 + eğim cezası; deniz geçilmez
As = nd.gaussian_filter(A, 1.2); cell = st * 111320
gy, gx = np.gradient(As, cell); sl = np.hypot(gx, gy * 1 / KX)
cost = 1 + (sl / 0.04) ** 2 * 4 + np.where(A <= 2, 1e4, 0) + np.where(A < -100, 1e4, 0)
mcp = MCP_Geometric(cost, fully_connected=True)
def pt(p): return (Y[p]['lat'], Y[p]['lon']) if isinstance(p, str) else tuple(p)
def path(a, b):
    ra = tuple(int(round(v)) for v in rc(*a)); rb = tuple(int(round(v)) for v in rc(*b))
    mcp.find_costs([ra], [rb]); pp = mcp.traceback(rb)
    return [(LATN - (r + 0.5) * st, LONW + (c + 0.5) * st) for r, c in pp]
def chaikin(p, n=2):
    for _ in range(n):
        q = [p[0]]
        for a, c in zip(p[:-1], p[1:]): q += [(0.75 * a[0] + 0.25 * c[0], 0.75 * a[1] + 0.25 * c[1]), (0.25 * a[0] + 0.75 * c[0], 0.25 * a[1] + 0.75 * c[1])]
        q.append(p[-1]); p = q
    return p
def rdp(p, eps):
    if len(p) < 3: return p
    a, c = np.array(p[0]), np.array(p[-1]); ab = c - a; L = np.hypot(*ab) or 1
    d = [abs(ab[0] * (q[1] - a[1]) - ab[1] * (q[0] - a[0])) / L for q in p[1:-1]]; k = int(np.argmax(d)) + 1
    return rdp(p[:k + 1], eps)[:-1] + rdp(p[k:], eps) if d[k - 1] > eps else [p[0], p[-1]]
yollar = {}
for k, y in B['yollar'].items():
    pts = [pt(p) for p in y['nokta']]; full = []
    for a, c in zip(pts[:-1], pts[1:]):
        seg = path(a, c); seg[0] = a; seg[-1] = c; full += seg if not full else seg[1:]
    sm = rdp(chaikin(full, 2), 0.004)
    L = sum(math.hypot((q[0] - p[0]) * 110.6, (q[1] - p[1]) * 111.3 * KX) for p, q in zip(sm[:-1], sm[1:]))
    yollar[k] = {'ad': y['ad'], 'temsili': bool(y.get('temsili')), 'km': round(L), 'pts': [[round(a, 4), round(c, 4)] for a, c in sm]}
    print(f"{y['ad']}: {round(L)} km, {len(sm)} nokta")

import gc
del mcp, cost, As, gx, gy, sl; gc.collect()
def hicaz_js():
    out = {'harita': {'lat0': LAT0, 'lat1': LAT1, 'lon0': LON0, 'lon1': LON1, 'kx': round(KX, 5), 'px': WPX, 'pz': HPX,
                      'karo': {'t': T, 'z': ZMAX, 'yol': 'assets/harita/hicaz/'}}, 'yollar': yollar}
    with open(os.path.join(SITE, 'data', 'hicaz.js'), 'w') as f_:
        f_.write('/* Üretildi: tools/terrain/06_hicaz.py — elle düzenlemeyin */\nconst HICAZ=' + json.dumps(out, ensure_ascii=False) + ';\n')
if os.environ.get('SADECE_YOL'):   # yalnız yollar değiştiyse karolar yeniden pişirilmez
    hicaz_js(); raise SystemExit('yalnız yollar yazıldı')

# --- pişirme: en ince düzey şeritler hâlinde; yükseklik kübik ara değerle inceltilir, gölge bu ince ızgarada hesaplanır
OUT = os.path.join(SITE, 'assets', 'harita', 'hicaz')
if not os.environ.get('DEVAM'): shutil.rmtree(OUT, ignore_errors=True)   # DEVAM=1: yarıda kalan pişirmeyi sürdür
pc = 1 / RES * 110600                                   # piksel boyu (m)
stops = [(-450, (214, 200, 160)), (0, (234, 216, 175)), (250, (229, 207, 162)), (700, (216, 190, 144)), (1200, (198, 172, 130)), (1800, (178, 154, 120)), (2600, (160, 140, 112)), (3200, (175, 168, 156))]
hs = np.array([q[0] for q in stops], float); cs = np.array([q[1] for q in stops], float)
rk = np.array([136, 114, 94.])
# denizde kıyıdan uzaklık (km), kaba ızgarada
seaC = A <= 0.5
labS, nS = nd.label(seaC); kenar = set(np.unique(np.r_[labS[0], labS[-1], labS[:, 0], labS[:, -1]])) - {0}
seaC = np.isin(labS, list(kenar))
seaD = nd.binary_dilation(seaC, iterations=3).astype(np.float32)   # kıyı çizgisini ince ızgara belirler; bu yalnız iç çukurları ayıklar
# küçük adacıklar uzaklık hesabına katılmaz (yoksa açık denizde açık renkli halkalar çıkar)
lab, n_ = nd.label(~seaC); sz = nd.sum(np.ones_like(lab), lab, index=np.arange(1, n_ + 1))
ana = np.isin(lab, np.arange(1, n_ + 1)[sz > 4000])
dkm = (nd.distance_transform_edt(~ana) * st * 110.6).astype(np.float32); del lab, labS, ana; gc.collect()
def sea_km(lat, lon):
    r, c = rc(lat, lon); return nd.map_coordinates(dkm, [r, c], order=1, mode='nearest')
def shade(gx, gz, az, alt, ex):
    L = np.array([math.cos(alt) * math.sin(az), math.sin(alt), -math.cos(alt) * math.cos(az)])
    nx, nz = -gx * ex, -gz * ex; nl = np.sqrt(nx * nx + 1 + nz * nz)
    return (nx * L[0] + L[1] + nz * L[2]) / nl
M = 6
lo_all = LON0 + (np.arange(-M, WPX + M) + 0.5) / (RES * KX)
ntx, nty = (WPX + T - 1) // T, (HPX + T - 1) // T
def kaydet(img, z, x, y):
    d = os.path.join(OUT, str(z)); os.makedirs(d, exist_ok=True)
    img.save(os.path.join(d, f'{x}_{y}.webp'), quality=74, method=4)
ref = None
DENE = [int(v) for v in os.environ.get('DENE', '').split(',') if v]   # yalnız bu şeritler (deneme için)
for ty in (DENE or range(nty)):
    if os.environ.get('DEVAM') and os.path.exists(os.path.join(OUT, str(ZMAX), f'{ntx - 1}_{ty}.webp')): continue
    y0 = ty * T; rows = np.arange(y0 - M, y0 + T + M)
    la = LAT1 - (rows + 0.5) / RES
    rr = (RLATN - la) / RST - 0.5; cc = (lo_all - RLONW) / RST - 0.5
    r0, r1 = int(rr.min()) - 4, int(rr.max()) + 5; c0, c1 = int(cc.min()) - 4, int(cc.max()) + 5
    win = RAW[max(r0, 0):r1, max(c0, 0):c1].astype(np.float32)
    R2, C2 = np.meshgrid(rr - max(r0, 0), cc - max(c0, 0), indexing='ij')
    Hm = nd.map_coordinates(win, [R2, C2], order=3, mode='nearest'); del R2, C2
    gz_, gx_ = np.gradient(Hm, pc)
    sh = 0.6 * shade(gx_, gz_, math.radians(315), math.radians(40), 1.7) + 0.27 * shade(gx_, gz_, math.radians(250), math.radians(55), 1.7) + 0.13 * shade(gx_, gz_, 0, math.radians(72), 1.7)
    if ref is None: ref = 0.93   # düz zeminin gölge değeri (ölçek)
    sh = sh / ref
    slp = nd.gaussian_filter(np.hypot(gx_, gz_), 1.5)
    rock = np.clip((slp - 0.08) / 0.22, 0, 1)
    col = np.stack([np.interp(Hm, hs, cs[:, i]) for i in range(3)], -1)
    col = col * (1 - rock[..., None] * 0.5) + rk * rock[..., None] * 0.5
    lit = np.clip(1 + (sh - 1) * 0.75, 0.42, 1.32)
    img = col * lit[..., None]
    # deniz: yalnız alçak pikseller için hesaplanır (bellek az kalsın)
    sea = np.zeros(Hm.shape, bool); ri, ci = np.nonzero(Hm <= 0.6)
    if len(ri):
        okd = nd.map_coordinates(seaD, [(RLATN - la[ri]) / st - 0.5, (lo_all[ci] - RLONW) / st - 0.5], order=0) > 0.5
        sea[ri[okd], ci[okd]] = True
    # Lût gölü ve Taberiye gölü: düz su yüzeyi
    ri, ci = np.nonzero(Hm < -200)
    if len(ri):
        a_, o_, h_ = la[ri], lo_all[ci], Hm[ri, ci]
        gol = ((h_ < -395) & (h_ > -440) & (a_ > 31.0) & (a_ < 31.85) & (o_ > 35.3) & (o_ < 35.65)) | ((h_ < -205) & (h_ > -218) & (a_ > 32.68) & (a_ < 32.92) & (o_ > 35.5) & (o_ < 35.7))
        sea[ri[gol], ci[gol]] = True
    if sea.any():
        ri, ci = np.nonzero(sea)
        t = (np.clip(sea_km(la[ri], lo_all[ci]) / 30, 0, 1) ** 0.8)[:, None]
        img[ri, ci] = np.array([140, 178, 188.]) * (1 - t) + np.array([74, 110, 133.]) * t
        coast = nd.binary_dilation(sea, iterations=1) & ~sea
        img[coast] = img[coast] * 0.5 + np.array([66, 54, 42.]) * 0.5
    img = np.clip(img[M:M + T, M:M + WPX], 0, 255).astype(np.uint8)
    for tx in range(ntx):
        part = img[:, tx * T:(tx + 1) * T]
        h_ = min(T, HPX - y0)
        w_ = part.shape[1]; h_ = min(T, HPX - y0)
        if w_ == T and h_ == T: kaydet(Image.fromarray(part), ZMAX, tx, ty)
        else:   # kenar karosu: haritanın dışı saydam
            tile = np.zeros((T, T, 4), np.uint8); tile[:h_, :w_, :3] = part[:h_]; tile[:h_, :w_, 3] = 255
            kaydet(Image.fromarray(tile, 'RGBA'), ZMAX, tx, ty)
    print(f'şerit {ty + 1}/{nty}', flush=True)
if DENE: raise SystemExit('deneme bitti')
# üst düzeyler: dört alt karo birleşip yarıya iner
for z in range(ZMAX - 1, -1, -1):
    f = 2 ** (ZMAX - z); nx_, ny_ = (WPX + T * f - 1) // (T * f), (HPX + T * f - 1) // (T * f)
    for y in range(ny_):
        for x in range(nx_):
            big = Image.new('RGBA', (2 * T, 2 * T), (0, 0, 0, 0))
            for dy in (0, 1):
                for dx in (0, 1):
                    pth = os.path.join(OUT, str(z + 1), f'{2 * x + dx}_{2 * y + dy}.webp')
                    if os.path.exists(pth): big.paste(Image.open(pth).convert('RGBA'), (dx * T, dy * T))
            sm = big.resize((T, T), Image.LANCZOS)
            full = sm.getextrema()[3][0] == 255
            kaydet(sm.convert('RGB') if full else sm, z, x, y)
    print('düzey', z, nx_, 'x', ny_, flush=True)
# genel görünüm (en ince düzeyin 16'da biri)
z = ZMAX - 4; f = 2 ** (ZMAX - z); ov = Image.new('RGB', ((WPX + f - 1) // f, (HPX + f - 1) // f), (205, 178, 135))
for y in range((HPX + T * f - 1) // (T * f)):
    for x in range((WPX + T * f - 1) // (T * f)):
        t_ = Image.open(os.path.join(OUT, str(z), f'{x}_{y}.webp')).convert('RGBA'); ov.paste(t_, (x * T, y * T), t_)
ov.save(os.path.join(SITE, 'assets', 'harita', 'hicaz.jpg'), quality=82)
out = {'harita': {'lat0': LAT0, 'lat1': LAT1, 'lon0': LON0, 'lon1': LON1, 'kx': round(KX, 5), 'px': WPX, 'pz': HPX,
                  'karo': {'t': T, 'z': ZMAX, 'yol': 'assets/harita/hicaz/'}}, 'yollar': yollar}
with open(os.path.join(SITE, 'data', 'hicaz.js'), 'w') as f_:
    f_.write('/* Üretildi: tools/terrain/06_hicaz.py — elle düzenlemeyin */\nconst HICAZ=' + json.dumps(out, ensure_ascii=False) + ';\n')
print('yazıldı: karolar', WPX, 'x', HPX, 'z0..', ZMAX, '· hicaz.jpg · data/hicaz.js')
