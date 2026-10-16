# Arazi verisi ve doğruluk

## Kaynak

Arazi, Avrupa Uzay Ajansı'nın **Copernicus GLO-30** sayısal yüzey modeline dayanır (TanDEM-X uydu ölçümü, 2011–2015; 1 yay saniyesi ≈ 30 m). Veri, açık lisanslı AWS kopyasından tarayıcıda yalnız oyun bölgesi kesilerek alındı: `tools/terrain/raw/mekke_copernicus30.bin` (512 baytlık JSON başlık + desimetre cinsinden Int16 değerler). Önceki sürüm NASA SRTM (2000) kullanıyordu; Copernicus daha keskin ve daha az gürültülüdür.

| Izgara | Kapsam | Aralık | Kullanım |
|---|---|---|---|
| Bölge | 36 × 25 km (enlem 21.30–21.53, boylam 39.70–40.05) | 30 m | Mekke, Mina, Müzdelife, Arafat ve çevresi |
| Şehir | Kâbe çevresi 6 × 6 km | 8 m | Harem, mahalleler, Safâ ve Merve, çevredeki dağlar |

Koordinat sistemi: Kâbe (21.42250 K, 39.82621 D) başlangıç noktası; x doğuya, z güneye doğru metre.

## Üretim hattı

```bash
cd tools/terrain
gcc -O3 -o c/akarsu c/akarsu.c -lm       # bir kez: akarsu evrimi programı
python3 04_tarihi_arazi.py   # → site/dunya/data/dem.js ve site/dunya/assets/harita/*.jpg, sehir_ayrinti.png
python3 03_yollari_cikar.py  # → site/dunya/data/routes.js
```
(`02_araziyi_hazirla.py` eski SRTM hattıdır; artık kullanılmıyor.)

`04_tarihi_arazi.py` şunları yapar:
1. **Bugünkü yapıları ayıklar.** Vadi tabanında morfolojik açma ile binalar silinir; şehir ızgarasında yamaçlar 40 m'lik yumuşatmayla yol yarmalarından ve yamaç evlerinden arındırılır.
2. **Tarihî düzeltmeler** (aşağıdaki tablo).
3. **Akarsu gücü yasasıyla arazi evrimi** (`c/akarsu.c`): dağlarda dallanan dere yatakları ve keskin sırtlar oyulur; vadi tabanı ve ölçülmüş büyük ölçekli yükseklikler korunur. Dere ve sırtların ayrıntısı temsilîdir, dağların yeri ve yüksekliği ölçümdür.
4. **Pişirme:** kabartma gölgesi, kaya/kum ayrımı ve kuru dere yatakları harita görüntülerine; yüzey yönü ve girinti kararması 3B arazinin ayrıntı dokusuna; kaya ağırlığı `dem.js` içine yazılır.

## Yapılan düzeltmeler

| # | Sorun | Düzeltme | Doğruluk etiketi |
|---|---|---|---|
| 1 | Uydu ölçümü binaları zemin sanar; şehirde bugünkü oteller ve yarmalar araziye karışmış | Vadi tabanında morfolojik açma (≈70 m), yamaçlarda yumuşatma | Ölçülmüş, düzeltilmiş |
| 2 | Ölçüm dağların dere ayrıntısını yumuşatır | Akarsu evrimi ile dere ve sırtlar yeniden oyuldu | Temsilî ayrıntı |
| 3 | Uydu ölçümü sivri zirveleri alçak gösterir (Hira 573 m, Sevr 744 m ölçüldü) | Hira 642 m, Sevr 759 m bilinen yüksekliklerine getirildi | Kaynakta geçen |
| 4 | Cebel-i Rahme küçük olduğu için veride neredeyse yok | Ovadan ~70 m yükselecek şekilde düzeltildi | Kaynakta geçen |
| 5 | Ebû Kubeys 20. yüzyılda tıraşlandı, üzerine saray yapıldı | Kaynaklardaki ~420 metrelik hâline (çıktı: 416 m), kuzey-kuzeydoğu yönlü, doğudaki dağ kütlesine bağlanan çok tepeli bir sırt olarak getirildi | Kaynakta geçen yükseklik, temsilî biçim |
| 6 | Safâ ve Merve bugün kapalı galerinin içinde | Küçük tepe biçimleri verildi (6 m ve 8 m) | Temsilî |
| 7 | Kayalık alanlar veride yumuşak görünür | Görünüşe birkaç metrelik kaya pürüzü eklenir (uygulama içinde; şehir ızgarasında yarı güçte); rakım göstergesi ölçülen değeri gösterir | Temsilî görünüm |

## Bilinen sınırlar

- **Kâbe zemini** bu veride ~295 m çıkıyor; bazı kaynaklar 277 m veriyor. Fark büyük olasılıkla yükseklik referansı ve şehirdeki yapı etkisinden kaynaklanıyor.
- **Vadi tabanı** 600 yılındakinden birkaç metre farklı olabilir; yüzyıllar boyunca seller toprak taşıdı, şehir yükseldi ve kazıldı.
- 2000 yılından sonra kaldırılan tepeler (Ecyâd Kalesi tepesi, Ömer Dağı) veride hâlâ mevcuttur; bu, 600 yılına daha yakındır.
- Ölçüm çözünürlüğü 30 m; daha küçük yeryüzü şekilleri (dere içi kayalar, küçük sırtlar) temsilîdir.

## Yollar

Hac yolu ve dört kervan yolu (Şam, Yemen, Şuaybe–Cidde, Taif), 30 m'lik ızgarada **A\* araması** ile bulundu: dik yokuş ve tırmanış pahalı, düz vadi tabanı ucuz. Sonuç, o arazide yürünebilecek en doğal hattır; tarihî yolun santim santim izi değildir. Hac yolu Muallâ, Akabe, Mina, Muhassir ve Müzdelife'nin yakınından geçecek şekilde ara noktalarla yönlendirildi.

## Mekân koordinatları

Mekânlar gerçek enlem ve boylamlarından metreye çevrilerek yerleştirildi. Kaynaklarda kesin yeri belirsiz olanlar (Dâru'n-Nedve, doğum yeri, Şi'b Ebî Tâlib, Harem sınır taşları) yaklaşık konumdadır ve uygulamada öyle belirtilir. Safâ ile Merve arası 450 m olacak şekilde ayarlandı.

## Evler

Mekke'nin 600 yılındaki evlerine dair bir plan ya da kazı bulgusu yoktur. Evler kaynaklarda geçen sokak ve mahalle düzenine göre, vadi tabanında ve sokakları açık bırakarak **temsilî** olarak yerleştirildi; sayıları ve tek tek yerleri gerçek değildir.

## Görsel malzeme (dokular ve ışık)

| Malzeme | Kaynak | Lisans | Not |
|---|---|---|---|
| Arazi dokuları: kaya, kaya2, çakıl, kum, toprak | ambientCG: Rock035, Rock061, Ground110, Ground093A, Ground081 | CC0 | `tools/assets/dokulari_hazirla.py` ile ortalama renkleri Mekke granitine ve vadi kumuna göre ayarlanır; çıktı `site/dunya/assets/doku/` (bağlantılar `kaynaklar.json` içinde) |
| Gökyüzü | Preetham gün ışığı modeli (three.js örneklerinden uyarlandı) | MIT | Hesaplanmış, indirme yok |
| Güneşin yeri | Güneş konumu formülü, Mekke enlemi 21,42° K | — | **Ölçülmüş/hesaplanmış.** Yılın günü temsilîdir (ilkbahar ekinoksu), çünkü hac ayı mevsimler arasında dolaşıyordu. Saatler güneş saatidir. |

Ham zip dosyaları depoya konmaz (yaklaşık 130 MB); betik onlardan yaklaşık 6 MB'lık site dosyalarını üretir.

## Mekânlar ve mağaralar

| Mekân | Yer | Biçim | Not |
|---|---|---|---|
| Hira Mağarası | Yaklaşık 21,4575° K, 39,8593° D; Nur Dağı zirvesinin ~35 m altında, ağzı Kâbe yönüne | Temsilî | Ölçüler kaynaklardaki 3,5 × 1,5 m'ye yakın tutuldu |
| Sevr Mağarası | Yaklaşık 21,3773° K, 39,8492° D; Sevr zirvesinin yakınında | Temsilî | Kayaların biçimi temsilî |
| Makâm-ı İbrâhim | Kâbe duvarının dibinde, kapıya yakın | Temsilî | Rivayete göre bugünkü yerine Hz. Ömer döneminde alındı |
| Cemreler | Mina girişinde, hac yolu boyunca | Taş yığını ve küçük işaret taşı | Bugünkü duvarlar 2000'li yıllarda yapıldı |

Hira ve Sevr zirveleri ölçümden yükseltildiği için uygulamada zirve çevresine kırıklı granit sırtları eklenir (`peak()`); ölçümün hata payı içindedir.

## Şehir atlası ve kabile bölgeleri

`site/dunya/icerik/atlas.js` elle yazılır. Kabile bölgeleri ve tek tek yerler (ev, kuyu, çarşı, geçit) Ezrakî'nin *Ahbâru Mekke* kitabındaki tariflerden ("falanın evinin yanında, filan sokağın ağzında") ve TDV İslâm Ansiklopedisi'nden çıkarıldı. Kesin sınır yoktur; haritada bölgeler kesikli çizgiyle ve "yaklaşıktır" notuyla gösterilir. Başka projelerin (SirahMaps, Bin İmâd) haritalarından konum alınmadı. Her kaydın `kaynak` ve `etiket` alanı vardır.

## Medine ve Hicaz (16 Ekim 2026)

| Veri | Kapsam | Aralık | Dosya |
|---|---|---|---|
| Medine bölgesi | enlem 24.30–24.62, boylam 39.42–39.82 (≈ 40 × 35 km) | 30 m (şehir ±5,5 km: 10 m) | `tools/terrain/raw/medine_copernicus30.bin` → `05_medine_arazi.py` → `site/dunya/data/medine/dem.js` |
| Hicaz genel | enlem 20–25, boylam 38–42 | ≈ 250 m (GLO-90'ın küçültülmüş katmanı) | `tools/terrain/raw/hicaz_genel.bin` → `06_hicaz.py` → `assets/harita/hicaz.jpg`, `data/hicaz.js` |

- Kaynak yine Copernicus DEM (AWS açık veri). Dosyalar tarayıcıda kesilip indirildi.
- Medine'de başlangıç noktası Mescid-i Nebevî'dir (24.4672 K, 39.6111 D). Zemini veride 607 m çıkıyor; bugün yaklaşık 608 m verilir.
- **Harralar** (Vâkım ve Vebere): yerleri kaynaklarda bellidir, sınırları elle çizilmiş temsilî çizgilerdir. Haritada koyu, 3B'de kara kaya olarak görünürler.
- **Okçular Tepesi** bugün aşınmıştır; küçük bir tepe olarak geri konmuştur (temsilî yükseklik).
- **Hicaz haritasındaki yollar:** Ara noktalardan geçen, arazi üzerinden en az zahmetli hatlar. Mekke–Medine yolu 445 km çıkıyor; kaynaklarda ≈ 450 km. Hicret yolu temsilîdir.
- **Yerlerin konum etiketleri** `icerik/bolgeler.js` içinde: ölçülmüş / kaynakta geçen / yaklaşık. Yeri tartışmalı olanlar "yaklaşık" etiketlidir: Huneyn, Nahle, Zâtu Irk, Ebvâ, Kudeyd, Gadîr-i Hum, Recî', Ukâz.

## Küçük bölgeler: Bedir, Hudeybiye, Ci'râne ve Huneyn, Tâif

- **Veri:** Copernicus GLO-30. Dört bölge tek dosyada: `tools/terrain/raw/bolgeler_copernicus30.bin` (2048 baytlık JSON başlık ve her bölgenin ofseti).
- **Üretim:** `python3 07_bolge_arazi.py <bölge>` → `data/<bölge>/dem.js` ve `assets/harita/<bölge>/`.
- **Yollar:** `BOLGE=<bölge> python3 03_yollari_cikar.py` (yön yolları, temsilî).
- **Başlangıç noktaları:**
  - Bedir kuyuları (23.7792, 38.7914)
  - Hudeybiye / eş-Şümeysî (21.444, 39.611)
  - Ci'râne (21.5617, 40.0255; vadinin düz tabanı, yaklaşık)
  - Tâif (21.2703, 40.4158)
- **Yeri yaklaşık ya da temsilî olanlar:** Bedir'deki iki yamaç, Arîş ve kuyular; Rıdvân ağacı; Huneyn vadisi (yeri tartışmalı); Tâif suru, bağlar ve ordugâh. İçerik dosyalarında (`icerik/<bölge>.js`) her yerin etiketi ve kaynağı yazılıdır.

## Hicaz haritası (karolu, net)

**Veri**
- Copernicus GLO-90 (3 yay saniyesi ≈ 90 m), tam çözünürlükte: enlem 19–30 K, boylam 34–43 D.
- Tarayıcıda `tools/terrain/08_hicaz_tarayicida_indir.js` ile indirilir. Çıkan `raw/hicaz_glo90_tam.bin` dosyası ~108 MB olduğu için depoya konmaz.

**Pişirme** (`06_hicaz.py`)
- Yükseklik kübik ara değerle ≈ 46 m'ye inceltilir; gölge bu ince ızgarada hesaplanır.
- Karo piramidi: 512 piksellik webp karolar, 7 düzey (z0–z6), toplam ~31 MB.
- Harita kapsamı: enlem 19,8–30, boylam 34,6–42,3 (Tebük, Akabe körfezi, Dûmetü'l-Cendel'den Tâif'in güneyine).

**Yollar**
- Yollar arazi üzerinden en az zahmetli hat olarak hesaplanır.
- Hicret yolu ve Şam yolunun tarihî güzergâhı temsilîdir.

**Yerler**
- `icerik/bolgeler.js` dosyasında 70 yer var:
  - şehirler ve antik kentler;
  - mîkatlar ve Harem sınırı;
  - gazve ve seriyyeler;
  - yol durakları, dağlar, vadiler, kuyular, panayırlar ve limanlar.
- Ayrıca 31 bölge ve kabile adı var.
- Her yerin bir etiketi var: "yeri ölçülmüş", "kaynakta geçen" ya da "yeri yaklaşık".
- Yeri tartışmalı olanlar (Bi'r-i Maûne, Zâtü's-Selâsil, Hubâşe, Evtâs, Buvât, Uşeyre vb.) "yaklaşık" diye işaretlidir ve kartlarında da öyle yazar.
- Kabile yurtları yalnız yön bulmak içindir; sınırları kesin değildir.

**Kaynaklar:** İbn Hişam, *es-Sîre*; Vâkıdî, *el-Megâzî*; İbn Sa'd, *et-Tabakât*; Yâkût, *Mu'cemü'l-büldân*; TDV İslâm Ansiklopedisi ilgili maddeler.

### Genişleme: Şam, Filistin, Sînâ ve Mısır
- Ek veri: `raw/sam_misir_glo90_tam.bin`. İki parça var: enlem 30–37 × boylam 29–43, ve enlem 19–30 × boylam 29–34. Aynı GLO-90 tam çözünürlükte; depoya konmaz.
- Harita kapsamı: enlem 19,8–37, boylam 29–42,3. Karolar 8 düzey (z0–z7).
- Deniz yalnız harita kenarına bağlı su parçalarıdır. Lût gölü ve Taberiye gölü ayrıca su olarak boyanır; Ürdün vadisindeki deniz seviyesi altındaki karalar kara kalır.
- Eklenen yerler:
  - Kur'an'da geçen ya da Kur'an kıssalarıyla ilişkilendirilen yerler: Mescid-i Aksâ/Kudüs, Lût kavminin yurdu, Tûr-i Sînâ, Menf (Mısır), er-Rakîm (Ashâb-ı Kehf), Antakya (Yâsîn yorumu).
  - Erken dönem savaşları: Mûte, Ecnâdeyn, Fıhl, Yermük, Sıffîn.
  - Şehirler: Gazze, Busrâ, Dımaşk, Humus, Halep, Fustât, İskenderiye, Hafn…
- İlişkilendirmesi tartışmalı olanların kartlarında bu yazılıdır.
