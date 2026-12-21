"""Draw the flecks of light a mirror ball throws."""
import math
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

S = 1200
im = Image.new('L', (S, S), 26)
d = ImageDraw.Draw(im)
random.seed(3)
for ring in range(2, 15):
    R = ring * 46
    n = int(2 * math.pi * R / 74)
    for i in range(n):
        a = 2 * math.pi * i / n + ring * .37 + random.uniform(-.05, .05)
        x, y = S / 2 + R * math.cos(a), S / 2 + R * .92 * math.sin(a)
        s = 5 + ring * .75
        pts = []
        for u, v in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
            pts.append((x + math.cos(a) * u * s * .7 - math.sin(a) * v * s, y + math.sin(a) * u * s * .7 + math.cos(a) * v * s))
        d.polygon(pts, fill=random.choice((255, 220, 190, 120)))
im.filter(ImageFilter.GaussianBlur(2.4)).save(sys.argv[1])
