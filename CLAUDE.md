# Proje notları (Claude için)

Bu depoda çalışırken önce şu belgeleri oku: `docs/VIZYON.md`, `docs/MIMARI.md`, `docs/ICERIK_KURALLARI.md`, `docs/YOL_HARITASI.md`.

## Çalışma biçimi
- Proje sahibi bir öğretmen; teknik terim bilmesi gerekmez. Kararları ve sonuçları Türkçe, sade dille anlat.
- İş kilometre taşlarıyla ilerler. Bir kilometre taşına başlamadan önce ne yapılacağını ve sonunda ne görüleceğini kısaca anlat, onay al.
- Her değişiklikten sonra duman testini çalıştır: `node tools/test/duman_testi.js` ve `node tools/test/duman_testi.js --telefon`.
- Görsel değişikliklerden sonra `tools/test/ekran_goruntusu.js` ile önce/sonra görüntüsü al (Playwright, ekran kartı olmadan; görünüm başına 1–2 dakika).
- `site/dunya/data/*.js` dosyaları üretilir; elle düzenleme, `tools/terrain/` betiklerini çalıştır.

## Değişmez içerik kuralları (özet)
- Hz. Peygamber, ehl-i beyt ve sahâbe tasvir edilmez ve konuşturulmaz.
- Putlar kaynaktaki tariflere göre "temsilî" gösterilir; bugün yaşayan dinlerin figürlerine benzetilmez.
- Her tarihî bilginin kaynağı olur; bilgi "ölçülmüş / kaynakta geçen / temsilî" diye etiketlenir.
- Kutsal anlarda puan, yarış, rozet yok. Şiddet ve kurban gösterilmez, temsil edilir.

## Mimari ilke
Simülasyon çekirdeği ekrandan bağımsızdır; sunum yalnızca çizer, oyun katmanı yalnızca komut gönderir. Metinler koddan ayrı veri dosyalarında durur.
