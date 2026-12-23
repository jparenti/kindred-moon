"""Bring the rendered pieces of the small scenes into the same printed look as the pictures, then save them for the web.
python finish.py <img folder> <folder of cut-outs> <folder of backgrounds> <cloud.png>"""
import glob
import os
import sys

import cv2
import numpy as np
from PIL import Image

OUT, PIECES, PLATES, CLOUD = sys.argv[1:5]
PINE = np.array([31, 46, 38], np.float32)


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grade(im, size=1.0, amount=1.0, seed=1):
    """Match the pictures: greens move to a muted pine, shadows get deeper, and there is a visible print grain."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    c, al = a[..., :3], a[..., 3:]
    lum = (c @ np.array([.3, .59, .11], np.float32))[..., None]
    green = ss(4, 26, c[..., 1:2] - c[..., :1])                            # leaves, not lamplight
    c = c * (1 - green) + (lum + (c - lum) * .62 + np.array([-5, 1, 9], np.float32)) * green
    c = lum + (c - lum) * .92
    c = c + (PINE - c) * (1 - ss(20, 120, lum)) * .42
    n = np.random.default_rng(seed).standard_normal(c.shape[:2]).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), .62 * size)
    n = (n / n.std())[..., None]
    mid = ss(15, 90, lum) * (1 - .55 * ss(170, 250, lum))
    c = c * (1 + n * .1 * amount * mid)
    return np.dstack([c, al]).clip(0, 255).round().astype(np.uint8)


def save(a, name, q=80, size=None, **kw):
    im = Image.fromarray(a, 'RGBA' if a.shape[2] == 4 else 'RGB')
    if size:
        im = im.resize(size, Image.LANCZOS)
    p = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, quality=q, method=6, **kw)
    print(name, im.size, os.path.getsize(p) // 1024, 'KB')


for f in sorted(glob.glob(os.path.join(PIECES, '*.png'))):
    name = os.path.splitext(os.path.basename(f))[0]
    if name == 'cloud':
        continue
    a = grade(Image.open(f), 1.0, 1.15)
    if name in ('tree_summer', 'tree_fall', 'tree_spring'):      # no bare twigs poking out of a full tree
        m = cv2.morphologyEx(a[..., 3], cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
        a[..., 3] = np.minimum(a[..., 3], cv2.dilate(m, np.ones((5, 5), np.uint8)))
    save(a, f'small/{name}.webp', 84, alpha_quality=90)
save(np.asarray(Image.open(CLOUD)), 'small/cloud.webp', 84, alpha_quality=85)
for f in sorted(glob.glob(os.path.join(PLATES, 'bg-*.png'))):
    save(np.asarray(Image.open(f).convert('RGB')), 'small/' + os.path.basename(f)[:-4] + '.webp', 74)
