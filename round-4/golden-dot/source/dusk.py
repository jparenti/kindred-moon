"""Pink and blue dusk skies over dark green land, with warm lights: recolors the round-three pictures for round four.
The skies follow four reference photos; the blue and the pink meet in a neutral gray, never in purple.
usage: python dusk.py OUT_DIR PICTURES_DIR [moon]      (numpy, scipy, opencv, Pillow; PICTURES_DIR holds teens.png and families.png)"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import cv2, relight as r
from relight import np, Image, lab, rgb, hexrgb, ss, blur, ramp, norm
one = lambda h: lab(hexrgb(h)[None])[0]
S = {   # sky from the top (0) to the horizon (1), then land from shadow to light
  'rose':   dict(sky=[(0, '#7793ad'), (.22, '#98a7b2'), (.42, '#c2b3ae'), (.60, '#dba89a'), (.76, '#cf8f88'), (.87, '#a89891'), (1, '#648698')], far=['#48646f', '#68858f', '#9ba5a0'], haze='#7d9097'),
  'pale':   dict(sky=[(0, '#9fb4c6'), (.22, '#bfc7ca'), (.42, '#ddd2c6'), (.60, '#ecc9b4'), (.76, '#e3a898'), (.87, '#b9aba2'), (1, '#6c909f')], far=['#587783', '#7c98a1', '#b7b5aa'], haze='#93a5a9'),
  'clouds': dict(sky=[(0, '#5e88ab'), (.30, '#7ba0b8'), (.55, '#98b1bd'), (.78, '#b4b5b6'), (1, '#c3aaa3')], far=['#4a6a7a', '#708c98', '#a9aaa2'], haze='#8b9da3', clouds='#eab7a6'),
  'deep':   dict(sky=[(0, '#4f6d88'), (.22, '#728490'), (.42, '#9a8f88'), (.60, '#bd8a78'), (.76, '#b06e69'), (.87, '#7d6d69'), (1, '#425b69')], far=['#2d434f', '#465e68', '#767870'], haze='#536670'),
}
TREES, FIELD, WALL = ['#0b1813', '#1a3226', '#3b5a45'], ['#0f1f17', '#24402f', '#6f8260'], ['#0a1611', '#1c3528', '#456650']
AMBER, FLAME, CORE = one('#f2a24c'), one('#ee7436'), one('#ffe3a4')
def noise(h, w, seed=4):
    R = np.random.default_rng(seed); a = blur(R.normal(size=(h, w)), .75); b = blur(R.normal(size=(h, w)), 1.5); return .75 * a / a.std() + .5 * b / b.std()
def sky(k, h, w, horizon, g):
    s = S[k]; v = np.mgrid[0:h, 0:w][0].astype(np.float32) / h; t = np.clip(v / horizon, 0, 1); o = ramp(t, [c for _, c in s['sky']], [p for p, _ in s['sky']])
    if 'clouds' in s:      # long flat streaks, lit pink from below
        R = np.random.default_rng(11); f = sum(a * (lambda q: q / q.std())(cv2.GaussianBlur(R.normal(size=(h, w)).astype(np.float32), (0, 0), sigmaX=sx * w, sigmaY=sy * h)) for a, sx, sy in ((1, .13, .016), (.6, .05, .007), (.3, .016, .003)))
        c = ss(.35, 1.7, f) * ss(.02, .30, t) * (.55 + .45 * t); o += (one(s['clouds']) - o) * (.85 * c)[..., None]
    o[..., 0] += .020 * g; return o
def moon(o, at, d):
    m = np.asarray(Image.open(r.A + 'moon.webp').convert('RGBA').resize((d, d), Image.LANCZOS)).astype(np.float32) / 255; h, w = o.shape[:2]; x0, y0 = round(at[0] * w - d / 2), round(at[1] * h - d / 2)
    q = o[y0:y0 + d, x0:x0 + d]; mL = norm(lab(m[..., :3])[..., 0], m[..., 3]); c = ramp(mL, ['#e6c98f', '#f7e6b8', '#fdf3d3']); q += (c - q) * m[..., 3:4]
def farm(k, mo):
    H, W, u, v, g = r.H, r.W, r.u, r.v, r.grain; s = S[k]; o = sky(k, H, W, .585, g)
    if mo: moon(o, (.79, .27), 172)
    for name, (c, a), gm in (('far', r.far, .9), ('trees', r.trees, .85), ('front', r.front, .75)):
        t = norm(c[..., 0], a) ** gm
        if name == 'front': warm = ss(.045, .11, c[..., 1]) * a; t = t * (1 - .5 * np.clip(blur(warm, 2), 0, 1))
        q = ramp(t, {'far': s['far'], 'trees': TREES, 'front': FIELD}[name])
        if name != 'front': q += (one(s['haze']) - q) * ((.45 if name == 'far' else .16) * ss(.50, .68, v))[..., None]
        if name == 'front':
            hs = r.house; q += (ramp(np.clip(norm(c[..., 0], a * (hs > .9)) ** .7, 0, 1), WALL) - q) * hs[..., None]
            pane = hs * ss(.60, .72, c[..., 0]) * ss(.03, .07, c[..., 1]); lit = hs * ss(.03, .085, c[..., 1]); f = ramp(np.clip(c[..., 0] * 1.35 - .12, 0, 1), ['#9a4a22', '#ee8a3e', '#ffe0a0'])
            q += (f - q) * lit[..., None]; q += (CORE - q) * pane[..., None]
            out = warm * (1 - hs); glow = np.clip(blur(out, 3) * .7 + blur(out, 16) * 1.1 + blur(out, 40) * 1.6, 0, 1); near = np.clip(blur(pane, 7) * 2.4 + blur(pane, 24) * 4.2 + blur(pane, 60) * 4, 0, 1)
            q += (AMBER * .6 + FLAME * .4 - q) * np.clip(glow * (.30 + .8 * t) + .62 * near, 0, .94)[..., None]
        q[..., 0] += .010 * g; o += (q - o) * a[..., None]
    return rgb(o)
def cut(im, boxes, bg):      # which part of a square picture is sky
    n = 512; s = cv2.resize(im, (n, n), interpolation=cv2.INTER_AREA); s = cv2.bilateralFilter(s, 7, 40, 5); m = np.full((n, n), cv2.GC_PR_BGD, np.uint8)
    for (x0, y0, x1, y1), val in boxes: m[int(y0 * n):int(y1 * n), int(x0 * n):int(x1 * n)] = val
    cv2.grabCut(s, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 5, cv2.GC_INIT_WITH_MASK); f = ((m == 1) | (m == 3)).astype(np.float32); return f
def square(k, name, src, mo, N=1024):
    im = cv2.resize(cv2.cvtColor(cv2.imread(f'{src}/{name}.png'), cv2.COLOR_BGR2RGB), (N, N), interpolation=cv2.INTER_AREA); o = lab(im.astype(np.float32) / 255); L, A, B = o[..., 0], o[..., 1], o[..., 2]
    Y, X = np.mgrid[0:N, 0:N].astype(np.float32) / N; g = noise(N, N); Ls = blur(L, 3)
    if name == 'teens': hz = .715; f = MASK[name]
    else: hz = .60; f = MASK[name]
    land = f; n = sky(k, N, N, hz, g)
    if mo: moon(n, (.80, .23) if name == 'teens' else (.30, .33), 128)
    row = np.median(np.where(X < .22, Ls, np.nan)[:, :int(.22 * N)], 1)[:, None]; 
    if name == 'teens':      # a soft glow, then the bulbs, the wire and the poles themselves
        box = ss(.350, .358, X) * ss(.625, .617, X) * ss(.440, .452, Y) * ss(.70, .69, Y); glow = np.clip(blur(L, 9) - row - .02, 0, 1) * np.exp(-(((X - .49) / .15) ** 2 + ((Y - .495) / .07) ** 2))
        n += (one('#ffcf8a') - n) * np.clip(glow * 2.0, 0, .55)[..., None]; fine = np.clip(blur(L, .7) - blur(L, 9), 0, 1) * box * ss(.75, .66, Y); n += (one('#ffe2a6') - n) * np.clip(ss(.05, .20, fine) + ss(.70, .86, blur(L, 1.2)) * box * ss(.54, .52, Y), 0, 1)[..., None] * (1 - land)[..., None]
    warm = np.clip(ss(.020, .062, A) + ss(.055, .10, B) * ss(.45, .7, L), 0, 1); t = np.clip((L - .10) / .50, 0, 1) ** .8
    q = ramp(t, FIELD if name == 'teens' else TREES); keep = o.copy(); keep[..., 0] = np.clip(L * 1.10 + .02, 0, .97); keep[..., 1:] *= 1.18
    if name == 'teens':      # the warm light belongs to the bulbs, so it fades out along the grass
        fall = np.where(Y > .735, np.exp(-(((X - .47) / .25) ** 2 + ((Y - .75) / .06) ** 2)), 1); hills = ss(.755, .735, Y) * np.clip(ss(.345, .30, X) + ss(.795, .815, X), 0, 1); warm = warm * fall * (1 - hills)
        t2 = np.clip((L - .15) / .45, 0, 1); h2 = ramp(t2, S[k]['far']) * .4 + ramp(t2, TREES) * .6; q += (h2 - q) * hills[..., None]
    else:
        body = np.zeros((N, N), np.uint8); cv2.fillPoly(body, [(np.array([(.285, .82), (.29, .74), (.315, .70), (.325, .665), (.355, .665), (.37, .70), (.41, .67), (.435, .67), (.445, .71), (.50, .73), (.505, .75), (.55, .75), (.57, .71), (.60, .71), (.61, .74), (.625, .675), (.65, .675), (.70, .75), (.70, .82)]) * N).astype(np.int32)], 1); hill = ss(.765, .75, Y) * ss(.722, .715, X) * (1 - blur(body.astype(np.float32), 2)); h2 = ramp(t, ['#16291f', '#2c4a38', '#5f7a60']); q += (h2 - q) * hill[..., None]
    q += (keep - q) * warm[..., None]; q[..., 0] += .008 * g
    n += (q - n) * land[..., None]; return rgb(n)
def street(k, mo):
    H, W = r.H, r.W; g = r.grain; hz = .74; o = sky(k, H, W, hz, g); v = r.v
    if mo: moon(o, (.77, .23), 172)
    def put(name, sc, x, bottom, f):
        im = Image.open(r.A + name + '.webp').convert('RGBA'); im = im.resize((round(im.width * sc), round(im.height * sc)), Image.LANCZOS); c = Image.new('RGBA', (W, H)); c.paste(im, (round(x), round(bottom * H - im.height))); a = np.asarray(c).astype(np.float32) / 255; q = f(lab(a[..., :3])); o[:] = o + (q - o) * a[..., 3:4]
    put('d_far', 1.25, -20, .80, lambda c: ramp(norm(c[..., 0], np.ones((H, W))), S[k]['far'])); 
    o += (one('#16291f') - o) * ss(.868, .885, v)[..., None]      # the hedges behind the gaps
    def houses(c):
        L, A, B = c[..., 0], c[..., 1], c[..., 2]; w = np.clip(ss(.045, .085, A) + ss(.075, .11, B) * ss(.5, .7, L), 0, 1); wide = np.clip(w + .35 * blur(w, 9), 0, 1); q = ramp(np.clip((L - .08) / .72, 0, 1), ['#08130e', '#1e3a2b', '#54735a', '#a9b295']); keep = c.copy(); keep[..., 0] = np.clip(L * 1.06, 0, .96); keep[..., 1:] *= 1.12; return q + (keep - q) * wide[..., None]
    put('d_street2', .56, -60, .985, houses)
    grass = ss(.90, .97, v); o += (one('#0d1a14') - o) * grass[..., None]; o[..., 0] += .008 * g; return rgb(o)
PR, FG, BG = cv2.GC_PR_FGD, cv2.GC_FGD, cv2.GC_BGD
MASK = {}
def masks(src):
    n = 512
    im = cv2.cvtColor(cv2.imread(f'{src}/teens.png'), cv2.COLOR_BGR2RGB)
    m = cut(im, [((0, 0, 1, .52), BG), ((.36, .53, .56, .75), PR), ((.55, .55, .80, .75), PR), ((.38, .60, .54, .73), FG), ((.62, .62, .78, .70), FG), ((0, .75, 1, 1), FG), ((0, .69, .33, .75), PR), ((.81, .69, 1, .75), PR), ((0, .50, .32, .66), BG), ((.82, .50, 1, .66), BG)], None)
    MASK['teens'] = np.clip(blur(cv2.resize(m, (1024, 1024), interpolation=cv2.INTER_CUBIC), 1.2), 0, 1)
    im = cv2.cvtColor(cv2.imread(f'{src}/families.png'), cv2.COLOR_BGR2RGB); L = blur(lab(cv2.resize(im, (1024, 1024), interpolation=cv2.INTER_AREA).astype(np.float32) / 255)[..., 0], 2.5)
    c = L[570:660]; y = 570 + np.argmin(c[12:] - c[:-12], 0) + 6; y = cv2.medianBlur(y.astype(np.float32)[None].repeat(5, 0), 5)[2]; y = np.where(np.arange(1024) < 700, y, y[660]); y = blur(y, 4)
    m = (np.mgrid[0:1024, 0:1024][0] >= y[None]).astype(np.float32)
    house = np.array([(585, 390), (668, 352), (762, 293), (800, 322), (800, 800), (571, 800), (571, 520), (533, 523), (533, 518), (571, 498), (571, 470), (585, 452)]) / 800 * 1024; cv2.fillPoly(m, [house.astype(np.int32)], 1.0, cv2.LINE_AA)
    MASK['families'] = blur(m, 1.0)
def job(a):
    n, k, out, src, mo = a; im = dict(farm=lambda: farm(k, mo), street=lambda: street(k, mo), truck=lambda: square(k, 'teens', src, mo), fire=lambda: square(k, 'families', src, mo))[n]()
    Image.fromarray((np.clip(im, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{out}/dusk-{n}-{k}.jpg', quality=92)
if __name__ == '__main__':
    from multiprocessing import Pool
    out, src, mo = sys.argv[1], sys.argv[2], len(sys.argv) > 3; os.makedirs(out, exist_ok=True); masks(src); cv2.setNumThreads(1)
    with Pool(3) as p: p.map(job, [(n, k, out, src, mo) for n in ('farm', 'truck', 'fire', 'street') for k in S], chunksize=1)
