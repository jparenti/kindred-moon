# Golden Dot, round six

Round five with Francesca's notes: who she is comes right after the opening, and the facts about the practice are hers. The look, the moon's way down the page, the drive home and all switches are the same.

## What changed from round five

- The page now runs: opening, one sentence, Francesca, who I work with, the drive home, Why Kindred Moon, what you might be carrying, how it starts, fees, contact. The full stop of the one sentence turns into Francesca's photo.
- Women and teens from 12 come first. Family sessions are one sentence under "Who I work with" and a row in the fees.
- LGBTQIA+ affirming is in the opening, in the introduction and as its own part of "Who I work with", and the form asks for pronouns (optional).
- Fees: $115 for 50 minutes, $160 for a family session, sliding scale. Thursdays in person, the other days by telehealth: the moon lands on the T of Thursday.
- The last moon of "What you might be carrying" sets behind the hills of its picture (`data-leave="sink"`), and then the lamp in the room comes on.
- On phones the moon no longer travels behind the words between two pictures: it leaves with the first and comes back in the second.

And from the notes after that:

- Headlines are in TWK Issey. The paragraphs that open a section are in Issey too, 28.8 px in a large window, so they stand apart from the 16 px text in Geist. Body text in Issey is a switch in the Adjust panel (`?body=issey`, or `data-body="issey"` on `<html>`).
- All light text has the light color of the logo: `--porcelain` is `var(--logo)`.
- `moon.py` takes most of the shadow at the upper left off the moon, and gives that side as much light around it as the lower right.
- It also writes `moon-day.webp`, a nearly white version of the same moon, for the morning at the bottom of the page.
- The way from Francesca's photo to "Who I work with" takes at least a second and a half, however fast the page scrolls: `data-slow` in seconds, in `js/moon.js`. The moon phases between the pictures there take half as long as before (`WIPE` in `js/site.js`).
- The nine small moons come up the last little bit when half of their picture is in the window, one after the other: `RISE` in `js/scenes.js`.
- The dot of the logo at the bottom fills up like a crescent (`data-wax`, and `WAX` in `js/moon.js`).
- The picture at the bottom melts into the green over a longer way (`melt` in `js/site.js`), and there is no longer a thin line where the picture ends and the footer begins.

## To fill in before launch

| What | Where |
| --- | --- |
| Booking page | `BOOKING` in `js/site.js`. It is the portal address from Sessions Health (Account Settings > Portal) with `/request` at the end. Both "Book a free call" buttons then go there. While it is empty, they lead to the form and a note. |
| License number | the two `data-fact="license"` in `index.html` |
| Length of a family session | the second row of `.rates` in `index.html` |
| The form | the end of `js/site.js`: it does not send yet |
| Web license for TWK Issey | Weltkern. Without it, take `data-face="issey"` out of `index.html` |

The circle for "LGBTQIA+ teens and adults" (`assets/img/view-lgbtq.webp`) is part of the wildflower picture for now, made by `source/view_lgbtq.py`. To change it, save a square picture under the same name.

## Going back to the previous pictures

Pictures is the first thing in the Adjust panel: **New pictures** (the standard set), **Previous pictures**, **Deep rose dusk** and **Muted pine**. The panel remembers the choice in that browser, and `?look=midjourney` in the address opens the previous set directly. To make the previous set the standard one, change `data-look="new"` to `data-look="midjourney"` at the top of `index.html`. No picture of the previous set was changed.

| Set | `data-look` | Its own pictures |
| --- | --- | --- |
| New pictures | `new` | opening, moon and its light, street, morning valley, in `assets/img/new/`, and the nine "carrying" scenes, in `assets/img/new/small/` and closer in `assets/img/new/close/` |
| Previous pictures | `midjourney` | opening, in `assets/img/midjourney/` |
| Deep rose dusk | `dusk` | everything, in `assets/img/dusk/` |
| Muted pine | `pine` | everything, in `assets/img/` |

What a Midjourney set doesn't have, it takes from Deep rose dusk: the teens, the woman, the family and the room, and in the previous set the nine small scenes too. `PAINTED` in `js/scene.js` lists the pictures each set has. To add one, save it under the same name in the folder of that set and add its name there.

## Color harmony

The second group in the Adjust panel, for every set of pictures. The windows in the pictures are orange, the moon is pale and the logo is a mustard yellow. Each option lets one of them set the hue for all the warm colors:

| Option | `data-harmony` | Hue | What changes |
| --- | --- | --- | --- |
| As it is | none | | nothing, this is the standard |
| Logo leads | `logo` | 82° | windows, lamps and moon turn to the yellow of the logo |
| Windows lead | `windows` | 68° | logo, circles, buttons and lines turn to the amber of the windows, which is the opposite of the dusk blue |
| Moon leads | `moon` | 75° | everything turns to the pale gold of the moon, and the windows get softer |

`?harmony=windows` in the address opens one directly. To make one the standard, put `data-harmony="windows"` on `<html>` in `index.html`. The colors of the page are in the harmony block of `css/site.css`. The pictures are recolored in the browser by `warm()` in `js/scene.js`, with the numbers in `HARMONIES`: it only touches the warm light and leaves the rose of the sky, the greens and the blues alone. Without WebGL, only the colors of the page change.

The gold outlines (circles, the "Reach out" button, small rings) have the color of the logo: `--brass` is `var(--gold)`.

## Wide or close "carrying" pictures

The third group in the Adjust panel, only for the new pictures. **Wide** is the standard. **Close** is the same nine pictures, cropped around the subject. `?scenes=close` in the address opens it directly. To make it the standard, put `data-scenes="close"` on `<html>` in `index.html`.

The close pictures are made by `source/closer.py`, and `close: part(...)` in `js/carrying.js` says which part of the picture is left. `js/scenes.js` draws both. The moon sits higher in the close ones (`HIGH`), in the same place in all nine. The birds, the kite, the boat and the car are also a little larger there than the crop alone would make them.

## Type

Headlines are in TWK Issey, with Geist for the rest. Where the Issey file is missing, Hedvig Letters Serif takes its place. The scale starts from body 16 and ratio 1.25, and the H1 is 1.25 times the H2. In a window 1728 px wide that gives 80.4, 64.3, 56.1, 40, 26.1, 28.8 (25.2 in the other fonts), 16, 13.6 and 12.2 px. The sizes are at the top of `css/site.css`, and `STYLES` in `js/adjust.js` holds the same numbers for the panel.

## What the moon does

`js/moon.js` explains the attributes. From round five:

- The full stop under the opening is printed on the page from the start (`data-print`). The moon lifts it off when it leaves for Francesca's photo.
- The circles open with an exponential ease-out that takes about a second: half of the circle is there after a tenth of a second. The moon phase between the pictures of "Who I work with" has the same easing, and leans over by 27 degrees.
- In "How it starts" the moon is the round light behind the wall in the picture (`data-behind`). The room is dark until you get there. `room-dark.webp` is that picture with the light off, made by `source/room_dark.py`.
- In the new set, the moon at the bottom of the page is the one from the top in lighter colors. The other sets make theirs paler in the morning (`--day`).
- The light around the new moon ended too soon and looked like a ring. `glow.webp` is now only the bright part near the moon, and `LIGHT` in `js/scene.js` goes on from there and fades out slowly, as fine specks.
- Between the pictures of "Who I work with" there are two wipes with the same shape, speed and easing: the first takes the picture off the gold moon, and when the circle is all gold, the second brings in the next picture (`turnTo` in `js/site.js`). A click during the first wipe only changes which picture comes.
- Francesca's photo stays open until only its lower edge is left in the window: `data-keep` is how far its middle is above the window by then, in parts of its own size.

The lamps in the house at the top flicker a little (`flicker()` in `js/site.js`, and the lines about `uLamps` in the shader in `js/scene.js`). The porch and the windows each do it at their own pace, by a few percent. Only the part of the canvas around the house is drawn again. It is off for people who ask for reduced motion.

## Switching headline fonts

The Headline font switch is in the Adjust panel: TWK Issey, Hedvig, Season Mix, Newsreader, Recoleta and Sentient, with a weight slider for the fonts that have more than one. Season Mix and Recoleta are paid fonts. Their files are not in this repository and must not be, so they only show on computers that have them installed, in Chrome. Newsreader is free (SIL Open Font License, `assets/fonts/newsreader-OFL.txt`), from 200 to 800, and starts at 460. Sentient is a variable font, so the slider takes every number from 200 to 700. Each font keeps its own headline sizes, weights and spacing. `?font=hedvig`, `season`, `newsreader`, `recoleta` or `sentient` in the address opens one directly.

In the code, the font is `data-face` on `<html>`. To make another font the standard, for example Newsreader, put `data-face="newsreader"` in `index.html` and the picked weight in its block of `css/site.css`.

Sentient's license (ITF Free Font License 2.0, from Fontshare) allows using it on your own website, but not passing the file on through a repository. This repository is public, so the file is left out of it. To see Sentient on your computer, copy `Sentient-Variable.woff2` from the Fontshare download into `assets/fonts/`; git ignores it. Without that file, the page loads the font from Fontshare's own server.

TWK Issey (Weltkern) is a paid font. The notice in the file forbids changing it and storing it on a public server, so it is left out of this repository too. To see it on your computer, copy `twkissey-regular.woff2` into `assets/fonts/`; git ignores it. Without the file, the page shows Hedvig. The website needs a web license for it before it goes live. To go back to Hedvig, take `data-face="issey"` out of `index.html`.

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
cd round-6/golden-dot/source
python site_pictures.py ORIGINALS ../assets/img          # or only some: hero street circles room moon
python plates.py ../assets/img                           # backgrounds of the small scenes
node stills.js http://localhost:8000/round-6/golden-dot/ ../assets/img   # for browsers without WebGL
```

### The new set

The originals are `hero.png`, `moon.png`, `houses-0.png` to `houses-3.png`, `morning-hills.png` and a folder with the nine "carrying" pictures. COLORS is a picture with the colors to match.

```
python midjourney.py hero.png COLORS.png ../assets/img new      # hero.png made 2912 px wide first
python moon.py moon.png ../assets/img
python street.py FOLDER ../assets/img
python morning.py morning-hills.png ../assets/img
python room_dark.py ../assets/img
python carrying.py CARRYING ../assets/img              # or only one: anxiety depression adhd ...
RAW=RAWFOLDER python carrying.py CARRYING ../assets/img                               # the same, and keeps everything without loss for the close ones
MODEL=MODELS/realesrgan-x4plus python closer.py RAWFOLDER BIGFOLDER ../assets/img     # or only one: bg-anxiety, boat, kite ...
node stills.js http://localhost:8000/round-6/golden-dot/ ../assets/img new
```

Each script says at the top what it does. They cut the sky away, match the colors to the opening, and cut the picture into layers that move at different speeds. The outlines in them fit these pictures only. `carrying.py` also cuts out what moves in a small scene (leaves, cloud, car, boat, birds, kite, tree) and fills the picture in behind it; `js/carrying.js` moves the pieces. `closer.py` enlarges the crops with Real-ESRGAN (`pip install ncnn`, and the model files from the `realesrgan-ncnn-py` package), which keeps edges sharp but takes the grain out, so it puts back grain that measures the same as in the wide pictures. The left half of `houses-0.png` is left out, because Midjourney painted a tree and a house there on top of each other.

### The previous set

The picture at the top of the page is prepared by `midjourney.py`. It cuts the sky away, takes off most of the grain, and gives the pines, grass, hills and house the average colors they have in a second picture. Red lamplight becomes amber. Then it cuts the picture into four layers, `o_far`, `o_ridge`, `o_pines` and `o_lawn`, which move at different speeds as the page scrolls. The speeds are in `PIECES` in `js/scene.js`. Nothing is redrawn, except the few hidden pixels behind an edge, which continue the color next to them. A larger version of the same picture can go straight in, but a different picture needs its own outlines at the top of each part:

```
python midjourney.py VALLEY.png COLORS.png ../assets/img
node stills.js http://localhost:8000/round-6/golden-dot/ ../assets/img midjourney
```

`ref-*.jpg` are the style references for the round-five Midjourney prompts. `ref-hero.jpg` is the top of the page in the previous set at 1472 x 824, without the words, the menu and the moon. `ref-porch.jpg` is the house from the same screenshot at twice the size. `ref-moon.jpg` is `deep-moon-light.jpg` from round four with finer grain.

