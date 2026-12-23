"""Recolor the site's pictures for the Deep rose dusk theme: forest green land and houses, amber light, and skies left open.
python site_pictures.py <folder of originals> <img folder> [hero street circles room moon]

The muted pine pictures stay in <img folder>; this writes a second set under the same names in <img folder>/dusk.
The folder of originals holds teens.png and families.png. The skies themselves are gradients in css/site.css, except
in the round pictures, where they are painted here. The small scenes come from plates.py."""
import os
import sys

os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2
import numpy as np
from PIL import Image

import dusk
from relight import hexrgb, lab, ramp, rgb, ss

FAR = ['#33525b', '#587578', '#9d9a8e']
TREES = ['#13231b', '#1f392c', '#426250']
FIELD = ['#16291f', '#284635', '#71855f']
WALL = ['#12241b', '#23402f', '#527459']
SKY = [(0, '#4f6d88'), (.22, '#728490'), (.42, '#9a8f88'), (.60, '#bd8a78'), (.76, '#b5736a'), (.87, '#897f70'), (1, '#4e6a6c')]
one = lambda h: lab(hexrgb(h)[None])[0]
cv2.setNumThreads(1)      # one picture for each process
AMBER, FLAME, CORE = one('#f2a24c'), one('#ee7436'), one('#ffe3a4')


def blur(a, s):
    """A wide blur is done on a smaller copy, which looks the same."""
    a = a.astype(np.float32)
    if s > 8:
        h, w = a.shape[:2]
        k = int(s // 4)
        b = cv2.resize(a, (max(1, w // k), max(1, h // k)), interpolation=cv2.INTER_AREA)
        return cv2.resize(cv2.GaussianBlur(b, (0, 0), s / k), (w, h), interpolation=cv2.INTER_LINEAR)
    return cv2.GaussianBlur(a, (0, 0), s)


def norm(L, solid):
    lo, hi = np.percentile(L[solid], [2, 99.3])
    return np.clip((L - lo) / (hi - lo), 0, 1)


def mix(q, to, k):
    return q + (to - q) * k[..., None]


def load(name):
    a = np.asarray(Image.open(os.path.join(IMG, name + '.webp')).convert('RGBA')).astype(np.float32) / 255
    return lab(a[..., :3]), a[..., 3]


def save(o, name, q, alpha=None, size=None):
    a = (np.clip(o if o.dtype == np.float32 and alpha is None and o.max() <= 1.001 and o.min() >= 0 else rgb(o), 0, 1) * 255 + .5).astype(np.uint8)
    if alpha is not None:
        a = np.dstack([a, (alpha * 255 + .5).astype(np.uint8)])
        a[a[..., 3] == 0, :3] = 34
    im = Image.fromarray(a)
    if size:
        im = im.resize(size, Image.LANCZOS)
    p = os.path.join(IMG, 'dusk', name + '.webp')
    im.save(p, quality=q, method=6, **({'alpha_quality': 80} if alpha is not None else {}))
    print(name, im.size, os.path.getsize(p) // 1024, 'KB', flush=True)


# where the pieces of the opening picture (2944 x 1648, saved at .82) sit, as in js/scene.js
HERO = {'o_far': (0, 856), 'o_trees': (920, 696), 'o_front': (0, 1000)}
HOUSE = [(597, 387), (636, 371), (655, 342), (674, 341), (676, 332), (682, 332), (683, 341), (752, 341), (766, 352), (779, 353), (805, 378), (805, 407), (597, 407)]


def hero(name):
    c, al = load(name)
    h, w = al.shape
    x0, y0 = HERO[name]
    L, A = c[..., 0], c[..., 1]
    v = ((np.arange(h, dtype=np.float32) / .82 + y0) / 1648)[:, None] * np.ones((1, w), np.float32)
    solid = al > .9
    t = norm(L, solid) ** {'o_far': .9, 'o_trees': .82, 'o_front': .72}[name]
    if name != 'o_front':
        q = ramp(t, FAR if name == 'o_far' else TREES)
        return save(mix(q, one('#7f9396' if name == 'o_far' else '#6c8285'), (.45 if name == 'o_far' else .20) * ss(.50, .66, v)), name, 66, al)
    house = np.zeros((h, w), np.uint8)
    pts = [((x / 900 * 2944 - x0) * .82, (y / 900 * 2944 - y0) * .82) for x, y in HOUSE]
    cv2.fillPoly(house, [np.round(np.array(pts) * 8).astype(np.int32)], 255, cv2.LINE_AA, 3)
    house = blur(house / 255., 1.2)
    warm = ss(.045, .11, A) * al
    t = t * (1 - .5 * np.clip(blur(warm, 3), 0, 1))
    q = ramp(t, FIELD)
    wood = ramp(np.clip(norm(L, solid & (house > .9)) ** .62, 0, 1), WALL)
    q = mix(q, wood, house)
    # what the light falls on keeps its own boards and blades of grass, and turns from red to amber
    lit = np.clip(ss(.022, .075, A) * al, 0, 1)
    amber = c.copy()
    amber[..., 0] = np.clip(L * 1.2 + .02, 0, .97)
    amber[..., 1] = A * .84
    amber[..., 2] = np.maximum(c[..., 2], A * .7) * 1.3
    pane = house * ss(.60, .72, L) * ss(.03, .07, A)
    q = mix(mix(q, amber, lit), CORE, pane * .85)
    # and a little of it reaches further out, through the grain of the picture
    spill = np.clip(blur(lit, 26) * .7 + blur(lit, 70) * 1.1, 0, 1) * (1 - lit)
    q = mix(q, AMBER * .55 + FLAME * .45, np.clip(spill * (.18 + .9 * t), 0, .6))
    save(q, name, 66, al)


def street(name):
    """The road is one long strip in three files, so every file gets exactly the same treatment."""
    c, al = load(name)
    L, A, B = c[..., 0], c[..., 1], c[..., 2]
    warm = np.clip(ss(.045, .085, A) + ss(.075, .11, B) * ss(.5, .7, L), 0, 1) * al
    warm = np.maximum(warm, ss(.70, .80, blur(L, 2)) * ss(0, .02, blur(A, 2)))      # low light between the trees
    wide = np.clip(warm + .35 * blur(warm, 12), 0, 1)
    q = ramp(np.clip((L - .13) / .68, 0, 1), ['#11211a', '#23402f', '#587a5f', '#aab597'])
    keep = c.copy()
    keep[..., 0] = np.clip(L * 1.06, 0, .96)
    keep[..., 1:] *= 1.12
    save(mix(q, keep, wide), name, 62, al)


def circle(name):
    if name == 'women':      # a porch: the boards turn forest green, the window and everything it lights stay
        c, _ = load('view-women')
        L, A, B = c[..., 0], c[..., 1], c[..., 2]
        warm = np.clip(ss(.012, .05, blur(A, 1.6)) + ss(.05, .085, blur(B, 1.6)) * ss(.35, .55, blur(L, 1.6)), 0, 1)
        keep = c.copy()
        keep[..., 0] = np.clip(L * 1.04, 0, .97)
        keep[..., 1:] *= 1.08
        return save(mix(ramp(np.clip((L - .14) / .50, 0, 1) ** .72, ['#13241b', '#2c4d3a', '#6c8c6e']), keep, warm), 'view-women', 78)
    dusk.TREES, dusk.FIELD = ['#13241b', '#2a4937', '#688568'], ['#13241b', '#284635', '#73875f']
    n = 2048
    dusk.masks(SRC)
    dusk.MASK[name] = cv2.resize(dusk.MASK[name], (n, n), interpolation=cv2.INTER_CUBIC).clip(0, 1)
    dusk.S['deep'] = dict(dusk.S['deep'], sky=SKY)
    if name == 'families':      # a last bit of the old sunset, between the hill and the house
        o = lab(cv2.resize(cv2.cvtColor(cv2.imread(f'{SRC}/families.png'), cv2.COLOR_BGR2RGB), (n, n), interpolation=cv2.INTER_AREA).astype(np.float32) / 255)
        box = np.zeros((n, n), np.float32)
        box[int(.595 * n):int(.645 * n), int(.60 * n):int(.7135 * n)] = 1
        dusk.MASK[name] = dusk.MASK[name] * (1 - box * blur(((blur(o[..., 1], 2) > .028) & (blur(o[..., 0], 2) > .3)).astype(np.float32), 1.5))
    im = np.clip(dusk.square('deep', name, SRC, False, n), 0, 1).astype(np.float32)
    cx, cy, s = dict(teens=(.55, .60, .64), families=(.525, .665, .62))[name]
    w = int(s * n)
    x, y = int(np.clip(cx * n - w / 2, 0, n - w)), int(np.clip(cy * n - w / 2, 0, n - w))
    save(im[y:y + w, x:x + w].copy(), f'view-{name}', 78, size=(1200, 1200))


def room(name):
    c, _ = load(name)
    L, A, B = c[..., 0], c[..., 1], c[..., 2]
    a, b = blur(A, 4), blur(B, 4)
    wall = ss(.022, -.012, a)      # the olive of the wall and the chair turns to forest green, lamplight stays
    c[..., 1] += -.021 * wall
    c[..., 2] += (.025 - b) * .72 * wall
    save(c, name, 60 if name == 'room' else 66)


def moon(name):
    """The same painted moon in cream and gold. The first one leans green, which shows against a blue sky."""
    c, al = load(name)
    t = norm(c[..., 0], al > .9)
    save(ramp(t, ['#cfae78', '#efd6a0', '#fdf0cd']), name, 88, al)


def job(a):
    globals()[a[0]](a[1])


if __name__ == '__main__':
    from multiprocessing import Pool
    SRC, IMG = sys.argv[1], sys.argv[2]
    todo = sys.argv[3:] or ['hero', 'street', 'circles', 'room', 'moon']
    os.makedirs(os.path.join(IMG, 'dusk'), exist_ok=True)
    J = [('hero', n) for n in HERO] * ('hero' in todo) + [('street', f'd_street{i}') for i in (1, 2, 3)] * ('street' in todo)
    J += [('circle', n) for n in ('teens', 'families', 'women')] * ('circles' in todo) + [('room', n) for n in ('room', 'room-s')] * ('room' in todo) + [('moon', 'moon')] * ('moon' in todo)
    with Pool(3) as p:
        p.map(job, J, chunksize=1)
