/* Mekke 600+ — insan bedeni: oyuncunun ihramlı bedeni ve kalabalıktaki insanlar.
 *
 * Bedenler hazır model indirmeden, ölçülü parçalardan kurulur (boy ≈ 1,76 m).
 * Erkek ihramı: dikişsiz iki beyaz örtü. İzâr belden baldıra sarılır, ridâ omuzlara alınır;
 * tavafta ridâ sağ koltuk altından geçirilip sol omuza atılır (ıztıbâ), sağ omuz açık kalır.
 * Kadınlar ihramda kendi tesettürlü kıyafetleriyle bulunur: bol, uzun bir elbise ve başörtüsü; yüz ve eller açık.
 *
 * Kullanım: const I = MEKKE_INSAN(THREE); I.oyuncu(woman) → {g, p, anim(dt, speed), setIztiba(on), setHair(k)}
 *           I.kalabalik() → kalabalık için birleştirilmiş geometriler
 */
window.MEKKE_INSAN = function (THREE) {
  'use strict';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---- kumaş dokusu: havlu gibi pamuklu ihram bezi ---- */
  function bezDokusu() {
    if (typeof document === 'undefined' || !document.createElement) return null;
    const S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'); if (!g || !g.createImageData) return null;
    const im = g.createImageData(S, S), d = im.data;
    let s = 7; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const w = ((x % 4 < 2) ^ (y % 4 < 2)) ? 6 : -6;                 // dokuma
      const v = 236 + w + (r() - 0.5) * 18 + Math.sin(y * 0.21) * 3;   // ilmek ve hafif çizgi
      const i = (y * S + x) * 4; d[i] = v; d[i + 1] = v - 2; d[i + 2] = v - 7; d[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3);
    t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  const bez = bezDokusu();
  const M = {
    ihram: new THREE.MeshStandardMaterial({ color: 0xf3f0e8, map: bez, roughness: 0.96, side: THREE.DoubleSide }),
    elbise: new THREE.MeshStandardMaterial({ color: 0xeee8dc, map: bez, roughness: 0.95, side: THREE.DoubleSide }),
    kaftan: new THREE.MeshStandardMaterial({ color: 0xc9b38c, map: bez, roughness: 0.96, side: THREE.DoubleSide }),   // günlük entari
    sarik: new THREE.MeshStandardMaterial({ color: 0xe9e2d2, map: bez, roughness: 0.95, side: THREE.DoubleSide }),
    deri: new THREE.MeshStandardMaterial({ color: 0xb4825c, roughness: 0.62 }),
    sac: new THREE.MeshStandardMaterial({ color: 0x1d1612, roughness: 0.85 }),
    nalin: new THREE.MeshStandardMaterial({ color: 0x5e3f27, roughness: 0.8 }),
    goz: new THREE.MeshStandardMaterial({ color: 0x1a120d, roughness: 0.35 }),
  };

  /* ---- yardımcı şekiller ---- */
  // döndürülmüş profil: pts = [[yarıçap, y], ...], kesit elips (sz derinlik oranı)
  function govde(pts, seg, sz, open) {
    const g = new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0005), y)), seg || 18);
    if (sz && sz !== 1) g.scale(1, 1, sz);
    if (!open) g.computeVertexNormals();
    return g;
  }
  // yuvarlak uçlu, aşağı doğru incelen uzuv (0'dan -len'e)
  function uzuv(r0, r1, len, seg) {
    const p = [], n = 5;
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([r1 * Math.sin(a) + 1e-4, -len - r1 * 0.6 * Math.cos(a)]); } // alt uç
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; p.push([r0 * Math.cos(a) + 1e-4, r0 * 0.6 * Math.sin(a)]); }       // üst uç
    return govde(p, seg || 10);
  }
  function mesh(geo, mat, parent, x, y, z, rx, ry, rz) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0);
    if (rx || ry || rz) m.rotation.set(rx || 0, ry || 0, rz || 0);
    m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
  }
  function grup(parent, x, y, z) { const g = new THREE.Group(); g.position.set(x || 0, y || 0, z || 0); parent.add(g); return g; }
  // kumaşa dikey kıvrımlar: yarıçapı açıya ve yüksekliğe göre hafifçe oynat
  function kivrim(geo, amp, n, yTop, yBot) {
    const p = geo.attributes.position; if (!p || !(p.array instanceof Float32Array)) return geo;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.atan2(z, x), r = Math.hypot(x, z) || 1e-4;
      const t = sstep(yTop, yBot, y), k = 1 + (Math.sin(a * n + y * 4) * 0.6 + Math.sin(a * (n * 0.53) + 1.7) * 0.4) * amp * t / r;
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    geo.computeVertexNormals(); return geo;
  }

  /* gövde kesitinin yarıçapı (bel 0 → omuz 0.47), giysileri gövdeye oturtmak için */
  const TORSO = [[0.148, 0], [0.152, 0.1], [0.168, 0.22], [0.178, 0.34], [0.172, 0.42], [0.13, 0.47], [0.06, 0.5]];
  const torsoR = y => { for (let i = 0; i < TORSO.length - 1; i++) { const [r0, y0] = TORSO[i], [r1, y1] = TORSO[i + 1]; if (y <= y1) return r0 + (r1 - r0) * clamp((y - y0) / (y1 - y0), 0, 1); } return TORSO[TORSO.length - 1][0]; };
  const TZ = 0.68; // gövde derinliği / genişliği

  /* ridâ: üst gövdeye sarılan örtü. ıztıbâ ise üst kenar sağ koltuk altına iner */
  function rida(iztiba) {
    const NA = 44, NY = 16, pos = [], idx = [], uv = [];
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NA; i++) {
      const a = i / NA * Math.PI * 2, sx = Math.sin(a), cz = Math.cos(a);   // sx > 0: sol taraf
      // üst kenar: boyun; ıztıbâda sağ tarafta koltuk altına iner ve göğüsle sırtta çapraz geçer
      const top = iztiba ? 0.5 - 0.24 * sstep(0.2, -0.75, sx) : 0.5;
      const bot = -0.03 - 0.06 * Math.pow(Math.abs(cz), 1.5) + 0.012 * Math.sin(a * 5);   // önde ve arkada daha aşağı sarkar
      const y = bot + (top - bot) * (j / NY);
      const sh = Math.exp(-Math.pow((y - 0.4) / 0.075, 2)) * Math.pow(Math.abs(sx), 3);  // omuzları ve üst kolu örten genişlik
      const rx = torsoR(y) * 1.1 + 0.014 + 0.085 * sh, rz = torsoR(y) * TZ * 1.12 + 0.014;
      const fold = 1 + 0.03 * Math.sin(a * 7 + y * 11) * (1 - sstep(0.3, 0.5, y));
      pos.push(sx * rx * fold, y, cz * rz * fold); uv.push(i / NA * 2, y * 2);
    }
    for (let j = 0; j < NY; j++) for (let i = 0; i < NA; i++) { const a = j * (NA + 1) + i, b = a + 1, c = a + NA + 1, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  /* ---------- oyuncu bedeni ---------- */
  // gunluk: ihramsız, günlük kıyafet (erkekte uzun entari ve sarık; kadında tesettürlü elbise zaten aynı)
  function oyuncu(woman, gunluk) {
    const g = new THREE.Group(), p = {};
    const deri = M.deri, bezM = woman ? M.elbise : gunluk ? M.kaftan : M.ihram;
    const hips = grup(g, 0, 0.95, 0); p.hips = hips;
    mesh(govde([[0.13, -0.11], [0.158, -0.04], [0.152, 0.06]], 18, 0.72), deri, hips);
    // bacaklar: uyluk → diz → baldır → ayak (nalın)
    const bacak = sx => {
      const th = grup(hips, sx * 0.092, -0.02, 0);
      mesh(uzuv(0.075, 0.052, 0.43), deri, th);
      const kn = grup(th, 0, -0.44, 0.005);
      mesh(uzuv(0.06, 0.042, 0.4), deri, kn);
      const an = grup(kn, 0, -0.42, 0);
      const ft = new THREE.SphereGeometry(0.05, 10, 8); ft.scale(0.9, 0.55, 2.3);
      mesh(ft, deri, an, 0, -0.035, 0.06);
      mesh(new THREE.BoxGeometry(0.1, 0.018, 0.27), M.nalin, an, 0, -0.06, 0.06);           // taban
      mesh(new THREE.TorusGeometry(0.047, 0.009, 4, 12, Math.PI), M.nalin, an, 0, -0.05, 0.1, 0, 0, 0); // kayış
      return { th, kn, an };
    };
    p.L = bacak(1); p.R = bacak(-1);
    // gövde
    const sp = grup(hips, 0, 0.06, 0); p.sp = sp;
    const tor = mesh(govde(TORSO, 22, TZ), (woman || gunluk ? bezM : deri), sp); if (woman || gunluk) tor.scale.set(1.12, 1, 1.15);
    mesh(new THREE.SphereGeometry(0.062, 10, 8), deri, sp, 0.185, 0.43, 0); // omuz yuvarlakları
    mesh(new THREE.SphereGeometry(0.062, 10, 8), deri, sp, -0.185, 0.43, 0);
    const neck = grup(sp, 0, 0.47, 0.0); p.neck = neck;
    mesh(uzuv(0.048, 0.052, 0.07, 10), deri, neck, 0, 0.08, 0);
    const head = grup(neck, 0, 0.16, 0.012); p.head = head;
    const hg = new THREE.SphereGeometry(0.1, 20, 16); hg.scale(0.93, 1.12, 1.02); mesh(hg, deri, head);
    const jaw = new THREE.SphereGeometry(0.075, 14, 10); jaw.scale(1, 0.8, 1.05); mesh(jaw, deri, head, 0, -0.06, 0.018);
    const nose = new THREE.ConeGeometry(0.016, 0.045, 8); nose.rotateX(Math.PI / 2 + 0.35); mesh(nose, deri, head, 0, -0.005, 0.108);
    for (const sx of [1, -1]) {
      const e = new THREE.SphereGeometry(0.024, 8, 6); e.scale(0.45, 1, 0.75); mesh(e, deri, head, sx * 0.094, -0.005, -0.005);   // kulak
      const g2 = new THREE.SphereGeometry(0.012, 8, 6); g2.scale(1.2, 0.7, 0.5); mesh(g2, M.goz, head, sx * 0.034, 0.018, 0.094);   // göz
      const k2 = new THREE.BoxGeometry(0.03, 0.006, 0.01); mesh(k2, M.sac, head, sx * 0.035, 0.036, 0.096, 0, 0, sx * -0.12);     // kaş
    }
    // kollar: omuz → dirsek → el
    const kol = (sx, sleeve) => {
      const sh = grup(sp, sx * 0.205, 0.415, 0);
      mesh(uzuv(0.058, 0.045, 0.27), sleeve ? bezM : deri, sh);
      const el = grup(sh, 0, -0.28, 0);
      mesh(uzuv(0.047, 0.034, 0.24), sleeve ? bezM : deri, el);
      const hd = grup(el, 0, -0.27, 0);
      const pg = new THREE.SphereGeometry(0.052, 10, 8); pg.scale(0.6, 1.2, 0.95); mesh(pg, deri, hd, 0, -0.035, 0.005);
      const tb = uzuv(0.013, 0.011, 0.04, 6); mesh(tb, deri, hd, -sx * 0.02, -0.02, 0.03, 0.5, 0, sx * 0.4);
      return { sh, el, hd };
    };
    p.AL = kol(1, woman || gunluk); p.AR = kol(-1, woman || gunluk);

    p.cloth = [];
    if (!woman) {
      // saç ve sakal (ihramda baş açıktır)
      const hair = new THREE.SphereGeometry(0.104, 18, 10, 0, Math.PI * 2, 0, 1.6); hair.rotateX(-0.42); hair.scale(0.95, 1.12, 1.04);
      p.hair = mesh(hair, M.sac, head, 0, 0.006, -0.006);
      const brd = new THREE.SphereGeometry(0.079, 14, 8, Math.PI * 0.15, Math.PI * 0.7, Math.PI * 0.45, Math.PI * 0.42); brd.scale(1.02, 0.95, 1.1);
      mesh(brd, M.sac, head, 0, -0.045, 0.016);
      if (gunluk) {
        // uzun entari (belden bileğe) ve kuşak; başta sarık
        const et = govde([[0.17, 0.08], [0.19, -0.05], [0.215, -0.3], [0.235, -0.6], [0.25, -0.82], [0.255, -0.86]], 28, 0.82, true);
        kivrim(et, 0.012, 9, -0.05, -0.85); p.izar = mesh(et, bezM, hips); p.cloth.push(p.izar);
        const ks = new THREE.TorusGeometry(0.172, 0.018, 6, 26); ks.rotateX(Math.PI / 2); ks.scale(1, 1, 0.8); mesh(ks, M.nalin, hips, 0, 0.08, 0);
        const sr = new THREE.TorusGeometry(0.098, 0.03, 8, 22); sr.rotateX(Math.PI / 2 - 0.12); mesh(sr, M.sarik, head, 0, 0.055, -0.004);
        const kp = new THREE.SphereGeometry(0.1, 16, 8, 0, Math.PI * 2, 0, 1.25); kp.scale(0.95, 0.9, 1.02); mesh(kp, M.sarik, head, 0, 0.03, -0.004);
      } else {
      // izâr: belden baldıra; üstte kıvrılmış bel
      const iz = govde([[0.168, 0.11], [0.172, 0.06], [0.178, -0.05], [0.196, -0.2], [0.21, -0.42], [0.222, -0.6], [0.228, -0.64]], 28, 0.8, true);
      kivrim(iz, 0.012, 11, 0.0, -0.6);
      p.izar = mesh(iz, bezM, hips); p.cloth.push(p.izar);
      const bel = new THREE.TorusGeometry(0.168, 0.015, 6, 26); bel.rotateX(Math.PI / 2); bel.scale(1, 1, 0.8); mesh(bel, bezM, hips, 0, 0.1, 0);
      // ridâ: iki hâli (omuzlar örtülü / ıztıbâ)
      p.ridaK = new THREE.Group(); p.ridaI = new THREE.Group(); sp.add(p.ridaK); sp.add(p.ridaI);
      mesh(rida(false), bezM, p.ridaK); mesh(rida(true), bezM, p.ridaI);
      p.ridaI.visible = false;
      p.rides = [p.ridaK.children[0], p.ridaI.children[0]];
      }
      // sağ kol ıztıbâda açık, değilse ridânın altında: kolları ayrıca örtmeye gerek yok
    } else {
      // başörtüsü: yüzü açık bırakan örtü ve omuzlara inen etek
      const ust = new THREE.SphereGeometry(0.122, 20, 10, 0, Math.PI * 2, 0, 0.95); ust.scale(0.95, 1.08, 1.04); mesh(ust, bezM, head, 0, 0.005, -0.008);
      const yan = new THREE.SphereGeometry(0.122, 20, 10, Math.PI * 0.72, Math.PI * 1.56, 0.95, 1.25); yan.scale(0.95, 1.08, 1.04); mesh(yan, bezM, head, 0, 0.005, -0.008);
      const pel = govde([[0.1, 0.0], [0.135, -0.08], [0.19, -0.16], [0.205, -0.21]], 24, 0.85, true); mesh(pel, bezM, neck, 0, 0.11, 0);
      // uzun, bol elbise: belden ayak bileğine (bacaklarla salınır)
      const et = govde([[0.17, 0.08], [0.2, -0.05], [0.235, -0.3], [0.26, -0.6], [0.28, -0.82], [0.285, -0.86]], 30, 0.82, true);
      kivrim(et, 0.016, 9, -0.05, -0.85);
      p.izar = mesh(et, bezM, hips); p.cloth.push(p.izar);
    }
    // eteğin bacak hareketini izlemesi için temel konumlar
    for (const m of p.cloth) { const a = m.geometry.attributes.position; if (a && a.array instanceof Float32Array) m.userData.base = a.array.slice(); }

    let phase = 0, ws = 0, rs = 0, idleT = 0, clock = 0;
    const st = { act: null, t: 0, dur: 1 };
    // yürüyüş döngüsü: adım uzunluğuna bağlı tempo (ayak kaymaz), topuk basışı, salınan bacakta diz bükümü,
    // leğende iniş-çıkış ve yana kayma, gövdede karşı dönüş, kollarda dirsekli salınım; dururken nefes, ağırlık aktarma ve etrafa bakınma
    function anim(dt, speed, incline) {
      clock += dt; incline = incline || 0;
      const wT = clamp(speed / 1.4, 0, 1), rT = clamp((speed - 2.4) / 1.6, 0, 1);
      ws += (wT - ws) * Math.min(1, dt * 7); rs += (rT - rs) * Math.min(1, dt * 5);
      const w = ws, run = rs, stride = 1.45 + run * 1.2;
      if (speed > 0.05) { phase += dt * Math.PI * 2 * speed / stride; idleT = 0; } else idleT += dt;
      const s = Math.sin(phase), c = Math.cos(phase), amp = (0.36 + 0.06 * Math.max(0, incline)) * w + 0.3 * run;
      // bacaklar
      p.L.th.rotation.x = -s * amp; p.R.th.rotation.x = s * amp;
      const swingL = Math.max(0, Math.sin(phase + 0.9)), swingR = Math.max(0, Math.sin(phase + 0.9 + Math.PI));
      p.L.kn.rotation.x = (swingL * (0.85 + 0.6 * run) + Math.max(0, -c) * 0.12) * w + 0.04;
      p.R.kn.rotation.x = (swingR * (0.85 + 0.6 * run) + Math.max(0, c) * 0.12) * w + 0.04;
      p.L.an.rotation.x = (-p.L.kn.rotation.x * 0.35 + Math.max(0, s) * 0.25 * w); p.R.an.rotation.x = (-p.R.kn.rotation.x * 0.35 + Math.max(0, -s) * 0.25 * w);
      // leğen: iki adımda bir iniş-çıkış, basan bacağa doğru kayma ve hafif yalpa
      const bob = (0.032 + 0.05 * run) * w * (1 - s * s) - 0.018 * w;
      hips.position.y = 0.95 + bob; hips.position.x = -c * 0.022 * w * (1 - run);
      hips.rotation.y = s * 0.09 * w; hips.rotation.z = c * 0.045 * w;
      // gövde: karşı dönüş, koşarken ve yokuşta öne eğilme
      sp.rotation.y = -s * 0.13 * w; sp.rotation.z = -c * 0.02 * w;
      sp.rotation.x = 0.02 * w + 0.2 * run + clamp(incline, -0.4, 0.5) * 0.45 * w;
      // baş: adımlarda sabit kalır, dururken etrafa bakınır, nefes alır
      const breathe = Math.sin(clock * 1.7) * 0.012, look = idleT > 2.5 ? Math.sin(clock * 0.31) * Math.sin(clock * 0.13 + 1) * 0.7 : 0;
      neck.rotation.y = s * 0.05 * w * -1 + look * (1 - w); neck.rotation.x = -sp.rotation.x * 0.5 + breathe * 0.5;
      p.head.rotation.x = -bob * 0.6; p.head.rotation.z = -hips.rotation.z * 0.5;
      // dururken: nefes, ağırlığı bir bacaktan ötekine aktarma
      if (w < 0.3) { const k = 1 - w / 0.3, shift = Math.sin(clock * 0.27); sp.rotation.x += breathe * k; hips.position.x += shift * 0.025 * k; hips.rotation.z += shift * 0.03 * k;
        p.L.kn.rotation.x += Math.max(0, shift) * 0.12 * k; p.R.kn.rotation.x += Math.max(0, -shift) * 0.12 * k; }
      // kollar: bacakların tersine salınır, öne gelirken dirsek bükülür; koşarken dirsekler 90°
      const asw = (0.42 + 0.25 * run) * w;
      let aL = s * asw, aR = -s * asw, eL = 0.18 + 0.2 * w + Math.max(0, -s) * 0.35 * w + 1.1 * run, eR = 0.18 + 0.2 * w + Math.max(0, s) * 0.35 * w + 1.1 * run;
      let zL = 0.07 + breathe, zR = -0.07 - breathe, lean = 0, kneeB = 0, yRot = 0;
      if (st.act) {
        st.t += dt; const t = clamp(st.t / st.dur, 0, 1), k = Math.sin(Math.PI * t);
        switch (st.act) {
          case 'at': aR = t < 0.45 ? -2.6 * (t / 0.45) : -2.6 + 3.0 * ((t - 0.45) / 0.55); eR = t < 0.45 ? 1.2 : 0.2; sp.rotation.y += (t < 0.45 ? 0.35 : -0.25) * k; break;
          case 'topla': lean = 0.9 * k; kneeB = 0.9 * k; aR = -0.5 * k; aL = -0.3 * k; eR = 0.3; break;
          case 'dua': aL = aR = -0.55; eL = eR = 1.55; zL = 0.25; zR = -0.25; neck.rotation.x = 0.12; break;
          case 'ic': aR = -0.55 * k - 0.1; eR = 2.2 * k; zR = -0.25 * k; neck.rotation.x = -0.25 * k; break;
          case 'selam': aR = -1.6 * k; eR = 0.25; zR = -0.35 * k; break;
          case 'cek': aL = aR = -0.9 + 0.5 * Math.sin(st.t * 6); eL = eR = 0.9 - 0.4 * Math.sin(st.t * 6); lean = 0.35 + 0.08 * Math.sin(st.t * 6); kneeB = 0.15; break;
          case 'uzan': yRot = 1; break;
          case 'otur': kneeB = 1.5; lean = -0.1; aL = aR = -0.4; eL = eR = 0.9; break;
          case 'bak': neck.rotation.y = Math.sin(st.t * 1.4) * 0.9; aR = -0.5 * k; eR = 1.4 * k; zR = -0.3; break;
        }
        if (t >= 1 && !['dua', 'uzan', 'cek', 'otur'].includes(st.act)) st.act = null;
      }
      p.AL.sh.rotation.set(aL, 0, zL); p.AR.sh.rotation.set(aR, 0, zR);
      p.AL.el.rotation.x = -eL; p.AR.el.rotation.x = -eR;
      if (lean) { sp.rotation.x += lean; p.L.th.rotation.x -= kneeB; p.R.th.rotation.x -= kneeB; p.L.kn.rotation.x += kneeB * 1.6; p.R.kn.rotation.x += kneeB * 1.6; hips.position.y -= 0.18 * kneeB; }
      // uzanma (Müzdelife'de gece): beden yere yatar
      g.rotation.x = -Math.PI / 2 * yRot; g.position.y = yRot ? 0.12 : 0;
      // etek/izâr bacakları izler
      for (const m of p.cloth) {
        const b = m.userData.base, a = m.geometry.attributes.position; if (!b) continue;
        const arr = a.array, la = p.L.th.rotation.x, ra = p.R.th.rotation.x;
        for (let i = 0; i < arr.length; i += 3) {
          const x = b[i], y = b[i + 1], z = b[i + 2], dn = Math.max(0, -y - 0.05);
          if (dn <= 0) { arr[i + 1] = y; arr[i + 2] = z; continue; }
          const wl = sstep(-0.12, 0.12, x), ang = la * wl + ra * (1 - wl);
          arr[i + 2] = z - Math.sin(ang) * dn * 0.8; arr[i + 1] = y + (1 - Math.cos(ang)) * dn * 0.5;
        }
        a.needsUpdate = true;
        if (w > 0.02 || st.act) m.geometry.computeVertexNormals();
      }
    }
    return {
      g, p, anim,
      act(name, dur) { st.act = name; st.t = 0; st.dur = dur || 1; },
      stop() { st.act = null; },
      get acting() { return st.act; },
      setIztiba(on) { if (p.ridaK) { p.ridaK.visible = !on; p.ridaI.visible = !!on; } },
      setHair(k) { if (p.hair) p.hair.scale.setScalar(k); },
    };
  }

  /* ---------- kalabalık: üç beden tipi, her biri iki parça (giysi + ten) ---------- */
  function kalabalik(mergeGeos) {
    const seg = 10;
    const tenParcalari = (woman, ihram) => {
      const L = [];
      const hg = new THREE.SphereGeometry(0.1, seg, 8); L.push([hg, [0, 1.64, 0.01], null, [0.93, 1.12, 1.02]]);
      if (!woman && ihram) { L.push([new THREE.SphereGeometry(0.07, 8, 6), [-0.19, 1.39, 0], null, [1, 0.9, 1]]); L.push([uzuv(0.048, 0.038, 0.5, 7), [-0.205, 1.38, 0], [0, 0, -0.06]]); }
      L.push([new THREE.SphereGeometry(0.045, 6, 5), [0.24, 0.84, 0.03], null, [0.7, 1.2, 1]]);
      L.push([new THREE.SphereGeometry(0.045, 6, 5), [-0.24, 0.84, 0.03], null, [0.7, 1.2, 1]]);
      if (!woman) { L.push([uzuv(0.045, 0.035, 0.32, 7), [0.09, 0.4, 0]]); L.push([uzuv(0.045, 0.035, 0.32, 7), [-0.09, 0.4, 0]]); }
      return mergeGeos(L);
    };
    const giysi = (woman, ihram) => {
      const L = [];
      if (woman) {
        L.push([govde([[0.06, 1.48], [0.2, 1.4], [0.2, 1.2], [0.2, 1.0], [0.25, 0.7], [0.28, 0.25], [0.29, 0.05]].map(([r, y]) => [r, y]).reverse(), seg, 0.8), [0, 0, 0]]);
        L.push([new THREE.SphereGeometry(0.125, seg, 6, 0, Math.PI * 2, 0, 0.95), [0, 1.645, -0.01], null, [0.95, 1.08, 1.04]]);
        L.push([new THREE.SphereGeometry(0.125, seg, 6, Math.PI * 0.72, Math.PI * 1.56, 0.95, 1.05), [0, 1.645, -0.01], null, [0.95, 1.08, 1.04]]);
        L.push([uzuv(0.05, 0.04, 0.55, 7), [0.215, 1.42, 0], [0, 0, 0.06]]); L.push([uzuv(0.05, 0.04, 0.55, 7), [-0.215, 1.42, 0], [0, 0, -0.06]]);
      } else if (ihram) {
        L.push([govde([[0.06, 1.47], [0.16, 1.44], [0.185, 1.35], [0.18, 1.1], [0.17, 1.02]].reverse(), seg, 0.7), [0, 0, 0]]);
        L.push([govde([[0.175, 1.05], [0.2, 0.9], [0.22, 0.6], [0.23, 0.32]].reverse(), seg, 0.8), [0, 0, 0]]);
        L.push([uzuv(0.055, 0.045, 0.22, 7), [0.205, 1.42, 0], [0, 0, 0.06]]);
        L.push([uzuv(0.042, 0.034, 0.3, 7), [0.22, 1.16, 0.02], [0, 0, 0.05]]);
      } else {
        L.push([govde([[0.06, 1.48], [0.18, 1.42], [0.19, 1.2], [0.2, 0.9], [0.23, 0.5], [0.25, 0.12]].reverse(), seg, 0.75), [0, 0, 0]]);
        L.push([new THREE.SphereGeometry(0.12, seg, 7, 0, Math.PI * 2, 0, 1.3), [0, 1.66, -0.01], null, [1, 0.95, 1.05]]);
        L.push([uzuv(0.05, 0.04, 0.55, 7), [0.215, 1.42, 0], [0, 0, 0.06]]); L.push([uzuv(0.05, 0.04, 0.55, 7), [-0.215, 1.42, 0], [0, 0, -0.06]]);
      }
      return mergeGeos(L);
    };
    return {
      ihram: { giysi: giysi(false, true), ten: tenParcalari(false, true) },
      erkek: { giysi: giysi(false, false), ten: tenParcalari(false, false) },
      kadin: { giysi: giysi(true, false), ten: tenParcalari(true, false) },
    };
  }

  return { oyuncu, kalabalik, M };
};
