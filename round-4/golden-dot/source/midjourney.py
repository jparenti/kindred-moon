"""Prepares Midjourney's farmhouse in the valley for the top of the page, in the Midjourney theme.
python midjourney.py VALLEY.png COLORS.png <img folder>      (numpy, scipy, opencv, Pillow)

VALLEY.png is the picture from Midjourney, in any size: the few outlines below were read off a 1456 x 816 copy and are scaled.
COLORS.png is the picture whose colors it should have (2944 px wide). Nothing is redrawn. The sky is cut away, so the moon can set
behind the trees and the sky of Deep rose dusk shows, most of the grain is taken off, and each part of the picture gets the average
color and contrast of the same part of COLORS.png. Writes midjourney/o_land.webp and prints its place for js/scene.js."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relight import hexrgb, lab, rgb, ss

SRC, COLORS, IMG = sys.argv[1:4]
W = 1456
SAVED = 2944 * .82                   # width of the whole picture in the saved piece, as in js/scene.js
TOP = 196                            # the piece starts here; above it there is only sky

raw = cv2.cvtColor(cv2.imread(SRC), cv2.COLOR_BGR2RGB)
h, w = raw.shape[:2]
k = w / W
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), max(.3, s * k))
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) / k
line = lambda pts: np.interp(np.arange(w) / k, *zip(*pts))[None]
box = lambda x0, y0, x1, y1: (slice(int(y0 * k), int(y1 * k)), slice(int(x0 * k), int(x1 * k)))
mix = lambda a, b, m: a + (b - a) * (m if np.ndim(m) == 0 else m[..., None])

# ---------- less grain ----------
calm = cv2.cvtColor(cv2.fastNlMeansDenoisingColored(cv2.cvtColor(raw, cv2.COLOR_RGB2BGR), None, 9, 12, 5, 21), cv2.COLOR_BGR2RGB)
o, c = lab(raw.astype(np.float32) / 255), lab(calm.astype(np.float32) / 255)

GRASS = [(0, 517), (60, 533), (120, 548), (200, 568), (300, 592), (345, 602), (420, 618), (500, 637), (560, 652), (640, 662), (700, 660), (760, 655), (820, 652), (900, 645), (1000, 641), (1456, 650)]
HOUSE = [(990, 577), (1040, 553), (1040, 528), (1031, 528), (1084, 457), (1322, 456), (1358, 526), (1352, 530), (1352, 643), (1225, 643), (1225, 641), (990, 641)]
grass = ss(-3, 5, yy - line(GRASS))
house = np.zeros((h, w), np.uint8)
cv2.fillPoly(house, [np.round(np.array(HOUSE) * k * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
house = blur(house / 255., .8)
grass = grass * (1 - house)

# ---------- the sky ----------
rows = np.median(c[:, :int(300 * k)], 1)                                                # its color in every row, from the open side
edge = int(500 * k)
rows[edge:] = rows[edge - 1] + (rows[edge - 1] - rows[edge - int(30 * k)]) * np.minimum(np.arange(h - edge) / (30 * k), 1.2)[:, None]
sky = rows[:, None]
far = np.linalg.norm((c - sky) * (1, 1.6, 1.6), axis=-1)                                # how far a point is from that color
SOLID = [(0, 548), (640, 548), (690, 530), (900, 505), (1000, 475), (1035, 452), (1456, 440)]      # no sky shows below this line
solid = (yy > line(SOLID)) | (house > .02) | (yy > line(GRASS) + 6)
clear = (yy < 494) & (xx < 640)
rough = ((far > .11) | solid) & ~clear
n, lab_, st, _ = cv2.connectedComponentsWithStats(rough.astype(np.uint8), connectivity=8)
rough = lab_ == 1 + np.argmax(st[1:, 4])
sure = cv2.erode(rough.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=max(1, round(k))).astype(np.float32) * np.where(solid, 1, far > .16)
near, got = np.zeros_like(c), np.zeros((h, w), bool)                                    # the color of the tree or hill that an edge belongs to
for r in (2.5, 5, 10, 24):
    d = blur(sure, r)
    new = (d > .06) & ~got
    near[new] = (np.dstack([blur(c[..., i] * sure, r) for i in range(3)]) / np.maximum(d, 1e-4)[..., None])[new]
    got |= new
way = near - sky
part = ((c - sky) * way).sum(-1) / np.maximum((way ** 2).sum(-1), 1e-4)                 # 0 is sky, 1 is land, and an edge is somewhere between
land = np.where(solid, 1, np.where(xx < 655, ss(.40, .92, part), ss(.12, .80, part)) * got * ~clear * np.clip(blur(cv2.dilate(rough.astype(np.uint8), np.ones((3, 3), np.uint8)), .8) * 1.5, 0, 1))


def bare(v):
    """Takes the color of the sky out of the edges."""
    e = np.clip(land, .25, 1)[..., None]
    q = np.where(land[..., None] < .97, (v - (1 - e) * sky) / e, v)
    q[..., 0] = np.where(land < .97, np.clip(q[..., 0], near[..., 0] - .06, near[..., 0] + .05), q[..., 0])
    lean = np.clip((1 - land) * 3, 0, 1)
    q[..., 1:] = mix(q[..., 1:], near[..., 1:], np.maximum(lean, (land < .99) * np.where(xx < 655, 1, .7)))
    return q


# ---------- the colors ----------
hills = ss(.36, .43, blur(c[..., 0], 2)) * ss(668, 640, xx) * (1 - grass) * (land > 0)
warm = np.clip(ss(.018, .055, blur(c[..., 1], 1)), 0, 1) * (1 - hills) * (yy > 440)
warm *= np.maximum(1 - np.clip(blur((land < .6).astype(np.float32), 4) * 7, 0, 1), house > .1)      # the red along the edges of the hills is sky, not lamplight
wood = house * (1 - warm)
field = grass * (1 - warm)
pines = np.clip(1 - hills - house - grass, 0, 1) * (1 - warm)
keep = .22 * pines + .30 * hills + .34 * house + .55 * grass
base = bare(c + (o - c) * keep[..., None])

like = lab(np.asarray(Image.open(COLORS).convert('RGB').resize((1472, 828), Image.LANCZOS)).astype(np.float32) / 255)
mean = lambda v, m=None: (v.reshape(-1, 3).mean(0) if m is None else (v * m[..., None]).sum((0, 1)) / m.sum())
to = {'pines': mean(np.concatenate([like[640:740, 760:1000].reshape(-1, 3), like[610:760, 1320:1460].reshape(-1, 3)])), 'field': mean(like[700:800, 20:420]), 'hills': mean(like[610:680, 330:700]), 'wood': mean(like[690:740, 1140:1200])}
to['pines'][0] -= .02                                                                   # a little darker than there, because these trees are so much larger
total = np.zeros((h, w), np.float32)
acc = np.zeros_like(base)
for name, m, zone, gain in (('pines', pines, (pines > .9) & (land > .99), 1.15), ('field', field, (field > .9), 1.1), ('hills', hills, hills > .9, 1.0), ('wood', wood, wood > .9, 1.05)):
    was = base[zone].mean(0)
    print(name, 'was', np.round(was, 3), 'becomes', np.round(to[name], 3), 'spread', round(float(base[zone][:, 0].std()), 3))
    q = np.empty_like(base)
    q[..., 0] = to[name][0] + (base[..., 0] - was[0]) * gain
    q[..., 1:] = to[name][1:] + (base[..., 1:] - was[1:]) * (.68 if name == 'wood' else .85)
    acc += q * m[..., None]
    total += m
light = base.copy()                                                                     # red light becomes amber
light[..., 0] = np.clip(base[..., 0] * 1.10 + .015, 0, .97)
light[..., 1] = base[..., 1] * .60
light[..., 2] = np.maximum(base[..., 2], base[..., 1] * .75) * 1.22
acc += light * warm[..., None]
total += warm
out = acc / np.maximum(total, 1e-3)[..., None]

# ---------- save ----------
f = SAVED / w
y0 = int(TOP * k)
size = (round(w * f), round((h - y0) * f))
big = cv2.resize(out[y0:].astype(np.float32), size, interpolation=cv2.INTER_LANCZOS4)
alpha = cv2.resize(land[y0:].astype(np.float32), size, interpolation=cv2.INTER_CUBIC).clip(0, 1)
big[..., 0] += .35 * (big[..., 0] - cv2.GaussianBlur(big[..., 0], (0, 0), 1.6 * f / 1.66))      # a little crisper, because it is shown larger than it was painted
rng = np.random.default_rng(5)
fine = cv2.GaussianBlur(rng.standard_normal(size[::-1]).astype(np.float32), (0, 0), .8)
big[..., 0] += fine / fine.std() * .008                                                 # an even, quiet grain over everything
im = np.dstack([(np.clip(rgb(big), 0, 1) * 255 + .5), alpha * 255 + .5]).astype(np.uint8)
im[im[..., 3] == 0, :3] = 34
p = os.path.join(IMG, 'midjourney', 'o_land.webp')
Image.fromarray(im).save(p, quality=72, method=6, alpha_quality=88)
print('o_land', im.shape[1], im.shape[0], 'at 0', round(TOP / W * 2944), os.path.getsize(p) // 1024, 'KB')
