# Rıhle++ (eski adı: Mekke 600+)

Milâdî 600 yıllarında Mekke'yi ve hac mekânlarını gerçek arazisi üzerinde, üç boyutlu ve yaşayan bir dünya olarak canlandıran eğitim projesi.

Öğretmenin sınıfta tahtada açıp ders anlatırken kullandığı bir sunum aracı; ardından öğrencilerin kendi telefonlarından aynı dünyaya katılıp **sınıfça birlikte hac ve umre yaptığı** ortak bir deneyim olması hedefleniyor. Kurulum gerektirmez; tarayıcıda açılır.

## Şu an ne var?

`site/` klasörü doğrudan yayınlanan sitedir: ana sayfa (`site/index.html`) ve üç boyutlu dünya (`site/dunya/`). Dünyanın bugünkü hâli çalışan bir prototiptir:

- NASA SRTM uydu ölçümüne dayanan, Kâbe'den Arafat'a 36 × 25 km'lik gerçek arazi
- Gerçek koordinatlarında Kâbe, Safâ, Merve, Mina, Müzdelife, Arafat, Hira, Sevr ve diğer mekânlar
- Kureyş'in 605'teki tamirinden sonraki hâliyle Kâbe; Makâm-ı İbrâhim, Zemzem kuyusu, Hira ve Sevr mağaraları
- Kâbe çevresinde sıkışık mahalleler, çarşı, hac yolu ve dört kervan yolu
- Hareket eden insanlar, tavaf edenler, kervanlar; Mina, Müzdelife ve Arafat'ta kalabalıklar
- İhramlı oyuncu bedeni: erkekte izâr ve ridâ (tavafta ıztıbâ), kadında tesettürlü elbise; yürüyüş ve ibadet hareketleri
- Mekâna bağlı ibadetler, sıra zorunluluğu olmadan: tavaf (şavt sayımı), Makâm'da namaz, Zemzem'den su çekip içme, sa'y (hervele kesimi), saç kısaltma, Mina'da gece, Arafat vakfesi (zaman akar), Müzdelife'de konaklama ve taş toplama, cemrelere taş atma, mağaralara girme
- Fiziksel gökyüzü, Mekke'deki gerçek güneş konumu, gölgeler; fotoğraf tabanlı arazi dokuları (ambientCG, CC0)
- Dokun-git yürüyüş, sürükleyerek bakma, sade arayüz (bütün ayarlar tek menüde); bilgi kartları yalnızca istenince açılır; telefona özel hafif mod
- Yerden 3 km yüksekliğe kadar kesintisiz yükselme, mini harita ve tam ekran harita

Prototip, ileride modüler bir yapıya taşınacak bir ilk sürümdür. Yol haritası için [docs/YOL_HARITASI.md](docs/YOL_HARITASI.md).

## Çalıştırma

Site statik dosyalardan oluşur, derleme gerekmez. Bir yerel sunucuyla açmak yeterli:

```bash
cd site
python3 -m http.server 8000
# tarayıcıda http://localhost:8000
```

Yayın: Cloudflare Workers (statik dosyalar, `wrangler.jsonc`), depodaki `site` klasörünü doğrudan yayınlar; `main` dalına her gönderimde site kendiliğinden güncellenir.

İlk açılışta internet gerekir (yazı tipleri çevrimiçi yüklenir; 3D kütüphanesi Three.js r170 siteyle birlikte gelir). Bir kez açıldıktan sonra site, uygulama gibi eklenebilir ve internetsiz de çalışır.

## Klasör yapısı

```
site/                 Yayınlanan site (Cloudflare Pages çıktı klasörü)
  index.html          Ana sayfa: Keşfet, Sınıfta anlat, Sınıfa katıl
  manifest.webmanifest, sw.js, ikonlar   Uygulama gibi kurulma ve çevrimdışı çalışma
  dunya/              Üç boyutlu dünya (prototip)
    index.html        Sayfa iskeleti ve arayüz
    css/style.css     Görünüm
    js/app.js         Uygulama (şimdilik tek dosya)
    data/dem.js       Arazi yükseklik verisi (araçlarla üretilir)
    data/routes.js    Hac ve kervan yolları (araçlarla üretilir)
tools/
  terrain/            Arazi ve yol verisini üreten betikler, ham uydu verisi
  test/               Otomatik duman testi
docs/                 Vizyon, mimari, kurallar, dönemler, yol haritası, fikirler
```

## Belgeler

| Belge | İçerik |
|---|---|
| [VIZYON](docs/VIZYON.md) | Projenin amacı, üç kapı, iki aşama |
| [MIMARI](docs/MIMARI.md) | Sistem katmanları, sınırlar, performans bütçeleri, gizlilik |
| [ICERIK_KURALLARI](docs/ICERIK_KURALLARI.md) | Değişmez içerik kuralları ve onay süreci |
| [DONEMLER](docs/DONEMLER.md) | Simülasyonun dönem haritası |
| [YOL_HARITASI](docs/YOL_HARITASI.md) | Kilometre taşları |
| [FIKIR_HAVUZU](docs/FIKIR_HAVUZU.md) | Konuşulan bütün fikirler |
| [VERI_VE_DOGRULUK](docs/VERI_VE_DOGRULUK.md) | Arazi verisi, düzeltmeler ve doğruluk sınırları |

## Test

```bash
node tools/test/duman_testi.js            # masaüstü profili
node tools/test/duman_testi.js --telefon  # telefon profili
node tools/test/ekran_goruntusu.js <klasör> [--sadece=1,5]  # sabit açılardan ekran görüntüsü (Playwright)
```

Duman testi, uygulamayı ekran kartı olmadan çalıştırıp açılışı, düğmeleri ve hac rehberinin bütün adımlarını denetler.

## Kaynaklar

Ezrakî, *Ahbâru Mekke*; İbn Hişam, *es-Sîre*; İbnü'l-Kelbî, *Kitâbü'l-Esnâm*; TDV İslâm Ansiklopedisi; NASA SRTM (2000). Ayrıntılar belgelerde ve uygulamadaki bilgi kartlarında.
