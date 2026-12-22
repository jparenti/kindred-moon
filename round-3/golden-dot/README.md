# Golden Dot, round three

A warmer take on concept C. One moon rises over the hills, travels down the page, and lands in each section as a gold print. The page moves from evening to morning. It is plain HTML, CSS and JavaScript with no build step. Open it through a web server, for example `python3 -m http.server` in the root of the repository.

## Where things are

| File | What it does |
| --- | --- |
| `index.html`, `css/site.css` | The words and the layout |
| `js/scene.js` | The three landscapes. Hills are gray light maps that get their color here, so changing the light means changing the color lists `EVENING` and `morningLayers` |
| `js/scenes.js` | The nine small scenes in "What you might be carrying" |
| `js/moon.js` | The moon: where it rests, how it travels, and when it is a moon or a gold print |
| `js/site.js` | Scrolling, the menu, the "Who I work with" rows, and the form (preview only, it does not send) |

## Changing a picture

Replace the file and keep its shape.

| Picture | File | Shape |
| --- | --- | --- |
| Teens, women, families | `assets/img/view-*.webp` | Square, shown in a circle |
| How it starts | `assets/img/chairs.webp` | 1800 x 1230 with a clear background, the gold moon shows behind it |
| Houses on the drive | `assets/img/d_street.webp` | A strip that repeats sideways, clear above the roofs |
| Small scenes | `assets/img/small/` | `bg-*.webp` are 960 x 660, the rest are cut-outs |

Midjourney pictures come out softer and more colorful than the rest of the page. `source/lithograph.py` gives them the print look: flat shapes, crisp edges, the muted palette and stippled shading.

```
python3 round-3/golden-dot/source/lithograph.py picture.png out.png
```

The Midjourney prompts use three style references from `source/`: `style-porch.jpg` and `style-truck.jpg` for people, and `style-reference.jpg` for landscape.

## Fonts

Headlines use Season Mix and everything else uses Geist. Season Mix is a paid font and its trial license does not allow putting it online, so the files are not in this repository. Computers with it installed show it. Everyone else sees Hedvig Letters Serif, a free font set to the same width. After buying a web license, add an `@font-face` rule named "Season Mix" at the top of `css/site.css`.

## Making the pictures again

The hills come from the original brand illustration. The other pictures are 3D scenes made in Blender through Python (`pip install bpy numpy opencv-python-headless pillow`). They build on the props in `concept-e/source/render/`.

```
cd round-3/golden-dot/source
python moon.py ../assets/img                      # the moon in the sky
python stamp.py ../assets/img                     # the gold print
python firelight.py ../../../concept-c/assets/img ../assets/img     # light around the campfire
python render/bits.py OUT/bits 1 64               # pieces of the small scenes
python plates.py OUT/plates                       # backgrounds of the small scenes
python cloud.py OUT/cloud.png
python finish.py ../assets/img pieces OUT/bits OUT/plates OUT/cloud.png
python render/circles.py teens OUT/c_teens.png 1 128                # also women, families
python finish.py ../assets/img circles OUT hills.jpg                    # hills.jpg is the evening hills without the moon
python render/chairs.py OUT/chairs.png 1 128 && python finish.py ../assets/img chairs OUT/chairs.png
python render/street.py OUT/street.png 1 64 && python finish.py ../assets/img street OUT/street.png
node stills.js http://localhost:8000/round-3/golden-dot/ ../assets/img   # still pictures for browsers without WebGL
```
