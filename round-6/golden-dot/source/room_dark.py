"""Turns the light off in the room of "How it starts": the round light on the wall, the lamp, and what they shine on.
python room_dark.py <img folder>      (numpy, opencv, Pillow)

The page shows this picture first, and fades to the lit one when the moon arrives behind the wall. The bare wall comes from the
left half of the same picture, which is never lit; the furniture is put back in front of it, darker. Reads room.webp
and writes room-dark.webp and, cropped for phones, room-s-dark.webp, for both sets of colors.
Outlines are in pixels of room.webp (2800 x 1595), counted from X, Y."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from relight import lab, rgb, ss

IMG = sys.argv[1]
X, Y = 1500, 480
CIRCLE = (625, 560, 486)
SHADE = [(703, 465), (757, 463), (760, 458), (764, 463), (817, 465), (837, 566), (682, 566)]
NECK = [(751, 566), (770, 566), (770, 588), (764, 612), (755, 616), (755, 760), (741, 760), (741, 616), (728, 612), (728, 588), (751, 588)]
PLANT = [(280, 480), (300, 465), (335, 455), (336, 395), (380, 380), (380, 330), (460, 318), (515, 330), (560, 400), (560, 440), (605, 470), (600, 490), (560, 500), (560, 720), (340, 720), (280, 530)]
LIT_LEAF = [(538, 356), (552, 362), (566, 380), (568, 366), (580, 372), (600, 367), (623, 371), (616, 380), (596, 385), (622, 402), (610, 407), (584, 401), (566, 400), (550, 408), (545, 400), (562, 390)]
GREEN = [(108, 716), (116, 709), (133, 709), (131, 668), (140, 652), (160, 646), (305, 644), (322, 655), (340, 690), (352, 703), (470, 703), (492, 710), (500, 722), (502, 860), (510, 860), (510, 780), (520, 776), (522, 912), (508, 912), (508, 866), (488, 866), (486, 928), (472, 928), (470, 866), (441, 870), (441, 914), (430, 914), (430, 870), (402, 870), (400, 908), (390, 908), (390, 868), (330, 868), (328, 922), (318, 922), (316, 868), (304, 870), (290, 878), (288, 945), (278, 945), (276, 880), (150, 870), (148, 925), (138, 925), (136, 870), (110, 868)]
ORANGE = [(735, 735), (745, 715), (765, 706), (895, 700), (910, 670), (935, 645), (980, 636), (1080, 638), (1120, 650), (1140, 680), (1145, 705), (1165, 720), (1168, 745), (1152, 770), (1150, 915), (1060, 918), (930, 915), (800, 915), (785, 925), (762, 922), (764, 905), (752, 900), (753, 780), (737, 760)]
TABLE = [[(532, 768), (600, 764), (728, 766), (730, 780), (724, 788), (684, 793), (540, 789)], [(578, 785), (598, 785), (598, 916), (578, 916)], [(623, 785), (655, 785), (655, 920), (623, 920)], [(661, 785), (684, 785), (684, 916), (661, 916)], [(555, 740), (566, 736), (600, 735), (600, 772), (568, 772), (556, 758)], [(652, 735), (684, 735), (697, 740), (697, 756), (684, 772), (652, 772)], [(696, 906), (706, 893), (735, 888), (741, 880), (741, 750), (755, 750), (756, 908)]]
FLOOR = 870
SMALL = np.float32([[1.11179, 0, 1464.756], [0, 1.11179, 397.975]])                     # where room-s.webp is in room.webp

blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)


def shape(points, h, w, soft=.8):
    m = np.zeros((h * 2, w * 2), np.uint8)
    cv2.fillPoly(m, [np.int32([((x + X) * 2, (y + Y) * 2) for x, y in points])], 255)
    return blur(cv2.resize(m, (w, h), interpolation=cv2.INTER_AREA) / 255, soft)


for folder in ('', 'dusk'):
    o = lab(np.asarray(Image.open(os.path.join(IMG, folder, 'room.webp')).convert('RGB')).astype(np.float32) / 255).astype(np.float32)
    h, w = o.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    yy, xx = yy - Y, xx - X
    far = np.hypot(xx - CIRCLE[0], yy - CIRCLE[1]) / CIRCLE[2]

    # the bare wall, from the left, moved a little lighter or darker so that it meets the wall around the circle
    bare = np.roll(o, 1420, 1)
    bare[:, :1440] = o[:, :1440]
    leaves, shade, neck, bright = shape(PLANT, h, w, 6), shape(SHADE, h, w), shape(NECK, h, w), shape(LIT_LEAF, h, w)
    green, orange, wood = shape(GREEN, h, w), shape(ORANGE, h, w), np.maximum.reduce([shape(q, h, w) for q in TABLE])
    solid = np.maximum.reduce([shade, neck, bright, green, orange, wood])
    around = ((far > 1.16) & (yy < FLOOR - 6) & (blur(solid, 4) < .01)).astype(np.float32)
    gap = np.dstack([blur((o - bare)[..., i] * around, 90) for i in range(3)]) / np.maximum(blur(around, 90), .02)[..., None]
    wall = bare + (gap * ss(.0, .06, blur(around, 90))[..., None]) * (yy < FLOOR)[..., None]
    rug = bare + (o - bare) * np.float32([.3, .16, .16]) + np.float32([-.012, 0, 0])
    wall = np.where((yy >= FLOOR)[..., None], bare + (rug - bare) * ss(965, 955, yy)[..., None], wall)
    puff = np.clip(o[..., 0] - blur(o[..., 0], 9), 0, .14) * ss(565, 575, xx) * ss(692, 682, xx) * ss(655, 668, yy) * ss(738, 732, yy)      # the steam over the mugs
    wall[..., 0] += puff * .7
    here = np.maximum(ss(1.17, 1.10, far) * (yy < FLOOR), ss(-10, 30, xx) * (yy >= FLOOR))
    here = np.maximum(here, ss(60, 100, xx) * ss(1250, 1190, xx) * ss(600, 640, yy))

    # the plant, wherever it is darker than the light behind it
    clear = (far < .88) & (yy < 640) & (leaves < .01) & (solid < .01)
    terms = lambda x, y: np.stack([np.ones_like(x), x, y, x * y, x * x, y * y, x * x * y, y ** 3, x ** 3, x * y * y], -1)
    u, v = (xx - CIRCLE[0]) / 500, (yy - CIRCLE[1]) / 500
    pick = np.flatnonzero(clear)[::37]
    fit = np.linalg.lstsq(terms(u.flat[pick], v.flat[pick]), blur(o[..., 0], 3).flat[pick], rcond=None)[0]
    lit = terms(u, v) @ fit
    dark = float(np.percentile(o[..., 0][(leaves > .9) & (yy < 560)], 6))
    leaf = ss(.34, .70, (lit - blur(o[..., 0], .7)) / np.maximum(lit - dark, .08)) * leaves

    # everything the lamp shone on, without its light: darker, flatter, and a little of the green of the room
    L, ab = o[..., 0], o[..., 1:]
    dim = lambda l, c, k=0.: np.dstack([l, np.broadcast_to(np.float32(c), ab.shape) + ab * k])
    out = wall
    for m, thing in (
            (leaf, dim(np.minimum(L, dark + .10) * .94, (-.030, .012))),
            (bright, dim(.385 + (L - .8) * .35, (-.030, .022))),
            (neck, dim(.17 + L * .22, (-.006, .018), .1)),
            (shade, dim(.445 + (blur(L, 1) - .8) * .16 - .03 * ss(465, 566, yy), (.004, .040))),
            (wood, dim(np.minimum(L * .9, .16 + L * .38), (-.006, .008), .22)),
            (green, dim(np.minimum(L * .92, .20 + L * .42), (-.012, .004), .5)),
            (orange, dim(.14 + L * .33, (.016, .012), .28))):
        out = out + (thing - out) * m[..., None]
    out = o + (out - o) * here[..., None]
    im = (np.clip(rgb(out), 0, 1) * 255 + .5).astype(np.uint8)
    small = cv2.warpAffine(im, SMALL, (1200, 1077), flags=cv2.INTER_AREA | cv2.WARP_INVERSE_MAP)
    for name, q in (('room-dark', im), ('room-s-dark', small)):
        p = os.path.join(IMG, folder, name + '.webp')
        Image.fromarray(q).save(p, quality=58, method=6)
        print(p, os.path.getsize(p) // 1024, 'KB')
