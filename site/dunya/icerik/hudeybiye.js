/*
 * Mekke 600+ — Hudeybiye bölgesi (elle yazılır). Başlangıç noktası: Hudeybiye (bugün eş-Şümeysî; 21.444 K, 39.611 D).
 * Konumlar metre (x doğu, z güney); kuyu, ağaç ve kampın yerleri yaklaşıktır.
 * Kaynaklar: Fetih 48:1–29; Buhârî, Şurût 15; İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, "Hudeybiye Antlaşması".
 */
(globalThis.MEKKE_BOLGE_ICERIK = globalThis.MEKKE_BOLGE_ICERIK || {}).hudeybiye = {
  baslangic: [['kuyu', 'Hudeybiye kuyusu', 'Kampın su başı'], ['secere', 'Rıdvân ağacı', 'Biat edilen ağaç'], ['kamp', 'Konak yeri', 'Kurbanlık develer'], ['sinir', 'Harem sınırı', 'Mekke yönü']],
  yerler: [
    { g: 'Hudeybiye', id: 'kuyu', name: 'Hudeybiye kuyusu', kind: 'Su başı', x: 0, z: 0, my: 5, view: [25, 25], look: [0, 0, 1],
      text: ["628'de (hicrî 6) umre niyetiyle ihramlı gelen yaklaşık 1.400 Müslüman, Mekke'ye girmeleri engellenince burada konakladı. Suyu azalan kuyunun suyunun çoğaldığı rivayet edilir.",
        "Kuyunun yeri yaklaşıktır."],
      src: 'Buhârî, Şurût 15; İbn Hişam, es-Sîre.' },
    { g: 'Hudeybiye', id: 'secere', name: 'Rıdvân ağacı', kind: 'Ağaç (şecere)', x: 240, z: -160, my: 6, view: [270, -120], look: [240, -160, 3],
      text: ["Hz. Osman'ın öldürüldüğü haberi gelince Müslümanlar bir ağacın altında biat etti. Kur'an bu biatı anar: 'Ağacın altında sana biat ettiklerinde Allah müminlerden razı oldu' (Fetih 48:18). Bu yüzden Rıdvân Biatı denir.",
        "Ağaç sonradan kesildi; buradaki yeri ve biçimi temsilîdir."],
      src: 'Fetih 48:18; Buhârî, Megâzî 35; TDV, "Bey\'atürrıdvân".' },
    { g: 'Hudeybiye', id: 'kamp', name: 'Konak yeri', kind: 'Kamp', x: -350, z: 250, my: 6, view: [-300, 300], look: [-350, 250, 2],
      text: ["Kafile kurbanlık develeriyle (hedy) gelmişti. Antlaşmaya göre o yıl Mekke'ye girilmeden dönülecek, ertesi yıl üç gün için umreye gelinecekti.",
        "Kurbanlar burada kesildi, saçlar burada tıraş edildi ve ihramdan burada çıkıldı. Kampın yeri ve düzeni temsilîdir."],
      src: 'İbn Hişam, es-Sîre; TDV, "Hudeybiye Antlaşması".' },
    { g: 'Hudeybiye', id: 'antlasma', name: 'Hudeybiye Antlaşması', kind: 'Olay', x: 60, z: 80, my: 5, view: [100, 120], look: [60, 80, 1],
      text: ["Kureyş adına Süheyl b. Amr ile yapılan antlaşma: on yıl savaş yapılmayacak, Müslümanlar ertesi yıl umreye gelecek, isteyen kabileler iki taraftan biriyle anlaşabilecekti.",
        "Şartlar ilk bakışta ağır görünse de Kur'an bu antlaşmayı 'apaçık bir fetih' diye anar (Fetih 48:1). Barış döneminde İslâm hızla yayıldı."],
      src: 'Fetih 48:1; Buhârî, Şurût 15; TDV, "Hudeybiye Antlaşması".' },
    { g: 'Hudeybiye', id: 'sinir', name: 'Harem sınırı', kind: 'Sınır', x: 1500, z: 100, my: 8, view: [1430, 120], look: [1500, 100, 3],
      text: ["Hudeybiye Harem sınırındadır; bir kısmı Harem'in içinde, bir kısmı dışında sayılır. Sınır taşlarının buradaki yerleri temsilîdir."],
      src: 'Ezrakî, Ahbâru Mekke; TDV, "Harem".' },
  ],
  atlas: { etiketAd: { olculmus: 'ölçülmüş', kaynakta: 'kaynakta geçen', temsili: 'temsilî', yaklasik: 'yaklaşık' }, kabileler: [],
    kayitlar: [{ id: 'hk', tur: 'kuyu', ad: 'Hudeybiye kuyusu', sahip: '', yer: 'Konak yerinin ortası', kaynak: 'Buhârî, Şurût 15', etiket: 'yaklasik', xz: [12, 10], bilgi: 'Kafilenin su aldığı kuyu.' }] },
  ayar: {
    merkez: { ad: 'Hudeybiye', ile: "Hudeybiye'ye", alan: { x: 0, z: 0, w: 30, d: 30 }, nerede: 'Hudeybiye kuyusu' },
    vg: { s: 12, x0: -2500, z0: -2500, nx: 418, nz: 418 }, rl: 2500,
    uclar: { st: 200, xr: 0, z0: 0, z1: 0, g: 0, n: 0 },
    ev: [-1, 1, 1, 0, 1, 0],
    vx: [-8000, 8000, -8000, 8000],
    develer: [[-330, 280, 70, 0, 'herd']],
    toplanma: [],
    acilis: { x: -1100, z: 1700, alt: 1000, pitch: -0.45 },
    mikat: { x: 0, z: 0, r: 120, ad: 'Hudeybiye', umre: true },
    yapilar: [
      { t: 'agac', pts: [[240, -160]] },
      { t: 'kamp', x: -350, z: 250, o: { tents: 26, camels: 30, fires: 5, r0: 25, r1: 140 } },
      { t: 'alem', pts: [[1500, 100], [1480, -260], [1530, 460]] },
    ],
    giris: "Hudeybiye: Mekke'nin batısında, Harem sınırındaki su başı. 628'de umreye gelen Müslümanlar burada durduruldu; Rıdvân Biatı ve Hudeybiye Antlaşması burada oldu.",
  },
};
