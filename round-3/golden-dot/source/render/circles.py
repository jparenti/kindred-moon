"""Stand-ins for the three round pictures, until the Midjourney ones arrive. Everything is lit from inside:
a porch, a porch chair, a fire. python circles.py teens|women|families out.png [scale] [samples]"""
from evening import *  # noqa: F401,F403

which, out = sys.argv[1:3]
k, samples = float(sys.argv[3]) if len(sys.argv) > 3 else 1, int(sys.argv[4]) if len(sys.argv) > 4 else 96
evening(sky=.5, glow_=2.0, moon=.7)
GRASS = mottled('#4d6135', '#8b8f48', 2.2, 8, (.36, .66))


def lawn(front=0.0):
    bm = bmesh.new()
    n = 120
    g = [[bm.verts.new((x, y, .05 * noise.noise(Vector((x * .5, y * .5, 0))) + .02 * noise.noise(Vector((x * 3, y * 3, 1))) + front))
          for x in (-30 + 60 * i / n for i in range(n + 1))] for y in (-10 + 60 * j / n for j in range(n + 1))]
    for a, b in zip(g, g[1:]):
        for i in range(n):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    return finish(bm, 'lawn', GRASS, 180, None)


def bulbs(p0, p1, n=8, sag=.35, power=2.2):
    pts = [tuple(p0[i] * (1 - t) + p1[i] * t - (4 * sag * t * (1 - t) if i == 2 else 0) for i in range(3)) for t in (j / 24 for j in range(25))]
    tube(pts, .008, flat('#3b3a2a'))
    for j in range(n):
        t = (j + .5) / n
        x, y, z = (p0[i] * (1 - t) + p1[i] * t - (4 * sag * t * (1 - t) if i == 2 else 0) for i in range(3))
        ball(.045, (x, y, z - .06), glow('#ffd27a', 1.0), 20)
        point((x, y - .12, z - .1), power, '#ffc06a', .05)


def terracotta(x, y, z, r=.17, h=.26, seed=1, kind='bush', color='#b9653f'):
    lathe([(0, 0), (r * .72, 0), (r * .95, h * .8), (r * 1.08, h * .8), (r * 1.08, h), (r * .92, h), (r * .88, h * .86), (0, h * .84)], (x, y, z), flat(color))
    if kind == 'bush':
        m = mottled('#4f6636', '#93a052', 9)
        for i in range(5):
            a = i * 2.4 + seed
            clump((x + math.cos(a) * r * .55, y + math.sin(a) * r * .45, z + h + r * (.45 + .3 * (i % 2))), r * .75, m, seed * 9 + i, .34, 1, sub=5)
    else:
        rnd = random.Random(seed)
        mats = [leaf_mat(c) for c in ('#4c6a37', '#5f7d40', '#3f5a33')]
        for i in range(26):
            a = i * 2.399
            M = Matrix.Translation((x, y, z + h * .9)) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(rnd.uniform(.35, 1.25), 4, 'X')
            leaf(rnd.uniform(1.7, 2.9) * r, r * .34, mats[i % 3], curl=.55, matrix=M)


def sneaker(loc, turn, color):
    g = group('sneaker', loc, (0, 0, math.radians(turn)))
    sole = spline_loop([(-.045, -.13), (0, -.15), (.045, -.13), (.05, -.02), (.04, .1), (0, .13), (-.04, .1), (-.045, -.02)])
    slab(sole, .032, flat('trim'), .01, g, (0, 0, .018))
    cushion((.1, .2, .1), (0, .02, .075), cloth(color, 0), .8, parent=g, sub=4)
    ball(.052, (0, -.09, .055), flat('trim'), 32, (1, 1.1, .72), parent=g)
    tube([(.036 * math.cos(a), .055 + .05 * math.sin(a), .125) for a in (i / 16 * math.tau for i in range(16))], .012, cloth('#efe0bd'), g, cyclic=True)
    for i in range(3):
        tube([(-.03, -.03 + i * .026, .098 + i * .008), (0, -.035 + i * .026, .112 + i * .008), (.03, -.03 + i * .026, .098 + i * .008)], .004, flat('trim'), g)


def skateboard(loc, rot):
    g = group('board', loc, rot)
    o = spline_loop([(-.1, -.3), (0, -.40), (.1, -.3), (.1, 0), (.1, .3), (0, .40), (-.1, .3), (-.1, 0)])
    slab(o, .018, flat('#c9622f'), .006, g, (0, 0, .012))
    slab(o, .012, flat('#e2b257'), .005, g, (0, 0, 0))
    slab([(-.1, -.1), (.1, -.1), (.1, -.05), (-.1, -.05)], .003, flat('#f3e3c2'), .001, g, (0, 0, .0225))
    slab([(-.1, .02), (.1, .02), (.1, .07), (-.1, .07)], .003, flat('#e2b257'), .001, g, (0, 0, .0225))
    slab([(-.07, -.05), (.07, -.05), (.07, .02), (-.07, .02)], .003, flat('#f3e3c2'), .001, g, (0, .05, -.0075))
    ball(.05, (0, -.14, -.003), flat('#b9573a'), 32, (1, 1, .12), parent=g)
    for y in (-.25, .25):
        box((.15, .03, .03), (0, y, -.03), metal('#cdbfa8', .5), .004, parent=g)
        for s in (-1, 1):
            lathe([(0, -.018), (.03, -.018), (.033, 0), (.03, .018), (0, .018)], (s * .085, y, -.045), flat('#f3e3c2'), 32, parent=g, rot=(0, pi / 2, 0))


def backpack(loc, turn):
    g = group('pack', loc, (math.radians(-8), 0, math.radians(turn)))
    c = cloth('#5f7444')
    cushion((.32, .18, .42), (0, 0, .21), c, .5, parent=g, crumple=.02)
    cushion((.24, .09, .2), (0, -.1, .13), cloth('#6f8550'), .5, parent=g, crumple=.02, seed=3)
    tube([(-.12, -.095, .30), (0, -.115, .325), (.12, -.095, .30)], .006, flat('honey'), g)
    tube([(-.05, 0, .41), (0, 0, .47), (.05, 0, .41)], .011, c, g)
    ball(.022, (.07, -.155, .2), flat('honey'), 20, parent=g)
    ball(.018, (-.06, -.15, .19), flat('brick'), 20, parent=g)


def quilt(w, d, loc, rot, colors, cell=6, puff=.03):
    """A patchwork quilt, flat or folded over something."""
    g = group('quilt', loc, rot)
    rnd = random.Random(int(w * 100))
    for i in range(cell):
        for j in range(max(2, int(cell * d / w))):
            s = w / cell
            cushion((s * 1.02, s * 1.02, puff), ((i + .5) * s - w / 2, (j + .5) * s - d / 2, 0), cloth(colors[(i * 2 + j * 3 + rnd.randrange(2)) % len(colors)]), .5, parent=g, sub=3)
    return g


def rocker(loc, turn, color='#f0e0bd'):
    g = group('rocker', loc, (0, 0, math.radians(turn)))
    m = flat(color)
    for s in (-1, 1):
        tube([(s * .27, -.52, .10), (s * .27, -.25, .035), (s * .27, .1, .03), (s * .27, .45, .10), (s * .27, .62, .19)], .022, m, g)
        tube([(s * .27, -.27, .04), (s * .27, -.27, .68)], .022, m, g, smooth=False)
        tube([(s * .27, .20, .04), (s * .27, .24, .44), (s * .27, .42, 1.22)], .022, m, g)
        slab(spline_loop([(-.04, -.36), (0, -.39), (.04, -.36), (.035, 0), (.03, .28), (-.03, .28), (-.035, 0)]), .028, m, .008, g, (s * .28, 0, .69))
    box((.56, .52, .035), (0, -.03, .42), m, .012, rot=(math.radians(-4), 0, 0), parent=g)
    for i in range(6):
        x = -.2 + i * .08
        tube([(x, .22, .44), (x, .30, .8), (x, .415, 1.18)], .013, m, g)
    slab(spline_loop([(-.3, 0), (-.2, .09), (0, .13), (.2, .09), (.3, 0), (0, -.04)]), .035, m, .01, g, (0, .43, 1.2), (math.radians(78), 0, 0))
    return g


def sleeping_dog(loc, turn=0, s=1.0):
    g = group('dog', loc, (0, 0, math.radians(turn)), s)
    brown, white = mottled('#7a4a2a', '#9a6238', 9), mottled('#f1e3c8', '#e2cda6', 9)
    clump((0, .02, .15), .27, brown, 3, .06, .56, g, 5).scale = (.31, .25, .27)
    clump((.17, .03, .13), .2, brown, 4, .06, .7, g, 5)
    clump((-.17, -.03, .13), .17, white, 5, .06, .8, g, 5)
    head = group('head', (-.20, -.17, .13), (0, 0, math.radians(-14)))
    head.parent = g
    clump((0, 0, .02), .115, brown, 6, .04, .86, head, 5)
    clump((-.075, -.045, -.015), .062, white, 7, .03, .8, head, 5).scale = (.08, .058, .055)
    ball(.018, (-.15, -.06, .0), flat('#2a2018'), 20, (1, 1.1, .8), parent=head)
    for y, z in ((-.085, .055), ):
        tube([(-.055, y - .012, z), (-.035, y - .02, z - .006), (-.014, y - .018, z + .001)], .0045, flat('#2a2018'), head)
    for sy in (-1, 1):
        clump((.05, sy * .095, .02), .06, mottled('#5f3820', '#7a4a2a', 9), 9 + sy, .05, 1, head, 4).scale = (.065, .032, .085)
    tube([(.28, -.02, .1), (.2, -.2, .06), (0, -.27, .055), (-.10, -.25, .05)], .045, brown, g, taper=(1, .9, .75, .45))
    for x, y in ((-.12, -.26), (-.03, -.28)):
        clump((x, y, .045), .05, white, 12 + int(x * 100), .04, .8, g, 4)
    tube([(-.115, -.05, .16), (-.12, -.12, .10), (-.15, -.2, .06)], .03, flat('brick'), g)


def fire(loc, s=1.0):
    g = group('fire', loc, scale=s)
    for i in range(11):
        a = i / 11 * math.tau
        clump((math.cos(a) * .46, math.sin(a) * .46, .06), .12 + .02 * (i % 3), mottled('#8a7a5c', '#b39f78', 3), i, .2, .72, g, 4)
    for a in (0, 1.05, 2.1):
        tube([(math.cos(a) * .36, math.sin(a) * .36, .05), (-math.cos(a) * .3, -math.sin(a) * .3, .2)], .055, flat('bark'), g, smooth=False)
    for x, y, h, w, c in ((0, .05, .82, .2, '#e2702c'), (-.15, 0, .55, .14, '#e2702c'), (.16, 0, .6, .14, '#e2702c'), (0, -.1, .6, .13, '#f5a93f'), (-.09, -.12, .38, .09, '#f5a93f'), (.1, -.12, .42, .09, '#f5a93f'), (0, -.2, .36, .075, '#ffe19a')):
        lathe(smooth_profile([(0, 0), (w, h * .22), (w * .72, h * .55), (w * .22, h * .84), (0, h)]), (x, y, .1), glow(c, 1), 32, parent=g, rot=(0, x * .5, 0))
    for z, p in ((.55, 150), (.9, 60)):
        li = point((0, 0, 0), p * s, '#ff9f4c', .3)
        li.parent = g
        li.location = (0, -.05, z)


if which == 'teens':
    lawn()
    g = group('house', (0, 0, 0))
    gable(8.4, 6.4, 2.95, 2.3, siding('butter'), flat('#4c5d3c'), g, .6)
    window(-2.35, 1.85, 1.4, 1.45, parent=g)
    window(2.35, 1.85, 1.4, 1.45, parent=g)
    door(0, g, 'brick')
    porch(8.2, 2.0, 2.75, 0, g, flat('#4c5d3c'), 4, steps=2.6)
    bulbs((-3.9, -2.05, 2.7), (-1.3, -2.05, 2.7), 7, .16, 3)
    bulbs((-1.3, -2.05, 2.7), (1.35, -2.05, 2.7), 7, .16, 3)
    bulbs((1.35, -2.05, 2.7), (3.9, -2.05, 2.7), 7, .16, 3)
    skateboard((1.02, -3.42, .46), (math.radians(66), math.radians(186), math.radians(10)))
    backpack((-.62, -2.36, .36), 16)
    sneaker((-.02, -2.98, .13), 24, '#b9573a')
    sneaker((.19, -3.02, .13), -8, '#b9573a')
    sneaker((-1.0, -3.1, .13), 60, '#e2b257')
    sneaker((-.88, -2.92, .13), 74, '#e2b257')
    for i, (c, t) in enumerate((('#8d9b6b', 8), ('#c4713f', -6), ('#efe0bd', 12))):
        box((.24, .17, .035), (.42, -2.42, .37 + .036 * i), flat(c), .004, rot=(0, 0, math.radians(t)))
    headphones((.42, -2.42, .465), 18, .085, '#b9573a')
    lathe([(0, 0), (.032, 0), (.04, .12), (.042, .122), (0, .122)], (.78, -2.36, .36), flat('#f3e3c2'))
    tube([(.785, -2.36, .46), (.80, -2.36, .56), (.83, -2.36, .585)], .004, flat('brick'), smooth=False)
    terracotta(-1.72, -2.36, 0, .24, .34, 2)
    terracotta(1.75, -2.4, 0, .24, .34, 5, 'spiky')
    clump((-2.6, -2.5, .3), .55, mottled('#54693a', '#93994f', 5), 71, .22, .8)
    clump((2.75, -2.5, .32), .6, mottled('#54693a', '#93994f', 5), 72, .22, .8)
    point((0, -5.2, 2.2), 60, '#ffcf94', .8)
    camera((.0, -9.6, 1.95), (0, -1.6, 1.16), 78)
elif which == 'women':
    g = group('house', (0, 0, 0))
    box((9, .2, 5), (0, .1, 2.5), siding('sage'), 0, parent=g)
    window(-.95, 1.62, 1.25, 1.5, parent=g)
    for i in range(24):
        box((9, .15, .05), (0, -.1 - .16 * i, -.03), flat('#b98f5a' if i % 2 else '#c39a64'), .006)
    for s in (-1, 1):   # curtains behind the glass
        slab([(-.02, 0), (.15, 0), (.155, .7), (.17, 1.4), (-.02, 1.4)] if s < 0 else [(.02, 0), (-.15, 0), (-.155, .7), (-.17, 1.4), (.02, 1.4)], .01, glow('#f0b45e', .9), .002, loc=(-.95 + s * .6, -.1, .92), rot=(pi / 2, 0, 0))
    rocker((.38, -.95, 0), -24)
    c = group('cushions', (.38, -.95, 0), (0, 0, math.radians(-24)))
    cushion((.50, .48, .1), (0, -.04, .485), cloth('#c0693c'), .6, parent=c)
    cushion((.36, .14, .32), (.02, .19, .72), cloth('#e2b257', 80), .75, rot=(-.32, 0, 0), parent=c)
    for i in range(5):   # a knitted throw over the arm
        cushion((.13, .16, .05), (-.29, -.28 + .12 * i, .735), cloth('#f0e0bd', 60), .7, parent=c, sub=4)
        cushion((.05, .16, .42), (-.355, -.28 + .12 * i, .53 + .012 * (i % 2)), cloth('#f0e0bd', 60), .6, parent=c, sub=4)
    lathe([(0, 0), (.17, 0), (.18, .02), (.025, .04), (.022, .46), (.2, .48), (.205, .5), (.2, .515), (0, .515)], (-.42, -.92, 0), walnut())
    mug((-.36, -1.0, .515), '#b9573a', 200)
    box((.2, .145, .03), (-.5, -.88, .53), flat('#5f7444'), .004, rot=(0, 0, .35))
    lathe([(0, .004), (.62, .004), (.63, 0)], (-.42, -1.62, .002), cloth('#cf9a55'), 96, scale=(1.1, .72, 1))
    sleeping_dog((-.36, -1.62, .01), 8, 1.28)
    terracotta(-1.72, -.55, 0, .2, .32, 3, 'spiky')
    terracotta(-1.38, -.95, 0, .14, .2, 8)
    terracotta(1.45, -.5, 0, .24, .4, 6, 'spiky')
    terracotta(1.28, -1.2, 0, .15, .22, 11)
    lantern(1.0, -1.66, 0, .9, 9)
    point((.2, -1.1, 2.5), 34, '#ffc884', .25)
    point((-.95, -.35, 1.7), 12, '#ffc06a', .3)
    camera((.1, -6.8, 1.55), (-.02, -.9, .74), 74)
else:
    lawn()
    fire((0, 0, 0), 1.05)
    log = mottled('#6d4a2e', '#8d6640', 4)

    def bench(x, y, turn, colors, w=1.5):
        b = group('bench', (x, y, 0), (0, 0, math.radians(turn)))
        lathe([(0, -w / 2), (.17, -w / 2), (.185, -w / 2 + .03), (.18, 0), (.185, w / 2 - .03), (.17, w / 2), (0, w / 2)], (0, 0, .18), log, 40, parent=b, rot=(0, pi / 2, 0))
        for i in range(5):
            for j in range(3):
                cushion((.17, .15, .035), (-.36 + .165 * i, [-.13, 0, .13][j] * .95, .355 - abs(j - 1) * .02), cloth(colors[(i + j) % len(colors)]), .6, rot=((1 - j) * -.35, 0, 0), parent=b, sub=3)
            cushion((.17, .035, .22), (-.36 + .165 * i, -.2, .235), cloth(colors[(i + 4) % len(colors)]), .6, parent=b, sub=3)
    bench(-1.35, .55, 62, ('#b9573a', '#f0e0bd', '#e2b257'))
    bench(0.05, 1.55, 0, ('#8d9b6b', '#f0e0bd', '#c4713f'), 1.7)
    bench(1.4, .5, -62, ('#e2b257', '#5f7444', '#f0e0bd'))
    for (x, y), a in (((-.72, -.62), 2.4), ((.86, -.52), .9)):   # marshmallow sticks
        tube([(x, y, .05), (x * .28, y * .28 + .0, .62)], .011, flat('#8d6640'), smooth=False)
        cushion((.075, .075, .085), (x * .28, y * .28, .64), flat('#fff3da'), .75, sub=4)
    lantern(-1.5, -.75, .02, 1.1, 8)
    lantern(1.62, -.62, .02, 1.1, 8)
    for x, y, c in ((-.55, 1.0, '#f3e3c2'), (.72, 1.05, '#b9573a')):
        mug((x, y, .02), c, x)
    # home, behind them
    h = group('house', (-3.4, 26, 0), (0, 0, math.radians(8)))
    gable(6.4, 7, 5.4, 2.7, siding('cream'), flat('#9c4a2b'), h)
    for wx, wz in ((-1.9, 4.4), (0, 4.4), (1.9, 4.4), (-2.1, 2.0), (2.1, 2.0)):
        window(wx, wz, .95, 1.45, parent=h)
    door(0, h, 'moss')
    porch(7.4, 2.1, 2.9, 0, h, flat('#9c4a2b'), 5)
    tree(4.2, 27, 0, 7.4, seed=3)
    tree(-10.6, 28, 0, 8.6, seed=7)
    tree(8.8, 30, 0, 8.4, ('#9b6a2f', '#d2994a'), 5)
    camera((0, -7.6, 1.62), (0, 1.2, .98), 66)
render(out, int(1200 * k), int(1200 * k), samples)
