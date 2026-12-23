"""Cuts a Midjourney picture of the farmhouse into the pieces of the opening: sky, far hills, trees, and the front with the house.
python midjourney.py <picture> <img folder>      (numpy, opencv, Pillow)

The colors and the grain stay as Midjourney painted them. The sky is continued upward, and behind the hills, from its own
pixels, so the moon has somewhere to go. The outlines below were traced on the 1456 x 816 version of the picture and are
scaled to the size of the file, so a larger version of the same picture can go straight in."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1], os.path.join(sys.argv[2], 'midjourney')
W, H = 1456, 816                    # the size the outlines were traced on
UP, DOWN = 360, 640                 # the sky goes this far above the picture, and down to here behind the hills
SAVED = 2944 * .82                  # width of the whole picture in the saved pieces, as in js/scene.js

GROUND = [(-5, 598), (75, 612), (170, 631), (280, 655), (380, 673), (475, 691), (565, 706), (640, 718), (690, 721), (760, 717), (800, 713), (866, 709), (1298, 698), (1380, 699), (1461, 702)]
HOUSE = [(868, 712), (868, 634), (865, 632), (865, 628), (933, 604.5), (933, 566), (921, 567), (921, 563), (981.5, 479), (1219.5, 479), (1281, 564), (1281, 567), (1271, 567), (1271, 607), (1306, 628), (1306, 631), (1300, 631), (1300, 706)]
MIRROR = 545                        # right of here, the far hills behind the pines are their own left side again
RIDGE = [(700, 500.5), (722, 501.5), (736, 505), (748, 508), (775, 509), (900, 516)]
TREES_FROM = 480

im = np.asarray(Image.open(SRC).convert('RGB')).astype(np.float32)
h, w = im.shape[:2]
k = w / W
px = lambda v: int(round(v * k))
soft = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), max(.3, s * k))
ss = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
lum = lambda c: c @ np.array([.299, .587, .114], np.float32)
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)


def shape(points):
    m = np.zeros((h, w), np.uint8)
    cv2.fillPoly(m, [np.round(np.array(points) * k * 16).astype(np.int32)], 255, cv2.LINE_AA, 4)
    return m.astype(np.float32) / 255


def largest(m):
    """Leaves out loose specks, and fills the small holes that the grain makes."""
    n, lab, st, _ = cv2.connectedComponentsWithStats(m.astype(np.uint8), connectivity=4)
    m = lab == 1 + np.argmax(st[1:, 4])
    n, lab, st, _ = cv2.connectedComponentsWithStats((~m).astype(np.uint8), connectivity=4)
    return m | (st[:, 4] < 500 * k * k)[lab] & ~m


# ---------- the sky: one color for each row, and the grain on top of it ----------
left = im[:, :px(360)]
rows = np.stack([left[y].mean(0) for y in range(h)])
edge = px(478)                                                     # above the first ridge there is only sky on the left
t = np.arange(-px(UP), px(DOWN))
pad = np.concatenate([np.repeat(rows[:1], px(60), 0), rows[:edge], rows[edge - 1:edge] + (rows[edge - 1:edge] - rows[edge - px(30):edge - px(30) + 1]) * np.linspace(0, 1, px(60))[:, None]])
g = np.exp(-.5 * (np.arange(-px(30), px(30) + 1) / (10 * k)) ** 2)
even = np.stack([np.convolve(pad[:, c], g / g.sum(), 'same') for c in range(3)], 1)[px(60):px(60) + edge]      # without the faint steps between the bands
high = even[0] * np.array([.90, .925, .95])
color = np.where(t[:, None] < 0, even[0] + (high - even[0]) * ss(0, px(UP), -t.astype(np.float32))[:, None], even[np.clip(t, 0, edge - 1)])
color += (even[-1] - even[-1 - px(20)]) * np.clip((t - edge) / px(20), 0, 1.4)[:, None]      # and a little more rose behind the hills

# where the pines stand, the grain comes from the open sky on the left, in the same row
tree_line = np.interp(np.arange(w) / k, [0, 690, 735, 800, 860, 945, 1100, 1215, 1320, 1400, 1456], [478, 478, 440, 420, 375, 355, 308, 280, 235, 225, 220]) * k
x, turn = np.arange(w), px(660)
copy = np.where(x // turn % 2, turn - 1 - x % turn, x % turn)


def even_mix(a, b, part):
    """Two grains laid over each other keep the strength of one."""
    return (a * (1 - part) + b * part) / np.sqrt((1 - part) ** 2 + part ** 2)


def grain_of(s, x=x):
    return im[s][:, x] - rows[s][:, None]


s = t.clip(0, edge - 1)
grain = even_mix(grain_of(s), grain_of(s, copy), np.clip((s[:, None] - tree_line[None] + px(10)) / px(10), 0, 1)[..., None])
# above the picture and behind the hills it is grain from other rows, turned around so nothing repeats side by side
for wide, start, take in ((t < px(8), 0, t + px(UP) + 1), (t >= edge - px(8), 1, t - px(230))):
    r = np.flatnonzero(wide)
    s = take[r].clip(0, edge - 1)
    part = np.clip((t[r] - edge + px(8)) / px(8) if start else (px(8) - t[r]) / px(8), 0, 1)[:, None, None]
    grain[r] = even_mix(grain[r], grain_of(s, copy[::-1]), part)
sky = np.clip(color[:, None] + grain, 0, 255)

# ---------- what is land ----------
I = soft(im, .9)
S = np.stack([np.interp(np.arange(h), np.arange(edge), even[:, c]) for c in range(3)], 1)[:, None]
rg = I[..., 0] - I[..., 1]
rg_sky = S[..., 0] - S[..., 1]
hill = (rg_sky - rg) / np.maximum(rg_sky - 8, 1)
dark = (lum(S) - lum(I)) / (lum(S) - 32)
hill[yy < 478 * k] = 0
dark[xx < 700 * k] = 0
cover = np.maximum(ss(.34, .66, hill), ss(.30, .62, dark))
cover[yy > 530 * k] = 1
body = largest(cover > .5)
land = np.where(body, np.maximum(cover, .0), 0) + np.where(~body, cover * soft(body, .7) * 1.2, 0)
land = np.clip(land, 0, 1)
land[cv2.erode(body.astype(np.uint8), np.ones((5, 5), np.uint8), iterations=max(1, px(1))) > 0] = 1

# ---------- the front: the hill, the lawn and the house, with grass along the edge ----------
rng = np.random.default_rng(4)
blades = cv2.resize(rng.random((1, w // max(1, px(1.6)) + 1), np.float32), (w, 1), interpolation=cv2.INTER_LINEAR)[0]
base = np.interp(np.arange(w), [p[0] * k for p in GROUND], [p[1] * k for p in GROUND])
ground = np.clip((yy - (base - blades * 3.2 * k)) / (1.6 * k) + .5, 0, 1)
house = soft(shape(HOUSE), .45)
front = np.maximum(ground, house)

# ---------- the pines, and the hills behind them ----------
far = im.copy()
m = np.arange(w)
flip = np.where(m > px(MIRROR), np.clip(2 * px(MIRROR) - m, 0, w - 1), m)
other = im[:, flip]
behind = np.where((land[:, flip] > .5)[..., None], other, S * np.ones_like(im))
Lb = lum(soft(behind, 5))
pine = (Lb - lum(np.where((yy > 520 * k)[..., None], soft(im, 1.6), I))) / np.maximum(Lb - 34, 12)
pine = ss(.22, .62, pine) * ss(TREES_FROM * k, (TREES_FROM + 60) * k, xx)
solid = (xx > 760 * k) & (land > .5) | (xx > 700 * k) & (yy > 560 * k)
pine = np.where(solid, land, np.minimum(pine, land))
pine = np.maximum(pine, ss(600, 700, yy / k) * ss(520, 600, xx / k)) * (land > 0)
keep = largest(pine > .45)
pine *= np.clip(soft(cv2.dilate(keep.astype(np.uint8), np.ones((3, 3), np.uint8)), 1) * 1.3, 0, 1)
near = soft(cv2.dilate((pine > .12).astype(np.uint8), np.ones((3, 3), np.uint8)).astype(np.float32), 1.5)
near = np.clip(near * 2, 0, 1)[..., None]
# the top of the ridge, where the pines stand in front of it
ridge = np.interp(np.arange(w) / k, [p[0] for p in RIDGE], [p[1] for p in RIDGE]) * k + (blades - .5) * 2 * k
hidden = np.where(xx > RIDGE[0][0] * k, np.clip(yy - ridge + .5, 0, 1), land[:, flip])
lower = np.roll(other, -px(12), 0)
far = im * (1 - near) + np.where((xx > RIDGE[0][0] * k)[..., None], lower, other) * near
far_a = np.where(xx > MIRROR * k, hidden * near[..., 0] + land * (1 - near[..., 0]), land)
far_a *= ss(900, 860, xx / k)


def clean(c, a):
    """Takes the color of what is behind it out of a soft edge: every see-through pixel gets the color of the solid ones next to it."""
    s = (a > .93).astype(np.float32)
    num, den = c * s[..., None], s
    out, got = c.copy(), s > 0
    for r in (1.5, 3, 7, 18):
        n, d = soft(num, r), soft(den, r)
        new = (~got) & (d > .02)
        out[new] = (n / np.maximum(d, 1e-4)[..., None])[new]
        got |= new
    return out


def save(name, c, a, box):
    x0, y0, x1, y1 = [px(v) for v in box]
    f = SAVED / w
    size = (round((x1 - x0) * f), round((y1 - y0) * f))
    c, a = c[y0:y1, x0:x1], a[y0:y1, x0:x1]
    c = cv2.resize(np.clip(c, 0, 255), size, interpolation=cv2.INTER_LANCZOS4 if f > 1 else cv2.INTER_AREA)
    a = cv2.resize(a.astype(np.float32), size, interpolation=cv2.INTER_CUBIC if f > 1 else cv2.INTER_AREA)
    o = np.dstack([np.clip(c, 0, 255), np.clip(a, 0, 1) * 255]).round().astype(np.uint8)
    p = os.path.join(OUT, name + '.webp')
    Image.fromarray(o).save(p, quality=78, method=6, alpha_quality=85)
    print(name, size, 'at', round(x0 / k * 2944 / W), round(y0 / k * 2944 / W), os.path.getsize(p) // 1024, 'KB')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    p = os.path.join(OUT, 'o_sky.webp')
    Image.fromarray(sky.round().astype(np.uint8)).save(p, quality=72, method=6)
    print('o_sky', sky.shape, os.path.getsize(p) // 1024, 'KB')
    save('o_far', clean(far, far_a), far_a, (0, 476, 900, 740))
    # in front of the hills the pines fade into mist, so there the hills are taken out of them exactly
    mist = np.clip((im - (1 - pine[..., None]) * far) / np.maximum(pine, .12)[..., None], 0, 255)
    pines = np.where((far_a > .9)[..., None], mist, clean(im, np.where(front > .02, 0, pine)))
    under = front > .02      # nobody sees this part, except along a soft edge
    pines[under] = clean(pines, np.where(under, 0, pine))[under]
    save('o_trees', pines, pine, (TREES_FROM, 236, 1456, 740))
    save('o_front', clean(im, front), front, (0, 474, 1456, 816))
