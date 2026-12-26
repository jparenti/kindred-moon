"""Backgrounds for the nine small scenes in "What you might be carrying", in the Deep rose dusk theme.
The same drawings as round-3/golden-dot/source/plates.py, with new skies and forest green land.
python plates.py [img folder]        writes dusk/small/bg-*.webp, 960 x 660 (3 px per scene unit)"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

IMG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'img')
W, H, U = 960, 660, 3
rng = np.random.default_rng(3)
GRAIN = cv2.GaussianBlur(rng.standard_normal((H, W)).astype(np.float32), (0, 0), .8)
GRAIN = GRAIN / GRAIN.std() * .16
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)


def col(h):
    return np.array([int(h[i:i + 2], 16) for i in (5, 3, 1)], np.float32)     # BGR


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def ramp(v, stops):
    """stops: [(position, hex), ...]"""
    out = np.broadcast_to(col(stops[0][1]), v.shape + (3,)).copy()
    for (a, _), (b, h) in zip(stops, stops[1:]):
        t = ss(a, b, v)[..., None]
        out = out * (1 - t) + col(h) * t
    return out


SKIES = {      # dusky blue above, rose near the horizon, and a gray between them so they never meet in purple
    'gold': [(0, '#46647e'), (.18, '#66808f'), (.34, '#95908b'), (.45, '#bb8c7c'), (.54, '#b27a70'), (.66, '#77756f')],
    'moss': [(0, '#3d5a73'), (.2, '#5b7687'), (.36, '#8b8a88'), (.48, '#b28577'), (.58, '#a66f68'), (.7, '#66696a')],
    'sage': [(0, '#4d6779'), (.25, '#6a7f8b'), (.5, '#8e9797'), (.75, '#b09f97')],
    'clay': [(0, '#54718a'), (.16, '#7b8f99'), (.3, '#aa9b92'), (.44, '#c49684'), (.58, '#bd8277'), (.74, '#8c8078')],
}
P = {
    'far': ['#35545a', '#506d6d', '#77837c', '#a99180'], 'mid': ['#1f3a31', '#345443', '#5d7460', '#a99078'],
    'near': ['#14251c', '#264534', '#55735a', '#c79a78'], 'front': ['#101f17', '#20402e', '#4b6c50', '#c8977a'],
    'dullfar': ['#5a727d', '#6f858b', '#8d9a98', '#b0a79f'], 'dullmid': ['#2f4a42', '#446154', '#6b8371', '#a3a08d'],
    'dullnear': ['#182b21', '#2b4a39', '#567258', '#97a083'],
}


def sky(kind):
    im = ramp(yy / H, SKIES[kind])
    return im * (1 + GRAIN[..., None] * .42)


def hill(im, name, x, top, scale, pal, gain=1.0, flip=False, amp=.35, lift=0.0):
    """Lay one of the hills over the picture. `x` is where it starts in the art, `top` where its crest sits (scene px)."""
    a = cv2.imread(os.path.join(IMG, f'h_{name}.webp'), cv2.IMREAD_UNCHANGED).astype(np.float32) / 255
    if name == 'front':     # take the two people by the fire out of the hillside
        x0, x1, y0, y1 = 1690, 2215, 120, 420
        l, r = a[y0:y1, x0 - 60:x0].mean(1, keepdims=True), a[y0:y1, x1:x1 + 60].mean(1, keepdims=True)
        t = np.linspace(0, 1, x1 - x0)[None, :, None]
        g = a[y0:y1, x0 - (x1 - x0):x0]
        fill = np.clip(l * (1 - t) + r * t + (g - cv2.GaussianBlur(g, (0, 0), 6)) * .8, 0, 1)
        edge = np.clip(np.arange(y1 - y0) / 50, 0, 1)[:, None, None] * np.clip(np.minimum(t, 1 - t) * 8, 0, 1)
        a[y0:y1, x0:x1, :3] = (a[y0:y1, x0:x1] * (1 - edge) + fill * edge)[..., :3]
    if flip:
        a = a[:, ::-1]
    w = int(W / scale)
    x = int(np.clip(x, 0, a.shape[1] - w))
    a = a[:, x:x + w]
    a = cv2.resize(a, (W, int(a.shape[0] * scale)), interpolation=cv2.INTER_CUBIC)
    crest = np.argmax(a[..., 3] > .5, axis=0).min()
    layer = np.zeros((H, W, 2), np.float32)
    y0 = int(top - crest)
    s0, d0 = max(0, -y0), max(0, y0)
    n = min(a.shape[0] - s0, H - d0)
    layer[d0:d0 + n] = a[s0:s0 + n][..., [2, 3]]
    if d0 + n < H:
        layer[d0 + n:] = layer[d0 + n - 6:d0 + n].mean(0)
        layer[d0 + n:, :, 1] = 1
    v = layer[..., 0] * gain + lift * np.clip(1 - (yy - top) / 340, 0, 1)
    v = v + GRAIN * amp * (.22 + v)
    c = ramp(v, [(0, P[pal][0]), (.27, P[pal][1]), (.54, P[pal][2]), (.96, P[pal][3])])
    al = np.clip(layer[..., 1:2], 0, 1)
    return im * (1 - al) + c * al


def strokes(seed, sx=26, sy=1.3):
    n = np.random.default_rng(seed).standard_normal((H, W)).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), sigmaX=sx, sigmaY=sy)
    return n / n.std()


def water(im, mask, deep=('#7f8786', '#4a6672', '#2b464f'), top=0.0):
    """Still water: the sky upside down, broken by long flat strokes."""
    ys = np.where(mask.max(1) > 0)[0]
    t = np.clip((yy - ys[0]) / max(1, ys[-1] - ys[0]), 0, 1)
    n = strokes(5, 30, 1.6) * .06 + strokes(6, 60, 3) * .05
    c = ramp(t + n, [(0, '#c98f80'), (.16, '#a98c85'), (.42, deep[0]), (.72, deep[1]), (1, deep[2])])
    c = c * (1 + GRAIN[..., None] * .38)
    return im * (1 - mask[..., None]) + c * mask[..., None]


def poly(points, blur=.8):
    m = np.zeros((H, W), np.uint8)
    cv2.fillPoly(m, [np.round(np.array(points) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)
    m = m.astype(np.float32) / 255
    return cv2.GaussianBlur(m, (0, 0), blur) if blur else m


def px(x, y):
    return ((x + 160) * U, (y + 110) * U)


def spline(pts, n=40):
    out = []
    p = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(p) - 2):
        for k in range(n):
            t = k / n
            out.append([.5 * (2 * p[i][a] + (p[i + 1][a] - p[i - 1][a]) * t + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * t * t
                              + (3 * p[i][a] - p[i - 1][a] - 3 * p[i + 1][a] + p[i + 2][a]) * t ** 3) for a in range(len(p[0]))])
    return np.array(out + [list(pts[-1])])


# the same bends are in js/scenes.js, where the car drives them
ROAD = [(-60, 6, .30), (18, 10, .34), (84, 17, .40), (70, 27, .46), (-20, 32, .52), (-104, 40, .60), (-92, 54, .70), (10, 61, .80), (118, 74, .92), (104, 92, 1.05), (-20, 100, 1.2), (-176, 118, 1.4)]

out = {}

im = sky('gold')
im = hill(im, 'far', 240, 330, 1.05, 'far', 1.1)
im = hill(im, 'front', 1330, 430, .82, 'front', 1.15, lift=.06)
out['anxiety'] = im

im = sky('sage')
im = hill(im, 'far', 60, 366, 1.0, 'dullfar')
im = hill(im, 'mid', 60, 410, 1.0, 'dullmid')
im = hill(im, 'front', 60, 486, .9, 'dullnear', 1.1, True, lift=.05)
out['depression'] = im

im = sky('clay')
im = hill(im, 'far', 330, 300, 1.05, 'far', 1.1)
im = hill(im, 'mid', 20, 336, 1.05, 'mid', 1.1)
im = hill(im, 'front', 1060, 322, .66, 'near', 1.2, amp=.25, lift=.12)
s = spline(ROAD)
c = np.array([px(a, b) for a, b in s[:, :2]])
w = s[:, 2] * 5.2 * U
edge = strokes(8, 5, 2) * .0
for grow, color, soft in ((1.35, '#1c3427', 2.5), (1.0, '#d5a58c', .7)):
    m = np.zeros((H, W), np.uint8)
    for (x, y), r in zip(np.repeat(c, 1, 0), w * grow):
        cv2.ellipse(m, (int(x * 8), int(y * 8)), (int(r * 1.5 * 8), int(r * .5 * 8)), 0, 0, 360, 255, -1, cv2.LINE_AA, 3)
    m = cv2.GaussianBlur(m.astype(np.float32) / 255, (0, 0), soft)[..., None] * (.55 if grow > 1 else 1)
    im = im * (1 - m) + col(color) * m * (1 + GRAIN[..., None] * .4) if grow == 1 else im * (1 - m) + col(color) * m
out['adhd'] = im

im = sky('gold')
im = hill(im, 'far', 160, 318, 1.0, 'far', 1.1)
lake = np.clip((yy - 372) / 2, 0, 1)
im = water(im, lake)
smooth = lambda p: poly([px(*q) for q in spline(p, 16)], 1.0)
L = smooth([(-190, 2), (-150, 3), (-124, 9), (-106, 19), (-99, 30), (-104, 42), (-122, 54), (-150, 63), (-190, 68)])
R = smooth([(190, -2), (152, 1), (126, 8), (107, 18), (98, 30), (104, 44), (124, 57), (152, 67), (190, 72)])
right = hill(im.copy(), 'front', 1240, 262, .74, 'near', 1.2, lift=.12)
left = hill(im.copy(), 'front', 1240, 262, .74, 'near', 1.2, True, lift=.12)
for m, bank in ((L, left), (R, right)):
    sh = cv2.GaussianBlur(np.roll(m, 14, 0), (0, 0), 7)[..., None] * .4
    im = im * (1 - sh) + col('#1d3329') * sh
    im = im * (1 - m[..., None]) + bank * m[..., None]
out['transition'] = im

im = sky('clay')
im = hill(im, 'far', 90, 470, 1.0, 'far', 1.1)
im = hill(im, 'mid', 30, 520, 1.0, 'mid', 1.1)
im = hill(im, 'front', 1100, 566, .8, 'front', 1.2, lift=.06)
out['relationships'] = im

im = sky('moss')
im = hill(im, 'far', 300, 292, 1.0, 'far', 1.05)
im = hill(im, 'front', 980, 326, .74, 'near', 1.15, True, amp=.25, lift=.12)
ang = np.arctan2((yy - 494) / 118, (xx - 470) / 400)
lobes = 1 + .045 * np.sin(3 * ang + .6) + .035 * np.sin(5 * ang + 2.1) + .018 * np.sin(9 * ang)
e = np.hypot((xx - 470) / 400, (yy - 494) / 118) / lobes + strokes(12, 9, 5) * .008
wet = np.clip((1.10 - e) * 9, 0, 1)
im = im * (1 - .45 * wet[..., None]) + col('#182a20') * .45 * wet[..., None]
pond = np.clip((1.0 - e) * 60, 0, 1)
im = water(im, pond, ('#928c88', '#58717d', '#36525c'))
rim = np.clip((e - .90) * 9, 0, 1) * pond * np.clip((520 - yy) / 90, 0, 1)
im = im * (1 - .42 * rim[..., None]) + col('#182a20') * .42 * rim[..., None]
out['trauma'] = im

im = sky('gold')
im = hill(im, 'far', 330, 430, 1.0, 'far', 1.1)
im = hill(im, 'mid', 60, 470, 1.0, 'mid', 1.15)
im = hill(im, 'front', 100, 524, .85, 'front', 1.2, True, lift=.06)
out['bipolar'] = im

im = sky('moss')
im = hill(im, 'far', 130, 392, 1.0, 'far', 1.05)
im = hill(im, 'front', 1150, 444, .8, 'near', 1.15, amp=.25, lift=.1)
out['hormones'] = im

im = sky('clay')
im = hill(im, 'far', 200, 330, 1.05, 'far', 1.1)
im = hill(im, 'mid', 40, 380, 1.0, 'mid', 1.15)
im = hill(im, 'front', 260, 440, .8, 'near', 1.15, True, amp=.25, lift=.1)
out['lgbtq'] = im

if __name__ == '__main__':
    d = os.path.join(sys.argv[1] if len(sys.argv) > 1 else IMG, 'dusk', 'small')
    os.makedirs(d, exist_ok=True)
    for k, v in out.items():
        Image.fromarray(np.clip(v[..., ::-1], 0, 255).astype(np.uint8)).save(os.path.join(d, f'bg-{k}.webp'), quality=74, method=6)
