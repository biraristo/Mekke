#!/usr/bin/env python3
"""
Three.js'in modül sürümünü (three.module.min.js) klasik bir betiğe çevirir.

Uygulama şimdilik klasik <script> olarak yüklendiği ve global THREE nesnesini
kullandığı için, son satırdaki `export{a as X,...}` ifadesi
`window.THREE={X:a,...}` hâline getirilir ve bütün kod bir fonksiyonun içine alınır.
Kütüphane siteyle birlikte barındırılır; CDN'e bağımlılık kalmaz (okul ağları, çevrimdışı).

Kullanım:
  git clone --depth 1 --branch r170 --filter=blob:none --sparse https://github.com/mrdoob/three.js.git
  python3 tools/vendor/three_klasik_yap.py three.js/build/three.module.min.js site/dunya/vendor/three.r170.min.js
"""
import re
import sys

kaynak, hedef = sys.argv[1], sys.argv[2]
kod = open(kaynak, encoding='utf-8').read()
m = re.search(r'export\s*\{([^}]*)\};?\s*$', kod)
if not m:
    sys.exit('export satırı bulunamadı')
if re.search(r'^\s*import[\s{*]', kod, re.M):
    sys.exit('dosyada import var; tek dosyalık bir sürüm kullanın')
ciftler = []
for parca in m.group(1).split(','):
    parca = parca.strip()
    if not parca:
        continue
    yerel, _, dis = parca.partition(' as ')
    ciftler.append(f'{(dis or yerel).strip()}:{yerel.strip()}')
govde = kod[:m.start()]
lisans = '/* three.js r' + re.search(r'const \w+="(\d+)"', kod).group(1) + ' — MIT lisansı, https://threejs.org — klasik betiğe çevrildi: tools/vendor/three_klasik_yap.py */\n'
cikti = lisans + '(function(){"use strict";\n' + govde + '\nwindow.THREE=Object.freeze({' + ','.join(ciftler) + '});\n})();\n'
open(hedef, 'w', encoding='utf-8').write(cikti)
print(f'{hedef}: {len(ciftler)} ad, {len(cikti) // 1024} KB')
