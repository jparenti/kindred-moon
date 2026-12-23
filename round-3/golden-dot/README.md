# Golden Dot, round three

A warmer take on concept C. One moon rises over the hills, travels down the page, and lands in each section as a gold print. It always sets behind a landscape, never in front of it, and comes back as the dot of the logo. The page moves from evening to morning. It is plain HTML, CSS and JavaScript with no build step. Open it through a web server, for example `python3 -m http.server` in the root of the repository.

## Where things are

| File | What it does |
| --- | --- |
| `index.html`, `css/site.css` | The words and the layout |
| `js/scene.js` | The three landscapes: the opening, the drive and the morning. The opening and the street are pieces of the Midjourney pictures. The hills behind the street and in the morning are gray light maps that get their color here, in `driveLayers` and `morningLayers` |
| `js/scenes.js` | The nine small scenes in "What you might be carrying" |
| `js/moon.js` | The moon: where it rests, how it travels, sets and comes back, and when it is a moon or a gold print. Each resting place is a `.slot` in `index.html`; the comment at the top of the file explains the settings |
| `js/site.js` | Scrolling, the header, the menu, the moon-phase change between the "Who I work with" pictures, and the form (preview only, it does not send) |
| `js/adjust.js` | The Adjust button and panel, for trying type, colors, tint and grain on the page. Temporary: delete its `<script>` line in `index.html` and the file to remove it |

The type scale and the colors are variables at the top of `css/site.css`. The Adjust panel changes the same variables, so settings picked there can be copied into that file. The logo is an inline SVG at the top of `index.html`.

## The pictures

The big pictures were made in Midjourney. `source/pictures.py` cuts them up for the site: it crops the round ones, splits the opening scene into layers so the moon can set behind the trees, takes the sky out of four street pictures and joins them into one long road, turns on the light in a few dark windows, and extends the wall of the room to the left so the words have a place. It also lifts the blacks a little toward pine so the pictures match each other.

To change one, put the new original in the folder of originals under the same name and run the script for that part. The opening and the street have a few positions written into the script, read off the current pictures, so new versions of those two need new numbers.

| Picture | Original | File on the site | Part |
| --- | --- | --- | --- |
| Opening scene | `open.png` | `o_sky`, `o_far`, `o_trees`, `o_front` | `hero` |
| Teens, women, families | `teens.png`, `women.png`, `families.png` | `view-*.webp`, square, shown in a circle | `circles` |
| Houses on the drive | `street0.png` to `street3.png` | `d_street1` to `d_street3`, one strip that repeats | `street` |
| Grass by the road | drawn by the script | `d_road.webp` | `verge` |
| How it starts | `chairs.png` | `room.webp`, and `room-s.webp` for small screens | `room` |

The prompts use the `source/style-grain-*.jpg` pictures as style references: a grainy night print, with one warm light against muted pine. `style-painted-*` and `style-flat-clothes` are the two styles that were tested and not picked.

The small scenes in "What you might be carrying" are in `assets/img/small/`: `bg-*.webp` are 960 x 660 backgrounds and the rest are cut-outs. To change one, replace the file and keep its shape.

## Fonts

Headlines use Season Mix and everything else uses Geist. Season Mix is a paid font and its trial license does not allow putting it online, so the files are not in this repository. Computers with it installed show it. Everyone else sees Hedvig Letters Serif, a free font set to the same width. After buying a web license, add an `@font-face` rule named "Season Mix" at the top of `css/site.css`.

## Making the pictures again

The hills come from the original brand illustration. The pieces of the small scenes are 3D models made in Blender through Python (`pip install bpy numpy opencv-python-headless pillow`), and build on the props in `concept-e/source/render/`.

```
cd round-3/golden-dot/source
python moon.py ../assets/img                      # the moon in the sky
python stamp.py ../assets/img                     # the gold print
python pictures.py ORIGINALS ../assets/img                    # or only some: hero circles street verge room
python render/bits.py OUT/bits 1 64               # pieces of the small scenes
python plates.py OUT/plates                       # backgrounds of the small scenes
python cloud.py OUT/cloud.png
python finish.py ../assets/img OUT/bits OUT/plates OUT/cloud.png
node stills.js http://localhost:8000/round-3/golden-dot/ ../assets/img   # still pictures for browsers without WebGL
```
