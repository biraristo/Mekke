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
  document: { getElementById: el, createElement: () => el('yeni' + Math.random()), body: {}, activeElement: null, documentElement: {} },
  addEventListener: () => {}, __MEKKE_TEST__: true, location: { href: 'https://ornek.org/', protocol: 'https:' }, localStorage: { getItem: () => null, setItem: () => {} },
});
let tick = null;
global.requestAnimationFrame = f => { if (f.name === 'tick') tick = f; };
global.THREE = new Proxy({}, { get(t, k) {
  if (k === 'Color') return class { constructor() { this.r = this.g = this.b = 0.5; } set() { return this; } setRGB() { return this; } copy() { return this; } lerp() { return this; } offsetHSL() { return this; } clone() { return this; } multiplyScalar() { return this; } };
  if (k === 'Vector3') return class { constructor(x = 0, y = 0, z = 0) { Object.assign(this, { x, y, z }); } set(x, y, z) { Object.assign(this, { x, y, z }); return this; } normalize() { return this; } transformDirection() { return this; } copy() { return this; } project() { this.z = 0.5; return this; } };
  if (k === 'BackSide' || k === 'DoubleSide') return 1;
  return t[k] || (t[k] = class { constructor() { return deep('new THREE.' + String(k)); } });
} });
process.on('uncaughtException', e => fail('yakalanmamış hata', e));

// --- sayfanın yerel betiklerini sırayla çalıştır --------------------------
const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const local = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map(m => m[1]).filter(s => !/^https?:/.test(s) && !s.startsWith('vendor/'));
let app = null;
for (const src of local) {
  let code = fs.readFileSync(path.join(ROOT, src), 'utf8');
  code = code.replace('const DEM=', 'globalThis.DEM=').replace('const ROUTES=', 'globalThis.ROUTES=').replace('(async function(){', 'globalThis.__app=(async function(){');
  try { (0, eval)(code); } catch (e) { fail(src + ' yüklenirken', e); }
  if (globalThis.__app) app = globalThis.__app;
}
const T0 = performance.now();
Promise.resolve(app).then(() => {
  console.log(`açılış tamam (${Math.round(performance.now() - T0)} ms) · ${elements.startBtn.textContent}`);
  let now = 1000; const run = n => { for (let i = 0; i < n; i++) tick((now += 50)); };
  const E = elements;
  try {
    E.startBtn.onclick(); run(5);
    for (const b of ['era606', 'era600', 'aboutBtn', 'mReg', 'mCity', 'airBtn', 'timeBtn', 'qBtn', 'spdBtn', 'viewBtn', 'viewBtn', 'viewBtn', 'menuBtn', 'qrBtn']) { E[b].onclick(); run(3); }
    console.log('düğmeler tamam · rakım', E.altV.textContent);
    const T = global.__MEKKE_TEST__; T.HJ.on = true;
    for (let i = 0; i < T.STEPS.length; i++) {
      Object.assign(T.HJ, { i, cnt: 0, pebbles: 49 });
      const st = T.STEPS[i]; const c = st.id === 'akabe' ? T.CEM[0] : st.id === 'cemreler' ? T.CEM[2] : null;
      if (c) T.setPlayer(c.x + 5, c.z + 5);
      T.renderHajj(); T.hajjAction(); run(40); T.updHajjUI();
    }
    console.log('hac rehberinin bütün adımları hatasız çalıştı');
    Object.assign(T.HJ, { i: 1, cnt: 0 }); T.renderHajj(); T.startAuto(); for (let q = 0; q < 12000 && T.HJ.i === 1; q++) run(1);
    if (T.HJ.i !== 2) fail('otomatik tavaf yedi şavtı tamamlamadı'); console.log('otomatik tavaf yedi şavtı tamamladı');
    Object.assign(T.HJ, { i: 3, cnt: 0 }); T.renderHajj(); T.startAuto(); for (let q = 0; q < 40000 && T.HJ.i === 3; q++) run(1);
    if (T.HJ.i !== 4) fail("otomatik sa'y yedi şavtı tamamlamadı (" + T.HJ.cnt + ')'); console.log("otomatik sa'y yedi şavtı tamamladı");
    console.log('BAŞARILI' + (phone ? ' (telefon profili)' : ' (masaüstü profili)')); process.exit(0);
  } catch (e) { fail('etkileşim', e); }
}).catch(e => fail('açılış', e));
