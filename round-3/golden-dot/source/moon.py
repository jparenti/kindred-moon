"""The moon in the sky, painted the way the Midjourney pictures are: a flat, pale disc with a few soft
seas, all of it laid down as grain. The speckled light around it is drawn by halo() in js/scene.js.
python moon.py <img folder>     writes moon.webp"""
import os
import sys

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
PHOTO = os.path.join(HERE, '..', '..', '..', 'concept-e', 'source', 'render', 'moon.jpg')      # NASA's map of the near side, only used to place the seas
OUT = sys.argv[1]
N = 600                    # about twice the size it is shown at, so one speck stays about as large as in the pictures


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def col(s):
    return np.array([int(s[i:i + 2], 16) for i in (1, 3, 5)], np.float32)


def mix(a, b, t):
    return a + (b - a) * t[..., None]


def noise(n, sx, seed, sy=None):
    v = cv2.GaussianBlur(np.random.default_rng(seed).standard_normal((n, n)).astype(np.float32), (0, 0), sigmaX=sx, sigmaY=sy or sx)
    return v / v.std()


def seas(soft, closer=.80):
    """How dark the photo is at each point, blurred until only the big shapes are left (0 to 1). It is seen
    from a little closer, because a bright rim all the way around is what makes a disc look like a ball."""
    tex = cv2.GaussianBlur(cv2.imread(PHOTO, 0).astype(np.float32) / 255, (0, 0), soft)
    h, w = tex.shape
    y, x = np.mgrid[1:-1:N * 1j, -1:1:N * 1j].astype(np.float32)
    z = np.sqrt(np.clip(1 - x * x - y * y, 0, 1))
    u = ((np.arctan2(x, z) / (2 * np.pi) + .5) * (w - 1)).astype(np.float32)
    v = ((.5 - np.arcsin(np.clip(y, -1, 1)) / np.pi) * (h - 1)).astype(np.float32)
    o = cv2.remap(tex, u, v, cv2.INTER_CUBIC)
    lo, hi = np.percentile(o[x * x + y * y < .9], [3, 97])
    turn = cv2.getRotationMatrix2D((N / 2, N / 2), -18, 1 / closer)
    return 1 - cv2.warpAffine(np.clip((o - lo) / (hi - lo), 0, 1), turn, (N, N), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE)


y, x = np.mgrid[-1:1:N * 1j, -1:1:N * 1j].astype(np.float32) * (N / (N - 6))
r = np.hypot(x, y)
grain = noise(N, .8, 1) * .8 + noise(N, 1.7, 2) * .35
dark = seas(16) + noise(N, 8, 5) * .02 + noise(N, 3.4, 6) * .012 + grain * .10       # the grain decides where the ink lands
c = mix(col('#f5e7c4'), col('#ebd19a'), np.clip(ss(-.8, 1.1, x * .5 + y * .62) + grain * .14, 0, 1) * .9)      # honey toward the lower right, like the lit doorways
c = mix(c, col('#c8b07c'), ss(.32, .58, dark) * .82)
c = mix(c, col('#a59760'), ss(.62, .85, dark) * .42)
c = c * (1 + np.where(grain > 0, grain * .5, grain)[..., None] * .075)                # more dark flecks than light ones
a = np.clip((1 - r) * N / 2 / 2 + .5 + noise(N, 1.4, 7) * .45, 0, 1)
Image.fromarray(np.dstack([c, a * 255]).clip(0, 255).astype(np.uint8), 'RGBA').save(os.path.join(OUT, 'moon.webp'), quality=82, method=6)
