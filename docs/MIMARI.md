# Mimari

## Temel ilke

**Dünya, ekrandan bağımsız işler.** Simülasyon çekirdeği ekran olmadan da çalışabilen ve test edilebilen bir "beyin"dir. Sunum yalnızca onun durumunu çizer. Oyuncunun yaptığı her şey çekirdeğe komut olarak gider.

```
 İçerik verisi          Arazi ve yollar
 (metin, görev,         (SRTM, rotalar)
  kaynak, dönem)
        │                     │
        └──────────┬──────────┘
                   ▼
        ┌─────────────────────┐
        │ Simülasyon çekirdeği │  zaman, insanlar, ekonomi,
        │   (Web Worker)       │  çevre, toplum, olaylar
        └─────────────────────┘
          │ durum        ▲ komut
          ▼              │
   ┌─────────────┐  ┌──────────────┐
   │ Sunum (3D)  │  │ Oyun ve      │  oyuncu, görev,
   │             │  │ arayüz       │  diyalog, harita
   └─────────────┘  └──────────────┘
          │              │
          ▼              ▼
   ┌────────────────────────────────┐
   │ Platform servisleri             │  girdi, ses, kayıt,
   │                                 │  ayarlar, çevrimdışı
   └────────────────────────────────┘
```

## Kapsam sınırları

| Konu | Sınır |
|---|---|
| **Coğrafya** | Mekke–Arafat bölgesi, 36 × 25 km. Şehir merkezi (±1,5 km) ayrıntılı. Taif, Ukâz, Medine gibi yerler ileride ayrı küçük sahneler olur, ana haritaya karışmaz. |
| **Zaman** | 5. yüzyıl sonu – 632 arası dönemler ([DONEMLER.md](DONEMLER.md)); ilk halifeler dönemi ileride. Günlük döngü ve ay takvimi işler. |
| **Kitle** | Ortaokul ve lise; metinler iki seviyede. Herkese açık keşif modu. |
| **Dil** | Başlangıçta Türkçe; metinler çeviriye hazır, koddan ayrı. |
| **Cihazlar** | Okul tahtası (Pardus ETAP), orta seviye Android, iPhone, bilgisayar. Kurulum yok; uygulama gibi eklenir, çevrimdışı çalışabilir. |
| **İlk sürümde yok** | Hesap açma, yapay zekâ ile serbest konuşma, VR, Unreal sürümü. Ortak sınıf oturumu 2. aşamada. |

## Katmanlar

### Veri katmanı
Bütün metinler, karakterler, görevler, olaylar, dönem tanımları, yer bilgileri ve kaynaklar **kod dışında**, düzenli veri dosyalarında durur. Kod bilmeyen biri (proje sahibi, danışman) bunları okuyup düzeltebilir. Arazi ve yol verileri de buradadır; onları üreten betikler `tools/` altında saklanır ve her an yeniden çalıştırılabilir.

### Simülasyon çekirdeği
Zaman, insanların günlük programları, ekonomi, çevre (su, sel, sıcak), toplum (kabile, itibar, haber) ve olay motoru burada çalışır.
- Tarayıcının arka planında (Web Worker) koşar; ekranı yavaşlatmaz.
- **Belirlenimci:** Aynı başlangıç tohumu ve aynı komutlarla her seferinde aynı sonucu verir. Bu sayede test edilebilir, kaydedilip geri yüklenebilir ve ortak sınıf oturumunda herkeste aynı dünya yürütülebilir.
- Dönemden habersizdir; davranışını dönem dosyası belirler.

### Sunum katmanı
Yalnızca çizer: arazi, binalar, insanlar, gökyüzü, animasyonlar. Hiçbir oyun kuralı bilmez. Cihaza göre ayrıntıyı (insan sayısı, gölgeler, arazi sıklığı) kendisi ayarlar.

### Oyun ve arayüz katmanı
Oyuncunun bedeni, yakınlıktaki eylemler, diyaloglar, envanter, görevler, hac ve umre rehberi, öğretmen sunum araçları, haritalar ve menüler. Dünyayı doğrudan değiştirmez; çekirdeğe "su al", "tavafa başla", "herkesi Kâbe'ye taşı" gibi komutlar gönderir.

### Platform servisleri
Fare, dokunmatik ve klavyeyi tek bir girdi sistemine bağlar. Ses, kayıt (cihazda), ayarlar, kalite profilleri ve çevrimdışı çalışma (service worker) buradadır.

### Ortak oturum sunucusu (2. aşama)
Öğretmen ve öğrencileri aynı dünyada buluşturan küçük bir canlı sunucu. Önerilen çözüm: Cloudflare Durable Objects (siteyle aynı altyapı). Sunucu yalnızca oturum kodunu, takma adları, konumları ve komutları aktarır; hiçbir şey kalıcı olarak saklanmaz.

## Katmanlar arası sözleşmeler

- **Çekirdek → sunum:** Tek yönlü durum anlık görüntüleri. Sunum durumu asla değiştirmez.
- **Oyun → çekirdek:** Yalnızca komutlar. Her komut kayda geçirilebilir (tekrar oynatma, ortak oturum).
- **İçerik → kod:** İçerik şemalı veri dosyalarıdır; kodda metin yazılmaz. Şemaya uymayan ya da kaynağı olmayan içerik derlemede reddedilir.

## Performans bütçeleri

Hedefi en zayıf cihaz belirler (okul tahtası).

| Ölçüt | Hedef |
|---|---|
| İlk açılış | Okul internetinde 10 saniyenin altında; önce şehir, sonra Mina ve Arafat |
| Akıcılık | Tahtada en az 30 kare/saniye |
| Kalabalık | Yakında en fazla 300 ayrıntılı insan; uzaktakiler basit figür. Simülasyon binlerce kişiyi arka planda yürütebilir. |
| Boyut | Toplam indirme 15–20 MB altı; modeller ve sesler ihtiyaç duyuldukça |
| Telefon | Otomatik hafif profil (bugünkü prototipte var) |

## Veri ve gizlilik

- İlk aşamada **hiçbir kişisel veri sunucuya gitmez.** İlerleme ve kayıtlar öğrencinin cihazında kalır.
- Gezi defteri dosya olarak indirilir; ad soyad yalnızca defterin üstüne yazılır.
- Ortak oturumda yalnızca takma ad kullanılır; oturum kapanınca her şey silinir.
- Hesap, öğretmen paneli gibi kalıcı veri gerektiren özellikler ancak bir kurumla ve hukuki danışmanlıkla (KVKK) açılır.

## Teknoloji

| Alan | Seçim | Neden |
|---|---|---|
| Dil | TypeScript | Hataları çalışmadan yakalar; büyük projede şart |
| 3D | Three.js | Prototipteki birikim korunur; geniş topluluk |
| Proje düzeni | Vite, modüller, otomatik testler | Hızlı geliştirme, güvenli değişiklik |
| Barındırma | Cloudflare Pages, kendi alan adı | Ücretsiz/ucuz, ülke çapında hızlı, otomatik yayın |
| Ortak oturum | Cloudflare Durable Objects | Aynı altyapı, sınıf başına düşük maliyet |
| Arazi araçları | Python (numpy, scipy) | Bilimsel veri işleme |

## Prototipten hedef yapıya geçiş

Bugünkü `site/dunya/` tek dosyalık bir uygulamadır. Kilometre taşı 3'ten itibaren yeni yapı (`src/`) kurulur ve prototipteki parçalar sırayla taşınır: arazi, sunum, insanlar, hac rehberi, arayüz. Prototip, yeni yapı onun bütün özelliklerini karşılayana kadar çalışır hâlde kalır.

## Hicaz haritası (açılış ve bölge geçişi)
- `site/dunya/js/hicaz_harita.js` 3B dünyadan bağımsızdır. Bölge verisinden önce yüklenir, sayfa açılır açılmaz çalışır.
- Uygulama yüklenince `HICAZ_EKRAN.bagla({P, goTo, toast, ihram})` ile gezi noktalarını ve ihram durumunu verir.
- Adres çubuğunda `bolge`, `yer`, `gel` ya da `oda` yoksa harita "Nereden başlamak istersin?" kipinde açılır:
  - başka bölge seçilirse sayfa doğrudan o bölgeyle açılır;
  - bulunulan bölge seçilirse harita kapanır, giriş ekranı görünür.
- Metinler ve genel bölge adları (`adlar`) `icerik/bolgeler.js`'te durur. Harita resmi ve yollar `tools/terrain/06_hicaz.py` ile üretilir.
