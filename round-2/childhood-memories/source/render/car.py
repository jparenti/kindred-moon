"""The back seat of a family wagon, looking out of the side window. The glass is left clear so the site can drive past it.

python car.py <dusk|morning> <out.png> <width> <height> [samples]
"""
import sys

from props import *  # noqa: F401,F403

time, out, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 48
dusk = time == 'dusk'
reset()
bpy.context.scene.render.film_transparent = True

flat = lambda x, y, z=0: (x, y)
R90 = (pi / 2, 0, 0)          # stand a flat outline up to face the camera


def rounded(w0, w1, h, r, lean=0, n=10):
    """Window outline: w0 wide at the sill, w1 at the roof, with round corners."""
    pts = [(-w0 / 2, 0), (w0 / 2, 0), (w1 / 2 + lean, h), (-w1 / 2 + lean, h)]
    out_ = []
    for i, p in enumerate(pts):
        a, b = Vector(pts[i - 1]), Vector(pts[(i + 1) % 4])
        p = Vector(p)
        u, v = (a - p).normalized(), (b - p).normalized()
        for k in range(n + 1):
            t = k / n
            out_.append(tuple((p + u * r) * (1 - t) ** 2 + p * 2 * t * (1 - t) + (p + v * r) * t * t))
    return out_


vinyl = paint('#c08a52', .5, .18, 260, Coat_Weight=.15)
cream = paint('#e2cda6', .6, .12, 200)
seal = paint('#231a14', .7)
chrome = metal('#d9cfbd', .16)
SILL = .60
win = rounded(2.02, 1.74, .98, .17, -.03)
shift_ = lambda ring, dz=0, k=1.0: [(x * k, SILL + .49 + (y - .49) * k + dz) for x, y in ring]
sheet = [(-3, -.4), (3, -.4), (3, 2.6), (-3, 2.6)]
slab(sheet, .09, cream, .02, None, (0, .06, 0), R90, [shift_(win)])
# the rubber seal and the chrome line around the glass
ring = [(x, 0, z) for x, z in shift_(win, 0, .985)]
tube(ring, .017, seal, None, True, (0, .035, 0), smooth=False)
tube([(x, 0, z) for x, z in shift_(win, 0, 1.03)], .0085, chrome, None, True, (0, .004, 0), smooth=False)

# the door: a deep padded ledge, then stitched vinyl
cushion((6, .30, .11), (0, -.07, SILL - .075), vinyl, .12, sub=5)
box((6, .10, .9), (0, -.01, .06), vinyl, .02)
for i in range(-24, 25):
    cushion((.112, .07, .30), (i * .115, -.065, .285), vinyl, .28, sub=3)
box((6, .02, .014), (0, -.105, .455), chrome, .004)
box((6, .02, .010), (0, -.105, .115), chrome, .004)
# lock button, window crank
lathe([(0, 0), (.011, 0), (.009, .05), (.015, .062), (.015, .078), (0, .082)], (.36, -.05, SILL - .025), chrome, seg=32)
g = group('crank', (.20, -.125, .30))
lathe([(0, 0), (.042, 0), (.042, .012), (.03, .02), (0, .022)], (0, 0, 0), chrome, rot=R90, parent=g)
tube([(0, -.022, 0), (.06, -.032, .028), (.135, -.036, .05)], .0095, chrome, g)
lathe([(0, 0), (.018, 0), (.021, .012), (.019, .045), (0, .05)], (.137, -.03, .051), paint('#3a2417', .35, Coat_Weight=.4), rot=R90, parent=g)

# what a kid would line up on the ledge
nesting_dolls((-.30, -.10, SILL - .022), heights=(.155, .108, .072), gap=.012, colors=('strawberry', 'ochre', 'leaf'))

# the front seat beside you
cushion((.62, .5, 1.05), (1.50, -.36, .22), cloth('#7d4a2c', 60, nap=.4), .45, rot=(0, 0, -.08), sub=5)
cushion((.40, .22, .24), (1.45, -.36, .90), cloth('#7d4a2c', 60, nap=.4), .5, rot=(0, 0, -.08), sub=5)

if dusk:
    world('#8d9880', .28)
    area((.9, 3.2, 2.4), (-.1, 0, .6), (1.6, 1.2), 150, '#ffdca4')
    area((-1.6, -2.4, 2.0), (0, 0, .7), (1.4, 1), 13, '#ffc890')
else:
    world('#efe6cf', .8)
    area((-1.8, 3.2, 2.2), (.1, 0, .6), (1.2, 1.2), 230, '#ffe2ae')
    area((-1.6, -2.4, 2.0), (0, 0, .7), (1.4, 1), 14, '#fff0d8')
camera((0, -2.6, 1.0), (0, 0, .97), lens=39)
render(out, W, H, samples, exposure=.25 if dusk else .1)
