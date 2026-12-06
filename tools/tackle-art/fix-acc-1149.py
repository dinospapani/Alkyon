"""lure-glow (1.14.149): διόρθωση δύο εικόνων αξεσουάρ (img/tk3).
- g-acc-beads: οι χάντρες φωσφοριζέ έβγαιναν σαν διάφανο γυαλί (η αφαίρεση του πράσινου φόντου έκοψε και μέρος του χρώματος)
  → μέσα σε κάθε χάντρα: το χρώμα πάνω σε απαλό φωσφοριζέ, πλήρως αδιαφανές.
- g-acc-led: έμενε απαλό κυανό φωτοστέφανο γύρω από το LED → σβήνει ό,τι είναι έξω από το σώμα (+3 px)."""
import sys
from PIL import Image, ImageFilter
import numpy as np
src, dst = sys.argv[1], sys.argv[2]
def led(p, o):
    a = np.array(Image.open(p).convert('RGBA')).astype(np.int32); A = a[:, :, 3]
    R, G, Bc = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    halo = (G > R + 40) & (Bc > R + 15) & (G >= Bc - 30) & (R < 170)          # κυανό φωτοστέφανο (όχι η μπλε-λευκή λάμπα)
    body = (A >= 200) & ~halo
    keep = np.array(Image.fromarray((body * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0   # +2 px αντιεκτύπωση άκρων
    out = a.copy(); out[:, :, 3] = np.where(keep & ~halo, A, 0)
    Image.fromarray(out.astype(np.uint8)).save(o, 'WEBP', quality=88, method=6)
def beads(p, o):
    b = np.array(Image.open(p).convert('RGBA')).astype(np.float64); A = b[:, :, 3]
    c = (A > 1).sum(axis=0); xs = [x for x in range(len(c)) if c[x] > 17]
    runs = []; s = pr = xs[0]
    for x in xs[1:]:
        if x > pr + 3: runs.append((s, pr)); s = x
        pr = x
    runs.append((s, pr)); runs = [r for r in runs if r[1] - r[0] > 40]
    yy, xx = np.mgrid[0:A.shape[0], 0:A.shape[1]]; disc = np.zeros(A.shape, bool)
    for x0, x1 in runs:
        col = A[:, (x0 + x1) // 2] > 1; ys = np.where(col)[0]; cy = (ys[0] + ys[-1]) / 2; cx = (x0 + x1) / 2; r = (x1 - x0) / 2 - 1.5
        disc |= (xx - cx) ** 2 + (yy - cy) ** 2 <= r * r
    GL = np.array([226, 242, 206], float); al = (A / 255.0)[..., None]
    rgb = b[:, :, :3] * al + GL * (1 - al)
    out = b.copy(); out[:, :, :3] = np.where(disc[..., None], rgb, b[:, :, :3])
    ea = np.array(Image.fromarray((disc * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(0.8))) / 255.0
    out[:, :, 3] = np.maximum(A, ea * 255)
    Image.fromarray(out.clip(0, 255).astype(np.uint8)).save(o, 'WEBP', quality=88, method=6)
    return runs
print(beads(src + '/g-acc-beads.webp', dst + '/g-acc-beads.webp')); led(src + '/g-acc-led.webp', dst + '/g-acc-led.webp')
