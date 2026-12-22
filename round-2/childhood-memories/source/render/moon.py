"""The moon outside the car window: NASA's map wrapped on a disc. python moon.py ../../assets/img/moon.webp"""
import pathlib
import sys

import numpy as np
from PIL import Image

N = 1200
tex = np.asarray(Image.open(pathlib.Path(__file__).with_name('moon.jpg')).convert('L'), float) / 255
h, w = tex.shape
y, x = np.mgrid[1:-1:N * 1j, -1:1:N * 1j]
r2 = x * x + y * y
z = np.sqrt(np.clip(1 - r2, 0, 1))
u = (np.arctan2(x, z) / (2 * np.pi) + .5) * (w - 1)
v = (.5 - np.arcsin(np.clip(y, -1, 1)) / np.pi) * (h - 1)
u0, v0 = np.floor(u).astype(int), np.floor(v).astype(int)
u1, v1 = np.minimum(u0 + 1, w - 1), np.minimum(v0 + 1, h - 1)
fu, fv = u - u0, v - v0
t = (tex[v0, u0] * (1 - fu) + tex[v0, u1] * fu) * (1 - fv) + (tex[v1, u0] * (1 - fu) + tex[v1, u1] * fu) * fv
lo, hi = np.percentile(t[r2 < .95], [2, 97])
t = np.clip((t - lo) / (hi - lo), 0, 1) ** .8
dark, light = np.array([214, 176, 118.]), np.array([255, 243, 216.])
rgb = (dark + (light - dark) * t[..., None]) * (.9 + .1 * z[..., None])
alpha = np.clip((1 - np.sqrt(r2)) * N / 2, 0, 1) * 255
im = Image.fromarray(np.dstack([rgb, alpha]).astype('uint8'), 'RGBA').resize((600, 600), Image.LANCZOS)
im.save(sys.argv[1], quality=86, method=6)
