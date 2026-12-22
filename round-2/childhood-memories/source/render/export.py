"""Turns finished renders into the site's WebP files. python export.py <renders dir> <img dir> [name-prefix]

Lamplight pictures get a soft bloom around bright areas first."""
import pathlib
import sys

import numpy as np
from PIL import Image, ImageChops, ImageFilter

src, dst = map(pathlib.Path, sys.argv[1:3])
only = sys.argv[3] if len(sys.argv) > 3 else ''
QUALITY = 84


def bloom(im):
    small = im.resize((im.width // 4, im.height // 4), Image.LANCZOS)
    bright = small.point(lambda v: max(0, v - 150) * 255 // 105)
    glow = Image.blend(bright.filter(ImageFilter.GaussianBlur(small.height / 60)),
                       bright.filter(ImageFilter.GaussianBlur(small.height / 14)), .6)
    glow = glow.point(lambda v: v * 34 // 100).resize(im.size, Image.BICUBIC)
    return ImageChops.screen(im, glow)


def even_ends(im, tint=True):
    """The land repeats, but the light on it falls off, so the two ends of a strip don't match. Ease them together."""
    a = np.asarray(im, float)
    solid = a[..., 3:] / 255

    def edge(cols):
        colour = (a[:, cols, :3] * solid[:, cols]).mean(1)
        blur = lambda v: np.apply_along_axis(lambda c: np.convolve(c, np.ones(41) / 41, 'same'), 0, v)
        colour = blur(colour) / np.maximum(blur(solid[:, cols].mean(1)), 1e-3)
        ground = int(np.argmax(solid[:, cols].mean(1)[:, 0] > .98)) + 24
        colour[:ground] = colour[ground]  # above the skyline, carry the first row of ground upward
        return colour
    left, right = edge(slice(0, 24)), edge(slice(-24, None))
    middle = np.sqrt(np.maximum(left, 1) * np.maximum(right, 1))
    x = np.linspace(0, 1, a.shape[1])[None, :, None]
    ease = lambda t: np.clip(t, 0, 1) ** 2 * (3 - 2 * np.clip(t, 0, 1))
    near_left, near_right = ease(1 - x / .4), ease(1 - (1 - x) / .4)
    gain = np.clip(middle / np.maximum(left, 1), .5, 2)[:, None] ** near_left * np.clip(middle / np.maximum(right, 1), .5, 2)[:, None] ** near_right
    if not tint:
        gain = gain.mean(2, keepdims=True)
    a[..., :3] = np.clip(a[..., :3] * gain, 0, 255)
    return Image.fromarray(a.astype('uint8'), 'RGBA')


for f in sorted(src.glob(only + '*.png')):
    im = Image.open(f)
    if f.stem.startswith(('car-', 'land-')):  # the glass and the sky stay see-through
        w = 2000 if f.stem.startswith('car-') else 2400
        im = im.convert('RGBA').resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        if f.stem.startswith('land-'):
            im = even_ends(im, tint='near' not in f.stem)
        im.save(dst / f'{f.stem}.webp', quality=82, method=6)
        continue
    im = im.convert('RGB')
    if f.stem.endswith('night'):
        im = bloom(im)
    im.save(dst / f'{f.stem}.webp', quality=QUALITY, method=6)
    if f.stem.startswith('room-wide'):
        im.resize((1600, 900), Image.LANCZOS).save(dst / f'{f.stem}-1600.webp', quality=QUALITY, method=6)

if not only:
    gobo = Image.open(pathlib.Path(__file__).with_name('gobo.png')).convert('L').resize((900, 900), Image.LANCZOS)
    window = Image.new('RGBA', gobo.size, (255, 255, 255, 0))
    window.putalpha(gobo)
    window.save(dst / 'window.webp', quality=70, method=6)
