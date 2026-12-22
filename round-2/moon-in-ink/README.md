# Moon in Ink, round two

Concept D started over from Josh's own line drawings. A static site, no build step needed to view it: open it through any web server, for example `python3 -m http.server` from the repository root, then `/round-2/moon-in-ink/`.

## What it is

- One calm opening: two reaching hands and the full moon, from the original print.
- One moment of movement: a tangled line on the moon turns into the two swallows as you scroll. With reduced motion it is a still picture.
- Five real pages: home, who I work with, about, fees and questions, contact.
- The two Os in the wordmark no longer interlock. The dot on the i is the moon.
- `social/` is a test of the style at six images in a row, 1080 × 1350 each. `social/index.html` is the strip, `slide-1.jpg` to `slide-6.jpg` are the exports.

## Where things live

- `source/figma/`: Josh's prints as exported from Figma.
- `source/lift.py`: lifts the lines out of the prints and writes `js/art.js`. Needs numpy, scipy, scikit-image and potracer.
- `source/svgs.py`: writes the drawings and logos in `img/`.
- `source/build.py`: writes the pages. Plain Python, no dependencies: `python3 source/build.py`.

## Draft content

The words are a first draft for Francesca to correct. Session rates are placeholders, and the contact form checks what you type and sends nothing. Every page asks search engines not to list it.

Fonts are Newsreader and DM Sans, both under the SIL Open Font License (`fonts/`).
