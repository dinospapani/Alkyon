"""Εικόνες ειδών (img/sp/<latin>.webp, 360×120, διάφανο φόντο) από εικόνες ChatGPT με επίπεδο φόντο
πράσινο #00FF00 (ή ματζέντα #FF00FF για πράσινα ψάρια). Χρήση: python3 mksp.py <in.png> <out.webp> [g|m]"""
import sys
import numpy as np
from PIL import Image

def key(path, out, mode='g'):
    im = np.asarray(Image.open(path).convert('RGB')).astype(np.int32)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    k = (g - np.maximum(r, b)) if mode == 'g' else (np.minimum(r, b) - g)
    a = np.clip((90 - k) * 255 / 55, 0, 255).astype(np.uint8)          # k>90 διάφανο, <35 αδιαφανές
    rgb = im.copy()
    if mode == 'g':
        m = np.maximum(r, b); rgb[..., 1] = np.where(g > m, m, g)          # αφαίρεση πράσινης ανταύγειας
    else:
        lo = np.minimum(r, b); hi = np.maximum(g, 0)
        sp = (r > g) & (b > g)
        rgb[..., 0] = np.where(sp, np.minimum(r, g + (r - g) * 0.4), r); rgb[..., 2] = np.where(sp, np.minimum(b, g + (b - g) * 0.4), b)
    H, W = a.shape
    on = a > 128
    cols = on.sum(0); rows = on.sum(1)
    xs = np.where(cols > max(2, H * 0.006))[0]; ys = np.where(rows > max(2, W * 0.004))[0]
    x0, x1, y0, y1 = xs[0], xs[-1], ys[0], ys[-1]
    pad = 8; x0 = max(0, x0 - pad); y0 = max(0, y0 - pad); x1 = min(W - 1, x1 + pad); y1 = min(H - 1, y1 + pad)
    rgba = np.dstack([np.clip(rgb, 0, 255).astype(np.uint8), a])[y0:y1 + 1, x0:x1 + 1]
    src = Image.fromarray(rgba, 'RGBA')
    OW, OH = 360, 120
    s = min((OW - 6) / src.width, (OH - 6) / src.height)
    src = src.resize((max(1, round(src.width * s)), max(1, round(src.height * s))), Image.LANCZOS)
    o = Image.new('RGBA', (OW, OH), (0, 0, 0, 0)); o.alpha_composite(src, ((OW - src.width) // 2, (OH - src.height) // 2))
    o.save(out, 'WEBP', quality=88, method=6)
    edge = (x0 <= pad or y0 <= pad or x1 >= W - 1 - pad or y1 >= H - 1 - pad)
    return {'bb': (int(x0), int(y0), int(x1), int(y1)), 'touch_edge': bool(edge)}

if __name__ == '__main__':
    print(key(sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'g'))
