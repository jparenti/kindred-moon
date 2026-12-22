"""The moving pieces in the nine small scenes. python bits.py <out folder> [scale] [samples] [names...]"""
from evening import *  # noqa: F401,F403

folder, k, samples = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 1, int(sys.argv[3]) if len(sys.argv) > 3 else 64
only = sys.argv[4:]
JOBS = {}


def piece(w, h, width, center=(0, 0, 0), tilt=6):
    """Register a cut-out: w x h pixels showing `width` metres around `center`."""
    def wrap(f):
        JOBS[f.__name__] = (f, w, h, width, center, tilt)
        return f
    return wrap


def bent(outline, mat, bend=.5, twist=.2, n=10):
    """A thin flat shape with some life in it."""
    ob = slab(outline, .01, mat, .003)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    bpy.data.objects.remove(ob)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=3, use_grid_fill=False)
    for v in bm.verts:
        v.co.z += bend * (v.co.x ** 2) + twist * v.co.x * v.co.y - bend * .5 * v.co.y ** 2
    return finish(bm, 'bent', mat, 180, None)


# ---- leaves in the wind
def leaf_oval(color, vein, rot):
    o = [(math.sin(t) * .36 * (1 - .25 * math.cos(t)), -math.cos(t) * .62) for t in (i / 40 * math.tau for i in range(40))]
    ob = bent(o, mottled(color, vein, 6), .5, .5)
    ob.rotation_euler = rot
    tube([(0, -.95, 0), (0, -.6, -.03), (0, .5, -.09)], .02, flat(vein), ob)


@piece(150, 150, 2.1, tilt=0)
def leaf1():
    leaf_oval('#c4622f', '#e39a4f', (math.radians(80), .5, .3))


@piece(150, 150, 2.1, tilt=0)
def leaf2():
    leaf_oval('#d9a441', '#f0ca74', (math.radians(100), -.5, -.4))


def maple(color, vein, rot):
    o = []
    for i in range(5):
        a = math.radians(-128 + 64 * i) + math.pi / 2
        L = (.52, .78, .95, .78, .52)[i]
        for da, q in ((-.34, .46), (-.14, .72), (0, 1), (.14, .72), (.34, .46)):
            o.append((math.cos(a - da) * L * q, math.sin(a - da) * L * q))
    ob = bent(o, mottled(color, vein, 5), .35, .3)
    ob.rotation_euler = rot
    tube([(0, -.75, .02), (0, -.1, 0)], .025, flat(vein), ob)


@piece(170, 170, 2.2, tilt=0)
def leaf3():
    maple('#a94a28', '#d9813f', (math.radians(86), .3, .2))


@piece(170, 170, 2.2, tilt=0)
def leaf4():
    maple('#e0b257', '#f6dc9a', (math.radians(100), -.35, -.3))


# ---- one heavy cloud
@piece(860, 400, 8.6, (0, 0, .35), 0)
def cloud():
    m = principled('#b9bd9f')[0]
    rnd = random.Random(5)
    for i, (x, z, r) in enumerate(((-2.6, -.2, .95), (-1.5, .35, 1.25), (-.2, .75, 1.5), (1.25, .45, 1.3), (2.5, -.1, 1.0), (-3.35, -.45, .6), (3.35, -.42, .62), (-.9, -.25, 1.1), (.7, -.3, 1.15), (1.9, -.45, .8), (-2.0, -.5, .8))):
        ob = clump((x, rnd.uniform(-.3, .3), z), r, m, i + 3, .11, .8, sub=5, fine=.25)
        ob.scale.y = r * .7


# ---- the scenic route: a family wagon with its lights on
@piece(240, 130, 5.4, (0, 0, .75), 4)
def car():
    body, wood_ = flat('#c0573a'), flat('#d8a55c')
    slab(spline_loop([(-2.05, .42), (-2.1, .8), (-1.95, .98), (-.9, 1.02), (.9, 1.02), (2.0, .95), (2.15, .75), (2.12, .42), (0, .36)], 8), 1.6, body, .06, loc=(0, 0, 0), rot=(pi / 2, 0, 0))
    slab([(-1.95, .98), (-1.75, 1.5), (.55, 1.52), (1.05, .98)], 1.45, body, .05, rot=(pi / 2, 0, 0))
    for a, b in ((-1.72, -.98), (-.88, -.18), (-.08, .55)):
        slab([(a, 1.03), (b if b < .5 else .82, 1.03), (b if b < .5 else .48, 1.42), (a + (.1 if a < -1.5 else 0), 1.42)], .02, glow('#ffd684', 1), .004, loc=(0, -.79, 0), rot=(pi / 2, 0, 0))
    box((3.0, .03, .26), (-.35, -.82, .72), wood_, .01)
    for x in (-1.3, 1.3):
        lathe([(0, -.1), (.36, -.1), (.38, 0), (.36, .1), (0, .1)], (x, -.74, .36), flat('#2c2a22'), 40, rot=(pi / 2, 0, 0))
        lathe([(0, -.02), (.17, -.02), (.17, .02), (0, .02)], (x, -.86, .36), flat('trim'), 40, rot=(pi / 2, 0, 0))
    ball(.13, (2.12, -.55, .74), glow('#fff0c0', 1), 24, (.5, 1, 1))
    box((.06, .3, .1), (-2.1, -.55, .78), glow('#e8623a', 1), .01)
    box((1.7, 1.0, .05), (-.65, 0, 1.6), flat('bark'), .01)
    box((.7, .8, .28), (-1.0, 0, 1.76), flat('#5f7444'), .05)
    box((.6, .7, .22), (-.2, 0, 1.73), flat('#e2b257'), .05)


# ---- between one shore and the next
@piece(420, 260, 4.4, (0, 0, .62), 9)
def boat():
    outline = [(-1.75, .78), (-1.3, .18), (-.5, .02), (.6, .02), (1.35, .2), (1.8, .82)]
    bm = bmesh.new()
    rings = []
    n = 26
    for i in range(n + 1):
        t = i / n
        x = -1.75 + 3.55 * t
        half = .62 * math.sin(math.pi * min(1, max(0, .06 + .9 * t))) ** .6
        keel = .02 + .62 * abs(2 * t - 1) ** 3.4
        top = .56 + .26 * abs(2 * t - 1) ** 2.2
        ring = []
        for j in range(13):
            s = j / 12 * 2 - 1
            ring.append(bm.verts.new((x, half * s * (1 - .1 * (1 - abs(s))), keel + (top - keel) * abs(s) ** 2.1)))
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for j in range(12):
            bm.faces.new((a[j], b[j], b[j + 1], a[j + 1]))
    ob = finish(bm, 'hull', siding('#b9573a', 7), 180, None)
    so = ob.modifiers.new('s', 'SOLIDIFY')
    so.thickness = .05
    for s in (0, 12):
        tube([r[s].co if False else (-1.75 + 3.55 * i / n, (.62 * math.sin(math.pi * min(1, max(0, .06 + .9 * i / n))) ** .6) * (s / 6 - 1), .56 + .26 * abs(2 * i / n - 1) ** 2.2) for i, r in enumerate([0] * (n + 1))], .045, flat('trim'))
    box((.24, 1.1, .05), (-.75, 0, .42), oak(), .01)
    box((.24, 1.1, .05), (.55, 0, .42), oak(), .01)
    tube([(-.1, -.5, .62), (-.75, -1.0, .28), (-1.05, -1.25, .10)], .035, oak(), smooth=False)
    tube([(1.55, 0, .7), (1.55, 0, 1.55), (1.42, 0, 1.68), (1.28, 0, 1.62)], .03, flat('bark'))
    lantern(1.28, 0, 1.22, 1.15, 16)
    cushion((.42, .5, .16), (.55, 0, .52), cloth('#e2b257'), .6)


# ---- two birds on a wire: bodies and heads are separate so they can look at each other, or not
def bird_body(main, belly, wing):
    ball(1, (0, 0, 0), mottled(main, belly, 1.2, 4, (.5, .9)), 48, (.62, .5, .56), (0, math.radians(-24), 0))
    ball(1, (.16, -.10, -.12), flat(belly), 48, (.47, .43, .44), (0, math.radians(-24), 0))
    ball(1, (-.18, -.36, .02), flat(wing), 48, (.46, .16, .27), (0, math.radians(18), math.radians(4)))
    for i in range(3):
        slab(spline_loop([(-.09, 0), (0, -.07), (.09, 0), (.07, .55), (0, .62), (-.07, .55)]), .03, flat(wing), .01, loc=(-.55, -.03 * i, -.16 + .03 * i), rot=(math.radians(90), math.radians(-112 + 6 * i), 0))
    for y in (-.12, .1):
        tube([(.02, y - .05, -.45), (.04, y - .05, -.72)], .025, flat('#8a5a2c'), smooth=False)
        tube([(-.06, y - .05, -.735), (.14, y - .05, -.735)], .03, flat('#8a5a2c'), smooth=False)


def bird_head(main, belly):
    ball(.36, (0, 0, 0), mottled(main, belly, 1.4, 4, (.55, .95)), 48, (1, .95, .95))
    ball(.2, (.17, -.2, -.1), flat(belly), 32, (.9, .6, .8))
    lathe([(0, 0), (.085, 0), (.05, .13), (0, .24)], (.31, -.04, -.02), flat('#e0a03e'), 24, rot=(0, math.radians(94), 0))
    ball(.055, (.18, -.30, .07), flat('#22241c'), 24)
    ball(.018, (.20, -.35, .095), glow('#fff3da', 1), 12)


@piece(320, 300, 2.1, (-.08, 0, -.1), 3)
def bird_a_body():
    bird_body('#b9573a', '#f0d3a0', '#8f3f28')


@piece(200, 180, 1.3, (.06, 0, 0), 3)
def bird_a_head():
    bird_head('#b9573a', '#f0d3a0')


@piece(320, 300, 2.1, (-.08, 0, -.1), 3)
def bird_b_body():
    bird_body('#7f8f4c', '#f3e3b8', '#566a3a')


@piece(200, 180, 1.3, (.06, 0, 0), 3)
def bird_b_head():
    bird_head('#7f8f4c', '#f3e3b8')


# ---- a kite
@piece(200, 300, 1.8, (0, 0, 0), 0)
def kite():
    for pts, c in (([(0, 1.25), (0, .3), (-.82, .3)], '#c4562f'), ([(0, 1.25), (.82, .3), (0, .3)], '#e6b457'),
                   ([(-.82, .3), (0, .3), (0, -1.3)], '#f0ddb0'), ([(0, .3), (.82, .3), (0, -1.3)], '#8d9b5b')):
        slab(pts, .02, flat(c), .004, rot=(pi / 2, 0, 0))
    tube([(0, -.03, 1.25), (0, -.09, .3), (0, -.03, -1.3)], .022, flat('bark'))
    tube([(-.82, -.03, .3), (0, -.09, .3), (.82, -.03, .3)], .022, flat('bark'))


@piece(90, 60, .75, (0, 0, 0), 0)
def bow():
    for s in (-1, 1):
        cushion((.32, .08, .24), (s * .17, 0, 0), cloth('#c4562f' if s < 0 else '#e6b457'), .3, rot=(0, s * .15, 0), sub=3)
    ball(.055, (0, -.05, 0), flat('trim'), 16)


# ---- one tree, four seasons
def limbs(p, d, L, r, depth, rnd, m):
    q = p + d * L
    mid = p + d * L * .5 + Vector((rnd.uniform(-1, 1), 0, rnd.uniform(-1, 1))) * L * .08
    tube([p, mid, q], r, m, taper=(1, .85, .68))
    if depth:
        for i in range(2 if depth < 4 else 3):
            a = (i - (.5 if depth < 4 else 1)) * rnd.uniform(.75, 1.05)
            nd = Vector((d.x * math.cos(a) + d.z * math.sin(a), d.y + rnd.uniform(-.25, .25), -d.x * math.sin(a) + d.z * math.cos(a) + .06)).normalized()
            limbs(q, nd, L * rnd.uniform(.60, .76), r * .66, depth - 1, rnd, m)


def seasons(leaves):
    rnd = random.Random(8)
    limbs(Vector((0, 0, -2.9)), Vector((.02, 0, 1)), 1.62, .19, 5, rnd, mottled('#5a3c26', '#80593a', 6))
    if leaves:
        m = mottled(*leaves, scale=5, detail=8, contrast=(.36, .66))
        for i, (x, z, r) in enumerate(((0, .75, 1.55), (-1.35, .35, 1.05), (1.35, .4, 1.08), (-.85, 1.5, 1.05), (.9, 1.5, 1.05), (0, 2.05, .95), (-1.75, 1.0, .7), (1.8, 1.05, .72), (0, -.25, .95))):
            clump((x, -.1 * (i % 3), z), r, m, 30 + i, .24, .95, sub=6)


TREE = dict(w=560, h=560, width=6.9, center=(.1, 0, .2), tilt=0)


@piece(**TREE)
def tree_summer():
    seasons(('#4f6636', '#8d9b4f'))


@piece(**TREE)
def tree_fall():
    seasons(('#b5562b', '#e2a14a'))


@piece(**TREE)
def tree_bare():
    seasons(None)


@piece(**TREE)
def tree_spring():
    seasons(('#e3b795', '#fbeed6'))


# ---- a meadow where nobody matches
def stem(h, bend=.12, leaves=2, color='#6d7f42'):
    m = flat(color)
    tube([(0, 0, 0), (bend * .3, 0, h * .5), (bend, 0, h)], .035, m, taper=(1.2, 1, .8))
    lm = leaf_mat('#6d7f42')
    for i in range(leaves):
        s = 1 if i % 2 else -1
        M = Matrix.Translation((bend * .3 * (i + 1) / leaves, 0, h * (.18 + .22 * i))) @ Matrix.Rotation(-s * 1.0, 4, 'Y') @ Matrix.Rotation(math.radians(80), 4, 'X')
        leaf(.75, .22, lm, curl=.35, matrix=M)
    return (bend, 0, h)


def petals(c, n, L, w, color, lift=.25, curl=.1, tilt=68, ring=0, cup=0.0):
    g = group('petals', c, (math.radians(tilt), 0, ring))
    m = principled(color)[0]
    for i in range(n):
        a = i / n * math.tau + ring
        M = Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(lift, 4, 'X')
        leaf(L, w, m, curl=curl, fold=.1 + cup, parent=g, matrix=M)
    return g


FL = dict(w=200, h=420, width=2.0, center=(0, 0, 2.0), tilt=4)


@piece(**FL)
def flower1():   # daisy
    c = stem(3.0)
    petals(c, 15, .62, .2, '#fbf1da', .12)
    ball(.2, (c[0], -.08, c[2] + .03), mottled('#d99a3f', '#f0c465', 9), 32, (1, .7, 1))


@piece(**FL)
def flower2():   # poppy
    c = stem(2.5, -.1, 1)
    petals(c, 5, .62, .72, '#c4562f', .55, -.25, 52, cup=.25)
    ball(.13, (c[0], -.1, c[2] + .1), flat('#3b3a2a'), 24)


@piece(**FL)
def flower3():   # black-eyed Susan
    c = stem(3.3, .16)
    petals(c, 12, .66, .26, '#e6b03f', .08)
    ball(.2, (c[0], -.1, c[2] + .03), flat('#4a2f1c'), 32, (1, .9, 1))


@piece(**FL)
def flower4():   # coneflower
    c = stem(2.9, -.14)
    petals(c, 13, .66, .22, '#d98a63', -.45, .25, 34)
    ball(.25, (c[0], -.03, c[2] + .12), mottled('#8f3f28', '#d9813f', 14), 32, (1, .9, .8))


@piece(**FL)
def flower5():   # Queen Anne's lace
    c = stem(2.6, .1, 1)
    m = flat('#fbf1da')
    for i in range(34):
        a, q = i * 2.399, math.sqrt(i / 34)
        e = (c[0] + math.cos(a) * q * .66, math.sin(a) * q * .5, c[2] + .52 - .26 * q * q)
        tube([(c[0], 0, c[2] - .05), e], .012, flat('#8d9b5b'), smooth=False)
        clump(e, .115, m, i, .25, .7, sub=3)


@piece(**FL)
def flower6():   # tulip
    c = stem(2.7, .08, 2)
    m = mottled('#e0a03e', '#f2cf86', 3)
    for i in range(6):
        a = i / 6 * math.tau + .3
        M = Matrix.Translation(c) @ Matrix.Rotation(a, 4, 'Z') @ Matrix.Rotation(math.radians(74), 4, 'X')
        leaf(.86, .5, m, curl=-.22, fold=.22, matrix=M)


@piece(**FL)
def flower7():   # bellflower, creamy green
    m = principled('#cfd49a')[0]
    tube([(0, 0, 0), (.02, 0, 1.6), (.2, 0, 2.7), (.42, 0, 3.0)], .035, flat('#6d7f42'), taper=(1.2, 1, .8, .6))
    for x, z, s in ((-.12, 1.7, .85), (.42, 2.05, .95), (.02, 2.45, 1.0), (.56, 2.78, 1.05)):
        lathe(smooth_profile([(.0, .4), (.12, .38), (.17, .2), (.2, .05), (.3, -.05)]), (x, -.06, z - .3), m, 40, scale=(s, s, s), rot=(0, (.18 if x > .2 else -.18), 0))


@piece(**FL)
def flower8():   # goldenrod
    tube([(0, 0, 0), (.05, 0, 1.8), (.3, 0, 3.3)], .035, flat('#6d7f42'), taper=(1.2, 1, .6))
    m = mottled('#d99a3f', '#f2cf74', 8)
    rnd = random.Random(2)
    for i in range(60):
        t = rnd.random()
        z = 1.75 + 1.65 * t
        x = .04 + .27 * ((z - 1.6) / 1.7) ** 1.6 + rnd.uniform(-1, 1) * .42 * (1 - t) ** .8 + .1 * (1 - t)
        clump((x, rnd.uniform(-.2, .1), z), .10 * (1.15 - .4 * t), m, i, .3, 1, sub=3)
    lm = leaf_mat('#6d7f42')
    for s, z in ((-1, .6), (1, 1.05), (-1, 1.4)):
        leaf(.7, .16, lm, curl=.4, matrix=Matrix.Translation((.02, 0, z)) @ Matrix.Rotation(-s * 1.0, 4, 'Y') @ Matrix.Rotation(math.radians(80), 4, 'X'))


# ---- the pond
@piece(210, 120, 2.5, (0, 0, .16), 24)
def lily():
    o = [(0, 0)] + [(math.cos(a), math.sin(a)) for a in (math.radians(-70 + 320 * i / 40) for i in range(41))]
    slab(o, .04, mottled('#5f7444', '#93a052', 2), .015)
    g = petals((.18, .1, .06), 9, .5, .2, '#fbeed6', .75, -.3, 0, cup=.2)
    petals((.18, .1, .08), 6, .38, .16, '#f6d9a8', 1.05, -.3, 0, .3, cup=.2)
    ball(.08, (.18, .1, .2), flat('#e6b03f'), 16)


@piece(260, 420, 2.6, (0, 0, 2.0), 3)
def reeds():
    rnd = random.Random(4)
    m = [leaf_mat(c, vein='#a3ad62') for c in ('#5f7444', '#73864a', '#4f6638')]
    for i in range(20):
        x = rnd.uniform(-.75, .75)
        lean = x * .32 + rnd.uniform(-.15, .15)
        M = Matrix.Translation((x * .55, rnd.uniform(-.2, .2), -.1)) @ Matrix.Rotation(lean, 4, 'Y') @ Matrix.Rotation(math.radians(88), 4, 'X')
        leaf(rnd.uniform(1.8, 3.4), .15, m[i % 3], curl=rnd.uniform(-.06, .1), matrix=M)
    for x, h, l in ((-.18, 3.5, -.1), (.22, 3.85, .12), (.5, 3.0, .3)):
        tube([(x * .5, -.2, 0), (x * .8, -.2, h * .5), (x + l, -.2, h)], .022, flat('#7f8a55'))
        lathe([(0, 0), (.07, .02), (.085, .1), (.085, .5), (.06, .6), (0, .62)], (x + l * .9, -.2, h - .78), flat('#7a4a2a'), 24, rot=(0, l * .3, 0))


for name, (f, w, h, width, center, tilt) in JOBS.items():
    if only and name not in only:
        continue
    evening(sky=.72, glow_=2.7, moon=1.0)
    forget_materials()
    f()
    ortho(center, width * max(1, h / w), tilt, 20)
    render(os.path.join(folder, name + '.png'), int(w * k), int(h * k), samples)
