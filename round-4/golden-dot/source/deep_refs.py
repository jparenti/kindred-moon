"""Style references for the Deep rose dusk Midjourney prompts, made from the site's own pictures.
usage: python deep_refs.py PICTURES_DIR SCREENS_DIR      (numpy, Pillow)
PICTURES_DIR holds the originals (chairs.png, open.png). SCREENS_DIR holds farm.png and street.png: the top of the
page and the drive home at 1472 x 824, with the words, the menu and the moon hidden."""
import sys
import numpy as np
from PIL import Image

SRC, SCREENS = sys.argv[1], sys.argv[2]


def inks(im, colors, dark, light):
    """Prints a picture again in other inks, from its darkest tone to its lightest. The grain stays the painter's own."""
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    t = np.clip((a @ np.array([.3, .59, .11], np.float32) - dark) / (light - dark), 0, 1)
    c = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for _, h in colors], float)
    return Image.fromarray(np.stack([np.interp(t, [s for s, _ in colors], c[:, k]) for k in range(3)], -1).astype(np.uint8))


def save(im, name, width):
    im.convert('RGB').resize((width, round(width * im.height / im.width)), Image.LANCZOS).save(f'deep-{name}.jpg', quality=88)


# The moon: lamplight on a wall, and a hillside, both in moon colors
lamp = Image.open(f'{SRC}/chairs.png').crop((300, 90, 1724, 836))
save(inks(lamp, [(0, '#3b5873'), (.28, '#5b7180'), (.5, '#b8a27e'), (.74, '#dfcb9f'), (1, '#f7ecd0')], .10, .60), 'moon-light', 1024)
hill = Image.open(f'{SRC}/open.png').crop((0, 1010, 940, 1640))
save(inks(hill, [(0, '#a8926c'), (.35, '#ceb88b'), (.7, '#e8d7ae'), (1, '#f8efd8')], .02, .30), 'moon-shade', 1024)

for name in ('farm', 'street'):
    save(Image.open(f'{SCREENS}/{name}.png'), name, 1472)
for name in ('teens', 'women', 'families'):
    save(Image.open(f'../assets/img/dusk/view-{name}.webp'), name, 1024)
