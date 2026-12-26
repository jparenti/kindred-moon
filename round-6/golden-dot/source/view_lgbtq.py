"""The circle for "LGBTQIA+ teens and adults": the right side of the close wildflower picture, made 1200 px wide,
with the grain of the other circles.   python view_lgbtq.py ../assets/img"""
import os, sys
import numpy as np
from PIL import Image, ImageFilter

OUT = sys.argv[1]
N, LEFT = 1200, 448
read = lambda name: Image.open(os.path.join(OUT, name + '.webp')).convert('RGB')


def rough(im, box):      # how strong the finest grain is
    g = np.asarray(im.convert('L').crop(box)).astype(np.float32)
    s = np.asarray(im.convert('L').filter(ImageFilter.GaussianBlur(2)).crop(box)).astype(np.float32)
    return float((g - s).std())


sky = (300, 40, 900, 240)
im = read('new/close/bg-lgbtq').crop((LEFT, 0, LEFT + 896, 896)).resize((N, N), Image.LANCZOS)
want, have = rough(read('dusk/view-teens'), sky), rough(im, sky)
if want > have:
    g = np.random.default_rng(1).normal(size=(N, N)).astype(np.float32)
    g = np.asarray(Image.fromarray(g).filter(ImageFilter.GaussianBlur(.6)))
    a = np.asarray(im).astype(np.float32) + (g / g.std() * (want ** 2 - have ** 2) ** .5 * 1.1)[..., None]
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
print('grain wanted %.1f, had %.1f, now %.1f' % (want, have, rough(im, sky)))
im.save(os.path.join(OUT, 'view-lgbtq.webp'), quality=80, method=6)
