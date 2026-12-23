# Childhood Memories, round three

Round two with Josh's notes from December 22 worked in. A static site: run any web server, for example `python3 -m http.server` from the repository root, then open `/round-3/childhood-memories/`. Round two stays where it was, in `/round-2/childhood-memories/`.

## What changed from round two

- Headlines are Season Mix, body and labels are Geist. See Fonts below.
- The headline is two lines, "Your younger self would feel safe here.", and the tails of the y and g are no longer cut off. Safari ignores `overflow-clip-margin`, which round two relied on.
- The main button says "Book a free call", and it is the only one under the headline.
- The logo is Josh's own file (`assets/img/logo.svg`), in the header and footer. The browser tab icon is its K and gold dot.
- Every size sits on one type scale: body 18 px, and each headline level is 1.5 times the one below it.
- The lamp on the cabinet has no label sitting on it. It gives off a faint pulse of light every four seconds until someone uses it, and pointing at it (or tabbing to it) shows a small tooltip. The invisible box around the hero text used to cover the top of the old label and swallow clicks.
- The words in the "What are you carrying?" boxes sit well inside the back wall. The four across become two at 1240 px, so they never get squeezed.
- The header is the same near-black green as the footer (`--night`).

## How it works

- The home page opens in the evening, in a room lit by a full moon lamp. The drive home carries the page into morning, and the rest of it is daylight. Scrolling back up brings the evening back.
- The lamp switch in the header, or the lamp itself, overrides that and stays where you put it for the visit. `?lamp=on` and `?lamp=off` force it.
- Other pages start in daylight.
- With reduced motion, the drive is one still picture with all four lines on it, and the lamp doesn't pulse.
- The room is imagined, and the site says so. It is not the Spring Hill office.

## The Adjust panel

The "Adjust" button at the bottom left opens a panel for trying type sizes and ratios, fonts, weight, line height, tracking, colors and a tint on the big pictures. Changes stay in that browser only. "Copy my settings" gives a text to paste back, and its last line has the exact values.

- To make a picked value the default, change its variable at the top of `assets/css/site.css`. The panel writes to the same variables. If a size, the ratio or the body size changes, update `STYLES`, `RATIO` and `BODY` at the top of `assets/js/adjust.js` too.
- To remove the panel, delete its `<script>` line in `source/layout.html` and `assets/js/adjust.js`, then build.

## Fonts

Season Mix is a paid font from Displaay, and the trial license doesn't allow publishing its files, so they are not in this repository. The CSS asks for the font by name: a computer that has "Season Mix-TRIAL" installed shows it in browsers that allow installed fonts (Safari doesn't). Everyone else sees Hedvig Letters Serif, scaled to 92.7% so that lines are about as long as they will be in Season Mix.

To switch once there is a web license: put the files in `assets/fonts/`, add an `@font-face` named "Season Mix" at the top of `assets/css/site.css`, and point the preload in `source/layout.html` at the Regular.

Hedvig Letters Serif and Geist are under the SIL Open Font License (`assets/fonts/`). The moon is NASA's public domain map.

## Where things live

- `source/pages/`, `source/content.py`, `source/layout.html`, `source/closing.html`: the words and page structure.
- `source/build.py`: writes the finished pages. No dependencies: `python3 source/build.py`.
- The pictures are the same as round two. Their Blender scenes are in `/round-2/childhood-memories/source/render/`.

## Draft content

The words are a first draft for Francesca to correct. Session rates are placeholders, the list of what is in the office needs confirming, and the form checks what you type and sends nothing. Every page asks search engines not to list it.
