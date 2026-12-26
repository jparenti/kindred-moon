"""Joins Midjourney's streets into the one long street of the drive home, for the new set of pictures.
python street.py <folder with houses-0.png to houses-3.png> <img folder>      (numpy, opencv, Pillow)

Each picture repeats by itself: its right end fits its left end. So each one is turned until it starts and ends in a gap between
two houses, or in a plain hedge, and there the next one can follow without a cut through a house. Only one joint needs help: a round
tree from houses-3 stands in front of it. From houses-0 only the right part is used, because in the left part Midjourney painted
a tree and a house on top of each other. The sky is cut away, the greens and the lamplight get the colors of the opening, and
the grass along the road is the same all the way. Writes new/d_street1 to 3.webp."""
import os
import sys
from multiprocessing import Pool

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relight import lab, rgb, ss

SRC, IMG = sys.argv[1:3]
R = 836 / 1184                      # saved pixels per pixel of the originals
H = 836
CURB = 740                          # where the grass begins, in the finished strip
#        picture, from and to (in the originals), its curb, and what is as rose as the sky but isn't: porches, a window, headlights (from, to, height)
PARTS = [(3, 3560, 3560 + 4096, 1002), (0, 1788, 3640, 1050), (2, 2614, 2614 + 4090, 1026, [(4840, 5140, 60)]), (1, 3852, 3852 + 4096, 980, [(4610, 5730, 125), (4840, 4930, 240)])]
cv2.setNumThreads(1)
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
round_ = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)
rng = np.random.default_rng(7)


def spread(v, sure, sizes=(2, 4, 8, 16, 40)):
    out, got, sure = np.zeros_like(v), np.zeros(v.shape[:2], bool), sure.astype(np.float32)
    for r in sizes:
        d = blur(sure, r)
        new = (d > .05) & ~got
        out[new] = (np.dstack([blur(v[..., i] * sure, r) for i in range(3)]) / np.maximum(d, 1e-4)[..., None])[new]
        got |= new
    out[~got] = v[sure > 0].mean(0)
    return out


def cut(n, x0, x1, curb, porch=()):
    """One street without its sky, in the colors of the opening: color (OKLab) and how solid it is."""
    im = cv2.cvtColor(cv2.imread(os.path.join(SRC, f'houses-{n}.png')), cv2.COLOR_BGR2RGB)
    pad = 200                                                                    # some of the picture on both sides, so nothing goes wrong at the ends
    im = np.take(im, np.arange(x0 - pad, x1 + pad) % im.shape[1], 1)
    im = cv2.resize(im, None, fx=R, fy=R, interpolation=cv2.INTER_AREA)
    o = lab(im.astype(np.float32) / 255)
    h, w = o.shape[:2]
    yy = np.mgrid[0:h, 0:w][0]
    soft = np.dstack([blur(o[..., i], 1.6) for i in range(3)])
    row = np.median(soft[:int(150 * R)], (0, 1))
    c = int(curb * R)
    lit = np.zeros((h, w), bool)
    for p0, p1, high in porch:
        lit[c - high:, int((p0 - x0 + pad) * R):int((p1 - x0 + pad) * R)] = True

    # the sky: everything as rose as the top of the picture, and connected to it
    like = np.linalg.norm((soft - row) * (.7, 2, 2), axis=-1) < .085
    like &= (yy < c - 1) & ~lit
    _, lab_ = cv2.connectedComponents(like.astype(np.uint8), connectivity=4)
    sky = lab_ == lab_[4, w // 2]
    for i, st in enumerate(cv2.connectedComponentsWithStats(like.astype(np.uint8), connectivity=4)[2]):      # and the gaps it shows through
        if st[4] > 260 and i and np.linalg.norm((soft[lab_ == i].mean(0) - row) * (.8, 2, 2)) < .05:
            sky |= lab_ == i
    for _ in range(2):                                                           # down to the hedges, where it gets lighter
        S = spread(o, cv2.erode(sky.astype(np.uint8), round_(2)), (8, 30, 90))
        more = sky | (np.linalg.norm((o - S) * (.7, 2, 2), axis=-1) < .10) & (yy < c - 1) & (yy > c - 190) & ~lit
        _, lab_ = cv2.connectedComponents(more.astype(np.uint8), connectivity=4)
        sky = np.isin(lab_, np.unique(lab_[cv2.erode(sky.astype(np.uint8), round_(2)) > 0]))
    S = spread(o, cv2.erode(sky.astype(np.uint8), round_(3)), (8, 30, 90))
    F = spread(o, cv2.erode((~cv2.dilate(sky.astype(np.uint8), round_(2)).astype(bool)).astype(np.uint8), round_(1)))
    a = ((o - S) * (F - S)).sum(-1) / np.maximum(((F - S) ** 2).sum(-1), 1e-4)
    edge = cv2.dilate(sky.astype(np.uint8), round_(4)).astype(bool) & ~cv2.erode(sky.astype(np.uint8), round_(3)).astype(bool)
    a = np.where(edge, ss(.22, .86, blur(a, .6)), np.where(sky, 0, 1)).astype(np.float32)
    a[yy >= c - 1] = 1
    e = np.clip(a, .3, 1)[..., None]
    v = np.where((a < .98)[..., None], np.clip((o - (1 - e) * S) / e, F - .05, F + .05), o)
    v[..., 1:] = np.where(edge[..., None], v[..., 1:] * .3 + F[..., 1:] * .7, v[..., 1:])

    # the rose that shows through the leaves is sky too, high above the lamps on the porches
    hue = np.degrees(np.arctan2(v[..., 2], v[..., 1]))
    rose = ss(.022, .04, v[..., 1]) * ss(58, 48, hue) * ss(10, 20, hue) * (yy < c - 150) * (a > 0) * ~lit
    lamp = (np.hypot(o[..., 1], o[..., 2]) > 1.35 * np.hypot(S[..., 1], S[..., 2])) | (o[..., 0] > S[..., 0] + .075) & (o[..., 1] > .015)
    pane = cv2.dilate(cv2.morphologyEx(lamp.astype(np.uint8), cv2.MORPH_OPEN, round_(1)), round_(12))      # but a window is not: it is brighter or redder
    rose = np.minimum(1, blur(rose * (1 - pane), .7) * 1.3)
    a *= 1 - .9 * rose
    v[..., 1:] = v[..., 1:] * (1 - rose[..., None]) + np.array([-.03, .015]) * rose[..., None]
    v[..., 0] -= .5 * rose * np.maximum(v[..., 0] - .34, 0)

    # the colors: forest green, and amber instead of pink light. What is very bright near a lamp is lit by it, whatever its color
    warm = ss(.012, .05, blur(v[..., 1], 1.2)) * ss(.30, .42, blur(v[..., 0], 1.2))
    near = ss(.02, .12, blur(warm * (yy < c + 30), 26))
    warm = np.maximum(warm, ss(.52, .68, blur(v[..., 0], 1)) * np.maximum(near, ss(.80, .92, blur(v[..., 0], 1))))
    cool = 1 - warm
    m = (a > .98) & (cool > .95) & (yy < c - 4)
    was = v[m].mean(0)
    g = v.copy()
    g[..., 0] = .345 + (v[..., 0] - was[0]) * np.clip(.082 / v[m][:, 0].std(), .7, 1.1)
    g[..., 0] = np.where(g[..., 0] > .46, .46 + (g[..., 0] - .46) * .55, g[..., 0])
    g[..., 1:] = np.array([-.037, .017]) * (.55 + .45 * (g[..., :1] / .345)) + (v[..., 1:] - was[1:]) * .32
    chroma = np.maximum(np.linalg.norm(v[..., 1:], axis=-1, keepdims=True), .115 * ss(.4, .7, v[..., :1]) - .06 * ss(.82, .97, v[..., :1]))
    hot = v.copy()
    hot[..., 1:] = chroma * np.array([.42, .907]) * 1.05                               # the hue of the windows in the opening
    out = g * cool[..., None] + hot * warm[..., None]
    p = int(pad * R)
    print(n, 'greens were', np.round(was, 3), 'width', w - 2 * p)
    return out[:, p:w - p], a[:, p:w - p], c


def stand(color, alpha, c):
    """Moves a picture up or down until its curb is where all the others are."""
    d = CURB - c
    rows = np.clip(np.arange(H) - d, 0, len(color) - 1)
    q, a = color[rows], alpha[rows].copy()
    a[:max(d, 0)] = 0
    a[CURB:] = 1
    return q, a


def leaves(a, right=False, reach=12., crown=None):
    """Lets a hedge that is cut off end in leaves, and a tree behind it in a round crown."""
    b = a[:, ::-1] if right else a
    n = blur(rng.standard_normal((H, 200)), 2.2)
    n = n / n.std() * 2.2 + blur(rng.standard_normal((H, 200)), 9) * 50
    y = np.arange(H, dtype=np.float32)
    edge = np.full(H, reach)
    if crown:                                                                    # top, middle and depth of the curve
        top, mid, deep = crown
        edge = reach + deep * (1 - np.sqrt(np.clip(1 - np.clip((mid - y) / (mid - top), 0, 1) ** 2, 0, 1)))
    k = ss(-3, 3, np.arange(200)[None] - edge[:, None] + n)
    b[:, :200] *= np.where(y[:, None] < CURB - 3, k, 1)


with Pool(4) as pool:
    parts = [stand(*q) for q in pool.starmap(cut, PARTS)]
leaves(parts[0][1])
leaves(parts[0][1], right=True)
leaves(parts[1][1], reach=16, crown=(250, 570, 105))
leaves(parts[1][1], right=True)
leaves(parts[2][1])
leaves(parts[2][1], right=True)

# one after the other, each a little under the end of the one before
LAP = [0, 58, 30, 0]
width = sum(q.shape[1] for q, _ in parts) - sum(LAP)
color, alpha = np.zeros((H, width, 3), np.float32), np.zeros((H, width), np.float32)
x = 0
for (q, a), lap in zip(parts, LAP):
    x -= lap
    s = np.s_[:, x:x + q.shape[1]]
    left = (1 - alpha[s]) * a                                                    # what the one before leaves free
    sum_ = alpha[s] + left
    color[s] = np.where(sum_[..., None] > .004, (color[s] * alpha[s][..., None] + q * left[..., None]) / np.maximum(sum_, .004)[..., None], q)
    alpha[s] = sum_
    x += q.shape[1]

# one lawn along the road, from houses-3, but light that falls on it stays
yy = np.arange(H, dtype=np.float32)[:, None, None]
g = parts[0][0]
lawn = np.take(g, np.arange(width) % g.shape[1], 1)
low = ss(CURB + 1, CURB + 16, yy)
glow = np.clip(color[..., 1:2] / .05, 0, 1) * ss(CURB + 60, CURB + 10, yy)
color = color * (1 - low * (1 - glow)) + lawn * low * (1 - glow)

fine = blur(rng.standard_normal(alpha.shape), .8)
color[..., 0] += fine * .007 / fine.std()
im = np.dstack([np.clip(rgb(color), 0, 1) * 255 + .5, np.clip(alpha, 0, 1) * 255 + .5]).astype(np.uint8)
im[im[..., 3] == 0, :3] = 34
part = width // 3
for i in range(3):
    p = os.path.join(IMG, 'new', f'd_street{i + 1}.webp')
    Image.fromarray(im[:, i * part:(i + 1) * part]).save(p, quality=76, method=6, alpha_quality=90)
    print(os.path.basename(p), part, H, os.path.getsize(p) // 1024, 'KB')
