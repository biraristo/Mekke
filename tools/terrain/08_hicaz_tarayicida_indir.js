/*
 * 8. adım — Hicaz'ın tamamı için Copernicus GLO-90 (3 yay saniyesi ≈ 90 m) yükseklik verisini indirmek.
 * https://copernicus-dem-90m.s3.amazonaws.com/readme.html sayfasının konsolunda çalıştırılır (aynı köken, CORS sorunu yok).
 * Enlem 19–30 K, boylam 34–43 D arasındaki 1°×1° karoları geotiff.js ile okur, tek Int16 ızgarada birleştirir,
 * gzip'leyip 2048 baytlık JSON başlıkla tek dosya olarak indirir: raw/hicaz_glo90_tam.bin (~108 MB; depoya konmaz).
 */
(async () => {
  await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/geotiff@2.1.3/dist-browser/geotiff.js'; s.onload = res; s.onerror = rej; document.head.appendChild(s); });
  const LATN = 30, LATS = 19, LONW = 34, LONE = 43, N = 1200, nr = (LATN - LATS) * N, nc = (LONE - LONW) * N, A = new Int16Array(nr * nc), miss = [];
  const jobs = []; for (let la = LATS; la < LATN; la++) for (let lo = LONW; lo < LONE; lo++) jobs.push([la, lo]);
  let i = 0;
  async function worker() {
    while (i < jobs.length) {
      const [la, lo] = jobs[i++], n = `Copernicus_DSM_COG_30_N${String(la).padStart(2, '0')}_00_E${String(lo).padStart(3, '0')}_00_DEM`;
      if (!(await fetch(`/${n}/${n}.tif`, { method: 'HEAD' })).ok) { miss.push(n); continue; }   // yalnız deniz olan karo yok
      const im = await (await GeoTIFF.fromUrl(`/${n}/${n}.tif`)).getImage(), w = im.getWidth(), h = im.getHeight(), d = await im.readRasters({ interleave: true });
      const r0 = (LATN - la - 1) * N, c0 = (lo - LONW) * N;
      for (let y = 0; y < N; y++) { const sy = Math.min(h - 1, Math.floor(y * h / N)); for (let x = 0; x < N; x++) A[(r0 + y) * nc + c0 + x] = Math.round(d[sy * w + Math.min(w - 1, Math.floor(x * w / N))]); }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
  const hdr = { kaynak: 'Copernicus GLO-90 DSM (AWS copernicus-dem-90m), tam çözünürlük', nr, nc, lat_kuzey: LATN, lon_bati: LONW, adim_derece: 1 / N, birim: 'metre', koken: 'piksel kosesi', sikistirma: 'gzip (baslik haric)', eksik: miss };
  const H = new Uint8Array(2048).fill(32); H.set(new TextEncoder().encode(JSON.stringify(hdr)));
  const gz = await new Response(new Blob([A.buffer]).stream().pipeThrough(new CompressionStream('gzip'))).blob();
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([H, gz])); a.download = 'hicaz_glo90_tam.bin'; a.click();
})();
