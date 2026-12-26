"""Makes the closer version of the nine pictures for "What you might be carrying": the same pictures, cropped around their subject.
python closer.py <raw folder> <big folder> <img folder> [one name]      (numpy, opencv, Pillow)

<raw folder>  the pictures without loss: RAW=<raw folder> python carrying.py ...
<big folder>  the crops, four times as large. The ones that are not there yet are made with Real-ESRGAN on the CPU, about two
              minutes for a background. That needs ncnn and MODEL=<path>/realesrgan-x4plus (its .param and .bin file).

The enlarger takes the grain out, so new grain goes on that measures the same as the grain in the wide pictures. Writes
new/close/*.webp: backgrounds of 1344 x 896, and pieces. js/carrying.js knows the crops (`close`) and moves the pieces. All places
are in pixels of the wide pictures, 1344 x 896."""
import os
import sys

import cv2
import numpy as np
from PIL import Image

RAW, BIG, IMG = sys.argv[1:4]
ONLY = sys.argv[4] if len(sys.argv) > 4 else None
OUT = os.path.join(IMG, 'new', 'close')
os.makedirs(OUT, exist_ok=True)
os.makedirs(BIG, exist_ok=True)
W, H = 1344, 896
blur = lambda a, s: cv2.GaussianBlur(a.astype(np.float32), (0, 0), s)
ss = lambda a, b, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - a) / (b - a), 0, 1))
lum = lambda a: a[..., :3] @ np.float32([.299, .587, .114])

# the background: its crop, and a piece of its sky to measure the grain in. The same crops are in js/carrying.js
CROPS = {
    'anxiety': ((100, 280, 940, 840), (840, 60, 1300, 380)),
    'depression': ((372, 370, 983, 777), (900, 60, 1300, 360)),
    'adhd': ((312, 299, 1208, 896), (100, 40, 600, 360)),
    'transition': ((306, 296, 1074, 808), (100, 40, 700, 300)),
    'relationships': ((336, 336, 1008, 784), (100, 40, 600, 360)),
    'trauma': ((295, 362, 1085, 889), (100, 40, 600, 300)),
    'bipolar': ((12, 232, 1007, 896), (700, 60, 1200, 330)),
    'hormones': ((516, 250, 1223, 722), (150, 60, 560, 380)),
    'lgbtq': ((377, 278, 1304, 896), (100, 40, 600, 300))
}


# ---------- enlarging ----------
def load(name): return np.asarray(Image.open(os.path.join(RAW, name + '.png')))


def enlarge(a, box, threads=4):
    import ncnn
    net = ncnn.Net(); net.opt.use_vulkan_compute = False; net.opt.num_threads = threads
    net.load_param(os.environ['MODEL'] + '.param'); net.load_model(os.environ['MODEL'] + '.bin')
    x0, y0, x1, y1 = box; P, T = 10, 128
    big = np.pad(a[..., :3].astype(np.float32) / 255, ((P, P), (P, P), (0, 0)), 'reflect')
    out = np.zeros(((y1 - y0) * 4, (x1 - x0) * 4, 3), np.uint8)
    for y in range(y0, y1, T):
        for x in range(x0, x1, T):
            h, w = min(T, y1 - y), min(T, x1 - x)
            e = net.create_extractor(); e.input('data', ncnn.Mat(big[y:y + h + 2 * P, x:x + w + 2 * P].transpose(2, 0, 1).copy()).clone())
            o = np.array(e.extract('output')[1]).transpose(1, 2, 0)[P * 4:(P + h) * 4, P * 4:(P + w) * 4]
            out[(y - y0) * 4:(y - y0 + h) * 4, (x - x0) * 4:(x - x0 + w) * 4] = (o.clip(0, 1) * 255).round()
    return out


def big(name, source, box):
    path = os.path.join(BIG, name + '.png')
    source = source if isinstance(source, np.ndarray) else load(source)
    if not os.path.exists(path): Image.fromarray(enlarge(source, box)).save(path)
    a, (x0, y0, x1, y1) = np.asarray(Image.open(path).convert('RGB')).astype(np.float32), box
    # it works in squares, and some come out a little lighter or darker: the broad tones come from the wide picture
    low = lambda v: cv2.GaussianBlur(v.astype(np.float32), (0, 0), 7)
    was = low(source[y0:y1, x0:x1, :3]) - low(cv2.resize(a, (x1 - x0, y1 - y0), interpolation=cv2.INTER_AREA))
    return np.clip(a + cv2.resize(was, a.shape[1::-1], interpolation=cv2.INTER_LINEAR), 0, 255)


def bare_wire(a):
    """In the wide picture the feet and the tails of the birds stay on the wire. Here they go too: the wire next to them, with what is
    behind it, is copied over them, moved along the wire so that it runs on."""
    a = a.astype(np.float32); y, x = np.mgrid[0:H, 0:W].astype(np.float32)
    for (x0, y0, x1, y1), dx in (((337, 627, 388, 670), 60), ((955, 575, 991, 601), -40)):
        near = cv2.remap(a, x + dx, y - .0941 * dx, cv2.INTER_CUBIC)
        k = blur(((x > x0) & (x < x1) & (y > y0) & (y < y1)).astype(np.float32), 2.5)[..., None]
        a = a * (1 - k) + near * k
    return np.clip(a, 0, 255).round().astype(np.uint8)


# ---------- grain ----------
def grain(a, box, h, w, seed=1):
    """Noise with the same strength and the same size of specks as the sky in `box`, h x w pixels."""
    x0, y0, x1, y1 = box; N = 32
    g = a[y0:y1, x0:x1].astype(np.float32); g = g - blur(g, 5)
    win = np.outer(np.hanning(N), np.hanning(N)); power = np.zeros((N, N, 3)); n = 0
    for y in range(0, g.shape[0] - N, N // 2):
        for x in range(0, g.shape[1] - N, N // 2): power += np.abs(np.fft.fft2(g[y:y + N, x:x + N] * win[..., None], axes=(0, 1))) ** 2; n += 1
    kernel = np.fft.fftshift(np.fft.ifft2(np.sqrt(power / n / (win ** 2).sum()), axes=(0, 1)).real, (0, 1)).astype(np.float32)
    white = np.random.default_rng(seed).standard_normal((h, w)).astype(np.float32)
    return np.dstack([cv2.filter2D(white, -1, kernel[..., i], borderType=cv2.BORDER_WRAP) for i in range(3)])


def save(name, a, q=80):
    a = np.clip(a, 0, 255).round().astype(np.uint8)
    Image.fromarray(a).save(os.path.join(OUT, name + '.webp'), quality=q, method=6)
    print(name, os.path.getsize(os.path.join(OUT, name + '.webp')) // 1024, 'KB', a.shape[1::-1])


def background(name):
    box, sky = CROPS[name]
    wide = load('bg-' + name)
    if name == 'relationships': wide = bare_wire(wide)
    a = big('bg-' + name, wide, box)
    a = cv2.resize(a, (W, H), interpolation=cv2.INTER_AREA)
    # in dark grass it makes some squares smooth and others not, so there the wide picture is simply resized
    plain = cv2.resize(wide[box[1]:box[3], box[0]:box[2], :3].astype(np.float32), (W, H), interpolation=cv2.INTER_LANCZOS4)
    dark = ss(48, 30, blur(lum(a), 9))[..., None]
    a = a * (1 - dark) + plain * dark
    k = .35 + .65 * ss(20, 90, blur(lum(a), 3))[..., None]                 # less of it in the dark, as in the wide ones
    save('bg-' + name, a + grain(wide, sky, H, W) * k)


# ---------- pieces ----------
def finish(name, a, m, box, scale, q=88, wide=None, bleed=True):
    """a = the crop x4, m = its alpha x4 (0 to 1). Colors go on past the edge (bleed), and the size becomes `scale` times the wide one."""
    x0, y0, x1, y1 = box; w, h = round((x1 - x0) * scale), round((y1 - y0) * scale)
    solid = (m > .93).astype(np.float32)
    near = blur(a * solid[..., None], 5) / np.maximum(blur(solid, 5), 1e-3)[..., None]
    if bleed: a = np.where(((m < .93) & (blur(solid, 5) > .01))[..., None], near, a)
    a, m = (cv2.resize(v, (w, h), interpolation=cv2.INTER_AREA) for v in (a, m))
    if wide is not None: a = a + grain(load('bg-' + wide), CROPS[wide][1], h, w, 2) * (.35 + .65 * ss(20, 90, blur(lum(a), 3)))[..., None]
    save(name, np.dstack([a, m * 255]), q)


def alpha(name, inner, box, lo=.2, hi=.8):
    """The alpha of a piece from carrying.py, which was cut from `inner`, at four times its size and placed in `box`."""
    m = np.zeros((box[3] - box[1], box[2] - box[0]), np.float32)
    m[inner[1] - box[1]:inner[3] - box[1], inner[0] - box[0]:inner[2] - box[0]] = load(name)[..., 3] / 255
    m = cv2.resize(m, None, fx=4, fy=4, interpolation=cv2.INTER_CUBIC)
    return np.clip(m if lo is None else ss(lo, hi, m), 0, 1)


def outline(points, box, soft=1.6):
    """A mask at four times the size, from points in the wide picture."""
    x0, y0, x1, y1 = box; m = np.zeros(((y1 - y0) * 16, (x1 - x0) * 16), np.uint8)
    cv2.fillPoly(m, [np.int32((np.float32(points) - (x0, y0)) * 16)], 255)
    return blur(cv2.resize(m, None, fx=.25, fy=.25, interpolation=cv2.INTER_AREA) / 255, soft)


def leaves():
    a = load('leaves'); n = a.shape[1] // 44; box = (0, 0, a.shape[1], 44)
    on = a[..., :3] * (a[..., 3:] / 255.) + np.float32([30, 62, 44]) * (1 - a[..., 3:] / 255.)      # on a dark green, so that their edges stay clean
    finish('leaves', big('leaves', on.round().astype(np.uint8), box), alpha('leaves', box, box, .35, .9), box, 2.5, 90)


def cloud():
    box = (512, 540, 842, 672)
    finish('cloud', big('cloud', 'depression', box), alpha('cloud', (520, 548, 834, 664), box, None), box, 2, wide='depression')


def car():
    box = (864, 750, 976, 816)
    a = big('car', 'adhd', box)
    lamp = (ss(110, 200, lum(blur(a, 2))) * (np.arange(a.shape[1]) > (910 - box[0]) * 4))[..., None] * .72      # the back of the car: warm red lights
    a = a * (1 - lamp) + np.float32([255, 112, 62]) * lamp
    finish('car', a, alpha('car', (872, 758, 968, 808), box), box, 3, 90)
    # its light on the road. There is a hole in it where the car stood: it gets the light from around it, since the car covers it
    light = load('beam')[..., :3].astype(np.float32); y, x = np.mgrid[660:832, 590:1090]
    hole = ((x > 872) & (x < 978) & (y > 754) & (y < 814)).astype(np.float32)
    near = blur(light * (1 - hole)[..., None], 9) / np.maximum(blur(1 - hole, 9), 1e-3)[..., None]
    near *= np.where(y < 772, 1, ss(900, 874, x) * ss(797, 785, y))[..., None]      # on the hill above the car, and on the road only in front of it
    k = blur(hole, 1.5)[..., None]
    save('beam', blur(light * (1 - k) + near * k, .8), 88)


def boat():
    box = (486, 632, 830, 812)
    finish('boat', big('boat', 'transition', box), alpha('boat', (494, 640, 822, 804), box, None), box, 2.2)


# whole birds this time, with their feet and their tail; the wire goes over the tail in js/carrying.js
BIRDS = {
    'bird_a': ((330, 584, 394, 668), (355.4, 366.4, 641.6, 648.6), [(365, 597), (369, 597.7), (371.5, 599.5), (372.7, 602), (375, 600.6), (378, 600), (378.6, 600.6), (377.3, 603.4), (374.6, 604.9), (373.3, 604.8), (374.6, 606.6), (375.3, 609.5), (375, 612.2), (377, 614.4), (379, 617.5), (380.3, 621), (380.8, 625), (381.8, 628.5), (381.7, 631), (380, 633), (379, 635.5), (376.5, 638.2), (374, 640.3), (373.6, 642.6), (372.4, 644), (370.4, 643.8), (369.4, 641.6), (366.6, 641.8), (366.4, 652), (366.7, 658), (366.2, 662), (364.6, 663), (363, 662.4), (360.4, 661.6), (356.2, 662.6), (355.5, 655), (355.2, 647), (355.2, 642.2), (349.8, 640.8), (345, 638), (341.5, 633.5), (340, 629), (340.2, 625), (341.2, 619), (343.5, 614.5), (347, 611.5), (350.5, 609.5), (351.3, 606), (352, 602.5), (354, 600), (358, 598), (362, 597.2)]),
    'bird_b': ((944, 538, 1004, 614), (969.8, 978, 585.4, 589.4), [(972, 551), (975.5, 552), (978, 554.5), (979.5, 558), (980.5, 561.2), (983.5, 563.2), (985.5, 566), (987, 570), (988.5, 575.5), (988.3, 577), (987.2, 579.5), (985, 582.5), (982.4, 584.2), (981.8, 586.4), (980.8, 587.4), (979.6, 586.6), (978.6, 585), (978.1, 586), (978.2, 592), (978.3, 598), (977.5, 599.2), (974.5, 598.7), (971, 598.8), (970.3, 596), (969.7, 590), (969.6, 585.6), (965, 585), (961, 582.5), (958.5, 579), (957.5, 575), (957.8, 571), (959, 567.5), (961, 564.5), (962.2, 562), (961.3, 560), (961.8, 557.3), (959, 555.3), (958.4, 554.1), (961, 553), (964, 552.5), (967, 551.3), (970, 550.9)])
}


def bird(name):
    box, (x0, x1, y0, y1), line = BIRDS[name]
    a = big(name, 'relationships', box).copy()
    l, r, t, b = (int(round(v * 4)) for v in (x0 - box[0], x1 - box[0], y0 - box[1], y1 - box[1]))
    for y in range(t, b): a[y, l:r] = a[min(b + 3 + (b - y), a.shape[0] - 1), l:r] * (.62 + .2 * (y - t) / (b - t))      # where the wire was: more tail, in the shadow of the bird
    finish(name, a, outline(line, box, 1.4), box, 4, 92)


def kite():
    box = (392, 234, 490, 306)
    finish('kite', big('kite', 'bipolar', box), outline([(434.4, 250.3), (473.3, 252.4), (463.6, 273.4), (411.2, 289.8)], box, 1.4), box, 3, 92)


def tree():
    box = (806, 384, 1140, 672)
    finish('tree', big('tree', 'hormones', box), alpha('tree', box, box, None), box, 2, wide='hormones', bleed=False)


def meadow():
    box = (520, 520, 1160, 896)
    a = big('meadow', 'lgbtq', box)
    y = np.arange(a.shape[0])[:, None] / 4 + box[1]
    v = lum(a); stands_out = ss(5, 20, blur(v, 1.2) - cv2.medianBlur(blur(v, 2).astype(np.uint8), 255).astype(np.float32))      # high up only the flowers, not the hills behind them
    m = np.maximum(ss(636, 688, y) * np.ones_like(v), stands_out * ss(530, 545, y))
    finish('meadow', a, m, box, 2.2, 82, wide='lgbtq', bleed=False)


JOBS = {'leaves': leaves, 'cloud': cloud, 'car': car, 'boat': boat, 'bird_a': lambda: bird('bird_a'), 'bird_b': lambda: bird('bird_b'), 'kite': kite, 'tree': tree, 'meadow': meadow,
        **{'bg-' + n: (lambda n=n: background(n)) for n in CROPS}}
if __name__ == '__main__':
    for name, make in JOBS.items():
        if ONLY in (None, name): make()
