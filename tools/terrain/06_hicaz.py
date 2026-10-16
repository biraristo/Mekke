"""
6. adım — Hicaz haritası (bölgeler arası geçiş ekranı).

Girdi : raw/hicaz_genel.bin                  (Copernicus GLO-90 DSM, enlem 20–25, boylam 38–42; tarayıcıda indirildi)
        ../../site/dunya/icerik/bolgeler.js  (yerler ve yolların ara noktaları; elle yazılır)
Çıktı : ../../site/dunya/assets/harita/hicaz.jpg   (pişirilmiş kabartma; kuzey yukarı)
        ../../site/dunya/data/hicaz.js             (const HICAZ = {harita: kapsam, yollar: {ad, temsili, pts:[[lat,lon],…]}})

Yollar ara noktalar arasında arazi üzerinden en az zahmetli hat olarak bulunur (dik yokuş pahalı, deniz geçilmez).
Bu, tarihî yolun santim santim izi değildir; Hicret yolu ayrıca "temsilî" diye işaretlidir.
Çalıştırma: python3 06_hicaz.py  (node gerekir: bolgeler.js okunur)
"""
import json, math, os, subprocess
import numpy as np
from scipy import ndimage as nd
from PIL import Image
from skimage.graph import MCP_Geometric

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.join(HERE, '..', '..', 'site', 'dunya')
b = open(os.path.join(HERE, 'raw', 'hicaz_genel.bin'), 'rb').read()
HD = json.loads(b[:512].decode().strip()); A = np.frombuffer(b[512:], '<i2').reshape(HD['nr'], HD['nc']).astype(float)
st = HD['adim_derece']; LATN, LONW = HD['lat_kuzey'], HD['lon_bati']
B = json.loads(subprocess.check_output(['node', '-e', "require(process.argv[1]);console.log(JSON.stringify(MEKKE_BOLGELER))",
                                         os.path.join(SITE, 'icerik', 'bolgeler.js')]))
Y = {y['id']: y for y in B['yerler']}

# harita kapsamı (kuzey yukarı, boylam enlemin kosinüsüyle ölçeklenir)
LAT0, LAT1, LON0, LON1 = 20.35, 24.80, 38.40, 41.00
KX = math.cos(math.radians((LAT0 + LAT1) / 2))
HPX = 1800; WPX = int(round(HPX * (LON1 - LON0) * KX / (LAT1 - LAT0)))
def rc(lat, lon): return (LATN - lat) / st - 0.5, (lon - LONW) / st - 0.5

# --- yollar: zahmet = 1 + eğim cezası; deniz geçilmez
As = nd.gaussian_filter(A, 1.2); cell = st * 111320
gy, gx = np.gradient(As, cell); sl = np.hypot(gx, gy * 1 / KX)
cost = 1 + (sl / 0.04) ** 2 * 4 + np.where(A <= 2, 1e4, 0)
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

# --- pişirme
la = LAT1 - (np.arange(HPX) + 0.5) * (LAT1 - LAT0) / HPX; lo = LON0 + (np.arange(WPX) + 0.5) * (LON1 - LON0) / WPX
LO, LA = np.meshgrid(lo, la); R, C = rc(LA, LO)
Hm = nd.map_coordinates(nd.gaussian_filter(A, 0.6), [R, C], order=3)
pc = (LAT1 - LAT0) / HPX * 110600
gz, gxx = np.gradient(Hm, pc); ex = 3.0
L = np.array([-0.55, 0.75, -0.45]); L /= np.linalg.norm(L)
nx, nz = -gxx * ex, -gz * ex; nl = np.sqrt(nx * nx + 1 + nz * nz)
sh = np.clip((nx * L[0] + L[1] + nz * L[2]) / nl / L[1], 0, 1.6)
slp = nd.gaussian_filter(np.hypot(gxx, gz), 1.5)
rock = np.clip((slp - 0.06) / 0.14, 0, 1)
hi = np.clip((Hm - 300) / 1500, 0, 1)
sand = np.array([226, 204, 162.]); rk = np.array([150, 128, 106.]); high = np.array([196, 176, 146.])
col = sand[None, None] * (1 - hi[..., None]) + high * hi[..., None]
col = col * (1 - rock[..., None] * 0.8) + rk * rock[..., None] * 0.8
lit = 1 + (sh - 1) * 0.55
img = col * lit[..., None]
sea = Hm <= 1.5
shore = nd.gaussian_filter(sea.astype(float), 3)
seac = np.array([92, 128, 146.]) * (1 + 0.12 * (1 - shore))[..., None]
img = np.where(sea[..., None], seac, img)
Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(os.path.join(SITE, 'assets', 'harita', 'hicaz.jpg'), quality=86)
out = {'harita': {'lat0': LAT0, 'lat1': LAT1, 'lon0': LON0, 'lon1': LON1, 'kx': round(KX, 5), 'px': WPX, 'pz': HPX}, 'yollar': yollar}
with open(os.path.join(SITE, 'data', 'hicaz.js'), 'w') as f:
    f.write('/* Üretildi: tools/terrain/06_hicaz.py — elle düzenlemeyin */\nconst HICAZ=' + json.dumps(out, ensure_ascii=False) + ';\n')
print('yazıldı: hicaz.jpg', WPX, 'x', HPX, '· data/hicaz.js')
