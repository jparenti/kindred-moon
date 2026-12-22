"""The moon in the sky: NASA's photograph of the near side, softened, in cream with ochre seas so it never reads as a sun.
python moon.py <img folder>     writes moon.webp"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PHOTO = os.path.join(HERE, '..', '..', '..', 'concept-e', 'source', 'render', 'moon.jpg')
N = 1400
tex = cv2.imread(PHOTO, 0).astype(np.float32) / 255
h, w = tex.shape
y, x = np.mgrid[1:-1:N * 1j, -1:1:N * 1j].astype(np.float32)
r2 = x * x + y * y
r, z = np.sqrt(r2), np.sqrt(np.clip(1 - r2, 0, 1))


def tone(soft):
    """The photo wrapped onto a ball and stretched to use the full range."""
    t = cv2.GaussianBlur(tex, (0, 0), soft)
    u = ((np.arctan2(x, z) / (2 * np.pi) + .5) * (w - 1)).astype(np.float32)
    v = ((.5 - np.arcsin(np.clip(y, -1, 1)) / np.pi) * (h - 1)).astype(np.float32)
    o = cv2.remap(t, u, v, cv2.INTER_CUBIC)
    lo, hi = np.percentile(o[r2 < .9], [3, 97])
    turn = cv2.getRotationMatrix2D((N / 2, N / 2), -18, 1)
    return cv2.warpAffine(np.clip((o - lo) / (hi - lo), 0, 1), turn, (N, N), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


def noise(size, seed):
    n = cv2.GaussianBlur(np.random.default_rng(seed).standard_normal((N, N)).astype(np.float32), (0, 0), size)
    return n / n.std()


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def mix(a, b, t):
    return a + (b - a) * t[..., None]


def col(s):
    return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


broad, fine = tone(8.0), tone(2.2)
grain = noise(.9, 1) * .6 + noise(2.2, 2) * .4
sea = ss(.26, .92, np.clip(1 - broad, 0, 1) ** 1.15 + grain * .05)
rgb = mix(col('#fdf3d6'), col('#d9b27a'), sea * .78)
rgb = mix(rgb, col('#fffaf0'), np.clip((fine - .62) * 1.5, 0, 1) * .55)
rgb = mix(rgb, col('#c49a62'), np.clip(.40 - fine, 0, 1) * .55)
shade = ss(.15, 1.0, np.clip(x * .62 - y * .55, -1, 1) * .75 + .35 * r ** 3)       # the light falls off toward the lower right
rgb = mix(rgb, col('#c79a5c'), np.clip(shade + grain * .09, 0, 1) * .42 * ss(0, .5, shade)) + grain[..., None] * 2.2
alpha = np.clip((1 - r) * N / 2 - 1, 0, 1) * 255
Image.fromarray(np.dstack([rgb, alpha]).clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(sys.argv[1], 'moon.webp'), quality=84, method=6)
