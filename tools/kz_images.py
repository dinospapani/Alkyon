"""Alkyon · φωτογραφίες KZ Lures (kzlures.com) για τη βιβλιοθήκη εξοπλισμού.
Άδεια: ο Dinos μίλησε με την KZ (2/12/2026). Μία φωτογραφία ανά μοντέλο, 240 px, WebP, στο img/tackle/kz/.
Τρέχει στο GitHub Actions (το container δεν φτάνει στο Shopify)."""
import json, io, os, sys, urllib.request
from PIL import Image
H = {
 'br75': 'kz-br75-blue-floating-surface-lure-5gr-7-5cm-lrf',
 'br110': 'br-110-sar',
 'br200': 'br-200-sar',
 'popper-95': '100-wooden-handmade-blue-popper-10gr-kz-x-coeball-lure-95mm-floating',
 'popper-150': 'kz-popper-lure-50gr-150mm-floating-100-wooden-handmade',
 'stickbait-95': 'kz-handmade-lure-blue-stickbait-10gr-95mm-sinking-100-wood',
 'stickbait-150': '100-wooden-handmade-stickbait-50gr-kz-x-coeball-lure-150mm-sinking',
 'eginator-35': 'kz-eginator-pink-lady-3-5-17gr-squid-jig-real-shrimp-eging-fishing-uv',
 'eginator-35-skirts': 'kz-eginator-pink-lady-silicone-uv-skirts-squid-jig-3-5-17gr-real-shrimp',
 'devilman-troll-130': 'devilman-trolling-squid-jig-lure-14gr-130mm-slow-sinking-pink-uv-fluo',
 'devilman-eel': 'devilman-handmade-eel-silicone-lures-jig-head-fishing-90gr-130gr',
 'devilman-zoka': 'devilman-handmade-zoka-ball-jig-head-kz-lures-live-bait-fishing-150gr',
}
UA = {'User-Agent': 'Mozilla/5.0 (Alkyon tackle library; info@alkyonfishing.com)'}
def get(u):
    return urllib.request.urlopen(urllib.request.Request(u, headers=UA), timeout=60).read()
out = 'img/tackle/kz'; os.makedirs(out, exist_ok=True); log = []
for slug, h in H.items():
    try:
        p = json.loads(get('https://kzlures.com/products/%s.json' % h))['product']
        src = p['images'][0]['src']; src += ('&' if '?' in src else '?') + 'width=600'
        im = Image.open(io.BytesIO(get(src))).convert('RGB'); im.thumbnail((240, 240))
        im.save(os.path.join(out, slug + '.webp'), 'WEBP', quality=72, method=6)
        log.append('%s ok %dx%d %s' % (slug, im.width, im.height, src.split('/files/')[-1][:80]))
    except Exception as e:
        log.append('%s FAIL %s' % (slug, e))
open('tools/kz_images.txt', 'w').write('\n'.join(log) + '\n'); print('\n'.join(log))
if any('FAIL' in l for l in log): sys.exit(1)
