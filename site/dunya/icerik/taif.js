/*
 * Mekke 600+ — Tâif bölgesi (elle yazılır). Başlangıç noktası: Tâif (21.2703 K, 40.4158 D).
 * Surun, bağların ve kampın yerleri yaklaşıktır (temsilî). Kişiler tasvir edilmez.
 * Kaynaklar: İbn Hişam, es-Sîre; Vâkıdî, el-Megâzî; TDV İslâm Ansiklopedisi, "Tâif", "Tâif Gazvesi".
 */
(globalThis.MEKKE_BOLGE_ICERIK = globalThis.MEKKE_BOLGE_ICERIK || {}).taif = {
  baslangic: [['sehir', 'Tâif', 'Sakîf yurdu'], ['sur', 'Sur', 'Kuşatılan şehir'], ['bag', "Utbe ve Şeybe'nin bağı", 'Addâs ve üzüm'], ['ordugah', 'Kuşatma ordugâhı', '630']],
  yerler: [
    { g: 'Tâif', id: 'sehir', name: 'Tâif', kind: 'Şehir', x: 0, z: 0, my: 8, view: [40, 60], look: [0, 0, 3],
      text: ["Mekke'nin güneydoğusunda, Serât dağlarının üstünde, yaklaşık 1.700 metre yükseklikte serin bir şehir. Sakîf kabilesinin yurduydu.",
        "Üzüm bağları, meyve bahçeleri ve tahılıyla bilinirdi; Mekkeli zenginlerin burada bağları vardı."],
      src: 'TDV, "Tâif".' },
    { g: 'Tâif', id: 'sur', name: 'Sur', kind: 'Savunma', x: 360, z: 0, my: 8, view: [430, 30], look: [360, 0, 4],
      text: ["Şehir taş surla çevriliydi; adının bu suru çevreleyen duvardan (tavf) geldiği de söylenir. 630'da Huneyn'den sonra Tâif yaklaşık iki hafta kuşatıldı; şehir alınmadan dönüldü, Sakîf ertesi yıl Medine'ye heyet göndererek Müslüman oldu.",
        "Surun çizgisi ve kapıları temsilîdir."],
      src: 'İbn Hişam, es-Sîre; TDV, "Tâif Gazvesi".' },
    { g: 'Tâif', id: 'bag', name: "Utbe ve Şeybe'nin bağı", kind: 'Bağ', x: -900, z: 1500, my: 6, view: [-850, 1560], look: [-900, 1500, 2],
      text: ["619'da Hz. Peygamber İslâm'ı anlatmak için Tâif'e geldi; kabul görmedi ve taşlanarak şehirden çıkarıldı. Rebîa'nın oğulları Utbe ve Şeybe'nin bağına sığındı.",
        "Bağ sahipleri, Ninovalı Hristiyan köleleri Addâs ile bir tabak üzüm gönderdi. Addâs'ın burada Müslüman olduğu anlatılır. Bağın yeri yaklaşıktır."],
      src: 'İbn Hişam, es-Sîre; TDV, "Tâif".' },
    { g: 'Tâif', id: 'ordugah', name: 'Kuşatma ordugâhı', kind: 'Konak yeri', x: -700, z: -900, my: 6, view: [-640, -840], look: [-700, -900, 2],
      text: ["630'daki kuşatmada ordunun konakladığı yer; okların menzili dışına çekilindi. Sonradan burada bir mescit yapıldı. Yeri yaklaşıktır."],
      src: 'Vâkıdî, el-Megâzî; TDV, "Tâif Gazvesi".' },
    { g: 'Tâif', id: 'vecc', name: 'Vecc vadisi', kind: 'Vadi', x: -250, z: 450, my: 6, view: [-200, 500], look: [-250, 450, 2],
      text: ["Tâif'in içinden geçen vadi; bahçeler ve bağlar bu vadinin suyuyla sulanırdı."],
      src: 'TDV, "Tâif".' },
  ],
  atlas: { etiketAd: { olculmus: 'ölçülmüş', kaynakta: 'kaynakta geçen', temsili: 'temsilî', yaklasik: 'yaklaşık' }, kabileler: [],
    kayitlar: [{ id: 'tk1', tur: 'kuyu', ad: 'Tâif kuyusu', sahip: 'Sakîf', yer: 'Şehrin içi', kaynak: 'TDV "Tâif"', etiket: 'temsili', xz: [-60, 90], bilgi: 'Şehrin kuyularından biri (yeri temsilî).' },
      { id: 'tk2', tur: 'kuyu', ad: 'Bağ kuyusu', sahip: '', yer: 'Bağların arası', kaynak: 'TDV "Tâif"', etiket: 'temsili', xz: [-860, 1440], bilgi: 'Bağları sulayan kuyu (yeri temsilî).' }] },
  ayar: {
    merkez: { ad: 'Tâif', ile: "Tâif'in ortasına", alan: { x: 0, z: 0, w: 30, d: 30 }, nerede: 'Tâif' },
    koyler: [[0, 0]],
    vg: { s: 12, x0: -3000, z0: -3000, nx: 501, nz: 501 }, rl: 3000,
    uclar: { st: 90, xr: 900, z0: -900, z1: 900, g: 420, n: 22 },
    ev: [-900, 900, 900, 200, 120, 330],
    bos: [[-900, 1500, 160], [-700, -900, 120]],
    vx: [-8000, 8000, -8000, 8000],
    develer: [[-700, -900, 16, 0, 'herd']],
    suruler: [[-1400, 600], [900, 1200], [1200, -900]],
    esek: [-40, 60],
    toplanma: [[0, 40, 40, 30]],
    acilis: { x: -1200, z: 1800, alt: 1000, pitch: -0.45 },
    yapilar: [
      { t: 'sur', x: 0, z: 0, r: 360, h: 5, kapilar: [0.2, 1.75, 3.3, 4.9] },
      { t: 'bag', x: -900, z: 1500, w: 140, d: 110, a: 0.3 }, { t: 'bag', x: -1150, z: 1250, w: 120, d: 90, a: 0.2 },
      { t: 'bag', x: 700, z: 900, w: 160, d: 100, a: -0.4 }, { t: 'bag', x: -600, z: 700, w: 120, d: 80, a: 0.1 },
      { t: 'bag', x: 950, z: -500, w: 130, d: 90, a: 0.6 }, { t: 'bag', x: -1500, z: -200, w: 150, d: 100, a: -0.2 },
      { t: 'kamp', x: -700, z: -900, o: { tents: 20, camels: 26, fires: 5, r0: 25, r1: 110 } },
    ],
    giris: "Tâif: Serât dağlarının üstünde, bağları ve bahçeleriyle serin bir şehir; Sakîf kabilesinin yurdu. 619'daki Tâif yolculuğunun ve 630'daki kuşatmanın geçtiği yerleri gezin.",
  },
};
