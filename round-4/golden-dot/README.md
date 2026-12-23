# Golden Dot, round four

The round-three site with two more themes. **Deep rose dusk** is the standard one: a dusky blue sky with deep rose above the hills, forest green land and houses, and amber light in the windows. **Midjourney** is Deep rose dusk with new pictures from Midjourney, one at a time; so far that is the top of the page, put together from the best parts of the three opening pictures. **Muted pine** is the look from round three, unchanged. Everything about the page that is not listed here works as described in `round-3/golden-dot/README.md`.

## Switching themes

The Theme switch is at the top of the Adjust panel. It keeps the choice in that browser. Adding `?look=pine`, `?look=midjourney` or `?look=dusk` to the address opens one of them directly.

In the code, the theme is `data-look` on `<html>`, set at the top of `index.html`:

| What | Muted pine | Deep rose dusk |
| --- | --- | --- |
| Colors and skies | the rules in `css/site.css` | the "Deep rose dusk" block of `css/site.css`, which only holds what differs |
| Hills behind the street and in the morning | `HILLS.pine` in `js/scene.js` | `HILLS.dusk` |
| Pictures | `assets/img/` | the same names in `assets/img/dusk/` |

Midjourney uses everything from Deep rose dusk, except the pictures named in `PAINTED` in `js/scene.js`. Those are in `assets/img/midjourney/`. The "Midjourney" block at the end of `css/site.css` only names its still image.

`KM.setLook('pine')` in `js/site.js` fetches the other pictures first and then changes the whole page at once.

To keep only Deep rose dusk later: delete the Midjourney block and folder, move the Deep rose dusk block in `css/site.css` up into the first rules, replace the pictures in `assets/img/` with the ones in `assets/img/dusk/`, let `art()` in `js/scene.js` leave out the `dusk/` folder, and delete the switch in `js/adjust.js`.

Settings from the Adjust panel are saved apart from round three. Type settings apply to every theme. Colors, tint and grain belong to the theme they were picked in, and "Copy my settings" names the theme.

## Making the pictures again

The Deep rose dusk pictures are the round-three pictures with new colors. The originals folder is the same one round three used.

```
cd round-4/golden-dot/source
python site_pictures.py ORIGINALS ../assets/img          # or only some: hero street circles room moon
python plates.py ../assets/img                           # backgrounds of the small scenes
node stills.js http://localhost:8000/round-4/golden-dot/ ../assets/img   # for browsers without WebGL
```

The opening of the Midjourney theme is put together by `combine.py`: the land, colors and grain of Deep rose dusk, the pines of Muted pine (cut out again from the full-size original, so every tree keeps its tip), and the house with the people on the porch from the Midjourney farmhouse. A larger version of the same farmhouse picture can go straight in, and `SIZE`, `LEFT` and `FOOT` move the house:

```
python combine.py ORIGINALS/open.png FARMHOUSE.png ../assets/img
node stills.js http://localhost:8000/round-4/golden-dot/ ../assets/img midjourney
```

`deep-*.jpg` are the style references for the Deep rose dusk Midjourney prompts, moon included. `deep_refs.py` makes them from the site's own pictures, so make them again if the pictures change a lot. `combined-farm.jpg` is the new opening without the words and the moon, to hand to Midjourney as a picture to edit.

The other files in `source/` are earlier color tests and their style references: `dusk-*`, `light-*` and `one-*`.
