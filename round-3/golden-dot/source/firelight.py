"""Soften the light around the campfire at the top of the page, so it falls off across the grass instead of ending in a ragged edge.
python firelight.py <concept-c/assets/img> <round-3/golden-dot/assets/img>      reads and writes h_front.webp and h_ember.webp"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

SRC, OUT = sys.argv[1:3]
X, Y = 1688, 136                       # where the fire map sits on the front hill
e = np.asarray(Image.open(os.path.join(SRC, 'h_ember.webp')).convert('L')).astype(np.float32) / 255
f = np.asarray(Image.open(os.path.join(SRC, 'h_front.webp')).convert('RGBA')).astype(np.float32) / 255
h, w = e.shape
yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)

# the people, the fire and the edge of the ground, cut out of the old light
k = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (61, 61))
full = cv2.GaussianBlur(cv2.morphologyEx(np.minimum(e, .62), cv2.MORPH_CLOSE, k), (0, 0), 5)
ratio = np.clip(cv2.GaussianBlur(e, (0, 0), .7) / np.maximum(full, .05), 0, 1)
people = np.clip((ratio - .35) / .35, 0, 1)
n, lab, stat, _ = cv2.connectedComponentsWithStats((people < .5).astype(np.uint8))          # keep the figures, drop stray specks
keep = np.isin(lab, [i for i in range(1, n) if stat[i, cv2.CC_STAT_AREA] > 250]).astype(np.float32)
people = np.where(cv2.dilate(keep, np.ones((5, 5), np.uint8)) > 0, people, 1.0)
box = (xx > 199) & (xx < 338) & (yy > 186)
clear = np.where(box, people, 1.0) * np.clip((252 - yy) / 2, 0, 1)

# new light: one soft pool around the fire
cx, cy = 236, 246
r = np.hypot((xx - cx - 34) / 225, (yy - cy) / 165)
glow = .60 * np.exp(-(r / .62) ** 2) * np.clip((1.0 - r) * 3, 0, 1) + .22 * np.exp(-np.hypot((xx - 224) / 60, (yy - 238) / 50) ** 2)
new = np.clip(glow, 0, .66) * clear
core = np.clip((e - .7) / .15, 0, 1)
new = np.maximum(new, core * e)
figures = np.where(box, 1 - people, 0) * np.clip((253 - yy) / 2, 0, 1)
Image.fromarray((np.dstack([new, figures, 0 * new]) * 255).round().astype(np.uint8)).save(os.path.join(OUT, 'h_ember.webp'), lossless=True, method=6)      # red: light, green: the people by the fire

# the hillside behind the light: borrow grass from the slope to the left, and leave the people out so they are only there in the evening
x0, x1, y0, y1 = X - 10, X + w + 30, Y - 16, Y + 252
g = f[y0:y1, x0 - (x1 - x0):x0, :3]


def side(s):                                       # the average tone down one side, carried up past the crest where there is no hill
    p, al = s[..., :3], s[..., 3:]
    m = (p * (al > .9)).sum(1) / np.maximum((al > .9).sum(1), 1)
    first = int(np.argmax((al[..., 0] > .9).all(1)))
    m[:first + 6] = m[first + 6]
    return cv2.GaussianBlur(m, (1, 41), 0, borderType=cv2.BORDER_REPLICATE)[:, None]


a, b = side(f[y0:y1, x0 - 40:x0]), side(f[y0:y1, x1:x1 + 40])
t = np.linspace(0, 1, x1 - x0)[None, :, None]
t = t * t * (3 - 2 * t)
fill = np.clip(a * (1 - t) + b * t + (g - cv2.GaussianBlur(g, (0, 0), 6)) * .8, 0, 1)
mask = np.clip(np.arange(y1 - y0) / 60, 0, 1)[:, None] * np.clip(np.minimum(np.arange(x1 - x0), np.arange(x1 - x0)[::-1]) / 60, 0, 1)[None]
f[y0:y1, x0:x1, :3] = f[y0:y1, x0:x1, :3] * (1 - mask[..., None]) + fill * mask[..., None]
Image.fromarray((f * 255).round().astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'h_front.webp'), quality=86, method=6, exact=True)
