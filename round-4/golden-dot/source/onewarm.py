"""One cold color, one warm spot: recolors two pictures into six palettes for round four.
fire-*: the brand's hills illustration. house-*: the round-three opening picture.
usage: python onewarm.py OUT_DIR HILLS.png [moon]      (numpy, scipy, Pillow)"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import relight as r
from relight import np, Image, lab, rgb, hexrgb, ss, blur, ramp, norm, W, H, u, v, grain
# land and sky run through one ramp of a single color. fire: rim of the light, light, core
P = {
  'ink':      dict(land=['#060e17', '#11293c', '#26506e', '#5186a8', '#aac9d9'], sky=['#1c4464', '#477ea1'], fire=['#7c2414', '#e8541f', '#ff8a3c', '#ffe2a8'], dark='#060b10'),
  'snow':     dict(land=['#43698a', '#7099b6', '#a3c2d5', '#cfdfe9', '#f1f6f8'], sky=['#5a88aa', '#a2c2d5'], fire=['#c98a78', '#ea6a34', '#fb8432', '#ffe6ae'], dark='#15293a'),
  'pine':     dict(land=['#080f0b', '#172a1f', '#30503c', '#628569', '#bccfb7'], sky=['#254a37', '#527d61'], fire=['#74261a', '#e0502a', '#fb7f45', '#ffdfae'], dark='#050b08'),
  'frost':    dict(land=['#546859', '#849b88', '#b2c1af', '#d6ddd0', '#f4f6ed'], sky=['#718d79', '#b3c5b3'], fire=['#c08a74', '#dc5a34', '#f3773c', '#ffe2b2'], dark='#1a2a22'),
  'charcoal': dict(land=['#0c0d0e', '#202224', '#44474a', '#7c8081', '#d1d0ca'], sky=['#35383a', '#6d7272'], fire=['#6a3a14', '#dc7c1f', '#f9a53c', '#fff0c0'], dark='#070707'),
  'fog':      dict(land=['#5f676a', '#8d9698', '#b4bbbc', '#d3d7d6', '#f0f0ec'], sky=['#858f92', '#b9c1c1'], fire=['#bd8b78', '#e2602c', '#f67d30', '#ffe4ac'], dark='#1f2325'),
}
LIGHT = ('snow', 'frost', 'fog')
one = lambda h: lab(hexrgb(h)[None])[0]
def put_moon(o, at, size=.135, dim=.30):
    m = Image.open(r.A + 'moon.webp').convert('RGBA'); d = round(size * W); m = np.asarray(m.resize((d, d), Image.LANCZOS)).astype(np.float32) / 255
    x0, y0 = round(at[0] * W - d / 2), round(at[1] * H - d / 2); q = o[y0:y0 + d, x0:x0 + d]; sea = blur(1 - norm(lab(m[..., :3])[..., 0], m[..., 3]), 1.2)
    q += (one('#fdfbf4') - q) * (m[..., 3] * (1 - dim * sea))[..., None]; q[..., 0] += .012 * grain[y0:y0 + d, x0:x0 + d]
def fire(k, src, moon=False):
    p = P[k]; im = Image.open(src).convert('RGB').crop((14, 12, 2386, 12 + round(2372 * H / W))); a = np.asarray(im.resize((W, H), Image.LANCZOS)).astype(np.float32) / 255
    s = W / 2372; m = np.exp(-np.clip((np.hypot((r.X / s) - (1666 - 14), (r.Y / s) - (248 - 12)) - 106) / 8, 0, 9) ** 2); o = lab(a)
    o = o * (1 - m[..., None]) + np.roll(o, round(-330 * s), 1) * m[..., None]                       # the painted moon comes out
    L = o[..., 0]; B = blur(L, 4); a0, a1 = round(.22 * H), round(.45 * H); g = np.diff(B, axis=0)[a0:a1]; edge = np.argmin(g, 0) + a0
    edge = np.median(np.stack([np.roll(edge, d) for d in range(-9, 10)]), 0); sky = ss(1.5, -1.5, r.Y - edge[None])
    t = np.clip((L - .10) / .66, 0, 1) ** (.8 if k in LIGHT else 1); c = ramp(t, p['land'])
    top = L[:40].mean(); q = np.clip((blur(L, 30) - top) / .22, 0, 1); q = ramp(np.clip(q + (L - blur(L, 30)) * 3.2, 0, 1), p['sky']); c += (q - c) * sky[..., None]
    near = np.exp(-(((u - .757) / .085) ** 2 + ((v - .835) / .075) ** 2))
    A1 = np.clip(o[..., 1], 0, None) * ss(.66, .72, v); soft = blur(A1, 5); heat = np.clip((.55 * A1 + .45 * soft) / .135, 0, 1)      # how warm it is, with the speckle kept
    f = ramp(np.clip(heat * .8 + .9 * np.clip(L - .62, 0, .4), 0, 1), p['fire'], [0, .42, .8, 1]); f[..., 0] += .03 * grain * (1 - heat); c += (f - c) * np.clip(heat * 1.5, 0, 1)[..., None]
    c += (one(p['fire'][1]) - c) * (.38 * near * ss(.12, .5, t) * (1 - heat) * (1.0 if k in LIGHT else .7))[..., None]
    figs = ss(.30, .22, L) * ss(.0, .5, near) * ((u > .712) & (u < .768) & (v > .818) & (v < .868)); figs = blur(figs, .6); c += (one(p['dark']) - c) * np.clip(figs, 0, 1)[..., None]
    if moon: put_moon(c, (.695, .16), .10)
    return rgb(c)
def house(k, moon=False):
    p = P[k]; o = ramp(np.clip(v / .62, 0, 1), p['sky']); o[..., 0] += .021 * grain; dk, lt = one(p['dark']), k in LIGHT
    if moon: put_moon(o, (.81, .27))
    L5 = p['land']; ramps = dict(far=[L5[1], L5[2], L5[3]] if not lt else [L5[1], L5[2], L5[3]], trees=[L5[0], L5[1], L5[2]], front=[L5[0], L5[1], L5[3]] if not lt else [L5[1], L5[3], L5[4]])
    haze = one(p['sky'][1])
    for name, (c, a), g in (('far', r.far, .9), ('trees', r.trees, .9), ('front', r.front, .7)):
        t = norm(c[..., 0], a) ** g
        if name == 'front': warm = ss(.045, .11, c[..., 1]) * a; t = t * (1 - .5 * np.clip(blur(warm, 2), 0, 1))
        q = ramp(t, ramps[name])
        if name != 'front': q += (haze - q) * ((.45 if lt else .30) * ss(.50, .68, v) * (1 if name == 'far' else .5))[..., None]
        if name == 'front':
            hs = r.house; th = norm(c[..., 0], a * (hs > .9)); w = ramp(np.clip(th ** .8, 0, 1), [p['dark'], L5[0], L5[1] if not lt else L5[0]]); q += (w - q) * hs[..., None]
            pane = hs * ss(.60, .72, c[..., 0]) * ss(.03, .07, c[..., 1]); lit = hs * ss(.03, .085, c[..., 1]); f = ramp(np.clip(c[..., 0] * 1.35 - .12, 0, 1), p['fire'][1:])
            q += (f - q) * lit[..., None]; q += (one(p['fire'][3]) - q) * pane[..., None]
            out = warm * (1 - hs); glow = np.clip(blur(out, 3) * .9 + blur(out, 16) * 1.1 + blur(out, 40) * 1.3, 0, 1); halo = blur(pane, 7) * 1.6 + blur(pane, 22) * 2.2
            q += (one(p['fire'][2]) * .5 + one(p['fire'][1]) * .5 - q) * np.clip(glow * (.35 + .75 * t) + .55 * np.clip(halo, 0, 1), 0, .95)[..., None]
        q[..., 0] += .010 * grain; o += (q - o) * a[..., None]
    return rgb(o)
def job(a):
    n, k, out, src, moon = a; im = fire(k, src, moon) if n == 'fire' else house(k, moon)
    Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/one-{n}-{k}.jpg', quality=92)
if __name__ == '__main__':
    from multiprocessing import Pool
    out, src, moon = sys.argv[1], sys.argv[2], len(sys.argv) > 3; os.makedirs(out, exist_ok=True)
    with Pool(3) as pool: pool.map(job, [(n, k, out, src, moon) for k in P for n in ('fire', 'house')], chunksize=2)
