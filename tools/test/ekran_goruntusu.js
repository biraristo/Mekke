#!/usr/bin/env node
/*
 * Sabit açılardan ekran görüntüsü (önce/sonra karşılaştırması için).
 *
 *   node tools/test/ekran_goruntusu.js <çıktı-klasörü> [--three=/yol/three.min.js]
 *
 * Siteyi yerel bir sunucuda açar, ekran kartı olmadan (SwiftShader) çizdirir ve
 * aşağıdaki GORUNUMLER listesindeki her açı için bir PNG kaydeder.
 * --three verilirse sayfanın CDN'den istediği Three.js bu yerel dosyayla değiştirilir
 * (çevrimdışı ortamda eski sürümün görüntüsünü almak için).
 */
const path = require('path');
const fs = require('fs');
const http = require('http');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

const KOK = path.resolve(__dirname, '../../site');
const cikti = path.resolve(process.argv[2] || 'ekran');
const threeArg = (process.argv.find(a => a.startsWith('--three=')) || '').slice(8);
const sadece = (process.argv.find(a => a.startsWith('--sadece=')) || '').slice(9).split(',').filter(Boolean); // örn. --sadece=1,3

// x doğu, z güney (metre, Kâbe merkez); yaw 0 = kuzeye bakış; pitch negatif = aşağı; saat: 0 sabah 1 öğle 2 akşam 3 gece
const GORUNUMLER = [
  { ad: '1-kusbakisi-vadi', x: -900, z: 900, alt: 600, yaw: -0.785, pitch: -0.45, saat: 2 },
  { ad: '2-yerden-kabe', x: 6, z: 42, alt: 1.65, yaw: 0.14, pitch: 0.08, saat: 2 },
  { ad: '3-ebu-kubeys-tarafi', x: -160, z: 30, alt: 30, yaw: -1.5708, pitch: -0.05, saat: 2 },
  { ad: 'o-acilis-secim', x: -4300, z: 1500, alt: 2600, yaw: -1.2340, pitch: -0.52, saat: 1, ui: true, post: 'T.openPick()' },
  { ad: 'o-acilis-secim', x: -4300, z: 1500, alt: 2600, yaw: Math.atan2(-4300, 1500), pitch: -0.52, saat: 1, ui: true, post: 'T.openPick()' },
  { ad: 'v-havadan-sehir', x: 300, z: 2600, alt: 1700, yaw: 0, pitch: -0.62, saat: 1 },
  { ad: '4-daglar-ogle', x: -1500, z: 1800, alt: 900, yaw: -2.3, pitch: -0.3, saat: 1 },
  // bunlar yeni özellikler için: beden, arayüz, tavaf, mağara, kalabalık
  { ad: '5-beden-erkek', x: 3, z: 17, alt: 1.65, yaw: 0.2, pitch: -0.12, saat: 1, cam: 2.6 },
  { ad: '6-beden-kadin', x: 3, z: 17, alt: 1.65, yaw: 0.2, pitch: -0.12, saat: 1, cam: 2.6, pre: 'T.setVIEW(1)' },
  { ad: '7-tavaf-arayuz', x: 12, z: 12, alt: 1.65, yaw: 0.8, pitch: -0.05, saat: 2, cam: 4, ui: true,
    pre: "T.setVIEW(0);T.actionsHere().find(a=>a.t.includes('Tavafa')).f()", post: "T.flyDone();T.RITE.cnt=3;T.RITE.acc=3*6.2832+0.3;T.showRite();T.renderActs()" },
  { ad: '8-hira-magarasi', cave: 'hira', alt: 1.65, pitch: 0.02, saat: 2, cam: 4 },
  { ad: '0-telefon-zemzem', x: 25, z: 9.5, alt: 1.65, yaw: 0.35, pitch: -0.08, saat: 1, cam: 3.2, ui: true, pre: 'T.setVIEW(0)' },
  { ad: 'c-carsi-kervan', x: -4, z: 150, alt: 6, yaw: 3.1, pitch: -0.12, saat: 1 },
  { ad: 'e-evler', x: 110, z: 95, alt: 9, yaw: 0.785, pitch: -0.22, saat: 2 },
  { ad: 'f-sokak', x: 60, z: 160, alt: 1.65, yaw: 0.6, pitch: 0.02, saat: 1, cam: 3 },
  { ad: 'k-konak-yeri', x: 0, z: 0, alt: 7, yaw: 0.785, pitch: -0.2, saat: 2, pre: "const f=window.__flames.fires[4];T.setView(f[0]+22,f[1]+22,7,0.785,-0.2,2)" },
  { ad: 'm-telefon-menu', x: 0, z: 300, alt: 400, yaw: 0, pitch: -0.6, saat: 1, ui: true, pre: "document.getElementById('menuBtn').click()" },
  { ad: 'h-harita-kabileler', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, ui: true, post: 'T.mapOpen(20,-250,1.6)' },
  { ad: 'w-kuyu', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, cam: 3.2, pre: "const w=T.WELLS.find(w=>w.k.id==='acul')||T.WELLS[0];T.setView(w.x+5,w.z+5,1.65,0.785,-0.1,1)" },
  { ad: 'p-panayir-zulmecaz', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 2, pre: "const f=T.FAIRS[0];T.setView(f[0]+95,f[1]+70,26,Math.atan2(95,70),-0.2,2)" },
  { ad: 'b-belgeli-ev', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, cam: 3.5, ui: true, pre: "const p=T.P.find(p=>p.id==='at-hatice');const dx=p.look[0]-p.x,dz=p.look[1]-p.z,d=Math.hypot(dx,dz);T.setView(p.x-dx/d*6,p.z-dz/d*6,1.65,Math.atan2(-dx,-dz),-0.05,1)" },
  { ad: 'g-gezi-listesi', x: 0, z: 300, alt: 400, yaw: 0, pitch: -0.6, saat: 1, ui: true, pre: "document.getElementById('placesBtn').click();[...document.querySelectorAll('#ptabs button')].find(b=>b.textContent==='Kuyular').click()" },
  { ad: 'r-hira-patikasi', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, pre: "const t=T.TRAILS.find(t=>t.name.startsWith('Hira'));const p=t.pts[Math.floor(t.pts.length*0.35)],q=t.pts[Math.floor(t.pts.length*0.6)];T.setView(p[0]-(q[0]-p[0])*0.3,p[1]-(q[1]-p[1])*0.3,14,Math.atan2(-(q[0]-p[0]),-(q[1]-p[1])),0.05,1)" },
  { ad: 's-sokakta-halk', x: 40, z: 120, alt: 1.65, yaw: 0, pitch: 0, saat: 1, cam: 3.4, pre: "T.setView(-6,95,2.2,Math.PI,-0.05,1)" },
  { ad: 'a-suru-ve-coban', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, pre: "const h=T.HERDS[0];T.setView(h.x+14,h.z+10,4,Math.atan2(14,10),-0.18,1)" },
  { ad: 'n-mini-sokak', x: 60, z: 160, alt: 1.65, yaw: 0.6, pitch: 0.02, saat: 1, cam: 3, ui: true },
  { ad: 'q-harita-kart', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, ui: true, post: "T.mapOpen(40,-180,1.2);setTimeout(()=>T.mapCard('at-hatice'),900)" },
  { ad: 'u-harita-uzak', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, ui: true, post: "T.mapOpen(4000,0,60)" },
  { ad: '9-arafat-kalabalik', x: 16180, z: 7420, alt: 14, yaw: -1.2, pitch: -0.18, saat: 1 },
];

// Medine görünümleri: --bolge=medine
const BOLGE = (process.argv.find(a => a.startsWith('--bolge=')) || '').slice(8);
const GORUNUMLER_MD = [
  { ad: 'M1-medine-havadan', x: -1800, z: 3600, alt: 1500, yaw: Math.atan2(-1800, 3600), pitch: -0.5, saat: 1 },
  { ad: 'M2-mescid-ici', x: 0, z: 18, alt: 1.65, yaw: 0, pitch: 0.02, saat: 1, cam: 3.2 },
  { ad: 'M3-mescid-disi', x: -60, z: 70, alt: 22, yaw: Math.atan2(-60, 70), pitch: -0.25, saat: 2 },
  { ad: 'M4-hurmalik', x: 500, z: 1600, alt: 6, yaw: 0.6, pitch: -0.08, saat: 1 },
  { ad: 'M5-uhud', x: 260, z: -3300, alt: 30, yaw: 0, pitch: -0.05, saat: 2 },
  { ad: 'M6-kuba', x: 660, z: 3160, alt: 14, yaw: Math.atan2(42, 75), pitch: -0.2, saat: 1 },
  { ad: 'M7-harita', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, ui: true, post: 'T.mapOpen(0,0,2.5)' },
  { ad: 'M8-hicaz', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, ui: true, post: "T.HZ().open();setTimeout(()=>T.HZ().card(MEKKE_BOLGELER.yerler.find(y=>y.id==='ebva')),300)" },
];
if (BOLGE === 'medine') { GORUNUMLER.length = 0; GORUNUMLER.push(...GORUNUMLER_MD); }
else if (BOLGE) { GORUNUMLER.length = 0;   // küçük bölgeler: açılış, iki gezi noktası, harita
  const yer = i => `const p=T.P[${i}]||T.P[0];T.setView(p.view[0]+(p.view[0]-p.look[0])*2,p.view[1]+(p.view[1]-p.look[1])*2,14,Math.atan2(p.view[0]-p.look[0],p.view[1]-p.look[1]),-0.18,1)`;
  GORUNUMLER.push({ ad: 'X1-acilis', x: -2400, z: 3000, alt: 1800, yaw: Math.atan2(-2400, 3000), pitch: -0.45, saat: 1, ui: true, post: 'T.openPick()' },
    { ad: 'X2-yer', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, pre: yer(0) }, { ad: 'X3-yer', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 2, pre: yer(1) },
    { ad: 'X4-harita', x: 0, z: 0, alt: 1.65, yaw: 0, pitch: 0, saat: 1, ui: true, post: 'T.mapOpen(0,0,3)' }); }
const TUR = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.ktx2': 'image/ktx2' };

function sunucu() {
  return new Promise(ok => {
    const s = http.createServer((q, r) => {
      let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const f = path.join(KOK, p);
      if (!f.startsWith(KOK) || !fs.existsSync(f)) { r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'Content-Type': TUR[path.extname(f)] || 'application/octet-stream' });
      fs.createReadStream(f).pipe(r);
    }).listen(0, () => ok(s));
  });
}

(async () => {
  fs.mkdirSync(cikti, { recursive: true });
  const srv = await sunucu();
  const port = srv.address().port;
  const tarayici = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
  });
  const tel = process.argv.includes('--telefon');   // telefon dikey: 390 × 844, dokunmatik
  const sayfa = await tarayici.newPage(tel ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { viewport: { width: 1280, height: 720 } });
  sayfa.on('pageerror', e => console.error('SAYFA HATASI:', e.message));
  sayfa.on('console', m => { if (m.type() === 'error') console.error('KONSOL:', m.text()); });
  await sayfa.route('**/*', rota => {
    const u = rota.request().url();
    if (threeArg && /\/three[^/]*\.js$/.test(u))
      return rota.fulfill({ path: threeArg, contentType: 'text/javascript' });
    if (u.startsWith(`http://localhost:${port}`)) return rota.continue();
    if (/qrcode/.test(u)) return rota.fulfill({ body: 'window.QRCode=function(){};', contentType: 'text/javascript' });
    return rota.abort(); // yazı tipleri vb. dış kaynaklar bu ortamda yok
  });
  await sayfa.addInitScript(() => { window.__MEKKE_TEST__ = true; });
  await sayfa.goto(`http://localhost:${port}/dunya/` + (BOLGE ? '?bolge=' + BOLGE : ''));
  await sayfa.waitForFunction(() => !document.getElementById('startBtn').disabled, null, { timeout: 180000 });
  await sayfa.evaluate(() => document.getElementById('startBtn').click());
  if (process.argv.includes('--golgesiz')) await sayfa.evaluate(() => document.getElementById('qBtn').click());
  const gizle = await sayfa.addStyleTag({ content: '#app>*:not(#gl){display:none!important}' });
  for (const g of GORUNUMLER.filter(g => !sadece.length || sadece.includes(g.ad[0]))) {
    await sayfa.evaluate(g => { const T = window.__MEKKE_TEST__;
      if (g.cave) { const c = T.CAVES[g.cave], dx = c.mouth[0] - c.x, dz = c.mouth[1] - c.z, d = Math.hypot(dx, dz);
        g.x = c.mouth[0] + dx / d * 7; g.z = c.mouth[1] + dz / d * 7; g.yaw = c.inYaw; }
      T.setCam(g.cam || 4.2); T.setView(g.x, g.z, g.alt, g.yaw, g.pitch, g.saat); if (g.pre) eval(g.pre); }, g);
    await sayfa.waitForTimeout(4000);
    await sayfa.evaluate(g => { const T = window.__MEKKE_TEST__; if (g.post) eval(g.post); else if (!g.pre && !g.cave) T.setView(g.x, g.z, g.alt, g.yaw, g.pitch, g.saat); }, g);
    await sayfa.evaluate(on => { document.querySelectorAll('style').forEach(st => { if (st.textContent.includes('#app>*:not(#gl)')) st.disabled = on; }); }, !!g.ui);
    await sayfa.waitForTimeout(2500);
    await sayfa.screenshot({ path: path.join(cikti, g.ad + '.png'), timeout: 180000 });
    console.log('kaydedildi:', g.ad);
  }
  await tarayici.close();
  srv.close();
})().catch(e => { console.error(e); process.exit(1); });
