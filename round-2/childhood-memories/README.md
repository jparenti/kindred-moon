# Childhood Memories, round two

Concept E as the lead direction, with Concept C's moon story and dot logo folded in. A static site: run any web server, for example `python3 -m http.server` from the repository root, then open `/round-2/childhood-memories/`.

## What it is

- The home page opens in the evening, in a room lit by a full moon lamp. The drive home carries the page into morning, and the rest of it is daylight. Scrolling back up brings the evening back.
- The lamp switch in the header, or the lamp itself, overrides that and stays where you put it for the visit. `?lamp=on` and `?lamp=off` force it.
- Other pages start in daylight.
- Five real pages: home, who I help, about, fees and questions, book a call.
- With reduced motion, the drive is one still picture with all four lines on it.
- The room is imagined, and the site says so. It is not the Spring Hill office.

## Where things live

- `source/pages/`, `source/content.py`, `source/layout.html`, `source/closing.html`: the words and page structure.
- `source/build.py`: writes the finished pages. No dependencies: `python3 source/build.py`.
- `source/render/`: the Blender scenes. `render_all.sh` renders everything (about 50 minutes on 4 cores, needs the `bpy` wheel), `export.py` turns the renders into WebP, `moon.py` makes the moon and `window.py` the booking page picture.

## Draft content

The words are a first draft for Francesca to correct. Session rates are placeholders, the list of what is in the office needs confirming, and the form checks what you type and sends nothing. Every page asks search engines not to list it.

Fonts are Corben and Figtree, both under the SIL Open Font License (`assets/fonts/`). The moon is NASA's public domain map.
