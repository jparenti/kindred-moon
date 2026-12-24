# Golden Dot, round five

Round four with a new set of pictures from Midjourney, a smaller type scale, and calmer details. The set of pictures from before is still here, one click away.

## Going back to the previous pictures

Pictures is the first thing in the Adjust panel: **New pictures** (the standard set), **Previous pictures**, **Deep rose dusk** and **Muted pine**. The panel remembers the choice in that browser, and `?look=midjourney` in the address opens the previous set directly. To make the previous set the standard one, change `data-look="new"` to `data-look="midjourney"` at the top of `index.html`. No picture of the previous set was changed.

| Set | `data-look` | Its own pictures |
| --- | --- | --- |
| New pictures | `new` | opening, moon and its light, street, morning valley, in `assets/img/new/` |
| Previous pictures | `midjourney` | opening, in `assets/img/midjourney/` |
| Deep rose dusk | `dusk` | everything, in `assets/img/dusk/` |
| Muted pine | `pine` | everything, in `assets/img/` |

What a Midjourney set doesn't have, it takes from Deep rose dusk: the teens, the woman, the family, the room and the nine small scenes. `PAINTED` in `js/scene.js` lists the pictures each set has. To add one, save it under the same name in the folder of that set and add its name there.

## Type

Headlines are in Hedvig Letters Serif for now, with Geist for the rest. The scale starts from body 16 and ratio 1.25, and the H1 is 1.25 times the H2. In a window 1728 px wide that gives 80.4, 64.3, 56.1, 40, 26.1, 25.2, 16, 13.6 and 12.2 px. The sizes are at the top of `css/site.css`, and `STYLES` in `js/adjust.js` holds the same numbers for the panel.

## What the moon does

`js/moon.js` explains the attributes. New in this round:

- The full stop under the opening is printed on the page from the start (`data-print`). The moon lifts it off when it leaves for "Who I work with".
- The circles open with an exponential ease-out that takes about a second: half of the circle is there after a tenth of a second. The moon phase between Teens, Women and Families has the same speed, and leans over by 27 degrees.
- In "How it starts" the moon passes behind the dark section to the round light in the picture (`data-behind`). The room is dark until it gets there. `room-dark.webp` is that picture with the light off, made by `source/room_dark.py`.
- The dot of the logo at the bottom fades in and moves up a little (`data-rise`).

## Switching headline fonts

The Headline font switch is in the Adjust panel: Hedvig, Season Mix and Sentient, with a weight slider for the last two. Season Mix only shows on computers that have it installed. Sentient is a variable font, so the slider takes every number from 200 to 700. Each font keeps its own headline sizes, weights and spacing. `?font=season` or `?font=sentient` in the address opens one directly.

In the code, the font is `data-face` on `<html>`. To make Sentient the standard, put `data-face="sentient"` in `index.html` and the picked weight in the `data-face="sentient"` block of `css/site.css`.

Sentient's license (ITF Free Font License 2.0, from Fontshare) allows using it on your own website, but not passing the file on through a repository. This repository is public, so the file is left out of it. To see Sentient on your computer, copy `Sentient-Variable.woff2` from the Fontshare download into `assets/fonts/`; git ignores it. Without that file, the page loads the font from Fontshare's own server.

## The code behind the sets

Everything about the page that is not listed here works as described in `round-3/golden-dot/README.md`.

| What | Muted pine | The others |
| --- | --- | --- |
| Colors and skies | the rules in `css/site.css` | the "Deep rose dusk" block of `css/site.css`, which only holds what differs, and after it the blocks for the two Midjourney sets |
| Hills behind the street and in the morning | `HILLS.pine` in `js/scene.js` | `HILLS.dusk`; the new set has its own morning, `VALLEY` |

`KM.setLook('midjourney')` in `js/site.js` fetches the other pictures first and then changes the whole page at once. Settings from the Adjust panel are saved apart from earlier rounds. Type settings apply to every set. Colors, tint and grain belong to the set they were picked in.

## Making the pictures again

The Deep rose dusk pictures are the round-three pictures with new colors. The originals folder is the same one round three used.

```
cd round-5/golden-dot/source
python site_pictures.py ORIGINALS ../assets/img          # or only some: hero street circles room moon
python plates.py ../assets/img                           # backgrounds of the small scenes
node stills.js http://localhost:8000/round-5/golden-dot/ ../assets/img   # for browsers without WebGL
```

### The new set

The originals are `hero.png`, `moon.png`, `houses-0.png` to `houses-3.png` and `morning-hills.png`. COLORS is a picture with the colors to match.

```
python midjourney.py hero.png COLORS.png ../assets/img new      # hero.png made 2912 px wide first
python moon.py moon.png ../assets/img
python street.py FOLDER ../assets/img
python morning.py morning-hills.png ../assets/img
python room_dark.py ../assets/img
node stills.js http://localhost:8000/round-5/golden-dot/ ../assets/img new
```

Each script says at the top what it does. They cut the sky away, match the colors to the opening, and cut the picture into layers that move at different speeds. The outlines in them fit these pictures only. The left half of `houses-0.png` is left out, because Midjourney painted a tree and a house there on top of each other.

### The previous set

The picture at the top of the page is prepared by `midjourney.py`. It cuts the sky away, takes off most of the grain, and gives the pines, grass, hills and house the average colors they have in a second picture. Red lamplight becomes amber. Then it cuts the picture into four layers, `o_far`, `o_ridge`, `o_pines` and `o_lawn`, which move at different speeds as the page scrolls. The speeds are in `PIECES` in `js/scene.js`. Nothing is redrawn, except the few hidden pixels behind an edge, which continue the color next to them. A larger version of the same picture can go straight in, but a different picture needs its own outlines at the top of each part:

```
python midjourney.py VALLEY.png COLORS.png ../assets/img
node stills.js http://localhost:8000/round-5/golden-dot/ ../assets/img midjourney
```

`ref-*.jpg` are the style references for the round-five Midjourney prompts. `ref-hero.jpg` is the top of the page in the previous set at 1472 x 824, without the words, the menu and the moon. `ref-porch.jpg` is the house from the same screenshot at twice the size. `ref-moon.jpg` is `deep-moon-light.jpg` from round four with finer grain.

