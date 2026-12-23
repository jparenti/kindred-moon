"""Turn the Midjourney pictures into the files the site uses.
python pictures.py <folder of originals> <img folder> [circles] [room] [hero] [street] [verge]

The folder of originals holds teens, women, families, chairs, open and street0 to street3 as .png files.
All of them get the same small correction: the blacks are lifted to a deep pine, purple and teal are
taken out of the shadows, and the lamplight keeps its orange. `verge` redraws the grass at the side of the
road in d_road.webp, a light map that gets its color in js/scene.js."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

SRC, OUT, JOBS = sys.argv[1], sys.argv[2], sys.argv[3:] or ['circles', 'room', 'hero', 'street', 'verge']

# OKLab, so that light and color can be changed separately
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]], np.float32)
M2 = np.array([[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099], [.0259040371, .7827717662, -.808675766]], np.float32)


def lab(rgb):
    r = rgb.astype(np.float32) / 255
    r = np.where(r <= .04045, r / 12.92, ((r + .055) / 1.055) ** 2.4).astype(np.float32)
    return np.cbrt(r @ M1.T) @ M2.T


def rgb(o):
    l = ((o @ np.linalg.inv(M2).T) ** 3 @ np.linalg.inv(M1).T).clip(0, 1)
    s = np.where(l <= .0031308, l * 12.92, 1.055 * l ** (1 / 2.4) - .055)
    return (s * 255 + .5).clip(0, 255).astype(np.uint8)


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def blur(a, s):
    return cv2.GaussianBlur(a, (0, 0), s)


def grade(im, floor=.13, gain=1.0):
    """A light touch. floor: how light black becomes."""
    o = lab(im)
    L, a, b = o[..., 0], o[..., 1], o[..., 2]
    sa, sb, sl = blur(a, 2.2), blur(b, 2.2), blur(L, 2.2)
    dark = 1 - ss(.10, .34, sl)                                   # near-black goes to deep pine
    plum = ss(.004, -.012, sb) + ss(.012, .0, sb) * ss(.0, .012, sa) + ss(.0, .012, sa) * ss(.34, .24, sl) * .8
    k = np.clip(np.maximum(dark * .8, plum), 0, 1)                # so do plum and teal
    a, b = a * (1 - k) - .016 * k, (b + np.maximum(0, .006 - sb)) * (1 - k) + .014 * k
    L = np.clip(L, 0, 1) * gain
    L = np.where(L > .86, .86 + (L - .86) * .6, L)
    L = floor + (1 - floor) * L ** 1.06
    return rgb(np.dstack([L, a, b]).astype(np.float32))


def read(name):
    return np.asarray(Image.open(os.path.join(SRC, name + '.png')).convert('RGB'))


def save(a, name, q=80, size=None, **kw):
    im = Image.fromarray(a)
    if size:
        im = im.resize(size, Image.LANCZOS)
    p = os.path.join(OUT, name)
    im.save(p, quality=q, method=6, **kw)
    print(name, im.size, os.path.getsize(p) // 1024, 'KB')


def crop(im, cx, cy, s):
    n = im.shape[0]
    w = int(s * n)
    x, y = int(np.clip(cx * n - w / 2, 0, n - w)), int(np.clip(cy * n - w / 2, 0, n - w))
    return im[y:y + w, x:x + w]


if 'circles' in JOBS:
    for name, cx, cy, s, kw in [
            ('teens', .55, .60, .64, dict()),
            ('women', .475, .50, .765, dict()),
            ('families', .525, .665, .62, dict(gain=1.12))]:
        save(crop(grade(read(name), **kw), cx, cy, s), f'view-{name}.webp', 78, (1200, 1200))


def light(im):
    return lab(im)[..., 0]


def edge(L, guide, reach, up=True):
    """Follow the soft top of a hill near a hand-placed line. Returns its height for every column."""
    h, w = L.shape
    xs = np.arange(w)
    mid = np.interp(xs, *zip(*guide))
    s = blur(L, 5)
    d = s[:-8] - s[8:]                                      # light above, dark below
    ys = np.arange(h - 8)[:, None] + 4
    d = np.where(np.abs(ys - mid[None]) < reach, d, -1) - ((ys - mid[None]) / reach) ** 2 * .02
    y = d.argmax(0).astype(np.float32) + 4
    y = cv2.medianBlur(y[None], 5)[0]
    k = np.ones(61, np.float32) / 61
    return np.convolve(np.pad(y, 30, 'edge'), k, 'valid')


if 'hero' in JOBS:
    im = read('open')
    H, W = im.shape[:2]
    k = W / 1472                                            # the guides below were read off a 1472 px wide copy
    L = light(im)
    yy = np.arange(H, dtype=np.float32)[:, None]
    P = lambda pts: [(x * k, y * k) for x, y in pts]
    sky_line = P([(0, 500), (60, 505), (120, 513), (145, 513), (200, 500), (260, 487), (330, 474), (400, 463), (450, 464), (500, 465), (560, 459), (600, 458), (640, 462),
                  (680, 468), (720, 452), (760, 437), (800, 434), (850, 438), (885, 442), (1472, 442)])
    meadow = P([(0, 500), (60, 505), (120, 512), (150, 518), (200, 528), (240, 536), (290, 545), (350, 557), (400, 566), (450, 575), (500, 583), (560, 592), (620, 606), (700, 625), (800, 650), (870, 663), (985, 660), (1472, 646)])
    soft = lambda y, s=2.2: np.clip((yy - y[None]) / s + .5, 0, 1)
    far = soft(edge(L, sky_line, 26))
    # trees: anything much darker than the sky or haze behind them
    top = np.interp(np.arange(W), *zip(*P([(0, 520), (470, 555), (485, 560), (540, 545), (600, 535), (680, 500), (760, 480), (800, 466), (832, 454), (862, 441), (884, 435), (892, 422), (930, 402), (1000, 405), (1100, 385), (1180, 375), (1300, 356), (1400, 355), (1460, 340), (1472, 340)])))
    behind = blur(np.where(yy < top[None], L, 0).astype(np.float32), 26) / np.maximum(blur((yy < top[None]).astype(np.float32), 26), 1e-3)
    behind = np.where(blur((yy < top[None]).astype(np.float32), 26) > .02, behind, .45)
    trees = ss(.80, .52, blur(L, 1.7) / np.maximum(behind, .3))
    x = np.arange(W, dtype=np.float32)[None] / k
    over_hill = ss(690, 710, x) * ss(899, 889, x)           # here the trees stand against the dark crest of a hill, so only real black counts
    trees = trees * (1 - over_hill) + ss(.29, .225, blur(L, 2.4)) * over_hill
    trees *= (yy > top[None] - 6) * ss(462 * k, 474 * k, np.arange(W, dtype=np.float32))[None]
    solid = cv2.morphologyEx((trees > .5).astype(np.uint8), cv2.MORPH_CLOSE, np.ones((25, 25), np.uint8))
    solid = cv2.morphologyEx(solid, cv2.MORPH_OPEN, np.ones((9, 9), np.uint8))
    under = np.maximum.accumulate(cv2.erode(solid, np.ones((31, 15), np.uint8)), axis=0).astype(np.float32)
    trees = np.maximum(trees, blur(under, 1.5))
    m = edge(L, meadow, 9)
    x = np.arange(W)
    guide = np.interp(x, *zip(*meadow))
    m = np.where(x < 560 * k, m, guide)                     # dark on dark from here on, so the drawn line is enough
    m = np.convolve(np.pad(m, 20, 'edge'), np.ones(41) / 41, 'valid').astype(np.float32)
    front = soft(m, 3)
    house = np.zeros((H, W), np.uint8)
    cv2.fillPoly(house, [(np.array([(978, 668), (978, 630), (1032, 612), (1068, 556), (1103, 556), (1103, 543), (1116, 543), (1116, 556), (1232, 556), (1246, 578), (1276, 577), (1316, 618), (1316, 668)]) * k).astype(np.int32)], 1)
    front = np.maximum(front, blur(house.astype(np.float32), 2.5))

    g = grade(im, .15, 1.04)
    # the sky on its own, very small: it is smooth, and the page adds the grain
    free = (yy < edge(L, sky_line, 26)[None] - 14) & (cv2.dilate((trees > .1).astype(np.uint8), np.ones((25, 25), np.uint8)) == 0)
    s = cv2.resize(grade(im, .035, 1.02), (W // 8, H // 8), interpolation=cv2.INTER_AREA).astype(np.float32)       # not lifted, so white words stay easy to read
    f = (cv2.resize(free.astype(np.float32), (W // 8, H // 8), interpolation=cv2.INTER_AREA) > .99).astype(np.float32)
    out, w = np.zeros_like(s), np.zeros_like(f)
    for r in (3, 6, 12, 24, 60, 150):                       # fill the part behind the land from the sky next to it
        b, n = blur(s * f[..., None], r), blur(f, r)
        a = np.clip(n * 4, 0, 1) * (1 - w)
        out += b / np.maximum(n, 1e-4)[..., None] * a[..., None]
        w += a
    out /= np.maximum(w, 1e-3)[..., None]
    save(blur(out, 3).clip(0, 255).astype(np.uint8)[:int(H / 8 * .72)], 'o_sky.webp', 92, (184, int(103 * .72)))
    y0 = {}
    for name, al in (('far', far), ('trees', trees), ('front', front)):
        a = np.where(al > .003, al, 0)
        rows = np.where(a.max(1) > 0)[0]
        cols = np.where(a.max(0) > 0)[0]
        y, x, y2 = rows[0] // 8 * 8, cols[0] // 8 * 8, H
        if name == 'far':
            y2, x2 = int(620 * k), int(1000 * k)
        elif name == 'trees':
            y2, x2 = int(700 * k), W
        else:
            x2 = W
        c = np.dstack([g, (a * 255).astype(np.uint8)])[y:y2, x:x2]
        y0[name] = (x, y, c.shape[1], c.shape[0])
        c = c.copy()
        c[c[..., 3] == 0, :3] = 34
        save(c, f'o_{name}.webp', 62, (int(c.shape[1] * .82), int(c.shape[0] * .82)), alpha_quality=80)
    print(W, H, y0)


def cut(im, holes=46):
    """Take the plain peach sky out of a street picture. Returns alpha, and the picture with the peach rim removed."""
    o = lab(im)
    h, w = o.shape[:2]
    # the sky is flat, so one color per picture (it gets a little lighter toward the horizon) is enough
    base = np.median(o[8:90].reshape(-1, 3), 0)
    s = blur(o, 3.2)
    near = (s[..., 0] > base[0] - .062) & (np.abs(s[..., 1] - base[1]) < .022)
    near[:4] = True
    n, lb = cv2.connectedComponents(near.astype(np.uint8), connectivity=4)
    out = lb == lb[1, w // 2]
    band = cv2.dilate(out.astype(np.uint8), cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * holes + 1,) * 2)) > 0
    f = blur(o, 1.5)
    away = np.maximum((base[0] - f[..., 0]) / .24, np.maximum(np.abs(f[..., 1] - base[1]) / .05, 0))
    al = ss(.34, .80, away)
    al = np.where(out, np.minimum(al, ss(.45, .9, away)), al)
    al = np.where(band, al, 1)
    al = np.where(cv2.erode(out.astype(np.uint8), np.ones((9, 9), np.uint8)) > 0, 0, al).astype(np.float32)
    n, lb, st, _ = cv2.connectedComponentsWithStats((al > .08).astype(np.uint8), connectivity=8)
    al[np.isin(lb, np.where(st[:, 4] < 1500)[0])] = 0        # loose specks of grain
    sky = rgb(base[None, None].astype(np.float32))[0, 0].astype(np.float32)
    a = np.maximum(al, .25)[..., None]
    c = np.where((al < .995)[..., None], (im - (1 - a) * sky) / a, im)
    # leaves at the very edge still carry some sky: give them the color of the leaves just inside
    k = al ** 4 + 1e-4
    inner = np.dstack([blur(c[..., i].astype(np.float32) * k, 5) / blur(k, 5) for i in range(3)])
    rim = ss(1, .62, blur(al, 2.2))[..., None]
    c = c * (1 - rim) + np.minimum(c, inner * 1.12) * rim
    al = np.where(al < 1, ss(.12, .95, al), al).astype(np.float32)
    return al, c.clip(0, 255).astype(np.uint8)


def lamps(im, panes, spill=1.0, seed=2):
    """Turn the light on in dark windows. panes: x, y, width, height in picture pixels."""
    h, w = im.shape[:2]
    m, g = np.zeros((h, w), np.float32), np.zeros((h, w), np.float32)
    for x, y, pw, ph in panes:
        cv2.rectangle(m, (x, y), (x + pw, y + ph), 1, -1)
        cv2.rectangle(g, (x - 6, y - 4), (x + pw + 6, y + ph + 10), 1, -1)
    m = blur(m, 1.6)
    halo = (blur(g, 14) * .5 + blur(g, 44) * .55) * spill
    n = blur(np.random.default_rng(seed).standard_normal((h, w)).astype(np.float32), .7)
    n = 1 + n / n.std() * .085
    f = im.astype(np.float32)
    yy = np.arange(h, dtype=np.float32)[:, None]
    lit = np.array([250, 176, 92], np.float32) * n[..., None]
    bars = ss(6, 30, blur(f.mean(2), 1.0))[..., None]                        # window bars and frames stay a little lighter or darker
    f = f + np.array([190, 92, 34], np.float32) * (halo * n * (1 - m))[..., None] * (.35 + f / 150)
    return (f * (1 - m[..., None]) + lit * (.92 + .08 * bars) * m[..., None]).clip(0, 255).astype(np.uint8)


def leafy(d, seed, size=9, amt=16):
    """Roughen a distance so a cut looks like the edge of a tree. d: how far inside (px)."""
    r = np.random.default_rng(seed)
    n = sum(blur(r.standard_normal(d.shape).astype(np.float32), s) * s for s in (size, size / 2.6))
    return np.clip((d + n / n.std() * amt) / 4 + .5, 0, 1)


def inside(shape, pts):
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 1)
    return cv2.distanceTransform(m, cv2.DIST_L2, 5) - cv2.distanceTransform(1 - m, cv2.DIST_L2, 5)


if 'street' in JOBS:
    # The four pictures share their light and their straight-on view, so they join into one road.
    # The seams hide behind trees. Numbers are picture pixels (4096 x 1184), measured by eye.
    up, down, q = 740, 96, 2.048
    total = 10011
    road = np.zeros((up + down, total, 4), np.float32)

    def part(i, x0, x1, ground, scale, mask=None, panes=(), spill=1.0):
        im = read(f'street{i}')
        if panes:
            im = lamps(im, panes, spill)
        al, c = cut(im)
        c = grade(c, .13, 1.06)
        col = np.arange(x0, x1) % 4096                       # each picture also joins to itself, so x may run past its edges
        c, al = c[:, col], al[:, col]
        if mask is not None:
            al = al * mask(al.shape, x0)
        out = np.dstack([c.astype(np.float32) * al[..., None], al * 255])
        w, h = int((x1 - x0) * scale), int(1184 * scale)
        out = cv2.resize(out, (w, h), interpolation=cv2.INTER_AREA)
        g = int(ground * scale)
        res = np.zeros((up + down, w, 4), np.float32)
        n = min(up, g)
        res[up - n:up] = out[g - n:g]
        n = min(down, h - g)
        res[up:up + n] = out[g:g + n]
        if n < down:
            res[up + n - 14:up + n] *= np.linspace(1, 0, 14, dtype=np.float32)[:, None, None]
        return res

    def lay(p, x, fade=70):
        """Put a part on the road. Below the curb it fades in and out sideways; above, its own outline is the edge."""
        w = p.shape[1]
        side = np.clip(np.minimum(np.arange(w), w - 1 - np.arange(w)) / fade, 0, 1).astype(np.float32)
        side = side * side * (3 - 2 * side)
        k = np.ones((up + down, w), np.float32)
        t = ss(up - 26, up + 4, np.arange(up + down, dtype=np.float32))[:, None]
        k = k * (1 - t) + side[None] * t
        p = p * k[..., None]
        idx = (np.arange(w) + x) % total
        road[:, idx] = p + road[:, idx] * (1 - p[..., 3:] / 255)

    def right_tree_1(shape, x0):          # start of picture 1: its trees, given a round left side
        h, w = shape
        X, Y = np.meshgrid(np.arange(w, dtype=np.float32) + x0, np.arange(h, dtype=np.float32))
        cx, cy, rx, ry = 1476 * q - 4096, 352 * q, 112 * q, 150 * q
        d = (1 - np.hypot((X - cx) / rx, (Y - cy) / ry)) * rx
        d = np.where(X > cx, 200, d)
        low = X - (1384 * q - 4096)
        d = np.where(Y > 432 * q, np.maximum(d, low), d)
        return leafy(d.astype(np.float32), 4, 9, 9)

    def left_tree_2(shape, x0):           # start of picture 2: the round tree with the street lamp, without the porch next to it
        h, w = shape
        X, Y = np.meshgrid(np.arange(w, dtype=np.float32) + x0, np.arange(h, dtype=np.float32))
        d = np.where(Y < 438 * q, X - 100 * q, X - 84 * q)
        return leafy(d.astype(np.float32), 5, 7, 7)

    def right_tree_2(shape, x0):          # end of picture 2: its big tree, without the house behind it
        m = inside((1184, 4096 + 200), [(0, 0), (3990, 0), (3990, 330), (3970, 420), (3935, 480), (3950, 560), (3985, 640), (4000, 760), (3990, 860), (4015, 950), (4015, 1184), (0, 1184)])
        return leafy(m[:, x0:x0 + shape[1]], 6, 9, 9)

    def right_tree_3(shape, x0):          # end of picture 3: the tall tree, rounded off on its right
        h, w = shape
        X, Y = np.meshgrid(np.arange(w, dtype=np.float32) + x0, np.arange(h, dtype=np.float32))
        X = np.where(X < 0, X + 4096, X)
        d = np.where(Y < 250, 300, 3985 - X - ((np.clip(Y, 250, 1100) - 760) / 340) ** 2 * 60)
        d = np.where(X < 3000, 300, d)
        return leafy(d.astype(np.float32), 7, 11, 14)

    house1 = [(3330, 682, 33, 60), (3080, 815, 30, 50), (3285, 815, 28, 50)]
    house3 = [(2838, 638, 50, 100), (2908, 640, 48, 102), (2976, 640, 46, 102), (2656, 856, 46, 120), (2880, 866, 120, 60)]
    # plain dark asphalt under everything, so there is never a gap at a seam
    a = grade(read('street0')[1040:1160], .13, 1.06).astype(np.float32)
    a = cv2.resize(np.hstack([a, a[:, ::-1]] * 2), (total, down + 3), interpolation=cv2.INTER_AREA)
    road[up - 3:, :, :3], road[up - 3:, :, 3] = a, 255
    lay(part(0, -277, 2235, 1012, .65), -62)
    lay(part(3, -170, 4000, 1100, .59, lambda sh, x0: right_tree_3(sh, x0) * leafy(np.broadcast_to(np.arange(sh[1], dtype=np.float32) - 34, sh).copy(), 8, 9, 9), house3, .8), 7618)
    lay(part(1, 2750 - 4096, 3095, 1024, .78, right_tree_1, house1, .5), 1480)
    lay(part(2, 172, 4010, 1001, .78, lambda sh, x0: left_tree_2(sh, x0) * right_tree_2(sh, x0)), 4781)
    al = road[..., 3:]
    road = np.dstack([np.where(al > 1, road[..., :3] * 255 / np.maximum(al, 1), 30), al]).clip(0, 255).astype(np.uint8)
    third = total // 3
    for i in range(3):
        save(road[:, i * third:(i + 1) * third], f'd_street{i + 1}.webp', 62, alpha_quality=80)


if 'room' in JOBS:
    im = read('chairs')
    o = lab(im)
    sa, sb, sl = (blur(o[..., 1], 5), blur(o[..., 2], 5), blur(o[..., 0], 5))
    wall = ss(.014, -.006, sa) * ss(.62, .5, sl)              # the olive wall moves toward the pine of the other pictures; lamplight stays
    o[..., 1] += (-.026 - sa) * wall * .5
    o[..., 2] += (.031 - sb) * wall * .5
    g = grade(rgb(o.astype(np.float32)), .10, 1.03)
    H = W = 2048
    left, above = 2250, 400
    big = np.zeros((H + above, W + left, 3), np.float32)
    f = g.astype(np.float32)
    big[above:, left:] = f
    # carry the wall and the floor on to the left: the color of each row, with grain borrowed from the wall
    n = 150
    strip = f[:, :n]
    row = np.zeros((H, 1, 3), np.float32)
    floor = int(np.argmax(np.abs(np.diff(blur(strip.mean((1, 2))[:, None], 2)[:, 0]))[1500:1800]) + 1500)
    for a, b in ((0, floor), (floor, H)):
        row[a:b] = cv2.GaussianBlur(strip[a:b].mean(1, keepdims=True), (1, 61), sigmaX=.1, sigmaY=9).reshape(-1, 1, 3)
    grain = f[:420] - blur(f[:420], 9)
    tile = np.vstack([grain, grain[::-1]])
    tile = np.hstack([tile, tile[:, ::-1]])
    ys, xs = np.arange(H + above) % tile.shape[0], np.arange(left + 200) % tile.shape[1]
    noise = tile[np.ix_(ys, xs)]
    amp = np.clip(row.mean(2, keepdims=True) / f[:420].mean(), .4, 1.7)
    ext = row + noise[above:] * amp
    k = ss(0, 200, np.arange(200, dtype=np.float32))[None, :, None]
    big[above:, :left] = ext[:, :left]
    big[above:, left:left + 200] = ext[:, left:] * (1 - k) + f[:, :200] * k
    top = blur(big[above:above + 40].mean(0, keepdims=True), 60)
    big[:above] = top + np.tile(tile, (1, 2, 1))[:above, :W + left] * 1.0
    k = ss(0, 60, np.arange(60, dtype=np.float32))[:, None, None]
    big[above:above + 60] = (top + np.tile(tile, (1, 2, 1))[above - 60:above, :W + left]) * (1 - k) + big[above:above + 60] * k
    big = big.clip(0, 255).astype(np.uint8)
    print('floor', floor, 'wall color', big[:40].mean((0, 1)).round(), big[:60, :].mean((0, 1)).round())
    save(big, 'room.webp', 58, (2800, round(2800 * big.shape[0] / big.shape[1])))
    save(g[210:], 'room-s.webp', 66, (1200, round(1200 * (2048 - 210) / 2048)))


if 'verge' in JOBS:
    a = np.asarray(Image.open(os.path.join(OUT, 'd_road.webp')).convert('RGBA')).copy()
    h, w = a.shape[:2]
    clear = a[..., 3] < 200
    top = h - np.argmax(clear[::-1], axis=0)                       # below this row every pixel is ground
    top = np.median(np.stack([np.roll(top, i) for i in range(-60, 61, 6)]), 0)      # steps over the poles and posts
    k = np.ones(41, np.float32) / 41
    top = np.convolve(np.pad(top, 20, 'wrap'), k, 'valid')
    r = np.random.default_rng(12)
    wrap = lambda n, sx, sy: cv2.GaussianBlur(np.tile(n, (1, 3)), (0, 0), sigmaX=sx, sigmaY=sy)[:, w:2 * w]
    n = [r.standard_normal((h, w)).astype(np.float32) for _ in range(3)]
    blades = wrap(n[0], .8, 5.5)
    tufts = wrap(n[1], 16, 9)
    blades, tufts = blades / blades.std(), tufts / tufts.std()
    deep = np.arange(h, dtype=np.float32)[:, None] - top[None]
    tips = wrap(n[2], .9, .1)[:1] * 9 + wrap(n[1], 3, .1)[:1] * 9          # the grass is uneven along its top
    deep = deep + tips
    v = (.50 * np.exp(-np.clip(deep, 0, None) / 26) + .11) * (1 + blades * .34 + tufts * .22)
    g = (np.clip(v, 0, 1) * 255)[..., None]
    m = np.clip(deep + .5, 0, 1)[..., None]
    a[..., :3] = (a[..., :3] * (1 - m) + g * m).astype(np.uint8)
    a[..., 3] = np.maximum(a[..., 3], m[..., 0] * 255).astype(np.uint8)
    save(a, 'd_road.webp', 74, alpha_quality=90)
