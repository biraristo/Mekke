/*
 * Mekke 600+ — Bedir bölgesi (elle yazılır). Başlangıç noktası: Bedir kuyuları (23.7792 K, 38.7914 D).
 * Konumlar metre (x doğu, z güney). Savaş gösterilmez; yer, kuyular ve iki tarafın konakladığı yerler kartla anlatılır.
 * Kuyuların, karargâhın ve tarafların yerleri yaklaşıktır (temsilî).
 * Kaynaklar: Enfâl 8:7–12, 8:42; Âl-i İmrân 3:123; İbn Hişam, es-Sîre; Vâkıdî, el-Megâzî; TDV İslâm Ansiklopedisi, "Bedir Gazvesi".
 */
(globalThis.MEKKE_BOLGE_ICERIK = globalThis.MEKKE_BOLGE_ICERIK || {}).bedir = {
  baslangic: [['kuyular', 'Bedir kuyuları', 'Panayır yeri, su başı'], ['aris', 'Arîş', 'Karargâh gölgeliği'], ['udvedunya', 'Yakın yamaç', 'Medine tarafı'],
    ['udvekusva', 'Uzak yamaç', 'Mekke tarafı'], ['sehitlik', 'Bedir şehitliği', 'On dört şehit']],
  yerler: [
    { g: 'Bedir', id: 'kuyular', name: 'Bedir kuyuları', kind: 'Su başı', x: 0, z: 0, my: 6, view: [30, 40], look: [0, 0, 1],
      text: ["Mekke–Şam kervan yolunun Kızıldeniz kıyısına yakın kolunda, kuyuları olan bir konak ve panayır yeri. Her yıl Zilkade'de burada pazar kurulurdu.",
        "624'te (hicrî 2, 17 Ramazan) Müslümanlar kuyuların başını tuttu; suyun ellerinde olması savaşın gidişinde önemli oldu. Kuyuların sayısı ve yerleri temsilîdir."],
      src: 'İbn Hişam, es-Sîre; TDV, "Bedir Gazvesi".' },
    { g: 'Bedir', id: 'aris', name: 'Arîş', kind: 'Karargâh', x: 520, z: -380, my: 6, view: [560, -320], look: [520, -380, 2],
      text: ["Savaş yerine bakan bir tepecikte hurma dallarından yapılan gölgelik. Hz. Peygamber savaş boyunca burada dua etti (Enfâl 8:9). Sonradan yerine Arîş Mescidi yapıldı.",
        "Yeri yaklaşıktır; gölgelik temsilîdir."],
      src: 'Enfâl 8:9; İbn Hişam, es-Sîre; TDV, "Bedir Gazvesi".' },
    { g: 'Bedir', id: 'udvedunya', name: "el-Udvetü'd-dünyâ", kind: 'Yamaç', x: 1300, z: -1500, my: 6, view: [1360, -1420], look: [1300, -1500, 2],
      text: ["Vadinin Medine'ye bakan, yakın kenarı. Kur'an iki tarafın yerini böyle anlatır: 'Siz vadinin yakın kenarında, onlar uzak kenarındaydı; kervan ise sizden aşağıdaydı' (Enfâl 8:42).",
        "Yeri yaklaşıktır."],
      src: 'Enfâl 8:42; İbn Hişam, es-Sîre.' },
    { g: 'Bedir', id: 'udvekusva', name: "el-Udvetü'l-kusvâ", kind: 'Yamaç', x: -1800, z: 1900, my: 6, view: [-1730, 1830], look: [-1800, 1900, 2],
      text: ["Vadinin Mekke tarafındaki uzak kenarı; Kureyş ordusu kumulların ardında burada konakladı. Savaştan önceki gece yağan yağmur, Müslümanların tarafında kumu sıkılaştırdı, öbür tarafta zemini çamur yaptı (Enfâl 8:11).",
        "Yeri yaklaşıktır."],
      src: 'Enfâl 8:11, 8:42; İbn Hişam, es-Sîre.' },
    { g: 'Bedir', id: 'kervan', name: 'Kervanın geçtiği sahil yolu', kind: 'Yol', x: -6000, z: 1800, my: 6, view: [-5900, 1750], look: [-6000, 1800, 2],
      text: ["Ebû Süfyân'ın Şam'dan dönen büyük kervanı, Bedir'e yaklaşınca yolunu değiştirip sahile yakın yoldan Mekke'ye ulaştı. Kervanı korumak için yola çıkan Kureyş ordusu ise Bedir'e kadar geldi.",
        "Çizgi temsilîdir."],
      src: 'Enfâl 8:7; İbn Hişam, es-Sîre.' },
    { g: 'Bedir', id: 'sehitlik', name: 'Bedir şehitliği', kind: 'Mezarlık', x: -350, z: -250, my: 5, view: [-300, -200], look: [-350, -250, 1],
      text: ["Bedir'de şehit düşen on dört Müslüman burada defnedildi. Mezar taşlarının sayısı ve dizilişi temsilîdir."],
      src: 'İbn Hişam, es-Sîre; TDV, "Bedir Gazvesi".' },
  ],
  atlas: {
    etiketAd: { olculmus: 'ölçülmüş', kaynakta: 'kaynakta geçen', temsili: 'temsilî', yaklasik: 'yaklaşık' }, kabileler: [],
    kayitlar: [
      { id: 'b1', tur: 'kuyu', ad: 'Bedir kuyusu', sahip: '', yer: 'Vadinin ortası', kaynak: 'İbn Hişam, es-Sîre', etiket: 'yaklasik', xz: [40, 30], bilgi: 'Bedir\'in kuyularından biri. Müslümanlar kuyuların başını tutup bir havuz yaptı.' },
      { id: 'b2', tur: 'kuyu', ad: 'Bedir kuyusu (güney)', sahip: '', yer: 'Vadinin güneyi', kaynak: 'İbn Hişam, es-Sîre', etiket: 'temsili', xz: [-160, 220], bilgi: 'Bedir\'in kuyularından biri (yeri temsilî).' },
      { id: 'b3', tur: 'kuyu', ad: 'Bedir kuyusu (doğu)', sahip: '', yer: 'Vadinin doğusu', kaynak: 'İbn Hişam, es-Sîre', etiket: 'temsili', xz: [260, -90], bilgi: 'Bedir\'in kuyularından biri (yeri temsilî).' },
    ],
  },
  ayar: {
    merkez: { ad: 'Bedir', ile: "Bedir kuyularına", alan: { x: 0, z: 0, w: 60, d: 60 }, nerede: 'Bedir kuyuları' },
    koyler: [[0, 0]],
    vg: { s: 12, x0: -3000, z0: -3000, nx: 501, nz: 501 }, rl: 3000,
    uclar: { st: 110, xr: 1200, z0: -1200, z1: 1200, g: 380, n: 8 },
    ev: [-1200, 1200, 1200, 60, 70, 260],
    bos: [[520, -380, 70], [-350, -250, 40], [1300, -1500, 200], [-1800, 1900, 250]],
    vx: [-8000, 8000, -8000, 8000],
    develer: [[150, 200, 10, 0, 'herd'], [-1750, 1850, 18, 0, 'herd'], [1250, -1450, 12, 0, 'herd']],
    suruler: [[600, 700], [-900, -500]],
    esek: [60, 60],
    toplanma: [[60, 80, 30, 12]],
    hurma: { max: 600, g0: 30, g1: 420 },
    acilis: { x: -1300, z: 1800, alt: 1100, pitch: -0.45 },
    yapilar: [
      { t: 'golgelik', x: 520, z: -380 },
      { t: 'mezar', x: -350, z: -250, r: 9, n: 14 },
      { t: 'kamp', x: 1300, z: -1500, o: { tents: 6, camels: 20, fires: 2, r0: 16, r1: 60 } },
      { t: 'kamp', x: -1800, z: 1900, o: { tents: 22, camels: 40, fires: 6, r0: 30, r1: 120 } },
    ],
    giris: "Bedir: Mekke–Şam kervan yolunun sahile yakın kolunda, kuyuları olan bir panayır yeri. 624'teki Bedir Savaşı'nın geçtiği vadiyi, iki tarafın konakladığı yamaçları ve kuyuları gerçek arazisi üzerinde gezin. Savaş gösterilmez; yerler kartlarla anlatılır.",
  },
};
