"""One compartment of the bookcase, seen dead on so that the pictures tile.

python shelf.py <keepsake> <rest|lit> <out.png> <width> <height> [samples]
"""
import sys

from props import *  # noqa: F401,F403

what, state, out, W, H = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
samples = int(sys.argv[6]) if len(sys.argv) > 6 else 40
lit = state == 'lit'
reset()

IW, IH, ID, T = .40, .545, .27, .013   # inner width, height, depth and half a board
WALL = dict(globe='#3f4a35', plant='#6a372c', dolls='#2a4334', disco='#4c3223', house='#283b33', clock='#6e4030', tapes='#77592f',
            rainbow='#33493a')[what]
back = paint(WALL, .75, .05, 90)
frame = walnut((16, 16, 1.4))
flat = walnut((1.4, 16, 16))
box((IW + .1, .02, IH + .1), (0, ID, IH / 2), back, 0)
for sx in (-1, 1):
    box((.004, ID, IH), (sx * (IW / 2 - .002), ID / 2, IH / 2), back, 0)
    box((2 * T, ID + .01, IH + .2), (sx * (IW / 2 + T), ID / 2 - .004, IH / 2), frame, .002)
box((IW, ID, .004), (0, ID / 2, IH - .002), back, 0)
box((IW + .1, ID + .012, 2 * T), (0, ID / 2 - .005, -T), flat, .002)
box((IW + .1, ID + .012, 2 * T), (0, ID / 2 - .005, IH + T), flat, .002)

Y = .125
if what == 'globe':
    snow_globe((0, Y, 0), .098)
elif what == 'plant':
    pot_plant((-.06, Y + .01, 0), r=.05, h=.08, scale=.92)
    pot_plant((.105, Y - .02, 0), pot='#c98a6a', r=.064, h=.105, empty=True)
elif what == 'dolls':
    nesting_dolls((0, Y, 0), heights=(.225, .165, .115, .075), gap=.004, colors=('strawberry', 'ochre', 'blush', 'leaf'))
elif what == 'disco':
    disco_ball((.062, Y + .01, .178), .086, IH)
elif what == 'house':
    toy_house((.01, Y + .015, 0), 1.16, True)
elif what == 'clock':
    alarm_clock((0, Y, 0), .088)
elif what == 'tapes':
    headphones((-.045, Y + .02, 0), 22)
    cassette((.112, Y - .05, 0), 'pine', 'milk', (0, 0, math.radians(-14)))
    cassette((.108, Y + .0, 0), 'milk', 'butter', (math.radians(-9), 0, math.radians(-4)))
elif what == 'rainbow':
    rainbow((0, Y, 0))

world('#d6cfbb', .75 if not lit else .4)
area((-.9, -1.6, 1.1), (0, .1, .2), (.9, .9), 12 if not lit else 5.5, '#f5e6cc')
if lit:
    area((0, .05, IH - .006), (0, .10, 0), (.30, .06), 3.4, '#ffdcae')
    area((.35, -.9, .75), (0, .1, .15), (.4, .4), 4.5, '#ffe6c4')
    if what == 'disco':
        window_light((.062, -1.5, .20), (.02, ID, .24), art('dots.png'), 62, '#ffe0b0', angle=13, radius=.0004)

camera((0, -2.6, IH / 2), (0, 0, IH / 2), lens=50)
cam = bpy.context.scene.camera
# frame exactly one bay: the inner size plus half a board on every side, measured at the front edge
fw = IW + 2 * T
cam.data.sensor_fit = 'HORIZONTAL'
cam.data.lens = 36 * 2.6 / fw
render(out, W, H, samples, exposure=.35 if lit else .1)
