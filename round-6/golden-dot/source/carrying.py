"""Gets Midjourney's nine pictures for "What you might be carrying" ready for the page.
python carrying.py <folder with the pictures> <img folder> [one name]      (numpy, opencv, Pillow)

First the colors: the skies go from the dusky blue to the deep rose of the opening, instead of teal and coral, and the
yellowish greens become forest green. Then whatever moves is lifted out of its picture (leaves, cloud, car, boat, birds,
kite, tree) and the hole behind it is filled with the colors around it and with grain from nearby. js/scenes.js puts the
pieces back and moves them.

Writes new/small/bg-*.webp and the pieces. All places are in pixels of the originals, 1344 x 896."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

SRC, IMG = sys.argv[1:3]
ONLY = sys.argv[3] if len(sys.argv) > 3 else None
OUT = os.path.join(IMG, 'new', 'small')
os.makedirs(OUT, exist_ok=True)
W, H = 1344, 896
Y, X = np.mgrid[0:H, 0:W].astype(np.float32)
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
lum = lambda a: a @ np.float32([.299, .587, .114])


def poly(points, soft=.8):
    m = np.zeros((H * 4, W * 4), np.uint8)
    cv2.fillPoly(m, [np.int32(np.float32(points) * 4)], 255)
    return blur(cv2.resize(m, (W, H), interpolation=cv2.INTER_AREA) / 255, soft)


def around(a, m, s):
    """The colors around the hole m, spread into it."""
    k = (1 - m).astype(np.float32)
    return blur(a * k[..., None], s) / np.maximum(blur(k, s), 1e-4)[..., None]


def grain(a, box, soft=6):
    """The grain (or grass) of a clean piece of the picture, laid over all of it like mirrored tiles."""
    x0, y0, x1, y1 = box
    g = (a - blur(a, soft))[y0:y1, x0:x1]
    g = np.concatenate([g, g[:, ::-1]], 1); g = np.concatenate([g, g[::-1]], 0)
    return np.tile(g, (-(-H // g.shape[0]), -(-W // g.shape[1]), 1))[:H, :W]


def fill(a, m, s, box, where=None, soft=6, sky=False):
    """Fills m: the colors come from around it, and the grain from the clean piece `box`. where = the only part that may be filled
    or looked at. In a sky the colors come from the left and the right, because it changes from top to bottom."""
    blur = (lambda v, k: cv2.GaussianBlur(v.astype(np.float32), (0, 0), k * 5, sigmaY=max(1.5, k * .3))) if sky else globals()['blur']
    where = np.ones((H, W), np.float32) if where is None else where.astype(np.float32)
    ok = where * (m < .02)
    low, sure = np.zeros_like(a), np.zeros((H, W), np.float32)
    for k in (s, s * 2.5, s * 6):                                                         # from close by if there is something close by
        w = blur(ok, k)
        near, t = blur(a * ok[..., None], k) / np.maximum(w, 1e-5)[..., None], ss(.05, .3, w) * (1 - sure)
        t = t if k < s * 6 else 1 - sure
        low, sure = low + near * t[..., None], sure + t
    k = (np.clip(globals()['blur'](m, 1.6) * 1.9, 0, 1) * np.where(where > 0, 1, 0))[..., None]
    return a * (1 - k) + (low + grain(a, box, soft)) * k


def across(a, m, x0, x1, low0, low1, box):
    """For something large in front of the sky: every row runs from the color on its left to the one on its right. Below the rows
    low0 and low1 there is land on that side, so the color of the last row of sky goes on."""
    left, right = blur(a[:, x0 - 26:x0 - 2].mean(1)[:, None], 5)[:, 0], blur(a[:, x1 + 2:x1 + 26].mean(1)[:, None], 5)[:, 0]
    left[low0:], right[low1:] = left[low0], right[low1]
    t = ss(x0, x1, X)[..., None]
    k = np.clip(blur(m, 1.6) * 1.9, 0, 1)[..., None]
    return a * (1 - k) + (left[:, None] * (1 - t) + right[:, None] * t + grain(a, box)) * k


def heal(a, m, box, soft=5):
    """For small holes that cross an edge: the edge runs on through them."""
    base = cv2.inpaint(np.clip(a, 0, 255).astype(np.uint8), (m > .02).astype(np.uint8), 5, cv2.INPAINT_NS).astype(np.float32)
    k = np.clip(blur(m, 1.2) * 1.9, 0, 1)[..., None]
    return a * (1 - k) + (blur(base, 1.5) + grain(a, box, soft)) * k


# ---------- colors ----------
RAMP = np.float32([[69, 100, 126], [82, 108, 128], [99, 113, 122], [128, 120, 119], [153, 127, 118], [181, 115, 106]])   # the sky of the opening, from the top down
WARM = RAMP[:, 0] - RAMP[:, 2]


def horizon(a, hide, knots):
    """The first edge from the top in every column. `hide` = columns where something stands in front of the sky, `knots` =
    where the edge is there."""
    b = blur(a, 2.5)
    step = np.abs(np.roll(b, -5, 0) - np.roll(b, 5, 0)).sum(-1)
    step[:300] = 0; step[-60:] = 0
    y = np.argmax(step > 46, 0).astype(np.float32)
    ok = y > 0
    for x0, x1 in hide: ok[x0:x1] = False
    for x, at in knots: ok[x], y[x] = True, at - 2
    y = np.interp(np.arange(W), np.flatnonzero(ok), y[ok])
    return cv2.medianBlur(y[None].astype(np.float32), 5)[0] + 2


def colors(a, line, things, keep=.6, green=.5):
    """things = boxes around whatever stands in the sky, or a mask of it. It keeps its own colors."""
    sky = ss(5, -5, Y - line[None])
    box = things(a) if callable(things) else np.zeros((H, W), np.float32)
    if not callable(things):
        for x0, y0, x1, y1 in things: box[y0:y1, x0:x1] = 1
    land = (Y > line[None] - 8).astype(np.float32)
    near, far = around(a, np.maximum(land, box), 20), around(a, np.maximum(land, box), 60)
    low = np.where((sky > .5)[..., None], np.where((blur(np.maximum(land, box), 20) > .93)[..., None], far, near), blur(a, 14))
    w = low[..., 0] - low[..., 2]
    w = np.where(sky > .5, blur(w, 9), w)
    top = np.percentile(w[20:60], 50)
    w = np.where(w < 0, w * WARM[0] / min(top, -8), w * 1.25)               # the top of every sky is as blue as the one in the opening
    to = np.dstack([np.interp(w, WARM, RAMP[:, i]) for i in range(3)])
    to *= ((lum(low) * keep + lum(to) * (1 - keep)) / np.maximum(lum(to), 1))[..., None]
    own = blur(box if callable(things) else ss(30, 62, np.abs(blur(a, .8) - low).sum(-1)) * box, .8)
    out = a + (to - low) * (sky * (1 - own))[..., None]
    # land: olive to forest green, wherever green is the strongest color
    g = blur(out, 3)
    is_green = ss(0, 14, g[..., 1] - g[..., 0]) * ss(0, 10, g[..., 1] - g[..., 2]) * (1 - sky) * green
    r, b = np.maximum(0, g[..., 0] - .70 * g[..., 1]), np.maximum(0, .78 * g[..., 1] - g[..., 2])
    out[..., 0] -= r * is_green; out[..., 2] += b * is_green * .8; out[..., 1] -= .10 * g[..., 1] * is_green
    return np.clip(out, 0, 255)


# ---------- files ----------
def raw(name, a):
    """With RAW=<folder>, everything is also saved there without loss, for closer.py."""
    if os.environ.get('RAW'): Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)).save(os.path.join(os.environ['RAW'], name + '.png'))


def save(name, a, q=80):
    raw(name, a)
    Image.fromarray(np.clip(a, 0, 255).round().astype(np.uint8)).save(os.path.join(OUT, name + '.webp'), quality=q, method=6)
    print(name, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB', a.shape[1::-1])


def piece(name, a, m, box, q=84):
    """A piece with its alpha, and its colors carried on past its own edge."""
    x0, y0, x1, y1 = box
    c, k = a[y0:y1, x0:x1], m[y0:y1, x0:x1].astype(np.float32)
    solid = (k > .9).astype(np.float32)
    near = blur(c * solid[..., None], 2) / np.maximum(blur(solid, 2), 1e-3)[..., None]
    c = np.where(((k < .9) & (blur(solid, 2) > .02))[..., None], near, c)
    save(name, np.dstack([c, k * 255]), q)


def cut(a, rough, iters=4):
    """Finds the edge of something inside a rough outline."""
    m = np.where(rough > .5, cv2.GC_PR_FGD, cv2.GC_BGD).astype(np.uint8)
    m[cv2.erode((rough > .5).astype(np.uint8), np.ones((3, 3), np.uint8), iterations=9) > 0] = cv2.GC_FGD
    cv2.grabCut(np.clip(blur(a, .8), 0, 255).astype(np.uint8)[..., ::-1].copy(), m, None, np.zeros((1, 65)), np.zeros((1, 65)), iters, cv2.GC_INIT_WITH_MASK)
    return blur(((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.float32), .9)


# ---------- the nine ----------
def warm(a, grow=0):
    """The leaves: warmer and brighter than what is around them."""
    b = blur(a, .7)
    med = np.dstack([cv2.medianBlur(a[..., i].round().astype(np.uint8), 45) for i in range(3)]).astype(np.float32)
    d = b - med
    m = ((d[..., 0] + d[..., 1] > 34) & (d[..., 0] > 12) & (b[..., 0] > b[..., 2] + 30) & (b[..., 0] > b[..., 1] - 4) & (b[..., 0] > 92) & (X < 1010)).astype(np.uint8)
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((3, 3), np.uint8))
    n, lab, st, mid = cv2.connectedComponentsWithStats(m, connectivity=8)
    keep = [i for i in range(1, n) if st[i, 4] > 12]
    m = np.isin(lab, keep).astype(np.uint8)
    return (cv2.dilate(m, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * grow + 1,) * 2)) if grow else m).astype(np.float32), lab, st, mid, keep


def anxiety(a):
    _, lab, st, mid, leaves = warm(a)
    big = sorted((i for i in leaves if st[i, 4] > 170 and max(st[i, 2], st[i, 3]) < 42), key=lambda i: -st[i, 4])[:12]
    N, sheet = 44, np.zeros((44, 44 * len(big), 4), np.float32)
    for k, i in enumerate(big):
        x, y = int(mid[i][0]) - N // 2, int(mid[i][1]) - N // 2
        only = blur((lab == i).astype(np.float32), .7)[y:y + N, x:x + N]
        c, solid = a[y:y + N, x:x + N], (only > .75).astype(np.float32)
        c = np.where((only < .75)[..., None], blur(c * solid[..., None], 2) / np.maximum(blur(solid, 2), 1e-3)[..., None], c)
        sheet[:, k * N:(k + 1) * N] = np.dstack([c, np.clip(only * 1.15, 0, 1) * 255])
    save('leaves', sheet, 90)
    # the ones in the grass stay where they are; the ones in the air, and on the edge of the hill, come off
    line, size = LINES['anxiety'][None], cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11))
    up = [i for i in leaves if st[i, 1] < line[0, int(mid[i][0])] + 3]
    hole = cv2.dilate(np.isin(lab, up).astype(np.uint8), size).astype(np.float32)
    a = fill(a, hole, 7, (840, 340, 1300, 500), Y < line - 1, sky=True)
    save('bg-anxiety', fill(a, hole, 5, (560, 610, 700, 680), Y >= line - 1, 6))


CLOUD = [(530, 640), (538, 625), (538, 606), (552, 598), (566, 588), (580, 585), (588, 572), (604, 563), (640, 558), (656, 562), (674, 564), (690, 572), (702, 584), (726, 582), (744, 588), (762, 594), (776, 602), (792, 610), (798, 618), (815, 622), (823, 634), (812, 643), (800, 647), (778, 649), (760, 652), (700, 655), (650, 657), (610, 653), (560, 650), (538, 648)]


def depression(a):
    m = cut(a, poly(CLOUD, .3)) * poly(CLOUD, 1.2)
    piece('cloud', a, m, (520, 548, 834, 664))
    hill = np.interp(X[0], [504, 562, 572, 588, 604, 640, 700, 760, 880, 1010], [676.5, 680, 681, 684, 685, 682, 679, 679, 682, 686])[None]
    whole = a.copy()
    hole = np.maximum(cv2.dilate((poly(CLOUD, .5) > .03).astype(np.float32), np.ones((9, 9))), ((X > 562) & (X < 790) & (Y > 640)).astype(np.float32)) * (Y < hill)
    a = across(a, hole, 520, 836, 662, 660, (900, 330, 1300, 560))
    a[Y > hill - 1.5] = whole[Y > hill - 1.5]
    # the rain and the shadow on the grass
    shade = poly([(604, 703), (640, 692), (700, 688), (770, 687), (840, 690), (900, 695), (1006, 696), (1006, 711), (880, 713), (840, 717), (760, 721), (680, 717), (630, 712)], .6)
    edge = np.maximum(hill, np.interp(X[0], [500, 566, 590, 604], [693, 688, 686, 685], right=0)[None])      # the end of the far ridge lies between the two
    grass = np.maximum(shade > .02, (X > 566) & (X < 770) & (Y < 712)).astype(np.float32) * (Y > edge)
    save('bg-depression', fill(a, grass, 8, (8, 724, 1008, 784), Y > edge, 5))


def adhd(a):
    top = np.interp(X[0], [600, 700, 800, 880, 973, 1344], [741, 752, 763.5, 774, 790, 850])[None]
    low_edge = np.interp(X[0], [600, 700, 800, 880, 973, 1100], [769, 784, 794, 798, 822, 860])[None]
    car = poly([(880, 778), (891, 777), (902, 766), (916, 764.5), (940, 765.5), (948, 774), (957, 780), (959, 790), (955, 798), (950, 803), (944, 803), (940, 799), (914, 799), (912, 803), (906, 802), (900, 797), (894, 799), (887, 797), (884, 791), (880, 789)], .7)
    road = blur(((Y > top) & (Y < low_edge)).astype(np.float32), .8)
    # the light of the car, taken off again: nothing near it may be brighter than the same ground farther away
    zone = ss(560, 720, X) * ss(1100, 1000, X) * ss(660, 700, Y) * ss(830, 812, Y)
    b = blur(a, 5)
    r = blur(1 - (1 - np.clip(40 / np.maximum(lum(b), 1), 0, 1)) * zone, 2.5)[..., None]
    tone = a[700:725, 640:720].reshape(-1, 3).mean(0); tone = tone / lum(tone)
    grass = a * r
    grass += (lum(grass)[..., None] * tone - grass) * (1 - r) * .9
    dark = a[745:760, 600:640].reshape(-1, 3).mean(0) * (1 - .45 * ss(640, 1000, X))[..., None]
    low = np.dstack([blur(a[..., i] * road, 6) for i in range(3)]) / np.maximum(blur(road, 6), 1e-2)[..., None]
    paved = np.clip(dark + (a - low) * np.clip(lum(dark) / np.maximum(lum(low), 1), 0, 1)[..., None], 0, 255)
    paved = a * (1 - zone[..., None]) + paved * zone[..., None]
    m = cv2.dilate((car > .02).astype(np.float32), np.ones((9, 9)))
    m = np.maximum(m, ((X > 874) & (X < 974) & (Y > 774) & (Y < 812)).astype(np.float32))
    flat = road > .5
    paved = fill(paved, m, 14, (500, 800, 800, 870), flat, 4)
    grass = fill(grass, m, 14, (1000, 700, 1140, 780), Y <= top, 5)
    grass = fill(grass, m, 10, (500, 800, 800, 870), Y >= low_edge, 5)
    plate = grass * (1 - road[..., None]) + paved * road[..., None]
    # where the car was, the road runs on from the piece behind it to the piece in front of it, with its line and its edges
    v = (Y - top) / (low_edge - top)
    at = lambda x: np.stack([np.interp(v, v[640:896, x], blur(plate, 1)[640:896, x - 14:x + 15, i].mean(1)) for i in range(3)], -1)
    gone = (ss(785, 805, X) * ss(1000, 980, X) * ss(-.3, -.1, v) * ss(1.35, 1.1, v))[..., None]
    t = ss(782, 1004, X)[..., None]
    plate = plate * (1 - gone) + (at(782) * (1 - t) + at(1004) * t + grain(a, (500, 800, 800, 870), 4)) * gone
    line = np.zeros((H * 4, W * 4), np.uint8); cv2.polylines(line, [np.int32(np.float32([(778, 775.7), (871, 786), (980, 806.8), (1000, 811)]) * 4)], False, 255, 5)
    line = blur(cv2.resize(line, (W, H), interpolation=cv2.INTER_AREA) / 255, .6)[..., None] * gone * .6
    plate = plate * (1 - line) + np.float32([54, 98, 56]) * line
    light = np.clip(blur(a, 1.2) - blur(plate, 1.2), 0, 255) * (1 - np.clip(blur(m, 2) * 1.6, 0, 1))[..., None]
    light = np.where((m > .02)[..., None], 0, light) * (ss(590, 700, X) * ss(1090, 1000, X) * ss(664, 700, Y) * ss(828, 806, Y))[..., None]
    save('beam', light[660:832, 590:1090], 76)
    c = a.copy()      # its lights: amber, since this is the back of the car
    lamp = ss(120, 200, lum(blur(a, .8)))[..., None] * (X > 910)[..., None]
    c = c * (1 - lamp * .5) + np.float32([255, 150, 74]) * lamp * .5
    piece('car', c, car, (872, 758, 968, 808), 90)
    save('bg-adhd', plate)


HULL = [(541, 681), (546, 677), (560, 679), (600, 677.5), (606, 677), (606, 672), (608, 662), (611, 655), (612, 649), (621, 649), (624, 655), (627, 664), (628, 677), (660, 675.5), (700, 676), (726, 676.5), (788, 677), (799, 681), (803, 684), (809, 687), (815, 693), (808, 706), (801, 719), (797, 723), (776, 727), (760, 730), (700, 733.5), (650, 734), (610, 732), (580, 729), (562, 726), (557, 719), (550, 704), (544, 690)]
MIRROR = [(562, 726), (580, 729), (610, 732), (650, 734), (700, 733.5), (760, 730), (777, 727.5), (787, 730), (796, 732), (801, 740), (808, 754), (815, 767), (700, 768), (640, 768), (600, 767.5), (541, 766.5), (546, 750), (554, 734)]


def transition(a):
    rope = np.maximum(poly([(541, 679), (546, 682), (530, 703), (510, 723), (508, 728), (503, 726), (506, 716), (523, 701)], .7), poly([(500, 726), (503, 725), (522, 740), (543, 764), (540, 768), (520, 746)], .7) * .85)
    lamp = poly([(604, 768), (632, 768), (634, 780), (624, 797), (608, 797), (604, 782)], 2) * ss(6, 40, a[..., 0] - around(a, ((X > 590) & (X < 645) & (Y > 764) & (Y < 812)).astype(np.float32), 9)[..., 0])
    hull = poly(HULL, .6)
    m = np.maximum.reduce([hull, poly(MIRROR, .8) * .96, rope, blur(lamp, .8)])
    piece('boat', a, m, (494, 640, 822, 804), 88)
    k = cv2.dilate((np.maximum(m, poly(HULL, .6)) > .02).astype(np.float32), np.ones((9, 9)))
    k = np.maximum(k, ((X > 596) & (X < 640) & (Y > 764) & (Y < 814)).astype(np.float32))
    water = poly([(300, 700), (560, 560), (850, 560), (900, 640), (960, 896), (300, 896)], 1) > .5
    save('bg-transition', fill(a, k, 16, (610, 575, 800, 635), water, 5))


def relationships(a):
    """Head and body turn; feet, tail and wire stay in the picture."""
    birds = {'a': ((338, 592, 386, 646), [(341, 625), (342, 612), (350, 603), (356, 594), (368, 592), (376, 596), (381, 598), (376, 602), (380, 612), (382, 624), (378, 634), (370, 640), (352, 641), (344, 636)]),
             'b': ((952, 545, 996, 590), [(956, 552), (962, 550), (970, 546), (979, 549), (984, 557), (989, 566), (989, 576), (984, 582), (976, 585), (964, 584), (958, 577), (957, 566), (962, 558)])}
    out = a.copy()
    for k, (box, line) in birds.items():
        m = cut(a, cv2.dilate((poly(line, .4) > .3).astype(np.float32), np.ones((7, 7))), 5)
        wire = np.interp(X[0], [0, 340, 960, 1344], [676, 641.5, 584, 555])
        m = m * (Y < wire[None] + 1)
        piece('bird_' + k, a, m, box, 92)
        hole = cv2.dilate((np.maximum(m, poly(line, .4)) > .03).astype(np.float32), np.ones((9, 9))) * (Y < wire[None] - 2)
        out = fill(out, hole, 7, (400, 556, 520, 604) if k == 'a' else (840, 540, 940, 570), Y < wire[None] - 2, 4)
    save('bg-relationships', out)


def trauma(a):
    m = ss(1.22, 1.05, np.hypot((X - 671) / 176, (Y - 750) / 23))
    low = around(a, (m > .02).astype(np.float32), 15)
    flat = np.stack([np.interp(Y[:, 0], [700, 727, 776, 800], [a[y - 2:y + 3, 560:790, i].mean() for y in (700, 727, 776, 800)]) for i in range(3)], -1)[:, None]
    low = low * .35 + flat * .65
    k = blur(m, 2)[..., None]
    save('bg-trauma', a * (1 - k) + (low + grain(a, (700, 790, 1000, 850), 5)) * k)


def bipolar(a):
    kite = poly([(434, 250), (473, 250), (463, 270), (411, 290), (412, 286)], .6)
    piece('kite', a, cut(a, poly([(432, 246), (477, 247), (466, 273), (408, 294), (406, 289)], .3), 5), (400, 242, 482, 298), 92)
    line = LINES['bipolar'][None]
    m = np.zeros((H, W), np.uint8)
    cv2.line(m, (440, 279), (1112, 752), 1, 11)
    kept = heal(heal(a, m * (Y > line - 4) * np.float32(Y < 704), (700, 60, 1200, 330), 4), m * np.float32(Y >= 704), (980, 780, 1200, 860), 4)
    m[(X > 284) & (X < 492) & (Y > 238) & (Y < 348)] = 1
    save('bg-bipolar', fill(kept, m.astype(np.float32), 8, (700, 60, 1200, 330), Y < line - 3, sky=True))


def hormones(a):
    box = (806, 384, 1140, 672)
    m = ss(0, 34, X - box[0]) * ss(0, 34, box[2] - X) * ss(0, 22, Y - box[1]) * ss(0, 11, 664 - Y)
    piece_a = np.dstack([a, m * 255])[box[1]:box[3], box[0]:box[2]]
    # the little birds
    small = [(596, 398, 620, 418), (532, 470, 556, 492), (694, 482, 718, 504), (1166, 392, 1190, 414)]
    box_m = ((X > 822) & (X < 1160) & (Y > 392) & (Y < LINES['hormones'][None] - 1)).astype(np.float32)
    line = LINES['hormones'][None]
    hole = ((X > 822) & (X < 1200) & (Y > 392)).astype(np.float32)
    birds = np.zeros((H, W), np.float32)
    for x0, y0, x1, y1 in small: birds[y0:y1, x0:x1] = 1
    plate = across(fill(a, birds, 12, (150, 60, 560, 380)), hole, 822, 1200, 628, 572, (150, 60, 560, 380))
    trunk = poly([(944, 646), (968, 646), (972, 666), (940, 666)], 1)
    plate = np.where((Y >= line - 2)[..., None], fill(a, trunk, 6, (1000, 664, 1100, 700), Y >= line - 2, 4), plate)
    save('tree', piece_a, 88)
    save('bg-hormones', plate)


def lgbtq(a):
    top = 520
    m = ss(top, top + 36, Y)      # the part that moves in the wind; above it are only hills
    save('meadow', np.dstack([a, m * 255])[top:], 82)
    save('bg-lgbtq', a)


# file: what makes it, columns where something hides the edge of the sky, where that edge is there, and boxes around what stands in the sky
FILES = {
    'anxiety': (anxiety, [(60, 780)], [(60, 524), (191, 510), (300, 505), (384, 507), (435, 511), (496, 519), (601, 537), (706, 560), (779, 574)], lambda a: warm(a, 2)[0]),
    'depression': (depression, [(500, 800)], [(510, 681), (580, 686), (640, 682), (700, 679), (760, 679)], lambda a: poly(CLOUD, 1)),
    'adhd-neurodivergence': (adhd, [], [], []),
    'life-transitions': (transition, [], [], []),
    'relationships': (relationships, [], [], []),
    'childhood-trauma': (trauma, [], [], []),
    'biploar-disorder': (bipolar, [(285, 490)], [], lambda a: cv2.dilate(((blur(a, .7)[..., 0] > blur(a, .7)[..., 2] + 24) & (X > 285) & (X < 490) & (Y > 240) & (Y < 350)).astype(np.float32), np.ones((3, 3)))),
    'pmmd-perimenopause': (hormones, [(520, 565), (590, 830), (830, 1196)], [(631, 659), (657, 664), (690, 658), (725, 649), (764, 644), (790, 649), (820, 656), (956, 654), (1060, 654)], [(815, 385, 1196, 660), (594, 396, 622, 420), (530, 468, 558, 494), (692, 480, 720, 506)]),
    'lgbtq': (lgbtq, [], [], [])
}
KEEP = {'depression': .82}
LINES = {}
for file, (make, hide, knots, things) in FILES.items():
    if ONLY and make.__name__ != ONLY: continue
    a = np.asarray(Image.open(os.path.join(SRC, file + '.png')).convert('RGB')).astype(np.float32)
    LINES[make.__name__] = line = horizon(a, hide, knots)
    a = colors(a, line, things, KEEP.get(file, .6))
    raw(make.__name__, a)
    if os.environ.get('LOOK'):
        v = a.copy(); v[np.abs(Y - line[None]) < 1] = (255, 0, 255)
        Image.fromarray(v.astype(np.uint8)).save(os.path.join(os.environ['LOOK'], make.__name__ + '.png'))
    make(a)
