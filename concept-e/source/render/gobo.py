"""Draw the window pattern that the sun throws on the wall: two sashes, blinds, a branch outside."""
import math
import random
import sys

from PIL import Image, ImageDraw, ImageFilter

S = 1400
im = Image.new('L', (S, S), 0)
d = ImageDraw.Draw(im)
x0, x1, y0, y1 = 250, 1150, 170, 1230
mid = (y0 + y1) // 2
for ya, yb in ((y0, mid - 16), (mid + 16, y1)):
    for xa, xb in ((x0, (x0 + x1) // 2 - 11), ((x0 + x1) // 2 + 11, x1)):
        d.rectangle((xa, ya, xb, yb), fill=255)
slat, gap = 25, 21
y = y0
while y < y1:
    d.rectangle((x0, y, x1, y + slat), fill=0)
    y += slat + gap
for x in (x0 + 150, x1 - 150):
    d.line((x, y0, x, y1), fill=90, width=5)
im = im.filter(ImageFilter.GaussianBlur(3.2))

leaves = Image.new('L', (S, S), 255)
d = ImageDraw.Draw(leaves)
random.seed(8)
for b in range(7):
    x, y, a = 1190 - b * 26, 180 + b * 105, math.radians(196 + random.uniform(-16, 16))
    for i in range(random.randint(9, 15)):
        nx, ny = x + 34 * math.cos(a), y - 34 * math.sin(a)
        d.line((x, y, nx, ny), fill=0, width=5)
        for side in (-1, 1):
            la = a + side * random.uniform(.6, 1.1)
            L, W = random.uniform(48, 74), random.uniform(11, 17)
            c, s = math.cos(la), math.sin(la)
            pts = []
            for k in range(13):
                t = k / 12
                pts.append((nx + c * L * t - s * W * math.sin(math.pi * t),
                            ny - s * L * t - c * W * math.sin(math.pi * t)))
            for k in range(13):
                t = 1 - k / 12
                pts.append((nx + c * L * t + s * W * math.sin(math.pi * t),
                            ny - s * L * t + c * W * math.sin(math.pi * t)))
            d.polygon(pts, fill=0)
        x, y = nx, ny
        a += random.uniform(-.16, .16)
leaves = leaves.filter(ImageFilter.GaussianBlur(7)).point(lambda v: 46 + v * 209 // 255)
black = Image.new('L', (S, S), 0)
Image.composite(im, black, leaves).save(sys.argv[1])
