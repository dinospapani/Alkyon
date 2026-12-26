"""Alkyon m-tk-accshape: σχήματα φελλού / βαριδιού (κάθετα, 150×210) -> img/tk3/a-<είδος>-<σχήμα>.webp + -m.webp.

Πηγή: λωρίδα 5 στρωμάτων του mockup «Πεδία ανά είδος αξεσουάρ» (150×1050 RGBA: μάσκα 1ου χρώματος, μάσκα 2ου, σκιά multiply, λάμψη 90%, σταθερά μέρη),
ή παραγόμενο σχήμα (εξάγωνο, μπομπάρδα: render() πιο κάτω, ίδιος φωτισμός). Βγαίνει μάσκα 200% και ΜΙΑ εικόνα hard-light, όπως το .tk3 (mk3d.py).
hard-light: s<=.5 -> 2·s·c, s>.5 -> c+(2s-1)(1-c)· το s διαλέγεται ώστε με μεσαίο χρώμα (c=.5) να βγαίνει ακριβώς το αποτέλεσμα του mockup.
Χρήση: python3 mkshape.py ΦΑΚΕΛΟΣ_ΛΩΡΙΔΩΝ img/tk3
"""
import sys, os, glob, numpy as np
from PIL import Image
from scipy import ndimage as ndi
W, H = 150, 210

def split(im):
    a = np.asarray(im.convert('RGBA')).astype(np.float32) / 255
    return [a[i * H:(i + 1) * H] for i in range(5)]

def save(out, name, s, alpha, m1, m2):
    Image.fromarray((np.dstack([np.clip(s, 0, 1), np.clip(alpha, 0, 1)]) * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(out, name + '.webp'), 'WEBP', quality=84, method=6)
    if m1 is None: return
    a = np.hstack([m1, m2]); Image.fromarray((np.dstack([np.zeros(a.shape + (3,), np.float32), np.clip(a, 0, 1)]) * 255 + .5).astype(np.uint8), 'RGBA').save(os.path.join(out, name + '-m.webp'), 'WEBP', quality=70, method=6)

def convert(layers, out, name):
    m1, m2, sh, hi, ot = layers; b = np.clip(m1[..., 3] + m2[..., 3], 0, 1)
    mul = 1 - sh[..., 3:4] * (1 - sh[..., :3]); h = hi[..., 3:4] * .9
    t = .5 * mul * (1 - h) + h * hi[..., :3]; oa = ot[..., 3:4]
    t = t * (1 - oa) + ot[..., :3] * oa
    save(out, name, t, np.maximum(b, ot[..., 3]), m1[..., 3], m2[..., 3])

def bubble(layers, out, name):
    ot = layers[4]; al = ot[..., 3]; lum = ot[..., :3].mean(-1); save(out, name, ot[..., :3], al, None, None)   # διάφανο: όπως το mockup
    sat = ot[..., :3].max(-1) - ot[..., :3].min(-1); knob = ndi.binary_dilation(ndi.binary_opening((lum < .2) & (sat < .09) & (al > .5), iterations=2), iterations=3)
    core = (al > .5) & ~knob; med = np.median(lum[core]); s = np.where(lum < med, .28 + .22 * lum / med, .5 + .5 * np.clip((lum - med) / (1 - med), 0, 1) ** .9)
    rgb = np.where(knob[..., None], ot[..., :3], s[..., None]); m = al * ~knob; y = np.arange(H)[:, None]; ys = np.where(al > .3)[0]; mid = (ys.min() + ys.max()) / 2 + 6
    save(out, name + '-c', rgb, al, m * (y < mid), m * (y >= mid))

# ---------- δύο νέα σχήματα: ακτίνες πάνω σε απλές επιφάνειες, φως πάνω αριστερά ----------
def render(kind, S=4):
    w, h = W * S, H * S; X, Y = np.meshgrid((np.arange(w) + .5) / S - W / 2, (np.arange(h) + .5) / S)
    N = np.zeros((h, w, 3), np.float32); cov = np.zeros((h, w), bool); part = np.zeros((h, w), np.int8)
    def rev(r, y0, y1, p):   # εκ περιστροφής: ακτίνα r(y)
        ys = np.arange(h)[:, None] / S; R = np.where((ys >= y0) & (ys <= y1), r(ys), 0) * np.ones((1, w)); dr = np.gradient(R[:, 0], 1 / S)[:, None]
        z = np.sqrt(np.maximum(R ** 2 - X ** 2, 0)); q = (np.abs(X) < R) & (R > .3); n = np.stack([X / np.maximum(R, 1e-3), np.broadcast_to(-dr, X.shape), z / np.maximum(R, 1e-3)], -1); n /= np.linalg.norm(n, axis=-1, keepdims=True)
        N[q] = n[q]; cov[q] = True; part[q] = p
    def ring(cx, cy, R, r, p):
        d = np.hypot(X - cx, Y - cy); u = (d - R) / r; q = np.abs(u) < 1; z = np.sqrt(np.maximum(1 - u ** 2, 0)); n = np.stack([(X - cx) / np.maximum(d, 1e-3) * u, (Y - cy) / np.maximum(d, 1e-3) * u, z], -1); N[q] = n[q]; cov[q] = True; part[q] = p
    if kind == 'hex':
        ring(0, 19, 8, 2.6, 1); y0, y1, R = 30, 196, 32; bev = 15
        k = np.clip(np.minimum((Y - y0) / bev, 1), 0, 1) * .45 + .55; k *= np.clip((y1 - Y) / bev, 0, 1) * .4 + .6; half = R * k; q = (np.abs(X) < half) & (Y > y0) & (Y < y1); u = X / np.maximum(half, 1e-3)
        fx = np.where(u < -.5, -.80, np.where(u > .5, .80, 0.)); fz = np.sqrt(1 - fx ** 2); fy = np.where(Y < y0 + bev, -.62, np.where(Y > y1 - bev, .62, 0.)); n = np.stack([fx, fy, fz], -1).astype(np.float32); N[q] = n[q]; cov[q] = True; part[q] = 1
    else:
        rev(lambda y: np.full_like(y, 1.7), 8, 206, 3)
        rev(lambda y: 15.5 * np.sqrt(np.clip(np.sin(np.pi * np.clip((y - 78) / 116, 0, 1) ** .82), 0, 1)) + .01, 78, 194, 2)
        rev(lambda y: 4.6 - 1.8 * (y - 60) / 24, 60, 82, 1); rev(lambda y: np.full_like(y, 3.4), 14, 62, 1); ring(0, 202, 4, 1.4, 3)
    if kind != 'hex': pass
    # φως: κύριο πάνω αριστερά, απαλό δεξιά· ματ μολύβι με κόκκο, γυαλιστερό πλαστικό
    L = np.array([-.52, -.55, .66]); L = L / np.linalg.norm(L); F = np.array([.75, .1, .55]); F = F / np.linalg.norm(F)
    N = np.dstack([ndi.gaussian_filter(N[..., i], S * .45) for i in range(3)]) if kind == 'hex' else N
    if kind == 'hex':
        g = np.random.default_rng(7); noi = ndi.gaussian_filter(g.standard_normal((h, w)), S * .5); noi /= noi.std(); big = ndi.gaussian_filter(g.standard_normal((h, w)), S * 3); big /= big.std(); N = N + np.dstack([noi * .07 + big * .05, np.roll(noi, 9, 0) * .07, np.zeros_like(noi)])
    N = N / np.maximum(np.linalg.norm(N, axis=-1, keepdims=True), 1e-3)
    d = np.clip(N @ L, 0, 1); f = np.clip(N @ F, 0, 1); hv = L + np.array([0, 0, 1]); hv /= np.linalg.norm(hv); sp = np.clip(N @ hv, 0, 1)
    if kind == 'hex': s = .17 + .36 * d + .07 * f + .12 * sp ** 14
    else: s = .24 + .27 * d + .07 * f + np.where(part == 3, 0, .5 * sp ** 60 + .10 * sp ** 10)
    rgb = np.repeat(s[..., None], 3, -1); q3 = part == 3; rgb[q3] = np.clip((.25 + .75 * d[q3])[:, None] * np.array([.66, .70, .74]) + (.5 * sp[q3] ** 30)[:, None], 0, 1)
    down = lambda a: np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    c = cov.astype(np.float32); A = down(c); f2 = ndi.distance_transform_edt(~cov, return_indices=True)[1]; rgb = rgb[f2[0], f2[1]]
    if kind == 'hex': m1 = c * (Y < 150); m2 = c * (Y >= 150)
    else: m1 = c * (part == 1); m2 = c * (part == 2)
    return down(rgb), A, down(m1.astype(np.float32)), down(m2.astype(np.float32))

if __name__ == '__main__':
    src, out = sys.argv[1:3]
    for f in sorted(glob.glob(os.path.join(src, '*.png'))):
        n = 'a-' + os.path.basename(f)[:-4]; ly = split(Image.open(f)); (bubble if n == 'a-float-bubble' else convert)(ly, out, n)
    for k, n in (('hex', 'a-sinker-hex'), ('bombarda', 'a-float-bombarda')):
        s, A, m1, m2 = render(k); save(out, n, s, A, m1, m2)
