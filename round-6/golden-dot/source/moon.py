"""Cuts Midjourney's moon out of its sky, for the new set of pictures.
python moon.py moon.png <img folder>      (numpy, opencv, Pillow)

Writes new/moon.webp, the disc with a clean edge, and new/glow.webp, its own speckled glow without the sky, HALO times as wide
as the disc. The glow stands still around the moon; js/scene.js knows the number. The painted light ends rather soon, so it
fades out here, and js/scene.js lays a wider light under it that goes on from there (the numbers this prints are its NEAR)."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

SRC, IMG = sys.argv[1:3]
SIZE, HALO, GLOW = 800, 2.18, 1000
SEA, LAND = (232, 210, 194), (255, 249, 235)
im = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
rng = np.random.default_rng(2)

# where the disc is: the steepest step from light to dark, all the way around
g = blur(im.mean(-1), 1.5)
t = np.linspace(0, 2 * np.pi, 360, endpoint=False)
r = np.arange(205, 260, .5)
ring = cv2.remap(g, (516 + r[None] * np.cos(t)[:, None]).astype(np.float32), (513 + r[None] * np.sin(t)[:, None]).astype(np.float32), cv2.INTER_LINEAR)
at = r[np.argmin(np.gradient(ring, axis=1), 1)]
p, good = np.c_[516 + at * np.cos(t), 513 + at * np.sin(t)], np.ones(360, bool)
for _ in range(6):
    q = np.linalg.lstsq(np.c_[2 * p[good], np.ones(good.sum())], (p[good] ** 2).sum(1), rcond=None)[0]
    cx, cy, R = q[0], q[1], np.sqrt(q[2] + q[0] ** 2 + q[1] ** 2)
    off = np.abs(np.hypot(p[:, 0] - cx, p[:, 1] - cy) - R)
    good = off < max(1.2, 2 * np.median(off))
print('disc', round(cx, 1), round(cy, 1), round(R, 1), 'off by', round(float(off[good].mean()), 2), good.sum(), 'of 360')


def crop(half, size):
    m = np.float32([[size / 2 / half, 0, size / 2 - cx * size / 2 / half], [0, size / 2 / half, size / 2 - cy * size / 2 / half]])
    v = cv2.warpAffine(im, m, (size, size), flags=cv2.INTER_LANCZOS4 if half < R * 1.1 else cv2.INTER_AREA, borderMode=cv2.BORDER_REFLECT)
    y, x = np.mgrid[0:size, 0:size].astype(np.float32) + .5
    return v, np.hypot(x - size / 2, y - size / 2) / (size / 2) * half / R


y, x = (np.mgrid[0:SIZE, 0:SIZE] + .5) / SIZE * 2 - 1
lean = (x + y) / 2 ** .5                                          # -1 at the upper left, where Midjourney painted a shadow, to 1 at the lower right, in its light


def even(v, d):
    """Takes most of that shadow away, and lets the edge on that side melt into the light around it, as it does at the lower right."""
    g, inside = v.mean(-1), d < .9
    k = np.polyfit(lean[inside], g[inside], 2)                    # how bright it is on the way across, without the seas
    v = v * (1 + .92 * (np.maximum(np.polyval(k, .5) / np.polyval(k, lean), 1) - 1) * ss(.55, -.35, lean))[..., None]
    rim = .62 * ss(.8, 1.0, d) * ss(.5, -.5, lean)
    return v + (np.array([255, 226, 178], np.float32) - v) * rim[..., None] * (.75 + .25 * np.clip(g / 200, 0, 1.2))[..., None]


v, d = crop(R * .996, SIZE)                                       # a hair smaller than painted, so none of the sky is left on the edge
v += .5 * (v - np.dstack([blur(v[..., i], 1.8) for i in range(3)]))                        # a little crisper, because it is shown larger
n = blur(rng.standard_normal((SIZE, SIZE)), .8)
v = 255 * (np.clip(v / 255, 0, 1) ** .82) * (1.01, 1.0, .955) + (n / n.std() * 3)[..., None]      # and a little brighter: this moon is the light on the page
v = even(v, d)
a = ss(1, 1 - 2.2 / (SIZE / 2), d / .996 + .002)
Image.fromarray(np.dstack([np.clip(v, 0, 255), a * 255]).round().astype(np.uint8)).save(os.path.join(IMG, 'new', 'moon.webp'), quality=84, method=6)

# the same moon after sunrise, for the bottom of the page: nearly white, with its seas in a pale gray rose, so it is lighter than the morning sky and hardly yellow
g = v.mean(-1)
lo, hi = np.percentile(g[d < .95], (4, 90))
k = np.clip((g - lo) / (hi - lo), 0, 1.1)[..., None]
day = np.array(SEA, np.float32) * (1 - k) + np.array(LAND, np.float32) * k
Image.fromarray(np.dstack([np.clip(day, 0, 255), a * 255]).round().astype(np.uint8)).save(os.path.join(IMG, 'new', 'moon-day.webp'), quality=84, method=6)

v, d = crop(R * HALO, GLOW)
sky = np.dstack([blur(v[..., i] * (d > 1.95), 90) / np.maximum(blur(d > 1.95, 90), 1e-3) for i in range(3)])
light = np.array([255, 222, 176], np.float32)
a = ((v - sky) * (light - sky)).sum(-1) / ((light - sky) ** 2).sum(-1)
mean = np.zeros_like(a)
edges = np.arange(1, HALO * 1.5, .02)
ringed = np.array([a[(d >= e) & (d < e + .02)].mean() if ((d >= e) & (d < e + .02)).any() else 0 for e in edges])
mean = np.interp(d, edges + .01, ringed)
a = np.clip(a - .5 * (1 - ss(.02, .09, mean)) * .12, 0, 1) * ss(1.95, 1.1, d)                 # out before the painted light ends
a = np.maximum(a, .9 * a[::-1, ::-1])                                                      # as much light at the upper left as at the lower right
rim = ringed[(edges > 1.02) & (edges < 1.06)].mean()
a = np.maximum(a, .62 * ss(1.02, 1.0, d))                                                  # and no dark line between the glow and the disc
Image.fromarray(np.dstack([np.broadcast_to(light, v.shape), np.clip(a, 0, 1) * 255]).round().astype(np.uint8)).save(os.path.join(IMG, 'new', 'glow.webp'), quality=70, method=6, alpha_quality=80)
print('glow at the edge', round(float(rim), 2), [os.path.getsize(os.path.join(IMG, 'new', f)) // 1024 for f in ('moon.webp', 'glow.webp')], 'KB')
print('NEAR', [round(float(a[(d >= e - .05) & (d < e + .05)].mean()), 3) for e in np.arange(1.05, 2.06, .1)])
