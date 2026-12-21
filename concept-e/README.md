# Concept E: Childhood Memories

**The idea: the light's on.** Francesca's home office is full of the things a kid would have loved. This takes the feeling of that room and grows it up: one deep green room, late in the day, where somebody has left a lamp on for you. The full moon comes indoors as a globe lamp. Switch it on and the whole site moves from afternoon sun to lamplight.

## Look at it

From the top of the repo:

```
python3 -m http.server 8000
```

Then open <http://localhost:8000/concept-e/>.

| Page | Address |
| --- | --- |
| Home | `/concept-e/` |
| Who I help | `/concept-e/who-i-help/` |
| About | `/concept-e/about/` |
| Fees and questions | `/concept-e/fees/` |
| Book a free call | `/concept-e/book/` |
| Logo ideas (not in the menu) | `/concept-e/logo/` |

The lamp follows the visitor's clock (on from 7 pm to 6 am) until they use the switch. Add `?lamp=on` or `?lamp=off` to any address to see one or the other.

## What still needs a real answer

- Session rates on the Fees page.
- The form checks what you type but sends nothing. It needs a HIPAA-friendly form service before launch.
- Pages carry `noindex` while this is a concept.

## Change it

The words are in `source/pages/` and `source/content.py`. The header and footer are in `source/layout.html`, and the supervisor's name is one line at the top of `source/build.py`. After a change, run:

```
python3 source/build.py
```

It needs nothing but Python, and it writes the finished pages. The CSS and JavaScript in `assets/` are plain files, edited directly.

## The pictures

Every picture but one is a 3D scene made for this site, in `source/render/`. Nothing is stock, and nothing is a photo of the real office. The exception is Francesca's portrait, which comes from the draft site she made. It hangs in a rendered frame, so the sun and the lamp fall on it. To render them again, install the `bpy`, `numpy` and `pillow` packages for Python, then:

```
cd source/render
PY=/path/to/python ./render_all.sh out/
/path/to/python export.py out/ ../../assets/img
```

That takes about 40 minutes on four processor cores. The framed prints are drawn in `source/render/prints/`, and the logo ideas in `source/logo/`.

## Type and licenses

- **Kindred Reader** (headlines) is made for this concept. It's a schoolbook face, the kind used in first reading books, with the single-story *a* and *g* children learn to write. Built by `source/type/infant.py` from TeX Gyre Schola, GUST Font License.
- **Atkinson Hyperlegible Next** (text), from the Braille Institute, made to be easy to read. SIL Open Font License.
- The moon's surface comes from NASA imagery.
