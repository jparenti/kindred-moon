"""Bring the rendered pictures into the same printed look as the hills, then save them for the web.
python finish.py <img folder> pieces <folder of cut-outs> <folder of backgrounds> <cloud.png>
python finish.py <img folder> circles <folder> <relit hills.jpg>
python finish.py <img folder> chairs <file>
python finish.py <img folder> street <file>"""
import glob
import os
import sys

import cv2
import numpy as np
from PIL import Image

OUT, JOB, ARGS = sys.argv[1], sys.argv[2], sys.argv[3:]
MOSS = np.array([39, 61, 49], np.float32)


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def grade(im, size=1.0, amount=1.0, seed=1):
    """A little less color, moss in the shadows, and a light stipple through the middle tones."""
    a = np.asarray(im.convert('RGBA')).astype(np.float32)
    c, al = a[..., :3], a[..., 3:]
    lum = (c @ np.array([.3, .59, .11], np.float32))[..., None]
    c = lum + (c - lum) * .86
    c = c + (MOSS - c) * (1 - ss(20, 120, lum)) * .30
    n = np.random.default_rng(seed).standard_normal(c.shape[:2]).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), .62 * size)
    n = (n / n.std())[..., None]
    mid = ss(15, 90, lum) * (1 - .55 * ss(170, 250, lum))
    c = c * (1 + n * .062 * amount * mid)
    return np.dstack([c, al]).clip(0, 255).round().astype(np.uint8)


def save(a, name, q=80, size=None, **kw):
    im = Image.fromarray(a, 'RGBA' if a.shape[2] == 4 else 'RGB')
    if size:
        im = im.resize(size, Image.LANCZOS)
    p = os.path.join(OUT, name)
    os.makedirs(os.path.dirname(p), exist_ok=True)
    im.save(p, quality=q, method=6, **kw)
    print(name, im.size, os.path.getsize(p) // 1024, 'KB')


if JOB == 'pieces':
    pieces, plates, cloud = ARGS
    for f in sorted(glob.glob(os.path.join(pieces, '*.png'))):
        name = os.path.splitext(os.path.basename(f))[0]
        if name == 'cloud':
            continue
        a = grade(Image.open(f), 1.0, 1.15)
        if name in ('tree_summer', 'tree_fall', 'tree_spring'):      # no bare twigs poking out of a full tree
            m = cv2.morphologyEx(a[..., 3], cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17)))
            a[..., 3] = np.minimum(a[..., 3], cv2.dilate(m, np.ones((5, 5), np.uint8)))
        save(a, f'small/{name}.webp', 84, alpha_quality=90)
    save(np.asarray(Image.open(cloud)), 'small/cloud.webp', 84, alpha_quality=85)
    for f in sorted(glob.glob(os.path.join(plates, 'bg-*.png'))):
        save(np.asarray(Image.open(f).convert('RGB')), 'small/' + os.path.basename(f)[:-4] + '.webp', 74)

if JOB == 'circles':
    folder, hills = ARGS
    back = Image.open(hills).convert('RGB')
    for name, (x, y) in {'teens': (300, 0), 'women': (900, 0), 'families': (700, 60)}.items():
        f = os.path.join(folder, f'c_{name}.png')
        if not os.path.exists(f):
            continue
        fg = Image.fromarray(grade(Image.open(f), 1.2, .5), 'RGBA')
        b = back.crop((x, y, x + 1100, y + 1100)).resize(fg.size, Image.LANCZOS)
        b.paste(fg, (0, 0), fg)
        lift = {'families': .84}.get(name, 1)                 # the yard is the darkest of the three
        save((255 * (np.asarray(b) / 255.0) ** lift).round().astype(np.uint8), f'view-{name}.webp', 80, (1080, 1080))

if JOB == 'chairs':
    save(grade(Image.open(ARGS[0]), 1.2, .6), 'chairs.webp', 82, alpha_quality=90)

if JOB == 'street':
    a = grade(Image.open(ARGS[0]), 1.1, .6)
    c, al = a[..., :3].astype(np.float32), a[..., 3:].astype(np.float32) / 255
    for size in (3, 9, 27):         # carry the edge colors out into the clear part, so edges stay clean when the picture is scaled
        w = cv2.blur(al, (size, size))[..., None]
        near = cv2.blur(c * al, (size, size)) / np.maximum(w, 1e-4)
        c = np.where(al > .02, c, np.where(w > 1e-4, near, c))
        al = np.maximum(al, (w > 1e-4) * .021)
    save(np.dstack([c, a[..., 3]]).clip(0, 255).astype(np.uint8), 'd_street.webp', 80, alpha_quality=88, exact=True)
