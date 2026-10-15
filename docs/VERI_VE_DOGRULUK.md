# Arazi verisi ve doğruluk

## Kaynak

Arazi, NASA'nın Şubat 2000'de uzay mekiği Endeavour ile yaptığı **SRTM** radar ölçümüne dayanır. Veri, AWS Terrain Tiles (terrarium biçimi) üzerinden alındı. Ham dosyalar `tools/terrain/raw/` klasöründe.

| Izgara | Kapsam | Aralık | Kullanım |
|---|---|---|---|
| Bölge | 36 × 25 km (enlem 21.30–21.53, boylam 39.70–40.05) | 60 m | Mekke, Mina, Müzdelife, Arafat ve çevresi |
| Şehir | Kâbe çevresi 3 × 3 km | 10 m | Harem, mahalleler, Safâ ve Merve |

Koordinat sistemi: Kâbe (21.42250 K, 39.82621 D) başlangıç noktası; x doğuya, z güneye doğru metre.

## Üretim hattı

```bash
cd tools/terrain
# 1. Ham veri tarayıcıda indirilir: 01_tarayicida_indir.js
python3 02_araziyi_hazirla.py   # → site/dunya/data/dem.js
python3 03_yollari_cikar.py     # → site/dunya/data/routes.js
```

## Yapılan düzeltmeler

| # | Sorun | Düzeltme | Doğruluk etiketi |
|---|---|---|---|
| 1 | Uydu ölçümü binaları zemin sanar; şehirde 2000 yılının otelleri araziye karışmış | Vadi tabanında, her 250 m çevredeki en alçak %5'lik ölçümler esas alındı; dağlar olduğu gibi bırakıldı | Ölçülmüş, düzeltilmiş |
| 2 | Karolarda kare kare basamaklanma | Hafif yumuşatma | Ölçülmüş |
| 3 | SRTM sivri zirveleri alçak gösterir | Hira 642 m, Sevr 759 m bilinen yüksekliklerine getirildi | Kaynakta geçen |
| 4 | Cebel-i Rahme küçük olduğu için veride neredeyse yok | Ovadan ~70 m yükselecek şekilde düzeltildi | Kaynakta geçen |
| 5 | Ebû Kubeys 20. yüzyılda tıraşlandı, üzerine saray yapıldı | Kaynaklardaki 420 metrelik hâline, kuzey-kuzeydoğu yönlü çok tepeli bir sırt olarak getirildi | Kaynakta geçen yükseklik, temsilî biçim |
| 6 | Safâ ve Merve bugün kapalı galerinin içinde | Küçük tepe biçimleri verildi (6 m ve 8 m) | Temsilî |
| 7 | Kayalık alanlar veride yumuşak görünür | Görünüşe birkaç metrelik kaya pürüzü eklenir (uygulama içinde); rakım göstergesi ölçülen değeri gösterir | Temsilî görünüm |

## Bilinen sınırlar

- **Kâbe zemini** bu veride ~296 m çıkıyor; bazı kaynaklar 277 m veriyor. Fark büyük olasılıkla yükseklik referansı ve şehirdeki yapı etkisinden kaynaklanıyor.
- **Vadi tabanı** 600 yılındakinden birkaç metre farklı olabilir; yüzyıllar boyunca seller toprak taşıdı, şehir yükseldi ve kazıldı.
- 2000 yılından sonra kaldırılan tepeler (Ecyâd Kalesi tepesi, Ömer Dağı) veride hâlâ mevcuttur; bu, 600 yılına daha yakındır.
- Çözünürlük 30–90 m; daha küçük yeryüzü şekilleri veride yoktur.

## Yollar

Hac yolu ve dört kervan yolu (Şam, Yemen, Şuaybe–Cidde, Taif), 60 m'lik ızgarada **A\* araması** ile bulundu: dik yokuş ve tırmanış pahalı, düz vadi tabanı ucuz. Sonuç, o arazide yürünebilecek en doğal hattır; tarihî yolun santim santim izi değildir. Hac yolu Muallâ, Akabe, Mina, Muhassir ve Müzdelife'nin yakınından geçecek şekilde ara noktalarla yönlendirildi.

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
