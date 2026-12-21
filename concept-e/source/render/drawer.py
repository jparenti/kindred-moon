"""One drawer front for the questions page. python drawer.py <out.png> <width> <height>"""
import sys

from props import *  # noqa: F401,F403

out, W, H = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
reset()
h = .10
w = h * W / H
box((w + 1, .02, h + .2), (0, .012, 0), paint('#1c0f08', .9), 0)
box((w - .006, .02, h - .006), (0, 0, 0), walnut((.9, 16, 16)), .003)
x = w / 2 - .062
lathe([(.0165, 0), (.0165, .002), (.0145, .003), (0, .003)], (x, -.010, 0), metal(), rot=(pi / 2, 0, 0))
lathe(smooth_profile([(.005, 0), (.0055, .008), (.013, .014), (.0135, .019), (.008, .023), (0, .024)]), (x, -.012, 0), metal(), rot=(pi / 2, 0, 0))
world('#d9cfbb', .7)
area((-1.2, -1.6, 1.4), (0, 0, 0), (.8, .8), 60, '#ffe6c0')
cam = camera((0, -3, 0), (0, 0, 0))
cam.data.type = 'ORTHO'
cam.data.ortho_scale = w
render(out, W, H, 48, exposure=-.2)
