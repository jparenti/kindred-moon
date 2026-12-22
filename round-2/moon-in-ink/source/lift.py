"""Lifts the line work out of Josh's Figma prints without redrawing it.

For each print: line matte -> crisp outline (SVG path), the ink shape behind the line (so a hand can pass in front of
the moon), and the centre of every stroke (so the line can be bent in space and come back to the same drawing).
python lift.py  ->  ../js/art.js
Needs numpy, pillow, scikit-image and potracer.
"""
import json
import pathlib

import numpy as np
import potrace
from PIL import Image
from scipy import ndimage as ndi
from skimage.morphology import skeletonize, remove_small_objects

HERE = pathlib.Path(__file__).parent
UP = 3
MOON = dict(reaching=(509.5, 435, 237), flight=(508.5, 536.5, 191), growing=(507, 397, 190.5))


def matte(name):
    im = np.asarray(Image.open(HERE / f'figma/{name}.png').convert('RGB')).astype(float)
    # round corners of the Figma frame
    r, b = im[..., 0], im[..., 2]
    m = np.clip((r - b * .5 - 14) / 120, 0, 1)
    c = 16
    m[:, -3:] = m[:, -4:-3]
    for sy, sx in ((slice(0, c), slice(0, c)), (slice(0, c), slice(-c, None)), (slice(-c, None), slice(0, c)), (slice(-c, None), slice(-c, None))):
        m[sy, sx] = 0
    return m


def big(a):
    im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return np.asarray(im.resize((im.width * UP, im.height * UP), Image.LANCZOS)).astype(float) / 255


def svg(mask, turd=20, tol=.35):
    out = []
    for c in potrace.Bitmap(~mask).trace(turdsize=turd, opttolerance=tol, alphamax=1.15):
        p = lambda q: f'{q.x / UP:.1f} {q.y / UP:.1f}'
        out.append('M' + p(c.start_point))
        for s in c.segments:
            out.append(f'L{p(s.c)}L{p(s.end_point)}' if s.is_corner else f'C{p(s.c1)} {p(s.c2)} {p(s.end_point)}')
        out.append('Z')
    return ''.join(out)


def strokes(mask, width):
    """Walk the skeleton: runs between junctions, joined through a junction where they carry straight on."""
    sk = skeletonize(mask)
    pts = {(int(y), int(x)) for y, x in zip(*np.nonzero(sk))}
    N = [(-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (-1, 1), (1, -1), (1, 1)]
    near = lambda p: [(p[0] + a, p[1] + b) for a, b in N if (p[0] + a, p[1] + b) in pts]
    deg = {p: len(near(p)) for p in pts}
    nodes = {p for p in pts if deg[p] != 2}
    seen, runs = set(), []

    def walk(a, b):
        run = [a, b]
        seen.add((a, b))
        while run[-1] not in nodes:
            nxt = [q for q in near(run[-1]) if q != run[-2]]
            if not nxt:
                break
            q = next((q for q in nxt if q in nodes), nxt[0])
            run.append(q)
            if len(run) > 60000 or q == a:
                break
        seen.add((run[-1], run[-2]))
        return run

    for a in nodes:
        for b in near(a):
            if (a, b) not in seen:
                runs.append(walk(a, b))
    left = pts - {p for r in runs for p in r}
    while left:
        a = next(iter(left))
        n = [q for q in near(a) if q in left]
        if not n:
            left.discard(a)
            continue
        nodes.add(a)
        r = walk(a, n[0])
        runs.append(r)
        left -= set(r)
    runs = [r for r in runs if len(r) > 3 * UP]
    # join
    def direction(r, end):
        s = r[-1:-16 * UP // 2:-1] if end else r[:16 * UP // 2]
        a, b = np.array(s[0], float), np.array(s[-1], float)
        v = a - b
        return v / (np.linalg.norm(v) + 1e-9)
    changed = True
    while changed:
        changed = False
        best = None
        for i in range(len(runs)):
            for j in range(i + 1, len(runs)):
                for ei in (0, 1):
                    for ej in (0, 1):
                        a, b = runs[i][-1 if ei else 0], runs[j][-1 if ej else 0]
                        d = np.hypot(a[0] - b[0], a[1] - b[1])
                        if d > 5 * UP:
                            continue
                        dot = float(direction(runs[i], ei) @ direction(runs[j], ej))
                        if dot < -.72 and (best is None or dot < best[0]):
                            best = (dot, i, j, ei, ej)
        if best:
            _, i, j, ei, ej = best
            A = runs[i] if ei else runs[i][::-1]
            B = runs[j][::-1] if ej else runs[j]
            runs = [r for k, r in enumerate(runs) if k not in (i, j)] + [A + B]
            changed = True
    out = []
    for r in runs:
        a = np.array(r, float)
        if len(a) < 7 * UP:
            continue
        closed = np.hypot(*(a[0] - a[-1])) < 3 * UP
        w = np.array([width[int(y), int(x)] for y, x in r])
        mode = 'nearest'
        a = np.stack([ndi.gaussian_filter1d(a[:, k], 2.2 * UP, mode=mode) for k in (0, 1)], 1)
        w = ndi.gaussian_filter1d(w, 4 * UP, mode=mode)
        step = max(1, int(3.4 * UP))
        idx = list(range(0, len(a), step)) + ([len(a) - 1] if (len(a) - 1) % step else [])
        out.append([[round(a[k, 1] / UP, 1), round(a[k, 0] / UP, 1), round(w[k] * 2 / UP, 2)] for k in idx])
    return sorted(out, key=len, reverse=True)


art = {}
for name, (cx, cy, r) in MOON.items():
    m = matte(name)
    H, W = m.shape
    yy, xx = np.mgrid[:H, :W]
    disc = (xx - cx) ** 2 + (yy - cy) ** 2 < (r + 4) ** 2
    lines = m.copy()
    lines[disc] = 0
    if name == 'reaching':
        # inside the moon only the hand is dark; its inner lines are bright on dark
        dark = ndi.binary_opening((m < .45) & disc, iterations=2)
        lab, n = ndi.label(ndi.binary_dilation(dark, iterations=3))
        sizes = ndi.sum(dark, lab, range(1, n + 1))
        hand_in_moon = np.isin(lab, [i + 1 for i, s in enumerate(sizes) if s > 900])
        hand_in_moon = ndi.binary_fill_holes(ndi.binary_closing(hand_in_moon, iterations=6)) & disc
        inner = ndi.binary_erosion(hand_in_moon, iterations=5)
        lines[inner] = m[inner]
    L = big(lines)
    mask = remove_small_objects(L > .36, max_size=26 * UP * UP)
    item = dict(size=[W, H], moon=[cx, cy, r], line=svg(mask))
    # ink shape: everything the outside cannot reach
    if name != 'growing':
        wall = ndi.binary_dilation(mask, iterations=UP)
        solid = wall.copy()
        if name == 'reaching':
            hm = np.asarray(Image.fromarray(hand_in_moon).resize((W * UP, H * UP)))
            solid |= hm
        solid = ndi.binary_closing(solid, iterations=5 * UP)
        # arms leave through the sides: close them there
        pad = np.zeros_like(solid)
        for col in (slice(0, 2), slice(-2, None)):
            rows = np.nonzero(solid[:, col].any(1))[0]
            if len(rows):
                pad[rows.min():rows.max() + 1, col] = True
        shape = ndi.binary_fill_holes(solid | pad)
        shape = ndi.binary_erosion(shape, iterations=UP)
        shape = remove_small_objects(shape, max_size=600 * UP * UP)
        item['fill'] = svg(shape, 200, 1)
    item['strokes'] = strokes(mask, ndi.distance_transform_edt(mask))
    art[name] = item
    print(name, 'line', len(item['line']), 'fill', len(item.get('fill', '')), 'strokes', [len(s) for s in item['strokes']])
(HERE.parent / 'js').mkdir(exist_ok=True)
(HERE.parent / 'js/art.js').write_text('window.ART=' + json.dumps(art, separators=(',', ':')) + ';\n')
