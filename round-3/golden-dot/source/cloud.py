"""The heavy cloud in the Depression scene, shaded and stippled like the hills. python cloud.py <out.png>"""
import sys

import cv2
import numpy as np
from PIL import Image

W, H = 1080, 520
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
rnd = np.random.default_rng(12)


def noise(size, seed):
    a = np.random.default_rng(seed).standard_normal((H // 1 + 80, W + 80)).astype(np.float32)
    a = cv2.GaussianBlur(a, (0, 0), size)[40:40 + H, 40:40 + W]
    return a / a.std()


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


# billows: big ones in the middle and small ones around the crest, all sitting on one soft flat base
B = [(540, 250, 150), (420, 285, 128), (670, 280, 132), (300, 325, 96), (795, 322, 100), (205, 360, 66), (885, 360, 70), (128, 384, 48), (958, 384, 48),
     (478, 178, 82), (610, 172, 86), (352, 232, 72), (735, 218, 74), (250, 290, 50), (850, 285, 54), (545, 128, 52), (415, 185, 44), (690, 158, 46)]
wob = noise(26, 1) * 7 + noise(9, 2) * 3
z = np.full((H, W), -1e3, np.float32)
light = np.zeros((H, W), np.float32)
for x, y, r in B:
    dx, dy = (xx - x + wob) / r, (yy - y + wob * .8) / r
    q = 1 - dx * dx - dy * dy
    h = np.where(q > 0, np.sqrt(np.clip(q, 0, 1)) * r + (r * .25), -1e3)
    lit = np.clip(.52 + .46 * (-.38 * dx - .92 * dy), 0, 1) - .10 * ss(.55, 1.0, np.hypot(dx, dy))     # light from above, soft shade where billows meet
    k = ss(-6, 6, h - z)
    light = light * (1 - k) + lit * k
    z = np.maximum(z, h)
mask = (z > -900).astype(np.float32)
base = 1 - ss(414, 450, yy + noise(40, 3) * 9)
mask = cv2.GaussianBlur(mask * base, (0, 0), 2.2)
fall = 1 - .62 * ss(150, 440, yy)                                    # it is darker, and heavier, underneath
v = cv2.GaussianBlur(light, (0, 0), 4) * fall
grain = noise(.8, 5) * .085 * (.4 + v)
v = np.clip(v + grain, 0, 1)
stops = [(0, '#3f5046'), (.26, '#687a6c'), (.5, '#a3a289'), (.8, '#ecc9a4')]
hx = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32)
c = np.broadcast_to(hx(stops[0][1]), (H, W, 3)).copy()
for (a, _), (b, h) in zip(stops, stops[1:]):
    t = ss(a, b, v)[..., None]
    c = c * (1 - t) + hx(h) * t
alpha = ss(.25, .75, mask + noise(1.0, 6) * .10 * ss(0, .5, mask) * (1 - ss(.6, 1, mask)))
Image.fromarray(np.dstack([c, alpha * 255]).clip(0, 255).astype(np.uint8), 'RGBA').save(sys.argv[1])
