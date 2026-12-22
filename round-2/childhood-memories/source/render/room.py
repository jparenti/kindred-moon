"""The room: hero wall, by afternoon and by lamplight.

python room.py <view> <time> <out.png> <width> <height> [samples]
view: wide | tall | lamp | portrait        time: day | night
"""
import sys

from props import *  # noqa: F401,F403

view, time, out, W, H = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
samples = int(sys.argv[6]) if len(sys.argv) > 6 else 64
night = time == 'night'
reset()
P = lambda n: art(f'prints/{n}.png')

# walls and floor
box((9, .1, 4), (0, .05, 2), paint('pine', .8, .09, 140), 0)
box((9, 5, .1), (0, -2.4, -.05), oak((1, 9, 9)), 0)
box((9, .02, .13), (0, -.01, .065), paint('#22392c', .5), .004)

# furniture
CAB = .72
flat_file((3.7, .46, CAB - .2), (-.95, -.25, .14), rows=3, cols=3)
for x in (-2.6, -1.4, -.2, .8):
    lathe([(0, 0), (.014, 0), (.024, .14), (0, .14)], (x, -.38, 0), walnut())
Z = CAB - .2 + .14 + .028

# on the cabinet, left to right: low things under the headline, tall things beside the lamp
books((-1.42, -.24, Z), [(.27, .19, .034, 'strawberry', -4), (.25, .18, .028, 'milk', 3), (.22, .165, .038, 'ochre', -2)])
nesting_dolls((-1.0, -.25, Z), heights=(.2, .145, .1), colors=('blush', 'strawberry', 'ochre'))
toy_wagon((-.60, -.30, Z), -12, 1.05)
vase((-.27, -.23, Z))
_, bz = books((.17, -.23, Z), [(.31, .22, .036, 'pine_deep', 2), (.29, .2, .03, 'blush', -3)])
moon_lamp((.17, -.23, Z + bz), .172, lit=night)
television((.70, -.24, Z), -8)

# on the wall
framed(P('strawberries'), .43, .56, (.60, 0, 1.80), oak((16, 16, 1.4)))
framed(P('sunrise'), .31, .40, (1.055, 0, 1.94), walnut())
framed(P('lemons'), .25, .32, (1.055, 0, 1.52), paint('milk', .5), mat_w=.032)
guitar((1.45, -.055, 1.42), (0, .03, 0), 1.0)
# round the corner: the frame that waits for a portrait
framed(None, .60, .74, (-2.86, 0, 1.60), oak((16, 16, 1.4)), border=.028)
framed(P('bird'), .25, .32, (-2.30, 0, 1.72), walnut(), mat_w=.032)

fig_tree((1.74, -.60, 0), 1.66, spread=1.4)

if night:
    world('#6f7a52', 1.15)
    area((-1.6, -4.5, 3.0), (0, 0, 1.2), (3.5, 2.5), 60, '#c0bf94')
    # what the globe gives off, so the wall behind it glows cleanly
    point((.17, -.42, Z + bz + .34), 52, '#ffc787', .14)
    point((.17, -.14, Z + bz + .40), 3.2, '#ffc787', .2)
    if view == 'portrait':
        point((-2.0, -.7, 1.0), 40, '#ffc787', .14)
else:
    world('#cdd2bd', 1.0)
    area((-3.2, -3.6, 2.7), (.2, 0, 1.1), (1.8, 1.8), 70, '#fff0d8')
    window_light((-4.3, -5.1, 3.35), (.62, 0, 1.30), art('gobo.png'), 5600, '#ffdaa6', angle=25, radius=.012, roll=-.10)
    if view == 'portrait':
        window_light((-7.2, -5.1, 3.35), (-2.45, 0, 1.52), art('gobo.png'), 3600, '#ffdaa6', angle=25, radius=.012, roll=-.10)

if view == 'wide':
    camera((0, -5.6, 1.36), (0, 0, 1.36), lens=50, shift=(0, -.012))
elif view == 'tall':
    camera((.36, -7, 1.93), (.36, 0, 1.93), lens=75)
elif view == 'portrait':
    camera((-2.72, -3.4, 1.60), (-2.72, 0, 1.60), lens=76)
else:
    camera((-.42, -2.1, 1.16), (.2, -.2, 1.06), lens=62, fstop=2.2, focus=(.17, -.3, 1.05))
render(out, W, H, samples, exposure=.2 if night else 0)
