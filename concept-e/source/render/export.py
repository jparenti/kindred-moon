"""Turns finished renders into the site's WebP files. python export.py <renders dir> <img dir> [name-prefix]

Lamplight pictures get a soft bloom around bright areas first."""
import pathlib
import sys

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


for f in sorted(src.glob(only + '*.png')):
    im = Image.open(f).convert('RGB')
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
