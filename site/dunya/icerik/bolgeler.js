/*
 * Mekke 600+ — Bölgeler ve Hicaz haritası (elle yazılır).
 *
 * Her bölge ayrı bir 3D dünyadır; yalnız seçilen bölgenin verisi yüklenir.
 * Hicaz haritası bölgeler arası geçiş ekranıdır: mîkatlar, Harem sınırları, yol durakları ve
 * önemli olayların yerleri burada kart olarak durur (3D sahnesi olmayanlar yalnız kart).
 *
 * Konum etiketi (docs/ICERIK_KURALLARI.md):
 *   'olculmus'  — yeri bugün bellidir (şehir, mescit, dağ)
 *   'kaynakta'  — kaynaklarda geçen yer, bugünkü karşılığı kabul görmüş
 *   'yaklasik'  — kaynaklarda geçer ama tam yeri tartışmalı; haritada yaklaşık gösterilir
 * Savaş yerlerinde çarpışma gösterilmez; yer, yıl ve olay kartla anlatılır.
 */
globalThis.MEKKE_BOLGELER = {
  // 3D dünyası olan bölgeler. lat/lon: dünyanın başlangıç noktası (0,0)
  bolgeler: {
    mekke: { ad: 'Mekke', alt: 'Kâbe, Harem, hac mekânları', lat: 21.42250, lon: 39.82621,
      veri: ['data/dem.js', 'data/routes.js'],
      bilgi: "Kâbe'nin bulunduğu vadi şehri. Kureyş'in yurdu, hac ve ticaret merkezi." },
    medine: { ad: 'Medine', alt: 'Mescid-i Nebevî, Kubâ, Uhud', lat: 24.46720, lon: 39.61110,
      veri: ['data/medine/dem.js', 'data/medine/routes.js', 'icerik/medine.js'],
      bilgi: "Hicret'ten önceki adı Yesrib. Harralar (kara lav taşı düzlükleri) arasında, hurmalıkları ve kuyularıyla bir vaha şehri." },
    bedir: { ad: 'Bedir', alt: 'Kuyular, iki yamaç, Arîş', lat: 23.7792, lon: 38.7914,
      veri: ['data/bedir/dem.js', 'data/bedir/routes.js', 'icerik/bedir.js'], bilgi: "Kuyuları olan panayır yeri; 624'te Bedir Savaşı." },
    hudeybiye: { ad: 'Hudeybiye', alt: 'Rıdvân ağacı, antlaşma', lat: 21.4440, lon: 39.6110,
      veri: ['data/hudeybiye/dem.js', 'data/hudeybiye/routes.js', 'icerik/hudeybiye.js'], bilgi: "Harem sınırındaki su başı; 628'de Rıdvân Biatı ve Hudeybiye Antlaşması." },
    cirane: { ad: "Ci'râne", alt: 'Umre ihramı, Huneyn vadisi', lat: 21.5617, lon: 40.0255,
      veri: ['data/cirane/dem.js', 'data/cirane/routes.js', 'icerik/cirane.js'], bilgi: "Harem dışındaki su başı; 630'da Huneyn'den sonra umre buradan yapıldı." },
    taif: { ad: 'Tâif', alt: 'Sur, bağlar, Sakîf yurdu', lat: 21.2703, lon: 40.4158,
      veri: ['data/taif/dem.js', 'data/taif/routes.js', 'icerik/taif.js'], bilgi: "Serât dağlarında, bağları ve bahçeleriyle serin şehir; Sakîf'in yurdu." },
  },
  // haritadaki genel bölge adları (yalnız yön bulmak için; sınırları kesin değildir)
  adlar: [
    { ad: 'Kızıldeniz', tur: 'deniz', lat: 22.15, lon: 38.72 },
    { ad: 'Tihâme', tur: 'ova', lat: 22.75, lon: 39.22 },
    { ad: 'Hicaz dağları', tur: 'dag', lat: 23.35, lon: 39.62 },
    { ad: 'Serât', tur: 'dag', lat: 20.75, lon: 40.62 },
    { ad: 'Harretü Rahât', tur: 'ova', lat: 22.85, lon: 40.25 },
    { ad: 'Necid yönü →', tur: 'yon', lat: 23.6, lon: 41.45 },
  ],
  // haritada yolculuk süresi hesabı: kervan günde yaklaşık 40 km
  kervanKmGun: 40,
  // haritadaki yerler. bolge: dokununca o 3D dünyaya gider (yer: o dünyadaki gezi noktası)
  yerler: [
    { id: 'mekke', ad: 'Mekke', tur: 'sehir', lat: 21.42250, lon: 39.82621, etiket: 'olculmus', bolge: 'mekke' },
    { id: 'medine', ad: 'Medine', tur: 'sehir', lat: 24.46720, lon: 39.61110, etiket: 'olculmus', bolge: 'medine' },
    { id: 'taif', ad: 'Tâif', tur: 'sehir', lat: 21.2703, lon: 40.4158, etiket: 'olculmus', bolge: 'taif',
      bilgi: "Sakîf kabilesinin serin dağ şehri; bağları ve bahçeleriyle bilinir. 619'da Tâif yolculuğu, 630'da Tâif kuşatması.", kaynak: 'TDV İslâm Ansiklopedisi, "Tâif"' },

    // mîkatlar: hacı ve umreci buradan ihramsız geçemez
    { id: 'zulhuleyfe', ad: 'Zülhuleyfe', tur: 'mikat', lat: 24.4136, lon: 39.5431, etiket: 'olculmus', bolge: 'medine', yer: 'zulhuleyfe',
      bilgi: "Medine yönünden gelenlerin mîkatı. Bugün Âbâr Ali diye bilinir; Mekke'ye en uzak mîkattır.", kaynak: 'Buhârî, Hac 7; TDV İslâm Ansiklopedisi, "Mîkāt"' },
    { id: 'cuhfe', ad: 'Cuhfe', tur: 'mikat', lat: 22.705, lon: 39.142, etiket: 'kaynakta',
      bilgi: "Şam ve Mısır yönünden gelenlerin mîkatı; Râbiğ'in yakınında. Mekke'ye yaklaşık 180 km.", kaynak: 'Buhârî, Hac 7; Saudipedia, "Miqat al-Juhfah"' },
    { id: 'karn', ad: "Karnü'l-Menâzil", tur: 'mikat', lat: 21.633, lon: 40.429, etiket: 'kaynakta',
      bilgi: "Necid ve Tâif yönünden gelenlerin mîkatı. Bugün es-Seyl el-Kebîr.", kaynak: 'Buhârî, Hac 7; TDV İslâm Ansiklopedisi, "Mîkāt"' },
    { id: 'yelemlem', ad: 'Yelemlem', tur: 'mikat', lat: 20.518, lon: 39.870, etiket: 'kaynakta',
      bilgi: "Yemen yönünden gelenlerin mîkatı; Mekke'nin yaklaşık 100 km güneybatısında.", kaynak: 'Buhârî, Hac 7' },
    { id: 'zatuirk', ad: 'Zâtu Irk', tur: 'mikat', lat: 21.94, lon: 40.42, etiket: 'yaklasik',
      bilgi: "Irak yönünden gelenlerin mîkatı; Mekke'nin yaklaşık 90 km kuzeydoğusunda (bugün ed-Darîbe yakını).", kaynak: 'Ebû Dâvûd, Menâsik 9; Saudipedia, "Miqat Dhat Irq"' },

    // Harem sınırı noktaları (Mekke)
    { id: 'tenim', ad: "Ten'îm", tur: 'harem', lat: 21.4757, lon: 39.7883, etiket: 'olculmus', bolge: 'mekke', yer: 'tenim',
      bilgi: "Harem'in Mekke'ye en yakın sınırı (Medine yolu üzerinde). Mekke'de bulunanlar umre için ihrama burada, Harem'in dışında girer. Bugün Mescid-i Âişe buradadır.", kaynak: 'TDV İslâm Ansiklopedisi, "Harem"' },
    { id: 'hudeybiye', ad: 'Hudeybiye', tur: 'olay', yil: 628, lat: 21.444, lon: 39.611, etiket: 'kaynakta', bolge: 'hudeybiye',
      bilgi: "Harem sınırında, Cidde yolunda. 628'de umre için gelen Müslümanlar burada durduruldu; Rıdvân Biatı ve Hudeybiye Antlaşması burada oldu. Bugün eş-Şümeysî.", kaynak: 'İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, "Hudeybiye Antlaşması"' },
    { id: 'cirane', ad: "Ci'râne", tur: 'harem', yil: 630, lat: 21.5617, lon: 40.0255, etiket: 'kaynakta', bolge: 'cirane',
      bilgi: "Harem sınırında. 630'da Huneyn'den sonra ganimetler burada paylaştırıldı; buradan umre için ihrama girildi.", kaynak: 'TDV İslâm Ansiklopedisi, "Ci\'râne"' },

    // Mekke'ye yakın olay yerleri
    { id: 'merruzzahran', ad: 'Merrüzzahrân', tur: 'olay', yil: 630, lat: 21.617, lon: 39.700, etiket: 'kaynakta',
      bilgi: "Bugünkü Vâdî Fâtıma. 630'da Fetih için gelen ordu burada konakladı; geceleyin yakılan binlerce ateş Mekke'den görüldü.", kaynak: 'İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, "Mekke\'nin Fethi"' },
    { id: 'huneyn', ad: 'Huneyn', tur: 'savas', yil: 630, lat: 21.48, lon: 40.07, etiket: 'yaklasik', bolge: 'cirane', yer: 'huneyn',
      bilgi: "Mekke ile Tâif arasındaki vadi. 630'da Hevâzin ve Sakîf ile yapılan Huneyn Savaşı (Tevbe 9:25). Tam yeri tartışmalıdır.", kaynak: 'Tevbe 9:25; İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, "Huneyn Gazvesi"' },
    { id: 'nahle', ad: 'Batn-ı Nahle', tur: 'olay', yil: 619, lat: 21.62, lon: 40.25, etiket: 'yaklasik',
      bilgi: "Mekke ile Tâif arasındaki vadi. Tâif dönüşünde burada Kur'an okunurken bir grup cinin dinlediği anlatılır (Ahkâf 46:29; Cin sûresi).", kaynak: 'Ahkâf 46:29; İbn Hişam, es-Sîre' },
    { id: 'ukaz', ad: 'Ukâz', tur: 'olay', lat: 21.62, lon: 40.53, etiket: 'yaklasik',
      bilgi: "Arabistan'ın en büyük panayırı; Zilkadenin ilk yirmi gününde kurulurdu. Şairler burada yarışırdı.", kaynak: 'TDV İslâm Ansiklopedisi, "Ukâz"' },

    // Mekke–Medine yolu (kuzeye doğru)
    { id: 'reci', ad: "Recî'", tur: 'olay', yil: 625, lat: 21.75, lon: 39.55, etiket: 'yaklasik',
      bilgi: "Usfân ile Mekke arasında, Hedde yakınındaki su başı. 625'te Recî' olayı burada yaşandı.", kaynak: 'İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, "Recî Vak\'ası"' },
    { id: 'usfan', ad: 'Usfân', tur: 'durak', lat: 21.92, lon: 39.36, etiket: 'kaynakta',
      bilgi: "Mekke–Medine yolunda kuyuları olan konak yeri, Mekke'ye yaklaşık 80 km. Korku namazının ilk kılındığı yerlerden biri olarak anılır.", kaynak: 'TDV İslâm Ansiklopedisi, "Usfân"' },
    { id: 'kudeyd', ad: 'Kudeyd', tur: 'durak', yil: 622, lat: 22.35, lon: 39.12, etiket: 'yaklasik',
      bilgi: "Mekke–Medine yolunda konak yeri. Hicret yolculuğunda Ümmü Ma'bed'in çadırı bu çevrede anlatılır.", kaynak: 'İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, "Ümmü Ma\'bed"' },
    { id: 'gadir', ad: 'Gadîr-i Hum', tur: 'durak', yil: 632, lat: 22.76, lon: 39.20, etiket: 'yaklasik',
      bilgi: "Cuhfe yakınında bir su birikintisi. Veda Haccı dönüşünde burada konaklanıp hutbe okundu.", kaynak: 'TDV İslâm Ansiklopedisi, "Gadîr-i Hum"' },
    { id: 'ebva', ad: 'Ebvâ', tur: 'durak', yil: 577, lat: 23.07, lon: 39.10, etiket: 'yaklasik',
      bilgi: "Râbiğ bölgesinde, Mekke–Medine yolu üzerinde bir köy. Hz. Âmine burada vefat etti ve defnedildi. 623'te ilk gazve (Ebvâ) buraya yapıldı.", kaynak: 'İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, "Âmine"' },
    { id: 'bedir', ad: 'Bedir', tur: 'savas', yil: 624, lat: 23.780, lon: 38.791, etiket: 'olculmus', bolge: 'bedir',
      bilgi: "Medine'nin yaklaşık 150 km güneybatısında, kuyuları olan bir panayır yeri. 624'te Bedir Savaşı burada oldu (Âl-i İmrân 3:123; Enfâl sûresi).", kaynak: 'Âl-i İmrân 3:123; İbn Hişam, es-Sîre; TDV İslâm Ansiklopedisi, "Bedir Gazvesi"' },

    // Medine'deki yerler (haritada; 3D dünyada da gezi noktası)
    { id: 'kuba', gizli: true, ad: 'Kubâ', tur: 'mescit', yil: 622, lat: 24.4393, lon: 39.6172, etiket: 'olculmus', bolge: 'medine', yer: 'kuba' },
    { id: 'uhud', gizli: true, ad: 'Uhud', tur: 'savas', yil: 625, lat: 24.5017, lon: 39.6136, etiket: 'olculmus', bolge: 'medine', yer: 'uhud' },
    { id: 'hendek', gizli: true, ad: 'Hendek', tur: 'savas', yil: 627, lat: 24.4780, lon: 39.5990, etiket: 'kaynakta', bolge: 'medine', yer: 'hendek' },
  ],
  // ana yol ve Hicret yolu: ara noktalar; çizgiler arazi üzerinden hesaplanır (tools/terrain/06_hicaz.py)
  yollar: {
    medineyolu: { ad: 'Mekke–Medine yolu', nokta: ['mekke', 'merruzzahran', 'usfan', 'kudeyd', 'cuhfe', 'ebva', [23.95, 39.25], [24.25, 39.45], 'zulhuleyfe', 'medine'] },
    bedir: { ad: 'Bedir yolu', nokta: ['medine', 'zulhuleyfe', [24.05, 39.15], 'bedir'] },
    taif: { ad: 'Tâif yolu', nokta: ['mekke', 'cirane', 'huneyn', 'nahle', 'karn', 'taif'] },
    hicret: { ad: 'Hicret yolu (temsilî)', temsili: true, nokta: [[21.377, 39.850], [21.30, 39.45], [21.60, 39.20], 'kudeyd', [22.95, 38.95], [23.60, 38.75], [24.20, 39.20], 'kuba'] },
  },
};
