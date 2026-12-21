# Concept A: Segmented Circle

Segments are the parts of a family. Apart, they are people. Together, they close into a full moon.

## See it

From the root of the repo:

    python3 -m http.server 8000

Then open http://localhost:8000/concept-a/. Opening `index.html` directly also works. There is nothing to build or install.

## How the segments work

`js/strokes.js` holds the eight brush strokes from the Segmented Circle page in Figma, stored so that each one can open, close, turn, thin out or become another stroke while keeping its hand-cut edge. Every arc on the page is one of those eight. `js/site.js` arranges them, section by section:

| Section | What the segments do |
| --- | --- |
| Opening | Two arcs wrap behind the hand on the shoulder, part to become six people, and close into a ring when "you" joins. The moon rises inside it and becomes the page. |
| Who I see | One ring rearranges for each group. The first arrangements are the category marks from Figma. |
| Whatever you're carrying | One arc holds the words. You can pick them up. |
| Photos | The arc always sits behind the subject, like support does. |
| Contact | Each answer adds a segment. Sending fills the moon. |

"Pause motion" (top photo and footer) turns the scroll story into a plain page. Visitors whose device asks for reduced motion get that version from the start.

## Logo ideas

http://localhost:8000/concept-a/logos/ shows four organic marks that explore "kindred", with an SVG of each. They are sketches and are not used on the site.

## Swap the body typeface

Figma uses Domaine Text, which needs a web licence from Klim. Frank Ruhl Libre stands in for it. To swap, add the font files to `fonts/`, add an `@font-face` rule in `css/site.css`, and change `--serif`.

## Check with Francesca before launch

- The free 15-minute call, the 50-minute session and the out-of-network wording come from her own draft site, not from the interview.
- The session rate. The page says "Rate to come".
- Teens 16 and up. The interview says 16, her draft site says 13.
- Her portrait and her pronouns, both from her draft site.
- Every line written in her voice.
- Links for Instagram and Psychology Today, if she wants them.

## Not done yet

- The form does not send anything. It says so after you press Send.
- The page asks search engines not to list it (`noindex` in `index.html`). Remove that at launch.

`img/` also has a few photos and cut-outs that the page doesn't use yet (room, table, cafe).

Third-party code: [Lenis](https://github.com/darkroomengineering/lenis) for smooth scrolling and [Matter.js](https://github.com/liabru/matter-js) for the resting words, both MIT. Geist and Frank Ruhl Libre are under the SIL Open Font License, in `fonts/`.
