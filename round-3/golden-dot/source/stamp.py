"""The moon as a rubber stamp: one gold circle, printed a little unevenly.
python stamp.py <img folder>     writes stamp.webp (large), stamp-s.webp (for dots under about 70 px) and edge.webp (the rough edge on its own, used as a mask)"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

OUT = sys.argv[1]
GOLD, RIM, THIN = (np.array(c, np.float32) for c in ((229, 193, 124), (212, 168, 92), (240, 212, 154)))


def noise(n, size, seed):
    """Soft noise, about one standard deviation tall, with features `size` px wide. It wraps, so nothing has a seam."""
    a = np.random.default_rng(seed).standard_normal((n, n)).astype(np.float32)
    a = cv2.GaussianBlur(np.tile(a, (3, 3)), (0, 0), size)[n:2 * n, n:2 * n]
    return a / a.std()


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def stamp(n, seed, unit, wobble, holes, rim):
    """unit: size of the paper's texture in px. wobble: how far the edge wanders, as a share of the radius."""
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    c, R = (n - 1) / 2, n / 2 * .985
    r = np.hypot(xx - c, yy - c) / R
    a = np.arctan2(yy - c, xx - c)
    out = 0
    rnd = np.random.default_rng(seed)
    for f, w in ((2, .5), (3, .45), (5, .3), (8, .22)):                       # a hand never presses quite evenly
        out = out + w * np.sin(a * f + rnd.uniform(0, 6.28))
    fine, mid, wide = noise(n, unit * .55, seed + 1), noise(n, unit * 2.2, seed + 2), noise(n, n * .09, seed + 3)
    r = r + wobble * (.55 * out + .55 * mid + .35 * fine) + wobble * 1.1
    px = 1 / R
    edge = 1 - ss(1 - 1.1 * px, 1 + 1.1 * px, r)

    # where the ink did not reach the paper: a few patches, more of them toward one side and the rim
    side = ((xx - c) * .62 + (yy - c) * -.78) / R
    dry = .55 * wide + .55 * side + .9 * ss(.80, 1.0, r) - .35 * ss(.97, 1.0, r)
    speck = fine * .8 + noise(n, unit * 1.1, seed + 4) * .6
    gap = ss(holes - .22, holes + .22, speck + dry * .42)
    density = np.clip(.97 - .055 * ss(-.5, 2.2, wide + side * .6) - .9 * gap, 0, 1)

    # the ink pools a little at the rim and thins out in the middle
    pool = np.exp(-((r - .982) / rim) ** 2)
    tone = np.clip(.5 + .16 * wide + .10 * mid + .05 * fine, 0, 1)[..., None]
    col = GOLD + (THIN - GOLD) * (tone - .5) * .85
    col = col * (1 - pool[..., None] * .5) + RIM * pool[..., None] * .5
    return np.dstack([np.clip(col, 0, 255), edge * density * 255]).round().astype(np.uint8), (edge * 255).round().astype(np.uint8)


big, edge = stamp(1400, 11, 2.6, .0019, 2.05, .012)
small, _ = stamp(200, 5, 1.7, .010, 1.75, .05)
Image.fromarray(big, 'RGBA').save(os.path.join(OUT, 'stamp.webp'), quality=82, alpha_quality=88, method=6)
Image.fromarray(small, 'RGBA').save(os.path.join(OUT, 'stamp-s.webp'), quality=90, method=6)
m = Image.fromarray(np.dstack([np.zeros((1400, 1400, 3), np.uint8), edge]), 'RGBA')
m.save(os.path.join(OUT, 'edge.webp'), quality=20, alpha_quality=80, method=6)
