"""The view from the back seat: three strips of toy countryside that tile left to right.

python landscape.py <far|mid|near> <dusk|morning> <out.png> <width> [samples]
Each strip is one 12 m repeat seen square on, on a clear background. The site slides them at different speeds.
"""
import sys

from props import *  # noqa: F401,F403
from kit import _finish

layer, time, out, W = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4])
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 40
dusk = time == 'dusk'
SPAN = 12
TALL = dict(far=2.4, mid=3.0, near=4.2)[layer]
reset()
bpy.context.scene.render.film_transparent = True
rnd = random.Random(dict(far=3, mid=11, near=5)[layer])


def wave(x, y, terms):
    return sum(a * math.sin(2 * pi * k * x / SPAN + p + q * y) for a, k, p, q in terms)


def terrain(height, y0, y1, mat, nx=560, ny=70):
    bm = bmesh.new()
    rows = []
    for j in range(ny + 1):
        y = y0 + (y1 - y0) * j / ny
        rows.append([bm.verts.new((x, y, height(x, y))) for x in (-SPAN + 2 * SPAN * i / nx for i in range(nx + 1))])
    for a, b in zip(rows, rows[1:]):
        for i in range(nx):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    return _finish(bm, 'land', mat, 180)


def repeat(make, x, *args, **kw):
    """The same thing one repeat either side, so that shadows and edges join up."""
    for k in (-1, 0, 1):
        if abs(x + k * SPAN) < SPAN * .72:
            make(x + k * SPAN, *args, **kw)


def tree(x, y, z, s, kind, tone):
    m = paint(tone, .9, .5, 24)
    lathe([(0, -.1), (.03 * s, -.1), (.022 * s, .4 * s), (0, .4 * s)], (x, y, z), walnut(), seg=16)
    if kind == 'round':
        ball(.24 * s, (x, y, z + .52 * s), m, 40, (1, 1, 1.12))
    elif kind == 'cloud':
        for dx, dz, r in ((0, .56, .2), (-.15, .46, .15), (.15, .47, .16), (.03, .7, .13)):
            ball(r * s, (x + dx * s, y, z + dz * s), m, 32)
    else:
        lathe(smooth_profile([(0, .12 * s), (.16 * s, .16 * s), (.15 * s, .4 * s), (.07 * s, .78 * s), (0, .98 * s)]), (x, y, z), m, seg=32)


def cottage(x, y, z, s, turn, wall, roof):
    toy_house((x, y, z - .02), s, True, None, turn, wall, roof)
    if dusk:
        point((x - .12 * s, y - .35 * s, z + .1 * s), .9 * s, '#ffbd62', .05)


GREENS = ('#4f6b45', '#6f8757', '#7d8f56', '#3f5c40')
if layer == 'far':
    T = [(.34, 1, .4, .12), (.24, 2, 1.9, -.2), (.1, 3, .7, .3)]
    h = lambda x, y: 1.05 + wave(x, y, T) + .28 * y - .10 * y * y
    terrain(h, -2.5, 3, paint('#7c9068', .95, .35, 3))
    T2 = [(.22, 1, 3.4, .1), (.2, 2, .2, .25), (.07, 4, 1.2, .1)]
    h2 = lambda x, y: .5 + wave(x, y, T2) + .3 * (y + 4) - .1 * (y + 4) ** 2
    terrain(h2, -6, -2.6, paint('#69804f', .95, .35, 3))
    for i in range(26):
        x, y = rnd.uniform(-6, 6), rnd.uniform(-5.0, -3.0)
        s = rnd.uniform(.3, .5)
        k, t = rnd.choice(['round', 'tall', 'cloud']), rnd.choice(GREENS)
        repeat(tree, x, y, h2(x, y), s, k, t)
elif layer == 'mid':
    T = [(.26, 1, 2.2, .1), (.17, 2, .3, .2), (.05, 5, 1.2, .1)]
    h = lambda x, y: .72 + wave(x, y, T) + .22 * y - .12 * y * y
    terrain(h, -3, 2.6, paint('#5f7a49', .95, .4, 4))
    homes = [(-4.4, -.5, 3.0, -28, 'milk', 'strawberry'), (-3.15, -.1, 2.3, 24, '#d9a98c', 'pine'), (.4, -.4, 3.2, 22, '#e3c58a', '#8a4a34'),
             (4.1, -.3, 2.7, -20, 'milk', 'ochre')]
    for x, y, s, turn, wall, roof in homes:
        repeat(cottage, x, y, h(x, y), s, turn, wall, roof)
    for i in range(24):
        x, y = rnd.uniform(-6, 6), rnd.uniform(-1.6, .9)
        s, k, t = rnd.uniform(.7, 1.35), rnd.choice(['round', 'cloud', 'tall', 'round']), rnd.choice(GREENS)
        if min(abs((x - hx + 6) % 12 - 6) for hx, *_ in homes) < .62:
            continue
        repeat(tree, x, y, h(x, y), s, k, t)
else:
    T = [(.05, 1, .5, .3), (.03, 3, 1.4, .5), (.012, 7, .2, 1)]
    h = lambda x, y: .26 + wave(x, y, T) + .05 * y
    terrain(h, -2, 1.4, paint('#4a6238', .95, .6, 9))
    wood_ = walnut((16, 16, 1.4))

    def post(x):
        box((.07, .07, .62), (x, 0, h(x, 0) + .2), wood_, .01)

    for i in range(-14, 15):
        post(i * .8 + .4)
    for zz in (.24, .42):
        tube([(x, -.045, h(x, 0) + zz) for x in (-SPAN + i * .4 for i in range(61))], .016, wood_)
    for x in (-9, -3, 3, 9):
        lathe([(0, -.2), (.06, -.2), (.045, 3.6), (0, 3.6)], (x, .5, h(x, .5)), wood_, seg=24)
        z = h(x, .5) + 3.3
        box((.95, .05, .07), (x, .5, z), wood_, .006)
        for dx in (-.4, .4):
            lathe([(0, 0), (.03, 0), (.036, .05), (.02, .08), (0, .08)], (x + dx, .5, z + .035), paint('milk', .3), seg=20)
        for dx in (-.4, .4):
            tube([(x + dx + 6 * t / 12, .5, z + .11 - .42 * 4 * (t / 12) * (1 - t / 12)) for t in range(13)], .008, paint('#2a2420', .6))
    for i in range(20):
        x, y, r = rnd.uniform(-6, 6), rnd.uniform(.3, .9), rnd.uniform(.12, .3)
        t = rnd.choice(GREENS)
        repeat(lambda X, Y, R, c: ball(R, (X, Y, h(X, Y) + R * .4), paint(c, .9, .5, 24), 32, (1.3, 1, 1)), x, y, r, t)

if dusk:
    world('#8b9a86', .30)
    area((14, 16, 13), (0, 0, 1), (9, 9), 5200, '#ffe0ae')
    area((-8, -14, 10), (0, 0, 1), (12, 10), 520, '#b7b98f')
else:
    world('#e4e6cf', .85)
    area((-16, -9, 9), (0, 0, .6), (3, 3), 5200, '#ffe2b0')

cam = camera((0, -20, 5.6), (0, 0, 1.2), lens=50)
cam.data.type = 'ORTHO'
cam.data.sensor_fit = 'HORIZONTAL'
cam.data.ortho_scale = SPAN
# the bottom of the picture sits just under the ground
cam.location = (0, -20, TALL / 2 + 20 * math.tan(math.radians(9)))
cam.rotation_euler = (math.radians(81), 0, 0)
render(out, W, round(W * TALL / SPAN), samples, exposure=.15 if dusk else .1)
