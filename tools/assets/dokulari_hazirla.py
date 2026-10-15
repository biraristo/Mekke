#!/usr/bin/env python3
"""
Arazi dokularını hazırlar (ambientCG, CC0).

Her doku için ambientCG'nin 2K-JPG zip dosyası girdi olarak verilir; çıktı
site/dunya/assets/doku/ altında üç dosyadır:
  <ad>_renk.jpg    renk (sRGB), ortalama rengi Mekke arazisine göre ayarlanmış
  <ad>_normal.jpg  yüzey girinti-çıkıntısı (OpenGL düzeni)
  <ad>_veri.jpg    R = gölgelenme (AO), G = pürüzlülük, B = yükseklik

Kullanım:
  python3 tools/assets/dokulari_hazirla.py <zip klasörü> [--boyut 1024]

Zip dosyaları depoya konmaz (büyük); bağlantıları KATMANLAR listesinde ve
docs/VERI_VE_DOGRULUK.md içinde. Hepsi CC0 (serbest kullanım).
"""
import io
import json
import os
import sys
import zipfile

import numpy as np
from PIL import Image

KOK = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
HEDEF = os.path.join(KOK, 'site', 'dunya', 'assets', 'doku')

# Sıra önemli: arazi gölgelendiricisindeki katman numaraları bu sırayı izler.
# hedef: ortalama renk (sRGB 0-255); doygunluk: özgün rengin ne kadarı korunur
KATMANLAR = [
    dict(ad='kaya',   kaynak='Rock035',    hedef=(92, 81, 73),    doygunluk=0.25, kontrast=0.5, not_='Koyu granit; dağların ana yüzeyi'),
    dict(ad='kaya2',  kaynak='Rock061',    hedef=(124, 101, 84),  doygunluk=0.5,  not_='Kahverengi, güneşte yanmış kaya; çeşitlilik'),
    dict(ad='cakil',  kaynak='Ground110',  hedef=(140, 124, 104), doygunluk=0.6,  not_='Dağ eteği ve dere yatağı çakılı'),
    dict(ad='kum',    kaynak='Ground093A', hedef=(195, 172, 135), doygunluk=0.8,  not_='Vadi kumu, rüzgâr izli'),
    dict(ad='toprak', kaynak='Ground081',  hedef=(168, 148, 119), doygunluk=0.6,  not_='Sıkışmış toprak, yol ve vadi tabanı'),
]


def oku(z, kaynak, ek):
    ad = f'{kaynak}_2K-JPG_{ek}.jpg'
    return Image.open(io.BytesIO(z.read(ad)))


def renk_ayarla(img, hedef, doygunluk, kontrast=1.0):
    a = np.asarray(img.convert('RGB'), dtype=np.float32) / 255.0
    lum = a @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
    a = lum[..., None] + (a - lum[..., None]) * doygunluk          # rengi biraz soldur
    ort = a.reshape(-1, 3).mean(0)
    a = ort + (a - ort) * kontrast                                   # parlak damarları yumuşat
    a = a * (np.array(hedef, dtype=np.float32) / 255.0) / np.maximum(ort, 1e-4)  # ortalamayı hedefe taşı
    return Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8))


def main():
    klasor = sys.argv[1]
    boyut = int(sys.argv[sys.argv.index('--boyut') + 1]) if '--boyut' in sys.argv else 1024
    os.makedirs(HEDEF, exist_ok=True)
    bilgi = []
    for k in KATMANLAR:
        zips = [f for f in os.listdir(klasor) if f.endswith(f'{k["kaynak"]}_2K-JPG.zip')]
        if not zips:
            sys.exit(f'{k["kaynak"]}_2K-JPG.zip bulunamadı')
        with zipfile.ZipFile(os.path.join(klasor, zips[0])) as z:
            r = lambda e: oku(z, k['kaynak'], e).resize((boyut, boyut), Image.LANCZOS)
            renk = renk_ayarla(r('Color'), k['hedef'], k['doygunluk'], k.get('kontrast', 1.0))
            normal = r('NormalGL').convert('RGB')
            ao = r('AmbientOcclusion').convert('L')
            pur = r('Roughness').convert('L')
            yuk = r('Displacement').convert('L')
        veri = Image.merge('RGB', (ao, pur, yuk))
        renk.save(os.path.join(HEDEF, f'{k["ad"]}_renk.jpg'), quality=88, optimize=True, progressive=True)
        normal.save(os.path.join(HEDEF, f'{k["ad"]}_normal.jpg'), quality=92, optimize=True)
        veri.save(os.path.join(HEDEF, f'{k["ad"]}_veri.jpg'), quality=92, optimize=True)
        ort = np.asarray(renk, dtype=np.float32).reshape(-1, 3).mean(0)
        bilgi.append(dict(ad=k['ad'], kaynak=f'ambientCG {k["kaynak"]} (CC0)',
                          baglanti=f'https://ambientcg.com/get?file={k["kaynak"]}_2K-JPG.zip',
                          ortalama=[round(float(v)) for v in ort], not_=k['not_']))
        print(k['ad'], 'tamam, ortalama renk', [round(float(v)) for v in ort])
    with open(os.path.join(HEDEF, 'kaynaklar.json'), 'w', encoding='utf-8') as f:
        json.dump(dict(boyut=boyut, lisans='CC0 1.0 — https://ambientcg.com', katmanlar=bilgi), f, ensure_ascii=False, indent=1)
    toplam = sum(os.path.getsize(os.path.join(HEDEF, f)) for f in os.listdir(HEDEF))
    print(f'toplam {toplam / 1e6:.1f} MB')


if __name__ == '__main__':
    main()
