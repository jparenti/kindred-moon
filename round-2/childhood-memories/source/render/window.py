"""The still picture on the booking page, put together from the pieces of the drive. python window.py ../../assets/img"""
import pathlib
import sys

import numpy as np
from PIL import Image

img = pathlib.Path(sys.argv[1])
W, H = 2000, 1125
SKIES = {
    'day': ('morning', ['#cfdac4', '#e9e6cd', '#fbe7bf', '#fbe7bf'], .75),
    'night': ('dusk', ['#17261f', '#2f4335', '#8a6b42', '#d39a57'], 1),
}
for name, (light, colours, moon_strength) in SKIES.items():
    stops = np.array([[int(c[i:i + 2], 16) for i in (1, 3, 5)] for c in colours], float)
    column = np.stack([np.interp(np.arange(H) / H, [0, .34, .58, .74], stops[:, i]) for i in range(3)], 1)
    pic = Image.fromarray(np.repeat(column[:, None], W, 1).astype('uint8')).convert('RGBA')
    moon = Image.open(img / 'moon.webp').convert('RGBA').resize((210, 210), Image.LANCZOS)
    moon.putalpha(moon.getchannel('A').point(lambda v: int(v * moon_strength)))
    pic.alpha_composite(moon, (1010, 180))
    for layer, ratio, bottom, shift in (('far', .216, .25, .1), ('mid', .27, .17, .08), ('near', .378, .03, .86)):
        w, h = round(W * 1.08), round(W * ratio)
        strip = Image.open(img / f'land-{layer}-{light}.webp').convert('RGBA').resize((w, h), Image.LANCZOS)
        two = Image.new('RGBA', (2 * w, h))
        two.paste(strip, (0, 0))
        two.paste(strip, (w, 0))
        x = round(w * shift)
        pic.alpha_composite(two.crop((x, 0, x + W, h)), (0, round(H * (1 - bottom)) - h))
    pic.alpha_composite(Image.open(img / f'car-{light}.webp').convert('RGBA').resize((W, H)))
    pic.convert('RGB').crop((580, 0, 1500, H)).save(img / f'window-{name}.webp', quality=86, method=6)
