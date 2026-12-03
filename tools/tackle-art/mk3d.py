"""Alkyon: AI lure render (pure red/blue colour codes on green) -> two web assets.

top  (RGBA WebP): body pixels hold a grey hard-light value (0.5 = keep colour, darker = shade,
                   lighter = gloss); every other pixel keeps its rendered colour (metal, eye, lip).
mask (RGBA WebP, twice as wide): left half alpha = back (colour 1), right half alpha = belly (colour 2).

In the app:  [colour1 div masked by left half] + [colour2 div masked by right half]
             + top image with mix-blend-mode:hard-light, inside an isolated box.
Usage: python3 mk3d.py SRC.png OUTDIR NAME [--fixed]   (--fixed: no recolouring, natural colours)
"""
import sys, os, numpy as np
from PIL import Image
from scipy import ndimage as ndi

W_OUT, H_OUT = 480, 300

def load(src):
    im = np.asarray(Image.open(src).convert('RGB')).astype(np.float32) / 255
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    mx = im.max(-1); mn = im.min(-1)
    S = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0)
    gd = g - np.maximum(r, b)
    alpha = np.clip(1 - (gd - 0.06) / 0.22, 0, 1)
    # green spill on soft edges
    g2 = np.where(alpha < 1, np.minimum(g, np.maximum(r, b) + 0.03), g)
    im = np.stack([r, g2, b], -1)
    return im, mx, S, alpha

def crop_box(alpha, pad=0.06):
    ys, xs = np.where(alpha > 0.3)
    y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    w, h = x1 - x0, y1 - y0
    # fit into W_OUT:H_OUT keeping aspect, centred, with padding
    tw = max(w, h * W_OUT / H_OUT) * (1 + 2 * pad); th = tw * H_OUT / W_OUT
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    return cx - tw / 2, cy - th / 2, cx + tw / 2, cy + th / 2

def to_img(arr, box, mode='RGBA'):
    pil = Image.fromarray((np.clip(arr, 0, 1) * 255).astype(np.uint8), mode)
    # crop may go outside: paste on transparent canvas
    x0, y0, x1, y1 = [int(round(v)) for v in box]
    can = Image.new(mode, (x1 - x0, y1 - y0), (0, 0, 0, 0) if mode == 'RGBA' else 0)
    can.paste(pil, (-x0, -y0))
    return can.resize((W_OUT, H_OUT), Image.LANCZOS)

def main(src, outdir, name, fixed=False):
    im, mx, S, alpha = load(src)
    r, g, b = im[..., 0], im[..., 1], im[..., 2]
    fg = alpha > 0.5
    box = crop_box(alpha)
    os.makedirs(outdir, exist_ok=True)
    if fixed:
        top = np.dstack([im, alpha])
        to_img(top, box).save(os.path.join(outdir, name + '.webp'), 'WEBP', quality=88, method=6)
        return
    red = fg & (r > g + 0.18) & (r > b + 0.18)
    blue = fg & (b > r + 0.18) & (b > g + 0.12)
    # highlights / gloss inside the body: holes of the body mask
    body = ndi.binary_fill_holes(ndi.binary_closing(red | blue, iterations=4)) & fg
    dark = mx < 0.30                      # pupils, dark rings stay as rendered
    extra = body & ~red & ~blue & ~dark
    # assign extra pixels to nearest coded region
    _, (iy, ix) = ndi.distance_transform_edt(~(red | blue), return_indices=True)
    nr = red[iy, ix]
    red2 = red | (extra & nr); blue2 = blue | (extra & ~nr)
    L = np.zeros_like(mx); Wt = np.zeros_like(mx)
    for core, m in ((red, red2), (blue, blue2)):
        if core.sum() < 50: continue
        med = np.median(mx[core]); sm = np.median(S[core])
        L[m] = mx[m] / med
        Wt[m] = np.clip(1 - S[m] / sm, 0, 1)
    f = np.clip(np.maximum(Wt, (L - 1) / 0.6), 0, 1)
    s = np.where(f > 0.02, 0.5 + 0.5 * f, 0.5 * np.clip(L, 0, 1))
    region = red2 | blue2
    top_rgb = np.where(region[..., None], s[..., None].repeat(3, -1), im)
    top = np.dstack([top_rgb, alpha])
    a1 = (red2 * alpha).astype(np.float32); a2 = (blue2 * alpha).astype(np.float32)
    to_img(top, box).save(os.path.join(outdir, name + '.webp'), 'WEBP', quality=86, method=6)
    m1 = to_img(np.dstack([np.zeros_like(im), a1]), box)
    m2 = to_img(np.dstack([np.zeros_like(im), a2]), box)
    sheet = Image.new('RGBA', (W_OUT * 2, H_OUT), (0, 0, 0, 0))
    sheet.paste(m1, (0, 0)); sheet.paste(m2, (W_OUT, 0))
    sheet.save(os.path.join(outdir, name + '-m.webp'), 'WEBP', quality=80, method=6)
    print(name, 'red', int(red2.sum()), 'blue', int(blue2.sum()))

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2], sys.argv[3], '--fixed' in sys.argv)
