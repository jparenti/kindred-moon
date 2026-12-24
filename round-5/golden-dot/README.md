# Golden Dot, round five

Round four with a second headline font to choose from: **Sentient**, next to Season Mix. Everything else is the same as in `round-4/golden-dot/`.

## Switching headline fonts

The Headline font switch is in the Adjust panel, with a weight slider below it. Sentient is a variable font, so the slider takes every number from 200 to 700. It has no width axis. Each font keeps its own headline sizes, weights and spacing, so both can be tuned and then compared. Adding `?font=sentient` or `?font=season` to the address opens one of them directly.

In the code, the font is `data-face` on `<html>`. To make Sentient the standard, put `data-face="sentient"` in `index.html` and the picked weight in the `data-face="sentient"` block of `css/site.css`.

Sentient's license (ITF Free Font License 2.0, from Fontshare) allows using it on your own website, but not passing the file on through a repository. This repository is public, so the file is left out of it. To see Sentient on your computer, copy `Sentient-Variable.woff2` from the Fontshare download into `assets/fonts/`; git ignores it. Without that file, the page loads the font from Fontshare's own server.

## Themes

The round-three site with two more themes. **Deep rose dusk** is the standard one: a dusky blue sky with deep rose above the hills, forest green land and houses, and amber light in the windows. **Midjourney** is Deep rose dusk with new pictures from Midjourney, one at a time; so far that is the farmhouse at the top of the page. **Muted pine** is the look from round three, unchanged. Everything about the page that is not listed here works as described in `round-3/golden-dot/README.md`.

## Switching themes

The Theme switch is at the top of the Adjust panel. It keeps the choice in that browser. Adding `?look=pine`, `?look=midjourney` or `?look=dusk` to the address opens one of them directly.

In the code, the theme is `data-look` on `<html>`, set at the top of `index.html`:

| What | Muted pine | Deep rose dusk |
| --- | --- | --- |
| Colors and skies | the rules in `css/site.css` | the "Deep rose dusk" block of `css/site.css`, which only holds what differs |
| Hills behind the street and in the morning | `HILLS.pine` in `js/scene.js` | `HILLS.dusk` |
| Pictures | `assets/img/` | the same names in `assets/img/dusk/` |

Midjourney uses everything from Deep rose dusk, except the pictures named in `PAINTED` in `js/scene.js`. Those are in `assets/img/midjourney/`. The "Midjourney" block at the end of `css/site.css` places the picture, its sky and its moon.

`KM.setLook('pine')` in `js/site.js` fetches the other pictures first and then changes the whole page at once.

To keep only Deep rose dusk later: delete the Midjourney block and folder, move the Deep rose dusk block in `css/site.css` up into the first rules, replace the pictures in `assets/img/` with the ones in `assets/img/dusk/`, let `art()` in `js/scene.js` leave out the `dusk/` folder, and delete the switch in `js/adjust.js`.

Settings from the Adjust panel are saved apart from round three. Type settings apply to every theme. Colors, tint and grain belong to the theme they were picked in, and "Copy my settings" names the theme.

## Making the pictures again

The Deep rose dusk pictures are the round-three pictures with new colors. The originals folder is the same one round three used.

```
cd round-5/golden-dot/source
python site_pictures.py ORIGINALS ../assets/img          # or only some: hero street circles room moon
python plates.py ../assets/img                           # backgrounds of the small scenes
node stills.js http://localhost:8000/round-5/golden-dot/ ../assets/img   # for browsers without WebGL
```

The picture at the top of the Midjourney theme is prepared by `midjourney.py`. It cuts the sky away, takes off most of the grain, and gives the pines, grass, hills and house the average colors they have in a second picture. Red lamplight becomes amber. Then it cuts the picture into four layers, `o_far`, `o_ridge`, `o_pines` and `o_lawn`, which move at different speeds as the page scrolls. The speeds are in `PIECES` in `js/scene.js`. Nothing is redrawn, except the few hidden pixels behind an edge, which continue the color next to them. A larger version of the same picture can go straight in, but a different picture needs its own outlines at the top of each part:

```
python midjourney.py VALLEY.png COLORS.png ../assets/img
node stills.js http://localhost:8000/round-5/golden-dot/ ../assets/img midjourney
```

`ref-*.jpg` are the style references for the round-five Midjourney prompts. `ref-hero.jpg` is the top of the page in the Midjourney theme at 1472 x 824, without the words, the menu and the moon. `ref-porch.jpg` is the house from the same screenshot at twice the size. `ref-moon.jpg` is `deep-moon-light.jpg` from round four with finer grain.

