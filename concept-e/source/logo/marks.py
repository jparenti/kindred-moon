"""Draws the logo ideas. python marks.py  (needs numpy, pillow and potracer)

Each mark is grown, not drawn point by point: a branch starts somewhere, heads off in a
direction and curls, getting thicker or thinner as it goes. Shapes that meet are melted
together the way ink pools at a join, and the result is traced to clean curves."""
import math
import pathlib

import numpy as np
import potrace

HERE = pathlib.Path(__file__).parent
SIZE = 900                       # working grid; the canvas runs from -1 to 1 on both axes
AXIS = np.linspace(-1.08, 1.08, SIZE, dtype=np.float32)
X, Y = np.meshgrid(AXIS, AXIS)
FAR = np.full((SIZE, SIZE), 9, np.float32)


def ball(x, y, r):
    return np.hypot(X - x, Y - y) - r


def blob(x, y, r, wobble=((3, .03, .4), (5, .015, 1.9))):
    """A circle as a hand would cut it."""
    a = np.arctan2(Y - y, X - x)
    edge = r * (1 + sum(amp * np.sin(n * a + ph) for n, amp, ph in wobble))
    return np.hypot(X - x, Y - y) - edge


def walk(x, y, heading, length, curl, steps=64):
    """Points along a path. curl is a list of turning rates in degrees over the whole length."""
    pts, h = [(x, y)], math.radians(heading)
    for i in range(steps):
        t = i / (steps - 1)
        rate = np.interp(t, np.linspace(0, 1, len(curl)), curl)
        h += math.radians(rate) / steps
        x, y = x + math.cos(h) * length / steps, y - math.sin(h) * length / steps
        pts.append((x, y))
    return pts


def stroke(pts, widths):
    d = FAR.copy()
    ts = np.linspace(0, 1, len(pts))
    rs = np.interp(ts, np.linspace(0, 1, len(widths)), widths)
    rs = np.convolve(np.pad(rs, 4, mode='edge'), np.ones(9) / 9, 'valid')
    for (px, py), r in zip(pts, rs):
        np.minimum(d, np.hypot(X - px, Y - py) - r, out=d)
    return d


def branch(x, y, heading, length, curl, widths):
    return stroke(walk(x, y, heading, length, curl), widths)


def melt(shapes, k=.05):
    out = shapes[0]
    for s in shapes[1:]:
        h = np.clip(.5 + .5 * (s - out) / k, 0, 1)
        out = s * (1 - h) + out * h - k * h * (1 - h)
    return out


def join(*shapes):
    return np.minimum.reduce(shapes)


def cut(a, b):
    return np.maximum(a, -b)


def trace(field):
    path = potrace.Bitmap(field >= 0).trace(turdsize=20, alphamax=1.25, opttolerance=.6)
    f = lambda p: f'{p.x * 1000 / SIZE:.1f} {p.y * 1000 / SIZE:.1f}'
    d = []
    for c in path:
        d.append('M' + f(c.start_point))
        for s in c.segments:
            d.append(f'L{f(s.c)}L{f(s.end_point)}' if s.is_corner else f'C{f(s.c1)} {f(s.c2)} {f(s.end_point)}')
        d.append('Z')
    return ''.join(d)


# ---------------------------------------------------------------- the ideas

def through(points, widths, per=16, ease=11):
    """A stroke running through hand-placed points, with the corners eased the way a wrist would."""
    p = np.array([points[0], *points, points[-1]], float)
    out = []
    for i in range(1, len(p) - 2):
        for t in np.linspace(0, 1, per, endpoint=i == len(p) - 3):
            out.append(.5 * ((2 * p[i]) + (p[i + 1] - p[i - 1]) * t
                             + (2 * p[i - 1] - 5 * p[i] + 4 * p[i + 1] - p[i + 2]) * t ** 2
                             + (3 * p[i] - p[i - 1] - 3 * p[i + 1] + p[i + 2]) * t ** 3))
    out, n = np.array(out), ease * 2
    bell = np.exp(-np.linspace(-2, 2, 2 * n + 1) ** 2)
    start, end = 2 * out[0] - out[n:0:-1], 2 * out[-1] - out[-2:-n - 2:-1]
    padded = np.concatenate([start, out, end])
    return stroke(np.stack([np.convolve(padded[:, c], bell / bell.sum(), 'valid') for c in (0, 1)], 1), widths)


def growth(trunk=True):
    w = [.056, .046, .046, .056, .078, .104]
    parts = [
        through([(-.03, .60), (.22, .44), (.56, .56), (.88, .36), (.80, .02), (.50, .10), (.54, .24)], w),
        through([(.0, .44), (-.26, .34), (-.60, .56), (-.92, .32), (-.78, .03), (-.48, .10), (-.54, .24)], w),
        through([(.03, .20), (-.20, .12), (-.40, -.17), (-.73, -.17), (-.96, -.44), (-.74, -.71), (-.45, -.51), (-.57, -.36)], w),
        through([(.0, .12), (.22, .06), (.42, -.12), (.72, -.24), (.94, -.12)], w),
        through([(-.02, .0), (.10, -.26), (.10, -.64), (.36, -.98), (.76, -.80), (.66, -.50)], w),
        through([(.0, -.08), (-.12, -.36), (-.06, -.72), (-.24, -1.02), (-.48, -.90)], w),
    ]
    if trunk:
        parts.append(through([(.05, .95), (-.07, .62), (.04, .28), (-.02, -.06)], [.092, .066, .056, .05]))
    return melt(parts, .075)


def grown():
    """One root, many branches, one small moon. The nearest to the picture Josh sent."""
    return join(growth(), blob(.37, -.60, .10),
                through([(.22, .74), (.42, .84), (.64, .72)], [.03, .06, .09], ease=6),
                through([(-.18, .76), (-.38, .85), (-.60, .74)], [.03, .06, .09], ease=6))


def huddle(n=7):
    """People as commas, leaning in around a full moon."""
    shapes = [blob(0, 0, .235)]
    out = join(*shapes)
    sizes = [1, .86, 1.06, .8, .98, .9, 1.04]
    for i in range(n):
        a = 360 / n * i + 90 + [0, 3, -2, 2, -3, 1, -1][i]
        s = sizes[i]
        r = .98
        x, y = r * math.cos(math.radians(a)), -r * math.sin(math.radians(a))
        body = branch(x * (.86 + .06 * s), y * (.86 + .06 * s), a + 118, .62 * s, [150, 170, 120], [.155 * s, .15 * s, .10 * s, .055, .03])
        out = join(out, body)
    return out


def two_stems():
    """Two stems from one root, a longer one and a shorter one, both round the same moon."""
    left = through([(.22, .95), (-.30, .95), (-.84, .56), (-.98, -.20), (-.60, -.82), (.10, -.98), (.66, -.66), (.70, -.20), (.44, -.14)],
                   [.05, .09, .12, .125, .11, .09, .085, .12], ease=14)
    right = through([(-.22, .93), (.10, .97), (.56, .82), (.88, .46), (.74, .14)], [.04, .09, .115, .10, .145], ease=12)
    return join(melt([left, right], .04), blob(-.10, .02, .30))


def nested():
    """Every age you have been is still in there."""
    o = blob(0, 0, .98, ((2, .012, .5), (3, .012, 1.2)))
    a = blob(.0, .235, .68, ((2, .014, 2.0), (3, .014, .3)))
    b = blob(.0, .235, .60, ((2, .014, 2.0), (3, .014, .3)))
    c = blob(.0, .43, .34, ((2, .02, .2), (3, .016, 2.4)))
    return join(cut(o, a), cut(b, c), blob(.0, .43, .26, ((2, .02, .2), (3, .016, 2.4))))


def at(x, y, scale, draw):
    """Draws a shape smaller, somewhere else."""
    global X, Y
    keep = X, Y
    X, Y = (X - x) / scale, (Y - y) / scale
    field = draw() * scale
    X, Y = keep
    return field


def lamp():
    """The site's lamp, with the branches as the marks on the moon."""
    globe = ball(0, -.28, .70)
    base = join(through([(-.17, .58), (.17, .58)], [.055, .055], per=90, ease=1), through([(-.40, .82), (.40, .82)], [.1, .1], per=90, ease=1))
    return join(cut(globe, at(-.01, -.235, .575, growth)), base)


IDEAS = [nested, grown, two_stems, huddle, lamp]

if __name__ == '__main__':
    import sys
    only = sys.argv[1:]
    for idea in IDEAS:
        if only and idea.__name__ not in only:
            continue
        svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><path fill="currentColor" fill-rule="evenodd" d="{trace(idea())}"/></svg>\n'
        (HERE / f'{idea.__name__.replace("_", "-")}.svg').write_text(svg)
        print(idea.__name__, len(svg))
