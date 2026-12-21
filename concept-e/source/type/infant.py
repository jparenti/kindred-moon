"""Kindred Reader: TeX Gyre Schola with the one-storey a and g of a first reading book."""
import sys
from fontTools.ttLib import TTFont
from fontTools.pens.t2CharStringPen import T2CharStringPen

BOWL = [((40+362-40, 454), (313, 481), (250, 481)), ((128, 481), (36, 370), (36, 222)),
        ((36, 85), (122, -15), (239, -15)), ((301, -15), (335, 3), (375, 58))]
COUNTER = [((375, 107), (336, 39), (258, 39)), ((184, 39), (141, 108), (141, 228)),
           ((141, 368), (180, 438), (259, 438)), ((299, 438), (335, 412), (354, 370)),
           ((369, 337), (375, 301), (375, 244))]

def stem_top_and_bowl(p):
    p.lineTo((469, 309)); p.lineTo((470, 381))
    p.curveTo((472, 400), (475, 414), (486, 466))
    p.lineTo((449, 466)); p.lineTo((402, 398))
    for c in BOWL: p.curveTo(*c)

def counter(p):
    p.moveTo((375, 244))
    for c in COUNTER: p.curveTo(*c)
    p.closePath()

def draw_a(p):
    p.moveTo((549, 0)); p.lineTo((549, 43)); p.lineTo((531, 43))
    p.curveTo((477, 43), (469, 53), (469, 116))
    stem_top_and_bowl(p)
    p.lineTo((375, -7)); p.closePath(); counter(p)

def draw_g(p):
    p.moveTo((469, 10))
    stem_top_and_bowl(p)
    p.lineTo((375, -24))
    p.curveTo((375, -122), (333, -170), (240, -170))
    p.curveTo((196, -170), (166, -160), (152, -146))
    p.curveTo((162, -138), (167, -126), (167, -113))
    p.curveTo((167, -85), (145, -64), (116, -64))
    p.curveTo((84, -64), (60, -88), (60, -121))
    p.curveTo((60, -174), (124, -209), (234, -209))
    p.curveTo((388, -209), (469, -132), (469, 10))
    p.closePath(); counter(p)

src, out = sys.argv[1:3]
f = TTFont(src)
cff = f['CFF '].cff; top = cff.topDictIndex[0]; gs = f.getGlyphSet()
for name, fn, w in (('a', draw_a, 566), ('g', draw_g, 531)):
    pen = T2CharStringPen(w, gs); fn(pen)
    old = top.CharStrings[name]
    cs = pen.getCharString(private=old.private, globalSubrs=old.globalSubrs)
    top.CharStrings[name] = cs
    f['hmtx'][name] = (w, 36)
for n in f['name'].names:
    s = n.toUnicode()
    for a, b in (('TeXGyreSchola-Regular', 'KindredReader-Regular'), ('TeX Gyre Schola', 'Kindred Reader'), ('TeXGyreSchola', 'KindredReader')):
        s = s.replace(a, b)
    n.string = s
cff.fontNames[0] = 'KindredReader-Regular'
top.FullName = 'Kindred Reader Regular'; top.FamilyName = 'Kindred Reader'
f.save(out)
