"""Cuts Midjourney's morning valley into four layers for the bottom of the page, in the new set of pictures.
python morning.py morning-hills.png <img folder>      (numpy, opencv, Pillow)

The sky is taken away, because the page draws its own. What one layer hides of the next is filled in, so the layers can move
at their own speed. Writes new/h_far, h_left, h_pines and h_meadow.webp and prints their places for js/scene.js.
All outlines are in the picture's own pixels, 1456 wide."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relight import lab, rgb, ss

SRC, IMG = sys.argv[1:3]
RES = 1.6                            # saved pixels per pixel of the picture
o = lab(np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32) / 255).astype(np.float32)
h, w = o.shape[:2]
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
soft = lambda v, s: np.dstack([blur(v[..., i], s) for i in range(3)])
line = lambda pts: np.interp(np.arange(w), *zip(*pts))[None].astype(np.float32)
disc = lambda r: cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1,) * 2)
grow = lambda m, r: cv2.dilate(m.astype(np.uint8), disc(r)) > 0
rng = np.random.default_rng(3)


def spread(v, sure, sizes=(2, 5, 12, 30, 80)):
    out, got, sure = np.zeros_like(v), np.zeros((h, w), bool), sure.astype(np.float32)
    for r in sizes:
        d = blur(sure, r)
        new = (d > .04) & ~got
        out[new] = (np.dstack([blur(v[..., i] * sure, r) for i in range(3)]) / np.maximum(d, 1e-4)[..., None])[new]
        got |= new
    out[~got] = v[sure > 0].mean(0)
    return out


def share(v, a, b):
    """How much of b is in v, when it is a mix of a and b."""
    return ((v - a) * (b - a)).sum(-1) / np.maximum(((b - a) ** 2).sum(-1), 2e-4)


# the sky, and the outline of everything in front of it
s = soft(o, 1.2)
bright = ((s[..., 0] > .62) & (s[..., 1] > .02) & (yy < 300)).astype(np.uint8)
_, part = cv2.connectedComponents(bright, connectivity=4)
sky = part == part[20, 400]
S = spread(o, ~grow(~sky, 3))
L = spread(o, ~grow(sky, 3))
land = np.where(grow(sky, 3) & ~(~grow(~sky, 3)), ss(.2, .85, share(soft(o, .5), S, L)), 1 - sky).astype(np.float32)
e = np.clip(land, .3, 1)[..., None]
o = np.where((land < .98)[..., None], np.clip((o - (1 - e) * S) / e, L - .04, L + .04), o)

# the meadow: everything under its edge, and the blades of grass that stick out
EDGE = line([(0, 541), (60, 548), (130, 561), (190, 570), (225, 571), (300, 563), (380, 557), (450, 550), (540, 540), (620, 531), (700, 527), (800, 524), (960, 524), (1060, 531), (1160, 548), (1250, 563), (1330, 571), (1456, 577)])
d = yy - EDGE
behind = spread(o, (d < -14) & (d > -60))
blade = ss(.035, .10, soft(o, .4)[..., 0] - behind[..., 0]) * ss(-15, -9, d) * (xx > 200) * (xx < 760)
meadow = np.maximum(ss(-1.5, 2, d), blade * ss(3, -1, d))

# the slope with the pines
FOOT = [(690, 524), (760, 505), (775, 470), (800, 440), (880, 405), (960, 375), (1040, 355), (1130, 310), (1190, 250), (1260, 215), (1330, 185), (1380, 150), (1456, 100)]
CORE = [(690, 540), (770, 520), (840, 494), (900, 470), (1000, 440), (1100, 395), (1200, 345), (1300, 265), (1380, 215), (1456, 180)]
sure = (yy > line(CORE)) & (xx > 760)
free = (yy < line(FOOT) - 14) | (xx < 690)
T, B = spread(o, sure & (o[..., 0] < .36) & (meadow < .01)), spread(o, free & (land > .98) & (meadow < .01) & (yy > 170))
tree = ss(.25, .72, share(soft(o, .5), B, T))
tree = np.where(sure, 1, np.where(free, 0, tree)) * (meadow < 1)
tree = np.where(grow(sky, 2) & (yy > line(FOOT) - 14) & (xx > 1385), land, tree).astype(np.float32)
tree[EDGE.repeat(h, 0) + 6 < yy] = 0
tree = np.where((yy < 168) & (xx > 1376), land, np.minimum(tree, land))
tree = np.where((d > -3) & (xx > 700), 1, tree)                                            # and on under the grass

# the dark hill on the left, which fades into the mist
RIDGE = line([(0, 287), (30, 291), (70, 297), (105, 303), (140, 311), (180, 320), (230, 324), (300, 341), (350, 356), (400, 371), (450, 385), (1456, 460)])
left = ss(-1.4, 1.4, yy - RIDGE + blur(rng.standard_normal((h, w)), 1.6) * 3) * ss(455, 300, xx + (yy - 372) * -.25)
low = ss(-6, 26, yy - line([(0, 300), (300, 400), (440, 452), (590, 521), (700, 560), (1456, 600)])) * ss(640, 560, xx)
left = np.maximum(left, low)


def filled(hidden, seen):
    """The picture, carried on where something nearer hides it, with about the same grain."""
    base = spread(o, seen & ~grow(hidden, 3), (3, 8, 20, 60, 160))
    n = blur(rng.standard_normal((h, w)), .9)
    move = (n / n.std() * .016)[..., None] * np.float32([1, .1, .1])
    m = blur(grow(hidden, 2), 1.2)[..., None]
    return o + (base + move - o) * m

back = np.where(xx > 1352, ss(-1.2, 1.2, yy - line([(1352, 161), (1385, 163), (1456, 172)]) + blur(rng.standard_normal((h, w)), 2) * 6), land)      # its outline goes on behind the pines
far = filled(grow(left > .02, 8) | (tree > .02) | (meadow > .02), (land > .98) & ~grow(left > .02, 8) & (tree < .02) & (meadow < .01))
hill = filled((meadow > .02) | (left < .5), (left > .9) & (meadow < .01))
wood = np.where((tree > .97)[..., None] & (meadow < .01)[..., None], o, np.clip((o - (1 - np.clip(tree, .25, 1)[..., None]) * B) / np.clip(tree, .25, 1)[..., None], T - .07, T + .07))
wood = np.where((meadow > .01)[..., None], spread(o, (tree > .97) & (meadow < .01)), wood)
field = np.where((d > 2)[..., None] | (blade > .9)[..., None], o, spread(o, (d > 2) | (blade > .8), (1.5, 4, 10)))

size = (round(w * RES), round(h * RES))
fine = blur(rng.standard_normal(size[::-1]), .8)
fine *= .007 / fine.std()
for name, color, alpha, (x0, y0, x1, y1) in (('far', far, back, (0, 100, w, 640)), ('left', hill, left, (0, 270, 700, 640)), ('pines', wood, tree, (680, 90, w, 640)), ('meadow', field, meadow, (0, 505, w, h))):
    x0, y0, x1, y1 = [round(v * RES) for v in (x0, y0, x1, y1)]
    big = cv2.resize(color.astype(np.float32), size, interpolation=cv2.INTER_LANCZOS4)
    big[..., 0] += .5 * (big[..., 0] - blur(big[..., 0], 1.6)) + fine                      # a little crisper, because it is shown larger than it was painted
    a = cv2.resize(alpha.astype(np.float32), size, interpolation=cv2.INTER_CUBIC).clip(0, 1)
    im = np.dstack([np.clip(rgb(big), 0, 1) * 255 + .5, a * 255 + .5]).astype(np.uint8)[y0:y1, x0:x1]
    im[im[..., 3] == 0, :3] = 34
    p = os.path.join(IMG, 'new', f'h_{name}.webp')
    Image.fromarray(im).save(p, quality=74, method=6, alpha_quality=90)
    print('h_' + name, im.shape[1], im.shape[0], 'at', x0, y0, os.path.getsize(p) // 1024, 'KB')
