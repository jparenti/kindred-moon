"""Prepares Midjourney's farmhouse in the valley for the top of the page, in the Midjourney theme.
python midjourney.py VALLEY.png COLORS.png <img folder> [new]      (numpy, scipy, opencv, Pillow)

VALLEY.png is the picture from Midjourney, in any size: the few outlines below were read off a 1456 x 816 copy and are scaled.
COLORS.png is the picture whose colors it should have (2944 px wide). Nothing is redrawn. The sky is cut away, so the moon can set
behind the trees and the sky of Deep rose dusk shows, most of the grain is taken off, and each part of the picture gets the average
color and contrast of the same part of COLORS.png. Then it is cut into four pieces that move at their own speed as the page scrolls:
the far hills, the nearer ridge, the pines, and the lawn with the house. Laid on each other they are the whole picture again. Writes
midjourney/o_far, o_ridge, o_pines and o_lawn.webp and prints their places for js/scene.js.
With `new` it takes the second version of the picture, hero.png, and writes to new/. There the house is a little smaller."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relight import hexrgb, lab, rgb, ss

SRC, COLORS, IMG = sys.argv[1:4]
NEW = sys.argv[4:] == ['new']
W = 1456
RES = 1.1 if NEW else .82            # saved pixels per pixel of the 2944 px wide opening, as in js/scene.js
SAVED = 2944 * RES

raw = cv2.cvtColor(cv2.imread(SRC), cv2.COLOR_BGR2RGB)
h, w = raw.shape[:2]
k = w / W


def blur(a, s):
    a, s = a.astype(np.float32), max(.3, s * k)
    if not NEW or s < 14:
        return cv2.GaussianBlur(a, (0, 0), s)
    small = cv2.resize(a, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA)             # wide ones at a quarter of the size, which is much faster
    return cv2.resize(cv2.GaussianBlur(small, (0, 0), s / 4), a.shape[::-1], interpolation=cv2.INTER_LINEAR)


yy, xx = np.mgrid[0:h, 0:w].astype(np.float32) / k
line = lambda pts: np.interp(np.arange(w) / k, *zip(*pts))[None]
box = lambda x0, y0, x1, y1: (slice(int(y0 * k), int(y1 * k)), slice(int(x0 * k), int(x1 * k)))
mix = lambda a, b, m: a + (b - a) * (m[..., None] if np.ndim(m) == 2 and np.ndim(a) == 3 else m)


def spread(v, sure, sizes=(2.5, 5, 10, 24)):
    """Carries the color of the sure points out over everything around them. Also says how far it got."""
    out, got = np.zeros_like(v), np.zeros((h, w), bool)
    sure = sure.astype(np.float32)
    for r in sizes:
        d = blur(sure, r)
        new = (d > (.06 if r < 30 else .003)) & ~got
        out[new] = (np.dstack([blur(v[..., i] * sure, r) for i in range(3)]) / np.maximum(d, 1e-4)[..., None])[new]
        got |= new
    return out, got


def between(v, a, b):
    """0 where a point has the color a, 1 where it has the color b."""
    return ((v - a) * (b - a)).sum(-1) / np.maximum(((b - a) ** 2).sum(-1), 1e-4)


# ---------- less grain ----------
gap = np.zeros((h, w), np.uint8)                                                        # one stray streak of sky low in the pines is closed
gap[box(900, 470, 931, 487)] = lab(raw[box(900, 470, 931, 487)].astype(np.float32) / 255)[..., 0] > .32
raw = cv2.inpaint(raw, cv2.dilate(gap, np.ones((3, 3), np.uint8), iterations=max(1, round(k))), 4 * k, cv2.INPAINT_TELEA)
calm = cv2.cvtColor(cv2.fastNlMeansDenoisingColored(cv2.cvtColor(raw, cv2.COLOR_RGB2BGR), None, 11, 12, 5, 21), cv2.COLOR_BGR2RGB)
o, c = lab(raw.astype(np.float32) / 255), lab(calm.astype(np.float32) / 255)

GRASS = [(0, 520), (60, 533), (120, 546), (200, 567), (300, 592), (345, 603), (420, 619), (500, 638), (560, 652), (640, 664), (700, 662), (760, 656), (820, 652), (900, 645), (1000, 639), (1040, 636), (1067, 634.5), (1339, 640), (1380, 646), (1430, 651), (1456, 652)]
HOUSE = [(1067, 583.5), (1080, 577.5), (1105, 567.5), (1105, 551), (1097.5, 550), (1136, 495.8), (1315.5, 495.8), (1344, 549), (1339.5, 552), (1339.5, 637.5), (1241, 637.5), (1241, 634), (1067, 634)]
if NEW:
    HOUSE = [(1000 + (278 + ((x - 1000) * 2 - 277) * .9544) / 2, 470 + (71 + ((y - 470) * 2 - 53) * .948) / 2) for x, y in HOUSE]
SKYLINE = [(0, 548), (110, 548), (145, 539), (160, 537.5), (175, 531), (205, 527.5), (240, 518.5)]     # the left end of the far hills, which is as pale as the sky there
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
calmer = np.where((xx < 640)[..., None], np.dstack([blur(c[..., i], 1.1) for i in range(3)]), c)
far = np.linalg.norm((calmer - sky) * (1, 1.6, 1.6), axis=-1)                           # how far a point is from that color
SOLID = [(0, 548), (640, 548), (690, 530), (900, 505), (1000, 475), (1035, 452), (1456, 440)]      # no sky shows below this line
solid = (yy > line(SOLID)) | (house > .02) | (yy > line(GRASS) + 6) | (xx < 240) & (yy > line(SKYLINE) + 1.5)
bank = yy - line(GRASS)
clear = (yy < 494) & (xx < 640) | (xx <= 118) & (bank < -9) | (xx > 118) & (xx < 240) & (yy < line(SKYLINE) - 2)
rough = ((far > np.where(xx < 655, .075, .11)) | solid) & ~clear
n, lab_, st, _ = cv2.connectedComponentsWithStats(rough.astype(np.uint8), connectivity=8)
rough = lab_ == 1 + np.argmax(st[1:, 4])
sure = cv2.erode(rough.astype(np.uint8), np.ones((3, 3), np.uint8), iterations=max(1, round(k))).astype(np.float32) * np.where(solid, 1, far > np.where(xx < 655, .10, .16))
near, got = spread(c, sure)                                                             # the color of the tree or hill that an edge belongs to
part = between(calmer, sky, near)                                                            # 0 is sky, 1 is land, and an edge is somewhere between
land = np.where(solid, 1, np.where(xx < 655, ss(.40, .92, part), ss(.12, .80, part)) * got * ~clear * np.clip(blur(cv2.dilate(rough.astype(np.uint8), np.ones((3, 3), np.uint8)), .8) * 1.5, 0, 1))
pale, _ = spread(c, (xx < 145) & (bank < -9) & (bank > -30), (3, 7, 16, 40))
green, _ = spread(c, (xx < 145) & (bank > 7) & (bank < 40), (3, 7, 16, 40))
tips = np.where(bank < -9, 0, np.where(bank > 4, 1, ss(.2, .7, between(c, pale, green))))      # the left end of the lawn stands right against the sky
land = np.where(xx < 118, tips, land)


def bare(v):
    """Takes the color of the sky out of the edges."""
    e = np.clip(land, .25, 1)[..., None]
    q = np.where(land[..., None] < .97, (v - (1 - e) * sky) / e, v)
    q[..., 0] = np.where(land < .97, np.clip(q[..., 0], near[..., 0] - .06, near[..., 0] + .05), q[..., 0])
    lean = np.clip((1 - land) * 3, 0, 1)
    q[..., 1:] = mix(q[..., 1:], near[..., 1:], np.maximum(lean, (land < .99) * np.where(xx < 655, 1, .7)))
    return q


# ---------- the colors ----------
hills = ss(.41, .45, blur(c[..., 0], 2)) * ss(668, 640, xx) * (1 - grass) * (land > 0)
warm = np.clip(ss(.018, .055, blur(c[..., 1], 1)), 0, 1) * (1 - hills) * (yy > 440)
warm *= np.maximum(1 - np.clip(blur((land < .6).astype(np.float32), 4) * 7, 0, 1), house > .1)      # the red along the edges of the hills is sky, not lamplight
wood = house * (1 - warm)
field = grass * (1 - warm)
pines = np.clip(1 - hills - house - grass, 0, 1) * (1 - warm)
keep = .5 * pines + .5 * hills + .5 * house + .7 * grass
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
    q[..., 1:] = to[name][1:] + (base[..., 1:] - was[1:]) * (1 if name == 'wood' else .9)
    acc += q * m[..., None]
    total += m
light = base * (1.04, 1, 1) + (.012, 0, 0)                                              # the lamplight keeps its color
acc += light * warm[..., None]
total += warm
out = acc / np.maximum(total, 1e-3)[..., None]

# ---------- four pieces, from near to far ----------
flat = np.clip(rgb(out), 0, 1).astype(np.float32)
smooth = np.dstack([blur(flat[..., i], .7) for i in range(3)])
thin = lambda m: cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8))
wide = lambda m, r: cv2.dilate(m.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * max(1, round(r * k)) + 1,) * 2))
NEAR, FAR = (3, 7, 16, 40), (2.5, 5, 10, 24, 60, 120)
RIDGE = [(330, 607), (350, 601), (372, 593), (390, 591), (410, 588), (426, 585), (435, 582), (448, 586), (460, 582), (473, 577), (488, 581), (506, 583), (519, 577), (538, 573), (560, 569), (568, 568), (580, 570), (592, 574), (660, 580), (1456, 590)]
FOOT = [(0, 900), (1072, 900), (1073, 634.5), (1238, 634.5), (1331, 637), (1332, 900), (1456, 900)] if NEW else [(0, 900), (1066, 900), (1067, 633), (1241, 633), (1339, 636.5), (1340, 900), (1456, 900)]      # the grass right under the house
crest = yy - line(RIDGE)

# the lawn, with the blades of grass along its edge, and the house
barn = np.clip(blur(wide(house > .5, 1), .6), 0, 1)
above, _ = spread(flat, (bank < -8) & (barn < .01) & (land > .98), NEAR)
grown, _ = spread(flat, (bank > 7) & (barn < .01), NEAR)
blades = ss(.22, .72, between(smooth, above, grown))
blades = np.where(bank < -9, 0, np.where(bank > 4, 1, blades))
blades = np.where((xx > 338) & (xx < 385) & (bank < 8), ss(-3, 0, bank) * ss(.55, .9, between(smooth, above, grown)), blades)      # where the ridge behind it begins
blades = np.where(xx > 1340, ss(-3, 4, bank), blades)                                   # the bush there is as green as the grass
blades = np.where(xx < 128, tips, blades)
lawn = np.maximum.reduce([np.minimum(blades, land), barn, (yy > line(FOOT)).astype(np.float32)])

# the pines
dark = 1 - ss(.41, .45, blur(c[..., 0], 1.2))
free = (lawn < .02) & (land > .98)
tree = (dark > .9) & free & (xx > 540)
n, lab_, st, _ = cv2.connectedComponentsWithStats(tree.astype(np.uint8), connectivity=8)
tree = lab_ == 1 + np.argmax(st[1:, 4])
of_tree, _ = spread(flat, thin(tree) * (wide(barn > .01, 3) == 0) * (land > .99), FAR)
of_hill, _ = spread(flat, thin((dark < .05) & free & (xx < 672)), FAR)
close = np.clip(blur(wide(tree, 2), 1) * 1.6, 0, 1)
pines_ = np.where(yy > 520, ss(.10, .85, between(smooth, of_hill, of_tree)) * close, close)
pines_ = np.where(tree, np.maximum(pines_, ss(.05, .6, dark) * close), pines_)
pines_ = np.where((xx > 668) | (xx > 575) & (bank > -4), 1, pines_ * (xx > 535)) * land

# the nearer ridge, and the far hills
seen = free & (wide(pines_ > .02, 2) == 0)
upper, _ = spread(flat, seen & (crest < -5), FAR)
lower, _ = spread(flat, seen & (crest > 5) & (bank < -12), FAR)
ridge = np.where(crest < -7, 0, np.where(crest > 6, 1, ss(.25, .8, between(smooth, upper, lower))))
ridge = np.where(seen | (crest > 6), ridge, ss(-1, 1, crest))
hills_ = mix(ss(-1, 1, yy - line(SKYLINE)), np.maximum(land, bank > -4).astype(np.float32), ss(205, 238, xx))
hills_ = np.where((xx < 640) & (pines_ < .5), hills_, ss(-1, 1, yy - 521.5 - (xx - 640) * .02) * ss(762, 720, xx))
if NEW:                                                                                  # the mist on these hills is as rose as the sky in places, so everything under their top is hill
    at = np.arange(250, 632, 4)
    top = [np.argmax(blur(land, 2)[:, int(x * k)] > .6) / k for x in at]
    top = cv2.medianBlur(np.float32(top)[None], 5)[0]
    top = np.interp(np.arange(w) / k, np.append(at, [690, 720]), np.append(top, [523.5, 524]))
    hills_ = mix(hills_, ss(-1.2, 1.2, yy - top[None] - .6) * ss(762, 720, xx), ss(596, 612, xx))
    hills_ = np.maximum(hills_, ss(3, 6, yy - top[None]) * ss(215, 250, xx) * ss(762, 720, xx))


def loose(v, a, solid, under):
    """The color of one piece: its own color where it is solid, and carried on from there where another piece covers it. In a
    soft edge, the color of what is behind it is taken out."""
    e = np.clip(a, .2, 1)[..., None]
    q = np.clip((v - (1 - e) * under) / e, solid - .06, solid + .06)
    return np.where(a[..., None] > .97, v, np.where(a[..., None] < .12, solid, q))


grit = flat - np.dstack([blur(flat[..., i], 3) for i in range(3)])                      # hidden parts get the grain of the hills to the left of them
grit = np.take(grit, np.clip(np.where(np.arange(w) > 560 * k, 1120 * k - np.arange(w), np.arange(w)), 0, w - 1).astype(int), 1) * (blur(seen, 3) > .97)[..., None]
grit = np.roll(grit, -round(12 * k), 0)
rim = blur(wide((land < .9) & (yy < 535) & (xx < 640), 2), 1)                              # the top of the far hills, without the rose of the sky
inner, _ = spread(flat, seen & (rim < .02) & (crest < -5), (2, 4, 8, 16, 40, 120))
far = np.where((seen & (crest < -1) & (ridge < .02) & (bank < -8))[..., None], flat, upper + grit * (crest > -5)[..., None])
far = mix(far, inner + np.roll(grit, round(20 * k), 0) * .8, np.clip(rim * 2, 0, 1) * (yy < 545))
near_ = loose(flat, ridge, lower, far)
near_ = np.where((seen | (bank > -12) & (xx < 540))[..., None], near_, lower)
back = mix(far, near_, ridge)
cover = (barn > .01) | (lawn > .02)
wood_ = np.where((land < .98)[..., None], flat, loose(flat, pines_, of_tree, back))
wood_ = np.where(((wide(barn > .01, 2) > 0) | (lawn > .02))[..., None], of_tree, wood_)
back = mix(back, wood_, pines_)
grass_ = np.where((land < .98)[..., None], flat, loose(flat, np.where(barn > .01, 1, lawn), grown, back))
PIECES = [('far', far, hills_, (200, 950, 1550, 1350)), ('ridge', near_, ridge * ss(762, 720, xx), (650, 1100, 1550, 1350)), ('pines', wood_, pines_, (1050, 350, 2944, 1400)), ('lawn', grass_, lawn, (0, 900, 2944, 1650))]

# ---------- save ----------
f = SAVED / w
size = (round(w * f), round(h * f))
rng = np.random.default_rng(5)
fine = cv2.GaussianBlur(rng.standard_normal(size[::-1]).astype(np.float32), (0, 0), .8)
fine *= .008 / fine.std()                                                               # an even, quiet grain over everything
for name, color, alpha, place in PIECES:
    x0, y0, x1, y1 = [round(v * RES) for v in place]                                    # whole pixels, so the pieces fit exactly
    big = cv2.resize(lab(np.clip(color, 0, 1)).astype(np.float32), size, interpolation=cv2.INTER_LANCZOS4)
    a = cv2.resize(alpha.astype(np.float32), size, interpolation=cv2.INTER_CUBIC).clip(0, 1)
    big[..., 0] += .35 * (big[..., 0] - cv2.GaussianBlur(big[..., 0], (0, 0), 1.6 * f / 1.66)) + fine      # a little crisper, because it is shown larger than it was painted
    im = np.dstack([(np.clip(rgb(big), 0, 1) * 255 + .5), a * 255 + .5]).astype(np.uint8)[y0:y1, x0:x1]
    im[im[..., 3] == 0, :3] = 34
    p = os.path.join(IMG, 'new' if NEW else 'midjourney', f'o_{name}.webp')
    Image.fromarray(im).save(p, quality=74, method=6, alpha_quality=90)
    print('o_' + name, im.shape[1], im.shape[0], 'at', *place[:2], os.path.getsize(p) // 1024, 'KB')
