/*
 * 1. adım — Ham yükseklik verisini indirmek (tarayıcıda çalışır)
 *
 * Bu betik bir tarayıcı sekmesinin geliştirici konsolunda çalıştırılır
 * (CORS izin veren herhangi bir https sayfasında, örneğin opentopodata.org).
 * AWS Terrain Tiles'tan (terrarium biçimi, SRTM tabanlı) karoları çeker,
 * istenen ızgaraya örnekler ve sonucu JSON dosyası olarak indirir.
 *
 * Çıktı biçimi: { W: { lat0, lat1, lon0, lon1, step, q, nr, nc, b } }
 *   b = Int16 satır içi fark kodlu, gzip'li, base64 yükseklikler (metre * q)
 *
 * Depodaki ham dosyalar bu betikle üretildi:
 *   raw/sehir_ve_bolge_z13_z14.json  → R: bölge (z13, 0.0005°), C: şehir (z14, 0.0001°)
 *   raw/genis_bolge_z13.json         → W: geniş bölge (z13, 0.0005°)
 */
(async () => {
  const cache = {};
  async function tile(z, x, y) {
    const k = `${z}/${x}/${y}`;
    if (cache[k]) return cache[k];
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${k}.png`);
    const bmp = await createImageBitmap(await r.blob());
    const c = new OffscreenCanvas(256, 256), g = c.getContext('2d');
    g.drawImage(bmp, 0, 0);
    const d = g.getImageData(0, 0, 256, 256).data, e = new Float32Array(65536);
    for (let i = 0; i < 65536; i++) e[i] = d[i * 4] * 256 + d[i * 4 + 1] + d[i * 4 + 2] / 256 - 32768;
    return (cache[k] = e);
  }
  const fxy = (z, lat, lon) => {
    const n = 2 ** z, r = lat * Math.PI / 180;
    return [(lon + 180) / 360 * n * 256, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * n * 256];
  };
  const px = (z, X, Y) => { const tx = Math.floor(X / 256), ty = Math.floor(Y / 256); return cache[`${z}/${tx}/${ty}`][(Y - ty * 256) * 256 + (X - tx * 256)]; };
  async function prefetch(z, lat0, lat1, lon0, lon1) {
    const [x0, y0] = fxy(z, lat1, lon0), [x1, y1] = fxy(z, lat0, lon1), ps = [];
    for (let tx = Math.floor(x0 / 256) - 1; tx <= Math.floor(x1 / 256) + 1; tx++)
      for (let ty = Math.floor(y0 / 256) - 1; ty <= Math.floor(y1 / 256) + 1; ty++) ps.push(tile(z, tx, ty));
    await Promise.all(ps);
  }
  function el(z, lat, lon) { // bilinear
    const [X, Y] = fxy(z, lat, lon), x0 = Math.floor(X - 0.5), y0 = Math.floor(Y - 0.5), fx = X - 0.5 - x0, fy = Y - 0.5 - y0;
    return px(z, x0, y0) * (1 - fx) * (1 - fy) + px(z, x0 + 1, y0) * fx * (1 - fy) + px(z, x0, y0 + 1) * (1 - fx) * fy + px(z, x0 + 1, y0 + 1) * fx * fy;
  }
  async function grid(z, lat0, lat1, lon0, lon1, step, q) {
    await prefetch(z, lat0, lat1, lon0, lon1);
    const nr = Math.round((lat1 - lat0) / step) + 1, nc = Math.round((lon1 - lon0) / step) + 1, a = new Int16Array(nr * nc);
    for (let i = 0; i < nr; i++) {
      const lat = lat1 - i * step; let prev = 0;
      for (let j = 0; j < nc; j++) { const v = Math.round(el(z, lat, lon0 + j * step) * q); a[i * nc + j] = v - prev; prev = v; }
    }
    return { nr, nc, a };
  }
  async function pack(a) {
    const cs = new Blob([a.buffer]).stream().pipeThrough(new CompressionStream('gzip'));
    const buf = new Uint8Array(await new Response(cs).arrayBuffer());
    let s = ''; for (let i = 0; i < buf.length; i += 8192) s += String.fromCharCode.apply(null, buf.subarray(i, i + 8192));
    return btoa(s);
  }
  // Geniş bölge (Mekke–Arafat çevresi, ~36 × 25 km)
  const W = await grid(13, 21.30, 21.53, 39.70, 40.05, 0.0005, 1);
  const data = { source: 'AWS Terrain Tiles (terrarium; SRTM), z13',
    W: { lat0: 21.30, lat1: 21.53, lon0: 39.70, lon1: 40.05, step: 0.0005, q: 1, nr: W.nr, nc: W.nc, b: await pack(W.a) } };
  // Şehir ayrıntısı için aynı işlev şu ayarla çağrıldı: grid(14, 21.4085, 21.4375, 39.8105, 39.8425, 0.0001, 2) → C
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'genis_bolge_z13.json'; a.click();
})();
