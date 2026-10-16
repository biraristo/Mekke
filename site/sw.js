/*
 * Çevrimdışı çalışma (service worker)
 *
 * - Sitenin kendi dosyaları: önce ağ, olmazsa önbellek. Böylece her güncelleme
 *   hemen görünür, internet kesilince son sürüm açılır.
 * - Dış kütüphaneler ve yazı tipleri (cdnjs, Google Fonts): önce önbellek.
 *
 * Yeni bir sürümde önbelleği tamamen yenilemek gerekirse SURUM'ü artırın.
 */
const SURUM = 'mekke600-v27';
const KABUK = [
  './', './index.html', './hakkinda.html', './manifest.webmanifest',
  './ikon/ikon-192.png', './ikon/ikon-512.png', './ikon/apple-touch-icon.png', './ikon/favicon-64.png',
  './dunya/', './dunya/index.html', './dunya/css/style.css', './dunya/icerik/atlas.js', './dunya/icerik/oyun.js', './dunya/icerik/bolgeler.js', './dunya/icerik/medine.js', './dunya/icerik/bedir.js', './dunya/icerik/hudeybiye.js', './dunya/icerik/cirane.js', './dunya/icerik/taif.js', './dunya/data/hicaz.js', './dunya/assets/harita/hicaz.jpg', './dunya/js/hicaz_harita.js', './dunya/js/insan.js', './dunya/js/app.js',
  './dunya/vendor/three.r170.min.js', './dunya/data/dem.js', './dunya/data/routes.js',
  './dunya/assets/harita/sehir.jpg', './dunya/assets/harita/bolge.jpg', './dunya/assets/harita/sehir_ayrinti.png',
  ...['kaya', 'kaya2', 'cakil', 'kum', 'toprak'].flatMap(a => ['renk', 'normal', 'veri'].map(k => `./dunya/assets/doku/${a}_${k}.jpg`)),
];
const DIS = ['cdnjs.cloudflare.com', 'fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(SURUM).then(c => c.addAll(KABUK)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== SURUM).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);

  if (DIS.includes(url.hostname)) {          // önce önbellek
    e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(res => {
      const kopya = res.clone(); caches.open(SURUM).then(c => c.put(req, kopya)); return res;
    })));
    return;
  }
  if (url.origin === self.location.origin) {  // önce ağ
    e.respondWith(fetch(req).then(res => {
      if (res.ok) { const kopya = res.clone(); caches.open(SURUM).then(c => c.put(req, kopya)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true })
      .then(hit => hit || (req.mode === 'navigate' ? caches.match('./index.html') : Response.error()))));
  }
});
