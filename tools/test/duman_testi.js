/*
 * Duman testi — prototipi gerçek bir tarayıcı ve ekran kartı olmadan çalıştırır.
 *
 * 3D kütüphanesi ve sayfa öğeleri sahte nesnelerle değiştirilir; böylece
 * uygulama kodunun açılışta, düğmelerde ve hac rehberinin bütün adımlarında
 * hata vermeden çalıştığı denetlenir. Görüntüyü değil, mantığı test eder.
 *
 * Çalıştırma:  node tools/test/duman_testi.js           (masaüstü profili)
 *              node tools/test/duman_testi.js --telefon (telefon profili)
 */
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..', 'site', 'dunya');
const phone = process.argv.includes('--telefon');
const fail = (m, e) => { console.error('BAŞARISIZ:', m, e || ''); process.exit(1); };

// --- sahte tarayıcı ortamı -------------------------------------------------
function deep(name) {
  const f = function () {};
  return new Proxy(f, {
    get(t, k) { if (k === Symbol.toPrimitive) return () => 0; if (k === 'then') return undefined; if (k in t) return t[k]; return (t[k] = deep(name + '.' + String(k))); },
    apply() { return deep(name + '()'); }, construct() { return deep('new ' + name); }, set(t, k, v) { t[k] = v; return true; },
  });
}
const elements = {};
function el(id) {
  if (!elements[id]) {
    const e = deep('#' + id);
    Object.assign(e, { hidden: id === 'hajj', textContent: '', innerHTML: '', style: {}, width: 400, height: 400,
      getBoundingClientRect: () => ({ left: 0, top: 0, width: 200, height: 200 }),
      getContext: () => new Proxy({}, { get: (t, k) => k === 'createImageData' ? (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : (t[k] || (() => deep('ctx'))), set: (t, k, v) => ((t[k] = v), true) }) });
    elements[id] = e;
  }
  return elements[id];
}
Object.assign(global, {
  window: global, innerWidth: phone ? 844 : 1280, innerHeight: phone ? 390 : 800, devicePixelRatio: phone ? 3 : 1,
  matchMedia: () => ({ matches: phone }), screen: phone ? { width: 390, height: 844 } : { width: 1920, height: 1080 },
  document: { getElementById: el, createElement: () => el('yeni' + Math.random()), body: { classList: { toggle() {}, add() {}, remove() {} } }, activeElement: { tagName: 'BODY' }, documentElement: {} },
  addEventListener: () => {}, __MEKKE_TEST__: true, location: { href: 'https://ornek.org/', protocol: 'https:' }, localStorage: { getItem: () => null, setItem: () => {} },
});
let tick = null;
global.requestAnimationFrame = f => { if (f.name === 'tick') tick = f; return 0; };
global.cancelAnimationFrame = () => {};
global.THREE = new Proxy({}, { get(t, k) {
  if (k === 'Color') return class { constructor() { this.r = this.g = this.b = 0.5; } set() { return this; } setRGB() { return this; } copy() { return this; } lerp() { return this; } offsetHSL() { return this; } clone() { return this; } multiplyScalar() { return this; } };
  if (k === 'Vector3') return class { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); } set(x, y, z) { Object.assign(this, { x, y, z }); return this; } normalize() { return this; } transformDirection() { return this; } copy() { return this; } project() { this.z = 0.5; return this; } };
  if (k === 'BackSide' || k === 'DoubleSide') return 1;
  return t[k] || (t[k] = class { constructor() { return deep('new THREE.' + String(k)); } });
} });
process.on('uncaughtException', e => fail('yakalanmamış hata', e));

// --- sayfanın yerel betiklerini sırayla çalıştır --------------------------
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (process.env.OYUN) globalThis.__MEKKE_MOD__ = 'oyun';
const ucB = JSON.parse(html.match(/<script id="ucBDosyalar" type="application\/json">([^<]+)<\/script>/)[1]);   // 3B dosyaları sayfada sonradan eklenir
const local = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]).concat(ucB).filter(s => !/^https?:/.test(s) && !s.startsWith('vendor/'));
let app = null;
for (const src of local) {
  let code = fs.readFileSync(path.join(ROOT, src), 'utf8');
  code = code.replace('const DEM=', 'globalThis.DEM=').replace('const ROUTES=', 'globalThis.ROUTES=').replace('const HICAZ=', 'globalThis.HICAZ=').replace('(async function(){', 'globalThis.__app=(async function(){');
  try { (0, eval)(code); } catch (e) { fail(src + ' yüklenirken', e); }
  if (src === 'icerik/bolgeler.js') {   // bölge verisi (sayfada document.write ile eklenir): BOLGE=medine ile Medine sınanır
    const B = process.env.BOLGE || 'mekke'; globalThis.__MEKKE_BOLGE__ = B;
    for (const d of globalThis.MEKKE_BOLGELER.bolgeler[B].veri) { const c = fs.readFileSync(path.join(ROOT, d), 'utf8').replace('const DEM=', 'globalThis.DEM=').replace('const ROUTES=', 'globalThis.ROUTES=');
      try { (0, eval)(c); } catch (e) { fail(d + ' yüklenirken', e); } }
  }
  if (globalThis.__app) app = globalThis.__app;
}
const T0 = performance.now();
Promise.resolve(app).then(() => {
  if (globalThis.__yard) console.log('şehir: ' + JSON.stringify(globalThis.__yard));
  if (process.env.PATIKA_YAZ) { const T = global.__MEKKE_TEST__; const out = T.TRAILS.map(t => ({ ...t, pts: t.pts.map(p => [Math.round(p[0] * 10) / 10, Math.round(p[1] * 10) / 10]) }));
    fs.writeFileSync(path.join(ROOT, 'data/patikalar.js'), '/* Üretildi: PATIKA_YAZ=1 node tools/test/duman_testi.js — elle düzenlemeyin. Dağ patikaları (eğimi sınırlı en kısa yol). */\nglobalThis.PATIKALAR=' + JSON.stringify(out) + ';\n'); console.log('patikalar yazıldı: ' + out.length); process.exit(0); }
  if (globalThis.__roadside) console.log('yol kenarı: ' + JSON.stringify(globalThis.__roadside));
  if (globalThis.__trDbg) console.log('patika ayrıntı: ' + globalThis.__trDbg.join(' | '));
  if (globalThis.__trails) console.log('patikalar: ' + globalThis.__trails.join(' · '));
  console.log(`açılış tamam (${Math.round(performance.now() - T0)} ms) · ${elements.startBtn.textContent}`);
  let now = 1000; const run = n => { for (let i = 0; i < n; i++) tick((now += 50)); };
  const E = elements;
  try {
    E.startBtn.onclick(); run(5);
    if (E.startPick.hidden !== false) fail('başlangıç yeri seçimi açılmadı');
    if (!/yerden/.test(E.altV.textContent)) fail('açılış kuşbakışı değil: ' + E.altV.textContent);
    console.log('açılış kuşbakışı · ' + E.altV.textContent + ' · başlangıç seçimi açık');
    E.spStay.onclick(); run(2); if (!E.startPick.hidden) fail('"Havada kal" seçimi kapatmadı');
    for (const b of ['aboutBtn', 'airBtn', 'airBtn', 'timeBtn', 'qBtn', 'qBtn', 'spdBtn', 'viewBtn', 'viewBtn', 'viewBtn', 'infoBtn', 'infoBtn', 'menuBtn', 'hajjBtn', 'qrBtn']) { E[b].onclick(); run(3); }
    console.log('düğmeler tamam · rakım', E.altV.textContent);
    const T = global.__MEKKE_TEST__;
    const at = (x, z) => { T.setPlayer(x, z); run(3); return T.actionsHere(); };
    const need = (L, word, where) => { const a = L.find(a => a.t.includes(word)); if (!a) fail(where + ': "' + word + '" eylemi çıkmadı (' + L.map(a => a.t).join(', ') + ')'); return a; };
    const settle = n => { for (let i = 0; i < (n || 60); i++) { T.flyDone(); run(1); } };
    // her mekânda o yerde yapılan eylem çıkmalı
    if (!process.env.BOLGE || ['mekke', 'medine'].includes(process.env.BOLGE)) need(at(T.MAKAM.x + 3, T.MAKAM.z + 3), 'namaz', 'Makâm');
    if (process.env.DOKUM && T.vgeo) { const o=[]; for (const [x,z] of [[0,200],[0,-300],[200,-800],[-300,0],[-500,500],[100,100]]) o.push(`${x},${z}: geo ${Math.round(T.vgeo(x,z))} şerit ${Math.round(T.laneDist(x,z))}`); console.log(o.join(' | ')); }
    if (process.env.DOKUM) { fs.writeFileSync(process.env.DOKUM, JSON.stringify({ houses: T.houses.map(h => [h.x, h.z, h.w, h.d, h.ry]), lanes: T.lanes.map(l => l.pts), wadi: (globalThis.window && window.__wadi) || globalThis.__wadi || [] })); console.log('döküm yazıldı'); process.exit(0); }
    if (process.env.DBG2) { console.log('yakın engeller', JSON.stringify(T.obsAt(6, 42, 8).map(o => o.o ? { x: Math.round(o.o.x*10)/10, z: Math.round(o.o.z*10)/10, hw: o.o.hw, hd: o.o.hd } : o))); process.exit(0); }
    if (process.env.OYUN) { const G = T.GAME(); if (!G) fail('oyun modu açılmadı'); let n = 0;
      for (let k = 0; k < 40 && G.hedef(); k++) { const p = G.hedef(); T.setPlayer(p.x + 1, p.z + 1); run(25); const ok = [...elements.gqC.children || []]; if (!G.qm.hidden) { n++; G.ok(); run(2); } else { G.st.i++; } }
      T.RITE.busy = false; console.log('oyun: ' + n + ' durak bulundu · puan ' + G.st.puan); if (n < 10) fail('oyun durakları bulunamadı'); }
    T.mapOpen(0, -200, 2); T.mapCard('kabe'); T.layer('kab', false); T.layer('kab', true); run(3); console.log('harita tamam · bulunduğun yer: ' + T.where());
    { const hz = T.HZ && T.HZ(); if (!hz) fail('Hicaz haritası kurulmadı'); hz.open(); for (const y of globalThis.MEKKE_BOLGELER.yerler) hz.card(y); hz.close(); hz.open({ intro: true }); for (const y of globalThis.MEKKE_BOLGELER.yerler) hz.card(y); hz.close(); for (const a of Object.keys(globalThis.MEKKE_BOLGELER.bolgeler)) for (const b of Object.keys(globalThis.MEKKE_BOLGELER.bolgeler)) if (a !== b) { const r = hz.rota(a, b); if (!(r.L > 5 && r.L < 900)) fail('Hicaz yol uzunluğu ' + a + '→' + b + ': ' + r.L); } console.log('Hicaz haritası tamam · ' + globalThis.MEKKE_BOLGELER.yerler.length + ' yer, ' + Object.keys(globalThis.HICAZ.yollar).length + ' yol'); }
    if (process.env.BOLGE && !['mekke', 'medine'].includes(process.env.BOLGE)) {   // küçük bölgeler: yerler, başlangıç listesi, mîkat eylemi
      const RGx = globalThis.MEKKE_BOLGE_ICERIK[process.env.BOLGE], ids = new Set(T.P.map(p => p.id));
      for (const [id] of RGx.baslangic) if (!ids.has(id)) fail('başlangıç yeri eksik: ' + id);
      const mi = RGx.ayar.mikat; if (mi) { need(at(mi.x + 5, mi.z + 5), 'ihrama gir', 'mîkat').f(); if (!T.RITE.ihram) fail('ihrama girilmedi'); T.RITE.busy = false; }
      console.log(process.env.BOLGE + ' tamam · yer ' + T.P.length + ' · kuyu ' + T.WELLS.length + (globalThis.__bag ? ' · bağ ' + globalThis.__bag : '') + (globalThis.__hurma ? ' · hurma ' + globalThis.__hurma : ''));
    } else     if (process.env.BOLGE === 'medine') {   // Medine: yerler, kuyular, mîkatta ihram, mescitte namaz, hurmalıklar
      const ids = new Set(T.P.map(p => p.id)); for (const id of ['mescid', 'kuba', 'uhud', 'hendek', 'baki', 'kibleteyn', 'zulhuleyfe']) if (!ids.has(id)) fail('Medine yeri eksik: ' + id);
      if (T.WELLS.length < 4) fail('Medine kuyuları az: ' + T.WELLS.length); for (const w of T.WELLS) need(at(w.x + 2.6, w.z), 'su çek', w.k.ad);
      need(at(-6870, 5940), 'İhrama gir', 'Zülhuleyfe').f(); if (!T.RITE.ihram) fail('ihrama girilmedi'); T.RITE.busy = false;
      need(at(5, 10), 'İki rekât', 'Mescid-i Nebevî'); need(at(618, 3090), 'İki rekât', 'Kubâ');
      if (!(globalThis.__hurma > 500)) fail('hurmalık az: ' + globalThis.__hurma);
      console.log('Medine tamam · yer ' + T.P.length + ' · kuyu ' + T.WELLS.length + ' · hurma ' + globalThis.__hurma + ' · ihram ve namaz düğmeleri');
    } else {
    need(at(-3920, -5870), 'Umre için ihrama gir', "Ten'îm").f(); T.RITE.ihram = false; T.RITE.busy = false;
    // belgelenmiş Mekke: her kuyuda su çekilir, belgeli evlerin önünde bilgi düğmesi çıkar, panayır kurulu
    const atl = T.P.filter(p => p.atlas);
    if (atl.length < 25) fail('atlas yerleri az: ' + atl.length);
    for (const w of T.WELLS) need(at(w.x + 2.6, w.z), 'su çek', w.k.ad);
    let evOk = 0; for (const p of atl.filter(p => p.t === 'ev')) { const L = at(p.x, p.z); if (L.some(a => a.t.includes('Bu ev'))) evOk++; }
    if (evOk < atl.filter(p => p.t === 'ev').length * 0.8) fail('belgeli ev bilgisi az çıktı: ' + evOk);
    if (!T.FAIRS.length) fail('Zülmecâz panayırı kurulmadı');
    console.log('belgelenmiş Mekke tamam · yer ' + atl.length + ' · kuyu ' + T.WELLS.length + ' · ev bilgisi ' + evOk + ' · panayır ' + T.FAIRS.length);
    let z = need(at(T.ZEM[0] + 3, T.ZEM[1] + 2), 'su çek', 'Zemzem'); z.f(); T.RITE.busy = false; T.RITE.water = true;
    need(at(T.ZEM[0] + 3, T.ZEM[1] + 2), 'Zemzem iç', 'Zemzem').f(); run(5);
    need(at(T.MERVE[0] + 5, T.MERVE[1]), 'Saç', 'Merve');
    need(at(6952, 1017), 'Mina', 'Mina').f(); T.RITE.busy = false;
    need(at(11440, 4301), 'geceyi', 'Müzdelife').f(); T.RITE.busy = false;
    const tl = need(at(11440, 4301), 'Taş topla', 'Müzdelife'); tl.f(); T.RITE.busy = false; T.RITE.pebbles = 21;
    const c = T.CEM[0]; need(at(c.x + 6, c.z + 6), 'Taş at', 'Cemre').f(); run(40);
    for (const cv of Object.values(T.CAVES)) { need(at(cv.mouth[0] + 12, cv.mouth[1] + 12), 'ağzına', cv.name).f(); settle(); T.setPlayer(cv.mouth[0], cv.mouth[1]); run(3); need(T.actionsHere(), 'bak', cv.name).f(); }
    need(at(16340, 7495), 'Vakfeye', 'Arafat').f(); for (let q = 0; q < 4000 && T.RITE.mode === 'vakfe'; q++) run(1);
    if (T.RITE.mode) fail('vakfe gün batımında bitmedi'); console.log('mekân eylemleri tamam (Makâm, Zemzem, Merve, Mina, Müzdelife, cemre, mağaralar, Arafat)');
    // tavaf: otomatik yürüyüşle yedi şavt
    need(at(12, 12), 'Tavafa', 'Kâbe').f(); settle(); if (T.RITE.mode !== 'tawaf') fail('tavaf başlamadı');
    T.RITE.auto = true; for (let q = 0; q < 20000 && T.RITE.mode === 'tawaf'; q++) run(1);
    if (T.RITE.mode || T.RITE.cnt < 7) fail('otomatik tavaf yedi şavtı tamamlamadı (' + T.RITE.cnt + ')'); console.log('otomatik tavaf yedi şavtı tamamladı');
    need(at(T.SAFA[0] + 4, T.SAFA[1] + 4), "Sa'ye", 'Safâ').f(); settle(); if (T.RITE.mode !== 'say') fail("sa'y başlamadı");
    T.RITE.auto = true; for (let q = 0; q < 60000 && T.RITE.mode === 'say'; q++) run(1);
    if (T.RITE.mode || !T.RITE.sayDone) fail("otomatik sa'y yedi şavtı tamamlamadı (" + T.RITE.cnt + ')'); console.log("otomatik sa'y yedi şavtı tamamladı");
    }
    // sokaklarda görünmez duvar kalmamalı: yolların ortası serbest olmalı
    { let n = 0, eski = 0, yeni = 0; let seed = 7; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (const L of T.lanes) for (let k = 0; k < L.pts.length - 1; k++) { const [ax, az] = L.pts[k], [bx, bz] = L.pts[k + 1];
        for (let t = 0; t < 1; t += 0.1) { const x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (Math.hypot(x, z) > 1300 || Math.hypot(x, z) < 45) continue; n++; if (T.boxHit(x, z, 0.55)) eski++; if (T.hitsAt(x, z, 0.42)) { yeni++; if (process.env.DBG) console.log('engel', Math.round(x), Math.round(z), JSON.stringify(T.obsAt(x, z, 0.42).map(o => o.o ? { x: Math.round(o.o.x), z: Math.round(o.o.z), hw: +o.o.hw.toFixed(2), hd: +o.o.hd.toFixed(2) } : { x0: Math.round(o.x0), z0: Math.round(o.z0), x1: Math.round(o.x1), z1: Math.round(o.z1) }))); } } }
      console.log(`sokak ortası noktalar: ${n} · eski hesapta engelli: ${eski} · yeni hesapta engelli: ${yeni}`);
      if (yeni > n * 0.01) fail('sokaklarda hâlâ görünmez duvar var');
      // dokun-git: rastgele sokak noktaları arasında yürüyüş
      const pts = []; for (let i = 0; i < 4000 && pts.length < 160; i++) { const x = (R() - 0.5) * 1400, z = (R() - 0.5) * 1700; if (Math.hypot(x, z) < 50 || T.hitsAt(x, z, 0.9) || T.slope(x, z) > 0.25) continue; pts.push([x, z]); }
      let ok = 0, tried = 0, noPath = 0;
      for (let i = 0; i + 1 < pts.length && tried < 30; i += 2) { const [ax, az] = pts[i]; let b = null; for (let j = i + 1; j < pts.length; j++) { const d = Math.hypot(pts[j][0] - ax, pts[j][1] - az); if (d > 30 && d < 170) { b = pts[j]; break; } } if (!b) continue; tried++;
        T.setPlayer(ax, az); run(1); if (!T.walkTest(b[0], b[1])) noPath++; for (let q = 0; q < 3000 && T.walking(); q++) run(1);
        if (Math.hypot(T.player.x - b[0], T.player.z - b[1]) < 1.6) ok++; }
      console.log(`dokun-git yürüyüşü: ${ok}/${tried} hedefe ulaştı (yol bulunamayan: ${noPath})`);
      if (ok < tried * 0.95) fail('dokun-git yürüyüşü hedefe ulaşamıyor'); }
    console.log('BAŞARILI' + (phone ? ' (telefon profili)' : ' (masaüstü profili)')); process.exit(0);
  } catch (e) { fail('etkileşim ' + (e && e.stack || ''), e); }
}).catch(e => fail('açılış', e));
