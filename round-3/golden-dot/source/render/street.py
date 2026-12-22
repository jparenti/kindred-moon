"""The houses that go by on the drive home. python street.py out.png [scale 0-1] [samples]"""
from evening import *  # noqa: F401,F403

out, k, samples = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 1, int(sys.argv[3]) if len(sys.argv) > 3 else 64
W, H, WIDE = 4096, 860, 102.4   # pixels, pixels, metres: 40 px per metre, and the strip repeats
evening()


def ground(x):
    a = x / WIDE * math.tau
    return .9 * math.sin(a + .4) + .8 * math.sin(2 * a + 2.0) + .28 * math.sin(5 * a + 1)


# one gentle rise whose two ends meet
bm = bmesh.new()
nx, ny = 400, 60
grid = [[bm.verts.new((x, y, ground(x) - .016 * max(0, -y) ** 1.5 - .03 * max(0, y - 9) ** 1.6
                       + .05 * noise.noise(Vector((math.cos(x / WIDE * math.tau) * 26, math.sin(x / WIDE * math.tau) * 26, y * 1.4)))))
         for x in (-WIDE * .75 + 1.5 * WIDE * i / nx for i in range(nx + 1))] for y in (-64 + 90 * j / ny for j in range(ny + 1))]
for a, b in zip(grid, grid[1:]):
    for i in range(nx):
        bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))

finish(bm, 'ground', mottled('#4d6135', '#8b8f48', 1.5, 8, (.36, .66)), 180, None)


def place(x, y=0, turn=0):
    return group('house', (x, y, ground(x) - .1), (0, 0, math.radians(turn)))


roofs = {k_: flat(c) for k_, c in dict(rust='#9c4a2b', moss='#4c5d3c', bark='#6b4a30', slate='#66694f', clay='#bb6a3d').items()}

# a two-storey farmhouse
g = place(-38, 0, 0)
gable(6.4, 7, 5.6, 2.7, siding('cream'), roofs['rust'], g)
for wx, wz in ((-1.9, 4.6), (0, 4.6), (1.9, 4.6), (-2.1, 2.0), (2.1, 2.0)):
    window(wx, wz, .95, 1.45, parent=g)
window(0, 6.7, .8, .8, parent=g)
door(0, g, 'moss')
porch(7.4, 2.1, 2.9, 0, g, roofs['rust'], 5)
chimney(2.2, 4.4, 7.9, g, 2.2)

# a sage cottage, long side to the road
g = place(-16, .6)
gable(8.6, 5.6, 3.1, 2.5, siding('sage'), roofs['bark'], g, front=False)
for wx in (-3.0, -1.35, 3.0):
    window(wx, 1.95, 1.0, 1.35, parent=g)
door(.9, g, 'honey')
porch(5.0, 1.8, 2.75, .9, g, roofs['bark'], 4)
d = group('dormer', (-1.6, 1.0, 3.6))
d.parent = g
gable(1.9, 2, 1.0, .9, siding('sage'), roofs['bark'], d, .22)
window(0, .72, .85, .85, parent=d)
chimney(3.0, 3.4, 5.9, g, 1.9)

# a butter-yellow bungalow
g = place(9.5, 0)
gable(8.4, 6.4, 2.9, 2.3, siding('butter'), roofs['moss'], g, .6)
for wx in (-2.7, 2.7):
    window(wx, 1.95, 1.5, 1.35, parent=g)
window(0, 4.0, 1.2, .8, parent=g)
door(0, g, 'brick')
porch(8.2, 2.2, 2.75, 0, g, roofs['moss'], 4)

# a brick-red cottage
g = place(29, .4)
gable(5.6, 6, 3.4, 2.9, siding('#b4583a'), roofs['slate'], g)
for wx in (-1.6, 1.75):
    window(wx, 2.0, 1.0, 1.4, parent=g)
window(0, 4.6, 1.0, 1.15, parent=g)
door(.15, g, 'cream')
porch(3.2, 1.7, 2.7, .1, g, roofs['slate'], 2, rail=False)
chimney(-1.9, 3.6, 5.6, g, 2.0)

# yards
for args in ((-46.5, 3, 7.6, ('#4f6636', '#83904a'), 1), (-30.6, 2.5, 6.2, ('#7d7a36', '#b79a48'), 2), (-24.6, 4, 8.4, ('#4b6338', '#7f8f4c'), 3), (-7.6, 3.4, 7.2, ('#51683a', '#8d954b'), 4),
             (1.2, 4.4, 8.8, ('#9b6a2f', '#d2994a'), 5), (17.8, 2.4, 6.4, ('#4f6636', '#83904a'), 6), (21.8, 4.6, 8.8, ('#4b6338', '#7f8f4c'), 7), (37.6, 2.2, 6.6, ('#8a7a34', '#c0a04c'), 8), (43.2, 4.4, 8.6, ('#4f6636', '#87934c'), 9)):
    tree(args[0], args[1], ground(args[0]) - .1, *args[2:])
for i, x in enumerate((-41.6, -40.6, -35.4, -34.6, -19.6, -18.7, -12.3, 4.4, 5.3, 13.9, 14.8, 25.7, 32.1, 33.0)):
    clump((x, -.8, ground(x) + .35), .62 + .1 * (i % 3), mottled('#54693a', '#93994f', 3), 50 + i, .16, .85)
picket(-23.4, -13.6, -5.2, ground)
picket(24.4, 34.4, -5.0, ground)
for x, c in ((-33.4, 'brick'), (-11.6, 'moss'), (15.6, 'clay'), (36.2, 'honey')):
    mailbox(x, -5.6, ground(x) - .1, c)
# quilts on a line
for x in (-4.6, 1.0):
    tube([(x, -1, ground(x) - .2), (x, -1, ground(x) + 2.1)], .06, flat('bark'))
line = [(-4.6 + 5.6 * t, -1, ground(-4.6) * (1 - t) + ground(1.0) * t + 2.05 - 1.1 * t * (1 - t)) for t in (i / 12 for i in range(13))]
tube(line, .018, flat('cream'))
for i, (a, b, c) in enumerate(((1, 3, 'clay'), (4, 6, 'cream'), (7, 9, 'honey'), (10, 11, 'sage'))):
    p, q = line[a], line[b]
    slab([(p[0], p[2]), (q[0], q[2]), (q[0] + .05, q[2] - 1.25), (p[0] + .02, p[2] - 1.2 - .05 * i)], .04, flat(c), .01, loc=(0, -1, 0), rot=(math.pi / 2, 0, 0))

ortho((0, 0, 4.6), WIDE, 5)
render(out, int(W * k), int(H * k), samples)
