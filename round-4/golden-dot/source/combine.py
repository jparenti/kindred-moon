"""Paints the opening of the Midjourney theme from the three pictures it is made of:
the land, the colors and the grain of Deep rose dusk, the pines of Muted pine, and Midjourney's farmhouse with the people on the porch.
python combine.py OPEN.png FARMHOUSE.png <img folder>      (numpy, scipy, opencv, Pillow)

OPEN.png is the full-size original behind the Muted pine opening (2944 x 1648). FARMHOUSE.png can be any size: the outline of the
house was traced on a 1456 px wide copy. Writes midjourney/o_trees.webp and midjourney/o_front.webp in the places that
js/scene.js already uses. The far hills and the sky are those of Deep rose dusk."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

OPEN, FARM, IMG = sys.argv[1:4]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_pictures as sp
from relight import hexrgb, lab, ramp, rgb, ss

S = .82                                  # the pieces are saved at this size
one = lambda h: lab(hexrgb(h)[None])[0]
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
mix = lambda a, b, k: a + (b - a) * k[..., None]
rng = np.random.default_rng(12)
OUT = os.path.join(IMG, 'midjourney')
os.makedirs(OUT, exist_ok=True)


def save(name, o, a, q=74):
    c = (np.clip(rgb(o), 0, 1) * 255 + .5).astype(np.uint8)
    c = np.dstack([c, (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)])
    c[c[..., 3] == 0, :3] = 34
    p = os.path.join(OUT, name + '.webp')
    Image.fromarray(c).save(p, quality=q, method=6, alpha_quality=88)
    print(name, c.shape[1], c.shape[0], os.path.getsize(p) // 1024, 'KB')


def speckle(h, w, fine=.8):
    n = blur(rng.standard_normal((h, w)), fine)
    return n / n.std()


# ---------- the pines ----------
# Their outlines come from the full-size original again, with the grain taken off first, so every tree keeps its own tip and branches.
X0, Y0, W, H = 920, 640, 2024, 760       # this part of the 2944 x 1648 picture
full = np.asarray(Image.open(OPEN).convert('RGB'))
L = lab(full[Y0:Y0 + H, X0:X0 + W].astype(np.float32) / 255)[..., 0]
calm = cv2.fastNlMeansDenoising((np.clip(L, 0, 1) * 255).astype(np.uint8), None, 16, 5, 21).astype(np.float32) / 255
old = np.asarray(Image.open(os.path.join(IMG, 'o_trees.webp')).convert('RGBA')).astype(np.float32)[..., 3] / 255
old = cv2.resize(old, (W, round(old.shape[0] / S)), interpolation=cv2.INTER_CUBIC)      # the first cut, only to know roughly where the forest is
rough = np.zeros((H, W), np.float32)
rough[696 - Y0:696 - Y0 + old.shape[0]] = old[:H - (696 - Y0)]
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
crest = np.argmax(rough > .5, 0).astype(np.float32)
crest[(rough > .5).sum(0) == 0] = H
top = cv2.erode(crest[None], np.ones((1, 41), np.uint8))[0]                              # the tips near each column
open_ = (yy < top[None] - 14).astype(np.float32)
behind = blur(calm * open_, 22) / np.maximum(blur(open_, 22), 1e-3)
near = blur(open_, 22) > .004
last = np.maximum.accumulate(np.where(near, yy, 0), 0).max(0).astype(int)
behind = np.where(yy <= last[None], behind, behind[last, np.arange(W)][None])
behind = np.minimum(behind, blur(behind, 9) + .02)
dark = .30
lift = (behind - calm) / np.maximum(behind - dark, .06)                                  # 0 is what stands behind the trees, 1 is a near tree
# where the pines stand in front of the dark round hill, nothing above this line is a tree
GUIDE = [(0, 480), (60, 478), (150, 470), (205, 444), (270, 424), (345, 415), (410, 396), (445, 366), (560, 348), (640, 306), (705, 286), (745, 266), (785, 262), (812, 238), (862, 226), (900, 224), (930, 180), (2024, 0)]
guide = np.interp(np.arange(W), *zip(*GUIDE))
lift *= np.clip((yy - guide[None]) / 4, 0, 1) * ss(0, 14, xx)
seen = ss(.20, .70, lift)                                                               # a tree in the haze is lighter, but nothing shows through it
solid = cv2.morphologyEx((seen > .5).astype(np.uint8), cv2.MORPH_OPEN, np.ones((13, 13), np.uint8))
solid = np.maximum.accumulate(cv2.erode(solid, np.ones((25, 25), np.uint8)), 0).astype(np.float32)
trees = np.maximum(seen, blur(solid, 1.2))
n, lab_, st, _ = cv2.connectedComponentsWithStats((trees > .35).astype(np.uint8), connectivity=8)      # no loose specks of grain
body = lab_ == 1 + np.argmax(st[1:, 4])
trees *= np.clip(blur(cv2.dilate(body.astype(np.uint8), np.ones((3, 3), np.uint8)), 1) * 1.4, 0, 1)

# where the first pines climb over the crest of the round hill they are dark on dark in the picture, so some of the clear ones stand in for them
FROM = 960                                                                              # from here on the trees stand against open sky
tips = np.argmax(trees > .5, 0).astype(np.float32)
line = blur(np.pad(tips, 200, 'reflect', reflect_type='odd')[None], 70)[0][200:-200]


def row_of(at, size, start, y):
    """The clear part of the tree line again, along another line and in another size."""
    span = W - FROM - 6
    u = np.abs(((np.arange(W) + start * size) / size) % (2 * span) - span)              # there and back again, so it has no seam
    v = (y - at) / size
    mx = np.broadcast_to((FROM + u).astype(np.float32)[None], (H, W))
    row = cv2.remap(trees, mx, (np.interp(FROM + u, np.arange(W), line)[None] + v).astype(np.float32), cv2.INTER_LINEAR, borderValue=0)
    return np.where(v < -90, 0, row)


fill = row_of(np.interp(np.arange(W), [600, 700, 800, 900, 1000], [345, 318, 286, 256, 244])[None], .74, 432, yy)
here = ss(688, 700, xx) * ss(918, 906, xx)
trees = trees * (1 - here) + fill * here
low = np.interp(np.arange(W), [880, 912, 950, 1000, 1080, 1100], [280, 244, 235, 231, 231, 240])[None]         # the far hill does not show between the trunks
trees = np.maximum(trees, np.clip(yy - low + .5 * speckle(H, W, 2), 0, 1) * (xx > 890) * (xx < 1100))
point = cv2.erode(np.argmax(trees > .4, 0).astype(np.float32)[None], np.ones((1, 13), np.uint8))
trees *= .25 + .75 * ss(0, 11, yy - point)                                              # the very tips thin out
stand_in = np.maximum(here, ss(880, 900, xx) * ss(1100, 1080, xx) * (yy > low - 2))

# further down the slope the same tree line is repeated a few times, very quietly, so the forest is made of trees there too
haze = blur(cv2.resize(rng.random((7, 12)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC), 40)
haze = np.clip((haze - haze.min()) / (haze.max() - haze.min()), 0, 1)


def depth(start, gap):
    """0 at the tips of a row of trees, 1 where the next row begins."""
    return np.clip((yy - start) / gap, 0, 1)


ROWS = [(66, .9, 310, 84), (150, 1.12, 700, 100), (262, 1.2, 130, 118), (372, 1.42, 520, 140)]      # how far down, how large, where the row starts, how far to the next
tone = .10 + .34 * depth(line[None] - 20, 100)
for down, size, start, gap in ROWS:
    row = row_of(line[None] + down, size, start, yy)
    own = .10 + .34 * depth(line[None] + down - 20, gap)
    k = row * (.22 + .56 * haze)
    tone = tone + (own - tone) * k
tone += .06 * (haze - .5)
far_tree = np.clip(1.05 - lift, 0, 1) * (yy < line[None] + 60) * (1 - stand_in)                          # the ones the haze already made lighter
tone += .55 * far_tree
grain = speckle(H, W, .85) * .6 + speckle(H, W, 1.6) * .5
tone += grain * .032 * (1 + tone)
q = ramp(np.clip(tone, 0, 1), ['#0f1d17', '#1c3429', '#2f4f40', '#5d7b72'], [0, .28, .60, 1])
q = mix(q, one('#6c8285'), .10 * ss(300, 560, yy))                                      # a little mist at the foot of the slope
f = lambda a, w=round(W * S), h=round(H * S): cv2.resize(a.astype(np.float32), (w, h), interpolation=cv2.INTER_AREA)
save('o_trees', f(q), f(trees))
print('o_trees at', X0, Y0)

# ---------- the land, without the old house ----------
kept = {}
sp.IMG, sp.save = IMG, lambda o, name, *a, **k: kept.update({name: o, name + '_a': a[1]})
sp.hero('o_front')
g, ga = kept['o_front'], kept['o_front_a'].copy()                                       # 2414 x 531, starts at row 1000 of the picture
c, _ = sp.load('o_front')
t = sp.norm(c[..., 0], ga > .9) ** .72                                                  # its light and dark, before it gets its color
h, w = ga.shape
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
A, B = 1586, 2182                                                                       # the old house stood between these columns
L0, R0 = 1290, 2330                                                                     # and its light reached this far
rise = np.interp(np.arange(w), [L0, 1430, A, 1800, 2000, B, R0], [281, 268, 268, 263, 254, 244, 243])      # the top of the low rise it stands on
rows = np.arange(h, dtype=np.float32)
smooth = blur(t * (ga > .9), 9) / np.maximum(blur((ga > .9).astype(np.float32), 9), .05)


def lawn(x):
    """How light the lawn is, by the distance from the top of the rise. The first rows are soft from what is behind them, so they repeat the next one."""
    v = smooth[:, x - 25:x + 25].mean(1)
    return np.interp(np.arange(-40, h), rows - rise[x], np.where(rows < rise[x] + 14, v[int(rise[x]) + 14], v))


away = np.clip((xx - L0) / (R0 - L0), 0, 1)
even = np.interp(yy - rise[None], np.arange(-40, h), lawn(L0 - 20)) * (1 - away) + np.interp(yy - rise[None], np.arange(-40, h), lawn(R0)) * away
fine = lambda v: v - blur(v, 5)                                                         # blades of grass, from a little further down, all equally strong
grass = np.roll(fine(t), -60, 0)
grass[-62:] = fine(t)[-62:]
like = np.sqrt((fine(t)[330:480, 900:1200] ** 2).mean())
grass *= like / np.maximum(np.sqrt(blur(grass ** 2, 14)), .02)
swap = ss(L0, L0 + 60, xx) * ss(R0, R0 - 60, xx) * ss(h - 40, h - 150, yy) * np.clip((yy - rise[None] + 6) / 4, 0, 1)
t = t + (even + grass - t) * swap
g = mix(g, ramp(np.clip(t, 0, 1), sp.FIELD), swap)
edge = np.interp(np.arange(w), [0, A, 1800, 2000, B, w], [0, 268, 263, 254, 244, 244])
blades = cv2.resize(rng.random((1, w // 2 + 1), np.float32), (w, 1), interpolation=cv2.INTER_LINEAR)[0] * .6 + cv2.resize(rng.random((1, w // 5 + 1), np.float32), (w, 1), interpolation=cv2.INTER_LINEAR)[0] * .6
new_a = np.clip((yy - (edge - blades * 5)[None]) / 1.6 + .5, 0, 1)
k = ss(A - 14, A + 4, xx) * ss(B + 14, B - 4, xx)
ga = ga * (1 - k) + new_a * k
SIZE, LEFT, FOOT = 1.06, 1668, 275                                                      # pixels of the page for each traced pixel, and where the lower left corner of the new house stands


def pool(x, y, across, down, k):
    return k * np.exp(-np.abs((xx - x) / across) ** 2.4 - np.abs(np.maximum(yy - y, 0) / down) ** 1.5 - np.abs(np.minimum(yy - y, 0) / 14) ** 2)


at = lambda v: LEFT + (v - 868) * SIZE                                                  # from the column of the traced house
shine = pool(at(956), FOOT + 1, 138, 25, 1) + pool(at(956), FOOT + 3, 300, 66, .36) + pool(at(1137), FOOT, 30, 13, .34) + pool(at(1206), FOOT - 3, 46, 14, .34)
blade = np.clip(.5 + blur(grass, .6) / like * .26, 0, 1.2)
shine *= .62 + .62 * blade                                                              # the tips of the grass catch it first
lit = ramp(np.clip(shine, 0, 1.1) / 1.1, ['#46583a', '#93683c', '#e2934d', '#ffd096'], [0, .30, .68, 1])
g = mix(g, lit, ss(.02, .50, shine))

# ---------- Midjourney's house, with the people on the porch ----------
HOUSE = [(868, 712), (868, 634), (865, 632), (865, 628), (933, 604.5), (933, 566), (921, 567), (921, 563), (981.5, 479), (1219.5, 479), (1281, 564), (1281, 567), (1271, 567), (1271, 607), (1306, 628), (1306, 631), (1300, 631), (1300, 706)]
farm = Image.open(FARM).convert('RGB')
z = farm.width / 1456
x0, y0, x1, y1 = 850, 465, 1320, 725
cut = farm.crop([round(v * z) for v in (x0, y0, x1, y1)])
size = (round((x1 - x0) * SIZE), round((y1 - y0) * SIZE))
c = lab(np.asarray(cut.resize(size, Image.LANCZOS)).astype(np.float32) / 255)
m = np.zeros((size[1] * 4, size[0] * 4), np.uint8)
cv2.fillPoly(m, [np.round((np.array(HOUSE) - (x0, y0)) * SIZE * 4 * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
m = blur(cv2.resize(m, size, interpolation=cv2.INTER_AREA) / 255., .45)
L, a, b = c[..., 0], c[..., 1], c[..., 2]
warm = np.maximum(ss(.012, .055, blur(a, .8)), ss(.66, .76, blur(L, .8)))                                                      # what the light falls on, the people too
wood = ramp(np.clip((L - .16) / .42, 0, 1) ** .85, ['#0f1e16', '#21402e', '#3f694e', '#769f7a'])
wood = mix(c, wood, np.full(L.shape, .8))
light = c.copy()                                                                        # red light turns to the amber of the other pictures
strong = ss(.05, .11, a)
light[..., 0] = np.clip(L * 1.05 + .01, 0, .97)
light[..., 1] = a * .62
light[..., 2] = np.maximum(b, a * .75) * 1.18
house = mix(wood, light, warm)
pane = ss(.70, .84, L)
house = mix(house, one('#ffe0a0'), pane * .8)
X, Y = round(LEFT - (868 - x0) * SIZE), round(FOOT - (712 - y0) * SIZE)
H2, W2 = L.shape
part = (slice(max(Y, 0), Y + H2), slice(X, X + W2))
cy = max(0, -Y)
foot = np.interp(np.arange(X, X + W2), [LEFT, LEFT + 432 * SIZE], [FOOT - 1, FOOT - 9]) - blades[X:X + W2] * 7
hm = m * np.clip((foot[None] - (np.arange(H2)[:, None] + Y)) / 1.6 + .5, 0, 1)          # the grass grows a little over its foot
hm, house = hm[cy:], house[cy:]
g[part] = mix(g[part], house, hm)
ga[part] = np.maximum(ga[part], hm)
save('o_front', g.astype(np.float32), ga, 78)
