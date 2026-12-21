#!/bin/sh
# Renders every picture on the site. Needs Python with the `bpy` wheel (Blender 5.3): PY=/path/to/python ./render_all.sh out/
set -e
cd "$(dirname "$0")"
PY=${PY:-python3}
OUT=${1:-out}
mkdir -p "$OUT"
$PY gobo.py gobo.png
$PY dots.py dots.png
for t in day night; do
  $PY room.py wide $t "$OUT/room-wide-$t.png" 2560 1440 48
  $PY room.py tall $t "$OUT/room-tall-$t.png" 1080 2490 40
  $PY chairs.py $t "$OUT/chairs-$t.png" 2400 1600 48
done
for k in globe plant dolls disco house clock tapes rainbow; do
  for s in rest lit; do $PY shelf.py $k $s "$OUT/shelf-$k-$s.png" 720 964 36; done
done
for t in day night; do
  $PY room.py lamp $t "$OUT/lamp-$t.png" 1400 1660 48
  $PY room.py portrait $t "$OUT/portrait-$t.png" 1600 1600 40
  $PY chairs.py $t "$OUT/chairs-tall-$t.png" 1200 1500 40 tall
done
$PY drawer.py "$OUT/drawer.png" 2400 200
