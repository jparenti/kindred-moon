"""How it starts: two chairs, two mugs, a lamp, cut out so the gold moon can sit behind them.
python chairs.py out.png [scale] [samples]"""
from evening import *  # noqa: F401,F403

out, k, samples = sys.argv[1], float(sys.argv[2]) if len(sys.argv) > 2 else 1, int(sys.argv[3]) if len(sys.argv) > 3 else 96
evening(sky=.75, glow_=2.4, moon=1.3)

lathe([(0, .012), (1.42, .012), (1.44, .006), (1.42, 0), (0, 0)], (0, -.95, 0), cloth('#d8b981', 0, 'X', .6, 220), seg=128)
for rr, col in ((1.30, 'milk'), (1.24, '#d8b981'), (.92, 'milk'), (.88, '#6f7d4b')):
    lathe([(0, 0), (rr, 0)], (0, -.95, .0126 + (1.44 - rr) * .002), cloth(col, 0, 'X', .6, 220), seg=128)
armchair((-.86, -.86, 0), 27, '#5f7444', 1)
armchair((.86, -.86, 0), -27, '#c0693c', 7)
# a folded blanket over the arm of the terracotta chair
for i, c in enumerate(('#efe0bd', '#d9a54f', '#efe0bd')):
    cushion((.30 - .02 * i, .26, .05), (1.27, -1.12 + .11 * i, .665), cloth(c, 0), .35, rot=(0, math.radians(-4), math.radians(-27)))
lathe([(0, 0), (.17, 0), (.175, .012), (.03, .03), (.022, .06), (.022, .46), (.05, .485), (.24, .49), (.245, .5), (.245, .515), (.24, .52), (0, .52)], (0, -.70, 0), walnut())
mug((-.10, -.78, .52), 'milk', math.radians(200))
mug((.11, -.76, .52), '#b9573a', math.radians(-20))
# floor lamp, left
x, y = -1.32, -.18
lathe([(0, 0), (.16, 0), (.165, .015), (.02, .03), (.013, .05), (.013, 1.5), (0, 1.5)], (x, y, 0), metal('brass', .5))
shade, b = principled('#f2d49a')
b.inputs['Emission Color'].default_value = rgb('#ffb45a')
b.inputs['Emission Strength'].default_value = .42
lathe([(.25, 1.42), (.255, 1.42), (.16, 1.74), (.155, 1.74), (.25, 1.42)], (x, y, 0), shade)
point((x, y, 1.40), 16, '#ffc06a', .1)
point((x, y, 1.80), 6, '#ffc06a', .1)
fig_tree((1.42, -.30, 0), 1.62, 5, '#b5603f', (.02, 0), 1.0)

ortho((0, -.9, .83), 3.5, 9, 20)
render(out, int(1800 * k), int(1230 * k), samples)
