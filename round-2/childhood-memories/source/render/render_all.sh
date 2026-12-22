#!/bin/sh
# Renders every picture on the site. Needs Python with the `bpy` wheel (Blender 5.3): PY=/path/to/python ./render_all.sh out/
set -e
cd "$(dirname "$0")"
PY=${PY:-python3}
OUT=${1:-out}
mkdir -p "$OUT"
for t in dusk morning; do
  $PY car.py $t "$OUT/car-$t.png" 2560 1440 40
  for l in far mid near; do $PY landscape.py $l $t "$OUT/land-$l-$t.png" 3600 32; done
done
for t in night day; do
  $PY room.py wide $t "$OUT/room-wide-$t.png" 2560 1440 40
  $PY chairs.py $t "$OUT/chairs-$t.png" 2400 1600 36
done
for k in globe plant dolls radio house clock tapes rainbow; do
  for s in rest lit; do $PY shelf.py $k $s "$OUT/shelf-$k-$s.png" 720 964 28; done
done
for t in night day; do
  $PY room.py tall $t "$OUT/room-tall-$t.png" 1080 2490 32
  $PY chairs.py $t "$OUT/chairs-tall-$t.png" 1200 1500 32 tall
done
$PY room.py portrait day "$OUT/portrait-day.png" 1600 1600 40
$PY room.py portrait night "$OUT/portrait-night.png" 1600 1600 40
$PY drawer.py "$OUT/drawer.png" 2400 200
