"""Relights the round-three opening picture for six lighter times of day.
The pictures it saves are the Midjourney style references for round four, and a preview of each palette.
usage: python relight.py OUT_DIR [look ...]      (numpy, scipy, Pillow)"""
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
A = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../round-3/golden-dot/assets/img/')
W, H = 1472, 824; K = W / 2944
def hexrgb(h): return np.array([int(h[i:i+2], 16) for i in (1, 3, 5)], np.float32) / 255
def lin(c): return np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4)
def unlin(c): c = np.clip(c, 0, 1); return np.where(c <= .0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - .055)
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]], np.float32)
M2 = np.array([[.2104542553, .7936177850, -.0040720468], [1.9779984951, -2.4285922050, .4505937099], [.0259040371, .7827717662, -.8086757660]], np.float32)
def lab(c): return np.cbrt(np.maximum(lin(c) @ M1.T, 0)) @ M2.T
I1, I2 = np.linalg.inv(M1).astype(np.float32), np.linalg.inv(M2).astype(np.float32)
def rgb(o): return unlin(((o @ I2.T) ** 3) @ I1.T)
def ss(a, b, v): t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def blur(a, s): return gaussian_filter(a.astype(np.float32), s, mode='nearest')
def ramp(t, cols, at=None):
    p = np.stack([lab(hexrgb(c)[None])[0] for c in cols]); at = np.linspace(0, 1, len(cols)) if at is None else at
    return np.stack([np.interp(t, at, p[:, i]) for i in range(3)], -1).astype(np.float32)
def layer(name, x, y):
    im = Image.open(A + name + '.webp').convert('RGBA'); s = K / .82
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS); c = Image.new('RGBA', (W, H)); c.paste(im, (round(x * K), round(y * K)))
    a = np.asarray(c).astype(np.float32) / 255; return lab(a[..., :3]), a[..., 3]
far, trees, front = layer('o_far', 0, 856), layer('o_trees', 920, 696), layer('o_front', 0, 1000)
R = np.random.default_rng(4); n = blur(R.normal(size=(H, W)), .75); n /= n.std(); n2 = blur(R.normal(size=(H, W)), 1.5); n2 /= n2.std(); grain = .75 * n + .5 * n2
Y, X = np.mgrid[0:H, 0:W].astype(np.float32); u, v = X / W, Y / H
moon = np.asarray(Image.open(A + 'moon.webp').convert('RGBA').resize((198, 198), Image.LANCZOS)).astype(np.float32) / 255

from PIL import ImageDraw
def poly(pts, soft=.8):
    im = Image.new('L', (W * 2, H * 2)); ImageDraw.Draw(im).polygon([(x / 900 * W * 2, y / 900 * W * 2) for x, y in pts], fill=255)
    return blur(np.asarray(im.resize((W, H), Image.LANCZOS)) / 255., soft)
house = poly([(597, 387), (636, 371), (655, 342), (674, 341), (676, 332), (682, 332), (683, 341), (752, 341), (766, 352), (779, 353), (805, 378), (805, 407), (597, 407)])
WOOD_D, WOOD_M = ['#372f26', '#7a6852', '#dcb78a'], ['#6a634f', '#b5a988', '#f6ead0']
LOOKS = {
  # sky: (where, color) from the top of the picture to the horizon; ramps go from shadow to light
  'dusk-apricot': dict(sky=[(0, '#6f8372'), (.26, '#929d86'), (.42, '#cbb08c'), (.53, '#eaa977'), (.6, '#eea271')], mist='#b9a685', far=['#7f8070', '#b39b7d', '#e9bc90'], trees=['#29392f', '#435645', '#a08f66'], front=['#2f4034', '#5b6d4e', '#c8a86e'], house=WOOD_D, sun=0, lamp=1),
  'dusk-blue': dict(sky=[(0, '#58708a'), (.26, '#7f94a5'), (.42, '#b4b8b2'), (.54, '#eac39d'), (.6, '#eeb98c')], mist='#7d8c94', far=['#637888', '#8f9ea5', '#d9c3aa'], trees=['#253340', '#3f5261', '#8d999b'], front=['#2d3c47', '#566a74', '#b5b8a2'], house=WOOD_D, sun=0, lamp=1),
  'dusk-clay': dict(sky=[(0, '#a3634d'), (.26, '#be7b5c'), (.42, '#da9e75'), (.54, '#eec08f'), (.6, '#f1ca9a')], mist='#b98a66', far=['#96664f', '#bb8766', '#ebbb8e'], trees=['#38362c', '#57513a', '#b5875a'], front=['#41462f', '#6f6e47', '#d0a268'], house=WOOD_D, sun=0, lamp=1),
  'morning-sage': dict(sky=[(0, '#869c8d'), (.26, '#a7b7a2'), (.42, '#cdd0b3'), (.54, '#f1dfb7'), (.6, '#f5e2b9')], mist='#cfd3b4', far=['#95a692', '#bdc6a9', '#f2e1b7'], trees=['#405646', '#677f64', '#c7c691'], front=['#4c6449', '#879566', '#eedb9a'], house=WOOD_M, sun=1, lamp=0),
  'morning-blue': dict(sky=[(0, '#7690a8'), (.26, '#9ab0be'), (.42, '#c5cfcf'), (.54, '#f3dfb9'), (.6, '#f7e0b4')], mist='#c3ced0', far=['#849bac', '#b0c0c6', '#f1e0c2'], trees=['#3b505c', '#617b82', '#c3cab2'], front=['#4a6355', '#849a7d', '#eedca4'], house=WOOD_M, sun=1, lamp=0),
  'morning-wheat': dict(sky=[(0, '#7f959d'), (.26, '#a3b1b0'), (.42, '#ccd0c1'), (.54, '#f2dcb1'), (.6, '#f6dda9')], mist='#cfd0b8', far=['#8d9d95', '#bac0a8', '#f2deb2'], trees=['#43533f', '#6c7a55', '#cfbd80'], front=['#7c6a3b', '#bb9854', '#f4db9c'], house=WOOD_M, sun=1, lamp=0),
}
def norm(L, a):
    lo, hi = np.percentile(L[a > .9], [2, 99.3]); return np.clip((L - lo) / (hi - lo), 0, 1)
def paint(k, moonat=(.81, .27), moon_on=True):
    s = LOOKS[k]; at = [p for p, _ in s['sky']]; o = ramp(v + .03 * (u - .5) * (1 if s['sun'] else -.6), [c for _, c in s['sky']], at)
    o[..., 0] += .020 * grain
    if s['sun']:      # low light at the left edge of the horizon
        g = np.exp(-(((u + .04) / .5) ** 2 + ((v - .56) / .2) ** 2)); t = lab(hexrgb('#fff0c4')[None])[0]; o += (t - o) * (g * .75)[..., None]
    if moon_on:       # a daytime moon: white, and its seas take the color of the sky
        d = moon.shape[0]; x0, y0 = round(moonat[0] * W - d / 2), round(moonat[1] * H - d / 2); mL = lab(moon[..., :3])[..., 0]; al = moon[..., 3]
        sea = 1 - norm(mL, al); sea = blur(sea, 1.2); q = o[y0:y0 + d, x0:x0 + d]; white = lab(hexrgb('#fdfbf4')[None])[0]
        cover = al * (1 - .34 * sea); m = q + (white - q) * cover[..., None]; m[..., 0] += .012 * grain[y0:y0 + d, x0:x0 + d]; o[y0:y0 + d, x0:x0 + d] = m
    mist = lab(hexrgb(s['mist'])[None])[0]
    for name, (c, a), g in (('far', far, .8), ('trees', trees, .72), ('front', front, .62)):
        t = norm(c[..., 0], a) ** g
        if name == 'front':
            warm = ss(.045, .11, c[..., 1]) * a; glow = blur(warm * (1 - house), 6); t = t * (1 - .45 * np.clip(blur(warm, 2), 0, 1))
            if s['sun']: t = np.clip(t + .30 * np.exp(-((u - .1) / .55) ** 2) * ss(.6, .75, v) * (1 - ss(.86, 1.0, v)), 0, 1)
        if s['sun'] and name == 'trees': t = np.clip(t + .22 * a * np.exp(-((v - (.62 - .3 * (u - .35))) / .09) ** 2), 0, 1)
        p = ramp(t, s[name])
        if name != 'front': p += (mist - p) * ((.5 if s['sun'] else .3) * ss(.50, .66, v) * (1 if name == 'far' else .8))[..., None]
        if name == 'front':
            th = norm(c[..., 0], a * (house > .9)); q = ramp(np.clip(th ** .7 + (.12 if s['sun'] else 0), 0, 1), s['house']); p += (q - p) * house[..., None]
            pane = house * ss(.62, .74, c[..., 0]) * ss(.03, .07, c[..., 1]); amber = lab(hexrgb('#ffc874' if s['lamp'] else '#fbe3ae')[None])[0]; p += (amber - p) * pane[..., None]
            if s['lamp']:
                hot = lab(hexrgb('#f3a55f')[None])[0]; p += (hot - p) * np.clip(glow * .85 + blur(warm * (1 - house), 22) * .8, 0, .8)[..., None] * (.45 + .55 * t)[..., None]
        p[..., 0] += .010 * grain; o += (p - o) * a[..., None]
    return np.clip(rgb(o), 0, 1)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for k in sys.argv[2:] or LOOKS: Image.fromarray((paint(k) * 255 + .5).astype(np.uint8)).save(f'{out}/light-{k}.jpg', quality=92); print(k)
