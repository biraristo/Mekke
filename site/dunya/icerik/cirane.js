/*
 * Mekke 600+ — Ci'râne ve Huneyn bölgesi (elle yazılır). Başlangıç noktası: Ci'râne (21.5690 K, 39.9480 D).
 * Huneyn vadisinin tam yeri tartışmalıdır; burada Mekke–Tâif yönünde, Ci'râne'nin yaklaşık 16 km güneydoğusunda gösterilir.
 * Kaynaklar: Tevbe 9:25–26; İbn Hişam, es-Sîre; Vâkıdî, el-Megâzî; TDV İslâm Ansiklopedisi, "Ci'râne", "Huneyn Gazvesi".
 */
(globalThis.MEKKE_BOLGE_ICERIK = globalThis.MEKKE_BOLGE_ICERIK || {}).cirane = {
  baslangic: [['cirane', "Ci'râne", 'Umre için ihram yeri'], ['ganimet', 'Paylaştırma yeri', 'Develer ve koyunlar'], ['huneyn', 'Huneyn vadisi', 'Mekke–Tâif yolu']],
  yerler: [
    { g: "Ci'râne", id: 'cirane', name: "Ci'râne", kind: 'Su başı', x: 0, z: 0, my: 6, view: [25, 30], look: [0, 0, 1],
      text: ["Mekke ile Tâif arasında, Harem sınırının dışındaki su başı. 630'da (hicrî 8) Huneyn ve Tâif'ten dönülünce burada konaklandı.",
        "Buradan umre için ihrama girildi; bu yüzden Ci'râne, Mekke'de bulunanların umre için ihrama girdiği yerlerden biridir. Burada 'Umre için ihrama gir' diyebilirsiniz."],
      src: 'Buhârî, Umre 3; TDV, "Ci\'râne".' },
    { g: "Ci'râne", id: 'ganimet', name: 'Paylaştırma yeri', kind: 'Konak yeri', x: 350, z: 300, my: 6, view: [420, 360], look: [350, 300, 2],
      text: ["Huneyn'de ele geçen çok sayıda deve ve koyun burada toplandı ve paylaştırıldı. Kaynaklar binlerce deveden ve on binlerce koyundan söz eder.",
        "Esirler, Hevâzin heyetinin isteği üzerine burada serbest bırakıldı. Kampın yeri ve düzeni temsilîdir."],
      src: 'İbn Hişam, es-Sîre; Vâkıdî, el-Megâzî.' },
    { g: 'Huneyn', id: 'huneyn', name: 'Huneyn vadisi', kind: 'Vadi', x: 12623, z: 9897, my: 8, view: [12523, 9767], look: [12623, 9897, 2],
      text: ["Mekke ile Tâif arasındaki dar vadi. 630'da Mekke'nin fethinden birkaç hafta sonra, Hevâzin ve Sakîf kabileleriyle burada savaşıldı.",
        "Pusuya düşen ordunun önce dağıldığını, sonra toparlandığını Kur'an anlatır: 'Huneyn gününde çokluğunuz sizi böbürlendirmişti…' (Tevbe 9:25–26). Vadinin tam yeri tartışmalıdır; burada yaklaşık gösterilmiştir."],
      src: 'Tevbe 9:25–26; İbn Hişam, es-Sîre; TDV, "Huneyn Gazvesi".' },
  ],
  atlas: { etiketAd: { olculmus: 'ölçülmüş', kaynakta: 'kaynakta geçen', temsili: 'temsilî', yaklasik: 'yaklaşık' }, kabileler: [],
    kayitlar: [{ id: 'ck', tur: 'kuyu', ad: "Ci'râne kuyusu", sahip: '', yer: "Ci'râne'nin ortası", kaynak: 'TDV "Ci\'râne"', etiket: 'yaklasik', xz: [18, 12], bilgi: "Ci'râne'nin tatlı suyuyla bilinen kuyusu." }] },
  ayar: {
    merkez: { ad: "Ci'râne", ile: "Ci'râne'ye", alan: { x: 0, z: 0, w: 30, d: 30 }, nerede: "Ci'râne" },
    vg: { s: 12, x0: -2500, z0: -2500, nx: 418, nz: 418 }, rl: 2500,
    uclar: { st: 200, xr: 0, z0: 0, z1: 0, g: 0, n: 0 },
    ev: [-1, 1, 1, 0, 1, 0],
    vx: [-6000, 16000, -6000, 13000],
    develer: [[380, 330, 90, 0, 'herd'], [200, 500, 40, 0, 'herd']],
    suruler: [[500, 250], [250, 480], [600, 450], [420, 600], [150, 350]],
    toplanma: [],
    acilis: { x: -1200, z: 2000, alt: 1100, pitch: -0.45 },
    mikat: { x: 0, z: 0, r: 140, ad: "Ci'râne", umre: true },
    yapilar: [
      { t: 'agac', pts: [[-40, 30], [30, -50]] },
      { t: 'kamp', x: 350, z: 300, o: { tents: 18, camels: 30, fires: 4, r0: 30, r1: 150 } },
    ],
    giris: "Ci'râne ve Huneyn: Mekke ile Tâif arasındaki vadiler. 630'da Huneyn'den sonra ganimetlerin paylaştırıldığı ve umre için ihrama girilen Ci'râne'yi, güneydoğudaki Huneyn vadisini gezin.",
  },
};
