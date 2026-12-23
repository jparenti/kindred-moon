# Golden Dot, round four

The round-three site with a second theme. **Deep rose dusk** is the standard one: a dusky blue sky with deep rose above the hills, forest green land and houses, and amber light in the windows. **Muted pine** is the look from round three, unchanged. Everything about the page that is not listed here works as described in `round-3/golden-dot/README.md`.

## Switching themes

The Theme switch is at the top of the Adjust panel. It keeps the choice in that browser. Adding `?look=pine` or `?look=dusk` to the address opens one of them directly.

In the code, the theme is `data-look` on `<html>`, set at the top of `index.html`:

| What | Muted pine | Deep rose dusk |
| --- | --- | --- |
| Colors and skies | the rules in `css/site.css` | the last block of `css/site.css`, which only holds what differs |
| Hills behind the street and in the morning | `HILLS.pine` in `js/scene.js` | `HILLS.dusk` |
| Pictures | `assets/img/` | the same names in `assets/img/dusk/` |

`KM.setLook('pine')` in `js/site.js` fetches the other pictures first and then changes the whole page at once.

To keep only Deep rose dusk later: move its block in `css/site.css` up into the first rules, replace the pictures in `assets/img/` with the ones in `assets/img/dusk/`, let `art()` in `js/scene.js` leave out the `dusk/` folder, and delete the switch in `js/adjust.js`.

Settings from the Adjust panel are saved apart from round three. Type settings apply to both themes. Colors, tint and grain belong to the theme they were picked in, and "Copy my settings" names the theme.

## Making the pictures again

The Deep rose dusk pictures are the round-three pictures with new colors. The originals folder is the same one round three used.

```
cd round-4/golden-dot/source
python site_pictures.py ORIGINALS ../assets/img          # or only some: hero street circles room moon
python plates.py ../assets/img                           # backgrounds of the small scenes
node stills.js http://localhost:8000/round-4/golden-dot/ ../assets/img   # for browsers without WebGL
```

`deep-*.jpg` are the style references for the Deep rose dusk Midjourney prompts, moon included. `deep_refs.py` makes them from the site's own pictures, so make them again if the pictures change a lot.

The other files in `source/` are earlier color tests and their style references: `dusk-*`, `light-*` and `one-*`.
