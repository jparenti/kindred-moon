# Concept B: Overlapping Moons

The two O's in "Moon" overlap and bind together. The site takes that literally: every moon is a window onto the same night, unlit when it stands alone, and the fire is lit only where two moons overlap. Every pair of circles keeps the spacing of the O's in the logotype.

Open `index.html` directly, or serve the repository root and go to `/concept-b/`. There is no build step.

## What is where

| Path | What it does |
| --- | --- |
| `index.html` | All of the copy |
| `css/site.css` | Colors, type and layout. The settings are at the top |
| `js/world.js` | Paints the night: sky, stars, hills, people, fire |
| `js/stage.js` | The opening and the scroll story, from the wordmark to the finished mark |
| `js/services.js` | The circles for teens, women and families |
| `js/main.js` | Header, menu, contact form, footer |
| `js/mark.js` | The O's, with the exact shapes from Figma |
| `art/` | Draws the illustrations in code. `node art/render.js` saves them again (needs Playwright) |

## To confirm before this goes live

- **Session rate.** Shown as "Rate to be set" in the Fees section.
- **Teens' ages.** The site says 16 and up, from the interview. The earlier draft site said 13 and up.
- **Supervisor's name.** Spelled "Tara Forrest Greene". It appears three times in `index.html`: in the About section, the questions and the footer.
- **Details from the earlier draft site.** The free 15-minute call, 50-minute sessions, the Trevecca degree and both photos.
- **The copy.** The two quotes about the name are from the interview. The rest is draft copy written for this concept.
- **The contact form.** It checks the fields but sends nothing yet.

## Type

The Figma file uses Season Mix, which is a paid font. This draft uses Hedvig Letters Serif, a close free match, with Geist for text. To switch, add the font files and change `--display` at the top of `css/site.css`. Both fonts here are under the SIL Open Font License; the license files are in `assets/fonts/`.
