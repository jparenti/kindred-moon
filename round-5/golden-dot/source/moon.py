"""Cuts Midjourney's moon out of its sky, for the new set of pictures.
python moon.py moon.png <img folder> [moon-alt.png]      (numpy, opencv, Pillow)

Writes new/moon.webp, the disc with a clean edge, and new/glow.webp, its own speckled glow without the sky, HALO times as wide
as the disc. The glow stands still around the moon; js/scene.js knows the number. With moon-alt.png it also writes
new/moon-day.webp, the pale moon over the morning valley at the bottom of the page."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

SRC, IMG = sys.argv[1:3]
SIZE, HALO, GLOW = 800, 2.18, 1000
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


v, d = crop(R * .996, SIZE)                                       # a hair smaller than painted, so none of the sky is left on the edge
v += .5 * (v - np.dstack([blur(v[..., i], 1.8) for i in range(3)]))                        # a little crisper, because it is shown larger
n = blur(rng.standard_normal((SIZE, SIZE)), .8)
v = 255 * (np.clip(v / 255, 0, 1) ** .82) * (1.01, 1.0, .955) + (n / n.std() * 3)[..., None]      # and a little brighter: this moon is the light on the page
a = ss(1, 1 - 2.2 / (SIZE / 2), d / .996 + .002)
Image.fromarray(np.dstack([np.clip(v, 0, 255), a * 255]).round().astype(np.uint8)).save(os.path.join(IMG, 'new', 'moon.webp'), quality=84, method=6)

v, d = crop(R * HALO, GLOW)
sky = np.dstack([blur(v[..., i] * (d > 1.95), 90) / np.maximum(blur(d > 1.95, 90), 1e-3) for i in range(3)])
light = np.array([255, 222, 176], np.float32)
a = ((v - sky) * (light - sky)).sum(-1) / ((light - sky) ** 2).sum(-1)
mean = np.zeros_like(a)
edges = np.arange(1, HALO * 1.5, .02)
ringed = np.array([a[(d >= e) & (d < e + .02)].mean() if ((d >= e) & (d < e + .02)).any() else 0 for e in edges])
mean = np.interp(d, edges + .01, ringed)
a = np.clip(a, 0, 1) * ss(.02, .09, mean) * ss(HALO * .99, 1.7, d)                          # quiet where only the grain of the sky is left
rim = ringed[(edges > 1.02) & (edges < 1.06)].mean()
a = np.maximum(a, .62 * ss(1.02, 1.0, d))                                                  # and no dark line between the glow and the disc
Image.fromarray(np.dstack([np.broadcast_to(light, v.shape), np.clip(a, 0, 1) * 255]).round().astype(np.uint8)).save(os.path.join(IMG, 'new', 'glow.webp'), quality=70, method=6, alpha_quality=80)
print('glow at the edge', round(float(rim), 2), [os.path.getsize(os.path.join(IMG, 'new', f)) // 1024 for f in ('moon.webp', 'glow.webp')], 'KB')

# ---------- the moon in the morning ----------
# python moon.py moon.png <img folder> moon-alt.png : a pale moon by day. The sky shows through wherever it is not lit, and its
# crumbling edge goes over into the sky. new/moon-day.webp is DAY moons wide.
if len(sys.argv) > 3:
    DAY, SIZE = 1.16, 480
    im = np.asarray(Image.open(sys.argv[3]).convert('RGB')).astype(np.float32)
    cx, cy, R = 521.5, 502.5, 294.
    v, d = crop(R * DAY, SIZE)
    fine = v.mean(-1)
    sky = 82.                                                                               # the brightest grain of its sky
    lit = np.clip((fine - sky) / (232 - sky), 0, 1)
    soft = blur(lit, 7)
    a = np.clip(lit * .55 + soft * .45, 0, 1)
    a = ss(.14, 1.0, a) * (.35 + .65 * ss(.1, .8, soft))                                    # what is in shadow fades faster than what is lit
    a *= ss(DAY * .995, 1.02, d)
    white = np.float32([255, 253, 247]) + np.float32([0, -5, -16]) * (1 - soft)[..., None]
    Image.fromarray(np.dstack([white, a * 255]).clip(0, 255).round().astype(np.uint8)).save(os.path.join(IMG, 'new', 'moon-day.webp'), quality=80, method=6, alpha_quality=84)
    print('moon-day', os.path.getsize(os.path.join(IMG, 'new', 'moon-day.webp')) // 1024, 'KB')
