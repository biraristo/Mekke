/*
 * Mekke 600+ — Keşif oyunu verisi (elle yazılır).
 *
 * Kurallar (docs/ICERIK_KURALLARI.md): kutsal anlarda puan yok. Bu yüzden Kâbe, Harem,
 * menâsik yerleri ve mağaralar oyun durağı değildir; ibadet sürerken oyun duraklar.
 * Duraklar şehir hayatı, ticaret, su, dağlar ve tarih üzerinedir.
 *
 * yer: gezi noktasının kimliği (app.js'teki P listesi; atlas kayıtları 'at-' ile başlar)
 * ipucu: oyuncuyu yere götüren kısa tarif; soru: varınca sorulur (d: doğru şıkkın sırası)
 */
globalThis.MEKKE_OYUN = {
  ad: 'Mekke Keşif Oyunu',
  giris: "Kervanla Mekke'ye yeni geldin. Şehrin çarşılarını, kuyularını, dağlarını ve tarihini tanı. Her durağı bul, soruyu cevapla, puan topla. İbadet edilen yerlerde ve ibadet sırasında puan verilmez.",
  puan: { varis: 100, dogru: 50, ikinci: 20, ipucu: 25 },
  unvan: [[0, 'Kervan çırağı'], [700, 'Deveci'], [1200, 'Kervan rehberi'], [1700, 'Çarşı ustası'], [2100, 'Mekke bilgesi']],
  duraklar: [
    { yer: 'carsi', ipucu: "Kâbe'den güneye, Ecyâd yoluna in. Tezgâhlar ve develer seni bekliyor.",
      soru: { s: "Kureyş'in kış ve yaz yolculukları nereyeydi?", c: ["Kışın Yemen'e, yazın Şam'a", "Kışın Mısır'a, yazın Irak'a", "Kışın Habeşistan'a, yazın İran'a"], d: 0 },
      not: 'Kureyş sûresi bu iki yolculuğu anar.' },
    { yer: 'at-hazvere', ipucu: "Harem'in batı kenarındaki büyük pazarı bul.",
      soru: { s: 'Mekke daha çok neyle geçinirdi?', c: ['Tarımla', 'Ticaretle', 'Balıkçılıkla'], d: 1 },
      not: 'Mekke tarıma elverişli olmayan bir vadideydi; geçimini ticaret ve hac mevsimi sağlardı.' },
    { yer: 'at-acul', ipucu: "Hazvere'nin yakınında, bir evin avlusunda eski bir kuyu var.",
      soru: { s: 'Acûl kuyusunu kim kazdırdı?', c: ['Kusay b. Kilâb', 'Ebrehe', 'Hz. Ömer'], d: 0 },
      not: "Kusay, Kureyş'i Mekke'de toplayan atadır. Kuyu sonradan mescide katıldı." },
    { yer: 'nedve', ipucu: "Kâbe'nin kuzeybatısında, kapısı Kâbe'ye bakan büyük bina.",
      soru: { s: "Dâru'n-Nedve ne işe yarardı?", c: ['Pazar yeriydi', "Kureyş'in meclisiydi", 'Kervan hanıydı'], d: 1 },
      not: 'Savaş, barış, evlilik ve kervan kararları burada konuşulurdu.' },
    { yer: 'at-secle', ipucu: "Safâ ile Merve arasındaki yolda, mescidin dibinde bir kuyu.",
      soru: { s: 'Secle kuyusunu kazan kişi kimdir?', c: ['Hâşim', 'Ebû Cehil', 'Ebrehe'], d: 0 },
      not: "Hâşim, Hz. Peygamber'in büyük dedesidir; hacılara su ve yemek dağıtma görevi onun ailesindeydi." },
    { yer: 'at-erkam', ipucu: "Safâ tepesinin eteğindeki eve git.",
      soru: { s: "Dâru'l-Erkam hangi olayla bilinir?", c: ['İlk Müslümanların gizlice buluştuğu ev', 'Kureyş meclisi', 'Kervan pazarı'], d: 0 },
      not: 'Sahibi Erkam b. Ebi’l-Erkam, Mahzûm kabilesindendi.' },
    { yer: 'kubeys', ipucu: "Kâbe'nin hemen doğusundaki dağa patikadan çık. Dümdüz tırmanamazsın!",
      soru: { s: "Ebû Kubeys'in cahiliye dönemindeki adı neydi?", c: ['el-Emîn', 'el-Ahmer', 'Sebîr'], d: 0 },
      not: "Mekke'yi iki yandan kuşatan Ahşebân dağlarından biridir." },
    { yer: 'sib', ipucu: "Ebû Kubeys'in kuzey eteğindeki dar vadiye in.",
      soru: { s: "Şi'b Ebî Tâlib'deki boykot yaklaşık kaç yıl sürdü?", c: ['3 yıl', '3 ay', '10 yıl'], d: 0 },
      not: '616–619 yılları arasında Hâşimoğulları burada kuşatma altında yaşadı.' },
    { yer: 'at-sukulleyl', ipucu: "Şi'b Ebî Tâlib'in yanındaki gece çarşısını bul.",
      soru: { s: "Sûku'l-Leyl'in karşısında hangi pazar vardı?", c: ['Meyve ve hurma pazarı', 'Silah pazarı', 'Köle pazarı'], d: 0 },
      not: 'Ezrakî demircilerin de burada olduğunu anlatır.' },
    { yer: 'at-dareyn', ipucu: "Yukarı Mekke'de, hacı yolunun üstünde kervanların mal sattığı avluyu ara.",
      soru: { s: 'Serât ve Tâif kervanları buraya ne getirirdi?', c: ['Tahıl, bal ve sade yağ', 'İpek ve baharat', 'Tuz ve balık'], d: 0 },
      not: "Avlu, Ebû Süfyân'ın evi ile Hanzala'nın evi arasındaydı." },
    { yer: 'at-cedan', ipucu: "Aşağı Mekke'de, haksızlığa karşı yemin edilen evi bul.",
      soru: { s: "Hilfü'l-fudûl antlaşması ne için yapıldı?", c: ['Haksızlığa uğrayanı korumak için', 'Savaş ilan etmek için', 'Pazar fiyatlarını belirlemek için'], d: 0 },
      not: 'Genç Muhammed el-Emîn de bu antlaşmada bulundu.' },
    { yer: 'kuaykian', ipucu: "Kâbe'nin kuzeybatısındaki dağa patikadan çık.",
      soru: { s: "Kuaykıân ile Ebû Kubeys'e birlikte ne denir?", c: ['Ahşebân', 'Safâ ve Merve', 'Sebîr'], d: 0 },
      not: "İki dağın arasındaki dar vadi, şehrin kendisidir." },
    { yer: 'at-tuva', ipucu: "Kâbe'nin kuzeybatısına, şehrin dışındaki vadiye git. Orada konaklayan bir kafile var.",
      soru: { s: 'Kafileler Zî Tuvâ vadisinde ne yapardı?', c: ['Şehre girmeden önce geceyi geçirirdi', 'Develerini satardı', 'Savaş hazırlığı yapardı'], d: 0 },
      not: "Hz. Peygamber de Mekke'ye girmeden önce geceyi burada geçirdi." },
    { yer: 'at-zulmecaz', ipucu: "Arafat'ın kuzeydoğusundaki büyük panayıra uç ya da yürü.",
      soru: { s: 'Zülmecâz panayırı ne zaman kurulurdu?', c: ['Zilhiccenin 1–8. günleri', 'Ramazan ayında', 'Muharrem ayında'], d: 0 },
      not: 'Terviye günü panayır dağılır, herkes Arafat’a çıkardı.' },
    { yer: 'at-ukaz', ipucu: "Tâif yolunun haritadaki ucuna git; Ukâz panayırı oradan ötededir.",
      soru: { s: "Ukâz panayırında şairler nerede şiir okurdu?", c: ['Kırmızı deriden çadırlarda', 'Kâbe’nin içinde', 'Gemilerde'], d: 0 },
      not: 'Ukâz, Arabistan’ın en büyük panayırıydı; Zilkadenin başından yirmisine kadar sürerdi.' },
  ],
};
