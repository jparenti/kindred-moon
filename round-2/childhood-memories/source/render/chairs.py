"""Two chairs and a lamp. python chairs.py <day|night> <out.png> <width> <height> [samples] [tall]"""
import sys

from props import *  # noqa: F401,F403

time, out, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
samples = int(sys.argv[5]) if len(sys.argv) > 5 else 64
tall = 'tall' in sys.argv
night = time == 'night'
reset()
box((9, .1, 4), (0, .05, 2), paint('#d8b48c', .8, .1, 140), 0)
box((9, .025, .15), (0, -.012, .075), paint('#ead9bb', .5), .004)
box((12, 5, .02), (0, -2.4, -.04), paint('#2a1a10', .9), 0)
for i in range(22):
    box((3.2, .138, .03), (-3.2 + 3.2 * (i % 2) * .5, -.07 - i * .14, -.015), oak((1, 9, 9)), .002)
    box((3.2, .138, .03), (.02 + 3.2 * (i % 2) * .5, -.07 - i * .14, -.015), oak((1, 9, 9)), .002)
    box((3.2, .138, .03), (3.24 + 3.2 * (i % 2) * .5, -.07 - i * .14, -.015), oak((1, 9, 9)), .002)
lathe([(0, .012), (1.06, .012), (1.075, .006), (1.06, 0)], (0, -1.0, 0), cloth('milk', 0, 'X', .6, 220), seg=128)
for rr, col in ((.93, 'pine'), (.90, 'milk')):
    lathe([(0, 0), (rr, 0)], (0, -1.0, .0126 + (.0004 if col == 'milk' else 0)), cloth(col, 0, 'X', .6, 220), seg=128)

armchair((-.82, -.86, 0), 27, '#c27a2e', 1)
armchair((.82, -.86, 0), -27, '#40573b', 7, pillow='blush')
lathe([(0, 0), (.15, 0), (.155, .012), (.03, .03), (.022, .06), (.022, .46), (.05, .485), (.2, .49), (.205, .5), (.205, .515), (.2, .52), (0, .52)],
      (0, -.62, 0), walnut())
moon_lamp((0, -.58, .52), .145, lit=night)
mug((-.115, -.73, .52), 'milk', math.radians(200))
mug((.12, -.72, .52), 'strawberry', math.radians(-20))
framed(art('prints/bird.png'), .42, .54, (0, 0, 1.66), oak((16, 16, 1.4)))

if night:
    world('#5a4a40', .5)
    area((-1.6, -4.5, 3.0), (0, 0, .8), (3.5, 2.5), 24, '#b79a84')
    point((0, -.86, .92), 26, '#ffc787', .14)
    point((0, -.30, .95), 4.5, '#ffc787', .25)
else:
    world('#dcd0bd', .85)
    area((-3.2, -3.6, 2.7), (.2, 0, .8), (1.8, 1.8), 70, '#fff0d8')
    window_light((-4.1, -4.9, 3.2), (.25, 0, 1.12), art('gobo.png'), 4600, '#ffdcae', angle=26, radius=.012, roll=-.10)
if tall:
    camera((0, -5.4, 1.18), (0, 0, 1.18), lens=51)
else:
    camera((0, -5.4, 1.12), (0, 0, .90), lens=52)
render(out, W, H, samples, exposure=.2 if night else 0)
