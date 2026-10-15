/*
 * Mekke 600+ — Şehir atlası verisi ("Belgelenmiş Mekke" katmanı)
 *
 * Bu dosya elle yazılır (üretilmez). Metinler burada, çizim kodu app.js'te.
 * Koordinatlar: metre, Kâbe merkez; x doğu, z güney (oyunun koordinatları).
 *
 * Etiketler:
 *   olculmus      bugün de yeri bilinen, haritadan ölçülebilen
 *   kaynakta      klasik bir kaynak tarif ediyor, konum yaklaşık
 *   temsili       kaynak yok ya da çok genel; örnek olarak gösteriliyor
 *
 * Kabile bölgeleri kesin sınır DEĞİLDİR: Ezrakî evleri "falanın evinin yanında"
 * diye tarif eder. Çokgenler bu tariflerin oyundaki yaklaşık karşılığıdır.
 * Konumlar başka projelerin (SirahMaps, Bin İmâd) haritalarından alınmamıştır.
 *
 * Kaynak kısaltmaları:
 *   EZ   = Ezrakî, Ahbâru Mekke, nşr. Melhas (shamela.ws/book/9621)
 *   ID   = İbnü'd-Diyâ, Târîh Mekke (shamela.ws/book/5539)
 *   TDV  = TDV İslâm Ansiklopedisi
 */
globalThis.MEKKE_ATLAS = {
  etiketAd: { olculmus: 'ölçülmüş', kaynakta: 'kaynakta geçen', temsili: 'temsilî' },

  // ---- Kureyş kollarının mahalleleri (ribâ') -------------------------------
  kabileler: [
    { id: 'hasim', ad: 'Hâşim ve Abdülmuttalib oğulları', kisa: 'Hâşim', renk: '#3f8f5a',
      bilgi: "Doğu yamacı: Ebû Kubeys'in eteği, Şi'b Ebî Tâlib ve Sûku'l-Leyl çevresi. Hacılara su ve yemek (sikâye, rifâde) bu kolun göreviydi.",
      kaynak: 'EZ s. 616–617; TDV "Mekke"', etiket: 'kaynakta',
      poly: [[175, -40], [300, -60], [470, -150], [600, -230], [590, -380], [430, -400], [300, -330], [190, -230]] },
    { id: 'abdsems', ad: 'Abdşems ve Ümeyye oğulları', kisa: 'Abdşems', renk: '#a0552f',
      bilgi: "Yukarı Mekke (Ma'lâ): hacı yolu üzerinde Ebû Süfyân ve Utbe'nin evleri. Savaşta komuta (kıyâde) bu koldaydı.",
      kaynak: 'EZ s. 618–626', etiket: 'kaynakta',
      poly: [[60, -410], [230, -400], [330, -560], [360, -830], [230, -900], [80, -760], [20, -560]] },
    { id: 'muttalib', ad: 'Muttalib oğulları', kisa: 'Muttalib', renk: '#5f9a3c',
      bilgi: "Yukarı Mekke'de Şi'b İbn Âmir'in ağzı (Dâr Kays b. Mahreme). Hâşim oğullarının yakın müttefiki.",
      kaynak: 'EZ s. 618', etiket: 'kaynakta',
      poly: [[330, -560], [470, -520], [520, -700], [400, -800], [360, -760]] },
    { id: 'nevfel', ad: 'Nevfel oğulları', kisa: 'Nevfel', renk: '#7a6aa8',
      bilgi: "Harem'in kuzey kenarı, Merve'ye doğru (Dâr Cübeyr b. Mut'im, Huzâalı Hayra'nın evine bitişik).",
      kaynak: 'EZ s. 630, 638', etiket: 'kaynakta',
      poly: [[20, -70], [95, -85], [80, -260], [25, -290], [0, -160]] },
    { id: 'zuhre', ad: 'Zühre oğulları ve müttefikleri', kisa: 'Zühre', renk: '#b0457a',
      bilgi: "Merve çevresi ve Safâ–Merve arası (Sayadila).",
      kaynak: 'EZ s. 638–639', etiket: 'kaynakta',
      poly: [[95, -85], [175, -40], [190, -230], [160, -420], [60, -410], [80, -260]] },
    { id: 'esed', ad: 'Esed b. Abdüluzzâ', kisa: 'Esed', renk: '#c48a2a',
      bilgi: "Harem'in kuzeyi; Hakîm b. Hizâm'ın evi ve Hz. Hatice'nin evi (Attârlar sokağı, Merve'ye yakın).",
      kaynak: 'EZ s. 628–629; TDV "Hatice"', etiket: 'kaynakta',
      poly: [[-70, -90], [20, -70], [0, -160], [25, -290], [-20, -380], [-110, -330], [-100, -200]] },
    { id: 'abduddar', ad: 'Abdüddâr oğulları', kisa: 'Abdüddâr', renk: '#3c6f9e',
      bilgi: "Harem'in kuzeybatısı: Dâru'n-Nedve. Kâbe'nin anahtarı (hicâbe) ve sancak (livâ) bu koldaydı.",
      kaynak: 'EZ s. 635; TDV "Dâru\'n-Nedve"', etiket: 'kaynakta',
      poly: [[-210, -30], [-55, -25], [-70, -90], [-100, -200], [-200, -190]] },
    { id: 'adi', ad: 'Adî b. Ka\'b', kisa: 'Adî', renk: '#4f8f8f',
      bilgi: "Kuzeybatı ve yukarı: Kedâ geçidinin üstünde hakları vardı; Hattâb b. Nüfeyl ailesinin evleri Nedve tarafında.",
      kaynak: 'EZ s. 645', etiket: 'kaynakta',
      poly: [[-200, -190], [-100, -200], [-110, -330], [-20, -380], [-60, -600], [-200, -620], [-260, -400]] },
    { id: 'sehm', ad: 'Sehm oğulları', kisa: 'Sehm', renk: '#8a7a3a',
      bilgi: "Batı: Kuaykıân eteği (sonra İbnü'z-Zübeyr'in satın aldığı evler). Hakemlik (hukûme) bu koldaydı.",
      kaynak: 'EZ s. 635', etiket: 'kaynakta',
      poly: [[-430, -60], [-210, -30], [-200, -190], [-260, -400], [-430, -430]] },
    { id: 'cumah', ad: 'Cumah oğulları', kisa: 'Cumah', renk: '#6c5a8c',
      bilgi: "Batı ve güneybatı, aşağı Mekke'nin (Mesfele) sınırı. Kur'a çekme (eysâr) bu koldaydı.",
      kaynak: 'EZ s. 649 (Mesfele sınırı); TDV "Kureyş"', etiket: 'kaynakta',
      poly: [[-430, -60], [-210, -30], [-40, 30], [-60, 190], [-240, 230], [-420, 200]] },
    { id: 'teym', ad: 'Teym oğulları', kisa: 'Teym', renk: '#9a4f4f',
      bilgi: "Aşağı Mekke (Mesfele). Hilfü'l-fudûl'ün yapıldığı Abdullah b. Ced'ân'ın evi bu koldandı.",
      kaynak: 'TDV "Hilfü\'l-fudûl", "Mekke"', etiket: 'kaynakta',
      poly: [[-240, 230], [-60, 190], [-30, 300], [-70, 580], [-290, 520]] },
    { id: 'mahzum', ad: 'Mahzûm oğulları', kisa: 'Mahzûm', renk: '#2f7f7a',
      bilgi: "Güney: Ecyâd (büyük ve küçük), Ebû Kubeys'in eteği, Safâ'nın altı. Dâru'l-Erkam Safâ'dadır.",
      kaynak: 'EZ s. 642', etiket: 'kaynakta',
      poly: [[-40, 30], [60, 60], [175, 120], [300, 200], [270, 560], [-30, 580], [-30, 300], [-60, 190]] },
  ],

  // ---- Tek tek yerler (sonraki adımlarda oyuna yerleştirilecek) -----------------
  // tur: ev | kuyu | carsi | panayir | konak | gecit | mezar | vadi
  // xz: yaklaşık oyun konumu: [x, z]; ya da { rota, yakin:[x,z], yan } (yolun o noktasından yana metre);
  //     ya da { rotaSonu: 'taif' } (yolun haritadaki ucu); null: henüz yerleştirilmedi
  kayitlar: [
    // evler
    { id: 'nedve', tur: 'ev', ad: "Dâru'n-Nedve", sahip: 'Kusay; Abdüddâr oğulları', yer: "Harem'in kuzeybatısı, kapısı Kâbe'ye bakar; Kureyş'in meclisi", kaynak: 'EZ s. 635', etiket: 'kaynakta', xz: [-35, -45] },
    { id: 'hatice', tur: 'ev', ad: "Hz. Hatice'nin evi", sahip: 'Hatice bint Hüveylid (Esed)', yer: "Attârlar (Hacer) sokağı, Merve'ye yakın; yanında Rumm kuyusu", kaynak: 'EZ s. 628–629', etiket: 'kaynakta', xz: [-10, -300] },
    { id: 'mevlid', tur: 'ev', ad: 'Doğum yeri (Mevlid)', sahip: 'Abdullah b. Abdülmuttalib', yer: "Sûku'l-Leyl, Şi'b Ebî Tâlib yakını", kaynak: 'EZ s. 616', etiket: 'kaynakta', xz: [341, -199] },
    { id: 'abbas', tur: 'ev', ad: "Dâru'l-Abbâs", sahip: 'Abbâs b. Abdülmuttalib', yer: "Safâ'ya yakın, sa'y yolunda", kaynak: 'EZ s. 617', etiket: 'kaynakta', xz: [175, 20] },
    { id: 'ummuhani', tur: 'ev', ad: "Ümmü Hânî'nin evi", sahip: 'Ümmü Hânî bint Ebî Tâlib', yer: "Hazvere, Hannâtîn yakını; avlusunda Acûl kuyusu", kaynak: 'EZ s. 617; s. 598', etiket: 'kaynakta', xz: [-90, 40] },
    { id: 'ebuleheb', tur: 'ev', ad: "Ebû Leheb'in evi", sahip: 'Ebû Leheb (Abdüluzzâ)', yer: 'Yukarı Mekke, el-Abyad dağının baktığı mülk', kaynak: 'EZ s. 616, 653', etiket: 'kaynakta', xz: [300, -320] },
    { id: 'ebusufyan', tur: 'ev', ad: 'Dâr Ebî Süfyân', sahip: 'Ebû Süfyân (Abdşems)', yer: "Ma'lâ'da, Med'â denen hacı yolunda; önünde taş seki", kaynak: 'EZ s. 619', etiket: 'kaynakta', xz: [140, -470] },
    { id: 'utbe', tur: 'ev', ad: "Utbe b. Rebî'a'nın evi", sahip: 'Utbe (Abdşems)', yer: 'Dâr Ebî Süfyân ile İbn Alkame evi arası', kaynak: 'EZ s. 625', etiket: 'kaynakta', xz: [170, -520] },
    { id: 'erkam', tur: 'ev', ad: "Dâru'l-Erkam", sahip: "Erkam b. Ebi'l-Erkam (Mahzûm)", yer: "Safâ tepesinin eteği; Ma'lâ ile Mesfele sınırı", kaynak: 'EZ s. 649', etiket: 'kaynakta', xz: [165, 105] },
    { id: 'ebubekir', tur: 'ev', ad: "Ebû Bekir'in evi", sahip: 'Ebû Bekir (Teym)', yer: 'Aşağı Mekke (Mesfele)', kaynak: 'TDV "Mekke"', etiket: 'kaynakta', xz: [-150, 380] },
    { id: 'hakim', tur: 'ev', ad: "Hakîm b. Hizâm'ın evi", sahip: 'Hakîm (Esed)', yer: "Harem kenarı, Hazîme çizgisi", kaynak: 'EZ s. 622', etiket: 'kaynakta', xz: [-40, -110] },
    { id: 'cubeyr', tur: 'ev', ad: "Dâr Cübeyr b. Mut'im", sahip: 'Nevfel oğulları', yer: "Harem kenarı, Hayra bint Sibâ' evine bitişik", kaynak: 'EZ s. 638', etiket: 'kaynakta', xz: [45, -100] },
    { id: 'ezrak', tur: 'ev', ad: "Dâru'l-Ezrak", sahip: 'Ezrak b. Amr el-Gassânî', yer: "Mescidin yanı, Benî Şeybe kapısının karşısı", kaynak: 'EZ s. 630', etiket: 'kaynakta', xz: [60, -75] },
    { id: 'kays', tur: 'ev', ad: 'Dâr Kays b. Mahreme', sahip: 'Muttalib oğulları', yer: "Şi'b İbn Âmir'in ağzı", kaynak: 'EZ s. 618', etiket: 'kaynakta', xz: [400, -620] },
    { id: 'akil', tur: 'ev', ad: "Akîl b. Ebî Tâlib'in evi", sahip: 'Hâşim oğulları', yer: 'Mevlid yakını; içinde kuyu', kaynak: 'EZ s. 629; s. 606', etiket: 'kaynakta', xz: [370, -230] },
    { id: 'sehmevleri', tur: 'ev', ad: 'Sehm evleri', sahip: 'Sehm oğulları', yer: "Kuaykıân eteği", kaynak: 'EZ s. 635', etiket: 'kaynakta', xz: [-300, -250] },
    // kuyular
    { id: 'acul', tur: 'kuyu', ad: 'Acûl kuyusu', sahip: 'Kusay kazdı', yer: "Ümmü Hânî'nin evinde, Hazvere", kaynak: 'EZ s. 598', etiket: 'kaynakta', xz: [-95, 50] },
    { id: 'secle', tur: 'kuyu', ad: 'Secle kuyusu', sahip: 'Hâşim (ya da Kusay)', yer: "Safâ ile Merve arası, mescidin dibinde", kaynak: 'EZ s. 600; ID', etiket: 'kaynakta', xz: [130, -60] },
    { id: 'tavi', tur: 'kuyu', ad: 'Tavî kuyusu', sahip: 'Abdşems', yer: "Bir şerhe göre Sûku'l-Leyl'de, Mevlid yakını", kaynak: 'EZ s. 600 (dipnot)', etiket: 'kaynakta', xz: [330, -170] },
    { id: 'humm', tur: 'kuyu', ad: 'Humm kuyusu', sahip: 'Kilâb / Abdşems', yer: "Aşağı Mekke, Şi'b Humm", kaynak: 'EZ s. 598, 606', etiket: 'kaynakta', xz: [-230, 640] },
    { id: 'bezr', tur: 'kuyu', ad: 'Bezr kuyusu', sahip: 'Hâşim oğulları', yer: 'Mustenzer yanı, Handeme ağzı', kaynak: 'EZ s. 600', etiket: 'kaynakta', xz: null },
    { id: 'meymun', tur: 'kuyu', ad: 'Meymûn b. Hadramî kuyusu', sahip: 'Meymûn el-Hadramî', yer: "Ma'lâ'dan Mina'ya giden yol; cahiliyede açılan son kuyu", kaynak: 'ID s. 189', etiket: 'kaynakta', xz: { rota: 'hac', yakin: [900, -900], yan: 22 } },
    { id: 'kerradem', tur: 'kuyu', ad: 'Kerr Âdem', sahip: 'Rivayet: Hz. Âdem', yer: "Şi'b Havvâ, Mina yolunun sağı", kaynak: 'EZ s. 597', etiket: 'kaynakta', xz: { rota: 'hac', yakin: [3200, -500], yan: 30 } },
    { id: 'selasil', tur: 'kuyu', ad: 'Selâsil kuyusu', sahip: '', yer: "Şi'bü'l-Bey'a'nın ağzı, Akabe yakını", kaynak: 'ID s. 189', etiket: 'kaynakta', xz: { rota: 'hac', yakin: [4560, -70], yan: -26 } },
    { id: 'sukya', tur: 'kuyu', ad: 'Sukyâ kuyusu', sahip: 'Mahzûm (Hişâm b. Muğîre)', yer: "Müzdelife ile Arafat arası, Arafat'a giderken yolun solu", kaynak: 'EZ s. 606', etiket: 'kaynakta', xz: { rota: 'hac', yakin: [13000, 5300], yan: -30 } },
    { id: 'tuva', tur: 'kuyu', ad: 'Tuvâ kuyusu (Zî Tuvâ)', sahip: '', yer: "Kâbe'nin 1,4 km kuzeybatısı, Zî Tuvâ vadisi (bugün Cervel)", kaynak: 'EZ s. 600; Saudipedia "Tuwa Well"', etiket: 'olculmus', xz: [-1060, -660],
      bilgi: "Mekke'ye gelen kafileler şehre girmeden önce bu vadide konaklardı. Hz. Peygamber de fetihte, umrede ve Veda Haccı'nda geceyi burada geçirip, bu kuyudan abdest alıp sabah şehre girdi." },
    // çarşılar
    { id: 'hazvere', tur: 'carsi', ad: 'Hazvere çarşısı', sahip: '', yer: "Harem'in batı/güneybatı kenarı", kaynak: 'TDV "Mekke"', etiket: 'kaynakta', xz: [-110, 70] },
    { id: 'sukulleyl', tur: 'carsi', ad: "Sûku'l-Leyl", sahip: '', yer: "Şi'b Ebî Tâlib yanı; karşısında meyve ve hurma pazarı", kaynak: 'EZ s. 616, 622', etiket: 'kaynakta', xz: [420, -240] },
    { id: 'dareyn', tur: 'carsi', ad: 'Dareyn kervan pazarı', sahip: '', yer: "Dâr Ebî Süfyân ile Dâr Hanzala arası; Serât ve Tâif kervanları tahıl, bal, yağ satar", kaynak: 'EZ s. 622', etiket: 'kaynakta', xz: [150, -440] },
    { id: 'suveyka', tur: 'carsi', ad: 'Süveyka', sahip: '', yer: "Harem'in kuzeyi, Merve'ye yol", kaynak: 'EZ s. 617, 621', etiket: 'kaynakta', xz: [-30, -200] },
    { id: 'cedan', tur: 'ev', ad: "Abdullah b. Ced'ân'ın evi", sahip: "Abdullah b. Ced'ân (Teym)", yer: 'Aşağı Mekke (yer yaklaşık)', kaynak: 'İbn Hişâm, es-Sîre; TDV "Hilfü\'l-fudûl"', etiket: 'kaynakta', xz: [-60, 330],
      bilgi: "Hilfü'l-fudûl burada yapıldı: Mekke'ye gelen bir yabancının hakkı yenince Hâşim, Muttalib, Esed, Zühre ve Teym oğulları, haksızlığa uğrayan kim olursa olsun onun yanında duracaklarına yemin ettiler. Genç Muhammed el-Emîn de bu antlaşmada bulundu." },
    // panayırlar: hac mevsiminden önce sırayla Ukâz, Mecenne, Zülmecâz kurulur, oradan Arafat'a çıkılırdı
    { id: 'zulmecaz', tur: 'panayir', ad: 'Zülmecâz panayırı', sahip: 'Bütün Arap kabileleri', yer: "Arafat'a bir fersah (≈ 6 km), Kebkeb dağı yakını. Buradaki yeri temsilîdir.", kaynak: 'EZ; TDV "Zülmecâz"', etiket: 'temsili', xz: [20450, 3550],
      bilgi: "Zilhiccenin 1'inden 8'ine kadar kurulan, hac öncesindeki son panayır. Kureyş tüccarlarının getirdiği mallarla kabilelerin ürünleri alınıp satılır, Arafat ve Müzdelife'de su olmadığı için burada su ikmali yapılırdı. Terviye günü (8 Zilhicce) panayır dağılır, herkes Arafat'a çıkardı. Şiir okunur, övünme yarışları ve antlaşmalar yapılırdı." },
    { id: 'ukaz', tur: 'panayir', ad: 'Ukâz panayırı (harita dışında)', sahip: 'Kureyş ve bütün Araplar', yer: "Mekke'nin güneydoğusu, Tâif ile Nahle arasındaki geniş vadi; Mekke'ye ≈ 30 mil (≈ 50–60 km), Tâif'e ≈ 15 mil. Bu işaret oraya giden Tâif yolunun haritadaki ucudur.", kaynak: 'TDV "Ukâz"', etiket: 'kaynakta', xz: { rotaSonu: 'taif' },
      bilgi: "Arabistan'ın en büyük panayırı; Zilkadenin başından yirmisine kadar sürerdi. Gazze ve Busrâ'dan, Şam'dan, Tâif'ten ve Yemen'den mal gelir, açık artırmayla satılırdı. Şairler kırmızı deriden çadırlarda şiir okuyup yarışır, anlaşmazlıklar hakemle çözülürdü." },
    { id: 'mecenne', tur: 'panayir', ad: 'Mecenne panayırı (harita dışında)', sahip: 'Araplar', yer: "Aşağı Mekke yönünde, Merrüzzahrân'da el-Asfar dağı yakını; Mekke'ye bir berîd (≈ 20–25 km). Bu işaret oraya giden yolun haritadaki ucudur.", kaynak: 'Yâkūt, Mu\'cemü\'l-büldân; TDV "Zilkade"', etiket: 'kaynakta', xz: { rotaSonu: 'sam' },
      bilgi: "Ukâz'dan sonra, Zilkadenin son on gününde kurulurdu. Ardından Zülmecâz'a geçilirdi." },
    { id: 'zituva', tur: 'konak', ad: 'Zî Tuvâ', sahip: '', yer: "Kâbe'nin kuzeybatısında, şehre girişten önceki vadi", kaynak: 'Buhârî, Hac; Saudipedia "Tuwa Well"', etiket: 'olculmus', xz: [-1220, -620],
      bilgi: "Kuzeyden ve batıdan gelen kafileler geceyi burada geçirir, sabah şehre girerdi." },
    // vadiler ve mahalleler
    { id: 'mala', tur: 'vadi', ad: "Ma'lâ (yukarı Mekke)", sahip: 'Abdşems, Muttalib, Hâşim kolları', yer: "Vadinin kuzeyi; Mina'ya giden hacı yolunun başı", kaynak: 'EZ s. 649; TDV "Mekke"', etiket: 'kaynakta', xz: [190, -640],
      bilgi: "Şehrin yukarı yarısı. Hacılar Mina'ya buradan çıkar, Medine ve Şam'dan gelenler buradan iner." },
    { id: 'mesfele', tur: 'vadi', ad: 'Mesfele (aşağı Mekke)', sahip: 'Mahzûm, Teym, Cumah kolları', yer: "Safâ'nın altından Ecyâd'a ve güneybatıya inen yarı", kaynak: 'EZ s. 649', etiket: 'kaynakta', xz: [-120, 470],
      bilgi: 'Şehrin aşağı yarısı; Yemen ve Cidde yönüne açılır. Seller vadiden buraya doğru akar.' },
    { id: 'ecyad', tur: 'vadi', ad: 'Ecyâd', sahip: 'Mahzûm oğulları', yer: "Ebû Kubeys'in güney eteğinde, büyük ve küçük Ecyâd", kaynak: 'EZ s. 642', etiket: 'kaynakta', xz: [150, 330],
      bilgi: "Mahzûm oğullarının evleri buradaydı. Ecyâd'ın ağzında sarraflar ve kumaşçılar çalışırdı (sonraki dönem adları)." },
    { id: 'sibamir', tur: 'vadi', ad: "Şi'b İbn Âmir", sahip: 'Muttalib ve Abdşems kolları', yer: "Yukarı Mekke'de yan vadi; ağzında Sûku's-Sâ'a", kaynak: 'EZ s. 618, 625', etiket: 'kaynakta', xz: [440, -660],
      bilgi: 'Yan vadinin ağzında Muttalib oğullarından Kays b. Mahreme\'nin evi ve bir çarşı vardı.' },
    { id: 'koyunpazari', tur: 'carsi', ad: 'Eski koyun pazarı', sahip: '', yer: "Yukarı Mekke, Şi'b İbn Âmir'in karşısı", kaynak: 'EZ s. 627', etiket: 'kaynakta', xz: [360, -560],
      bilgi: 'Hayvan alım satımı burada yapılırdı. Hac mevsiminde kurbanlıklar da buradan alınırdı.' },
    { id: 'sarraflar', tur: 'carsi', ad: 'Sarraflar ve kumaşçılar', sahip: 'Mahzûm evleri yanı', yer: "Ecyâd'ın ağzı, Safâ'nın altı", kaynak: 'EZ s. 642', etiket: 'temsili', xz: [110, 175],
      bilgi: "Ezrakî bu çarşıyı kendi zamanındaki (9. yy) adlarıyla anar. Mekke'de para bozanlar ve kumaş satanlar elbette vardı; yeri temsilîdir." },
    { id: 'muhassab', tur: 'konak', ad: 'Muhassab (Hayf Benî Kinâne)', sahip: 'Kinâne', yer: "Mekke ile Mina arasında geniş vadi tabanı", kaynak: 'İbn Hişâm, es-Sîre; TDV "Muhassab"', etiket: 'kaynakta', xz: { rota: 'hac', yakin: [1900, -900], yan: 40 },
      bilgi: "Hacılar Mina'dan dönerken burada konaklardı. Kureyş'in Hâşimoğullarını boykot kararını burada aldığı nakledilir." },
    { id: 'kuzah', tur: 'konak', ad: "Kuzah tepesi (Meş'ar-i Harâm)", sahip: '', yer: "Müzdelife'de küçük tepe", kaynak: 'Bakara 2:198; TDV "Meş\'ar-i Harâm"', etiket: 'kaynakta', xz: { rota: 'hac', yakin: [11600, 4350], yan: 70 },
      bilgi: "Cahiliyede hacılar Müzdelife gecesi bu tepenin üzerinde ateş yakardı; Kureyş'ten Hums denenler vakfeyi burada yapardı." },
    // geçitler ve mezarlık
    { id: 'keda', tur: 'gecit', ad: 'Kedâ geçidi', sahip: '', yer: "Hacûn'un üstü; Medine ve Şam'dan gelenlerin girişi", kaynak: 'EZ s. 645', etiket: 'kaynakta', xz: [240, -1200] },
    { id: 'kuda', tur: 'gecit', ad: 'Kudâ geçidi', sahip: '', yer: 'Aşağı Mekke çıkışı; Cidde ve Yemen yönü', kaynak: 'TDV "Mekke"', etiket: 'kaynakta', xz: null },
    { id: 'hacun', tur: 'mezar', ad: 'Hacûn mezarlığı', sahip: '', yer: "Yukarı Mekke, Mina yolu üstü", kaynak: 'TDV "Mekke"', etiket: 'olculmus', xz: [310, -1028] },
  ],
};
