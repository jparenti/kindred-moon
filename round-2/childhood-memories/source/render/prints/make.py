"""The four framed prints on the wall, drawn as cut paper. Writes SVG files next to this script."""
import math
import os
import random

W, H = 900, 1200
OUT = os.path.dirname(os.path.abspath(__file__))


def save(name, body):
    with open(os.path.join(OUT, name + '.svg'), 'w') as f:
        f.write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">{body}</svg>')


def at(x, y, r=0, s=1):
    return f'transform="translate({x} {y}) rotate({r}) scale({s})"'


def cut_leaf(L, w, fill, vein=None):
    s = f'<path d="M0 0C{w} {-L * .2} {w * 1.05} {-L * .68} 0 {-L}C{-w * .9} {-L * .72} {-w * 1.1} {-L * .24} 0 0Z" fill="{fill}"/>'
    if vein:
        s += f'<path d="M0 {-L * .06}Q{w * .06} {-L * .5} 0 {-L * .9}" stroke="{vein}" stroke-width="{max(3, w * .06):.1f}" fill="none" stroke-linecap="round"/>'
    return s


def strawberry(x, y, r, s, red, seed='#f0cf8a', leaf='#2f4d37'):
    random.seed(int(x + y))
    body = ('<path d="M0 -150C70 -178 176 -150 184 -52C192 62 84 196 8 226C-6 232 -20 230 -32 222'
            'C-112 170 -196 60 -186 -52C-178 -146 -72 -176 0 -150Z" fill="%s"/>' % red)
    seeds = ''
    for row in range(6):
        yy = -92 + row * 50
        half = [150, 160, 142, 112, 76, 36][row]
        n = [5, 6, 5, 4, 3, 2][row]
        for i in range(n):
            xx = -half + 2 * half * (i + .5) / n + (12 if row % 2 else -8)
            seeds += f'<ellipse cx="{xx:.0f}" cy="{yy + random.randint(-7, 7)}" rx="6.5" ry="11.5" fill="{seed}" transform="rotate({random.randint(-14, 14)} {xx:.0f} {yy})"/>'
    top = ''.join(f'<g transform="translate(0 -146) rotate({a})">{cut_leaf(ln, 30, leaf)}</g>'
                  for a, ln in ((-118, 118), (-78, 104), (-34, 92), (22, 98), (70, 108), (112, 122), (158, 84), (200, 80)))
    stem = f'<path d="M0 -150C6 -200 22 -226 44 -250" stroke="{leaf}" stroke-width="17" fill="none" stroke-linecap="round"/>'
    return f'<g {at(x, y, r, s)}>{body}{seeds}{stem}{top}</g>'


def strawberries():
    stripes = ''.join(f'<rect x="{x}" width="30" height="{H}" fill="#cf8570"/>' for x in range(0, W, 60))
    save('strawberries', f'<rect width="{W}" height="{H}" fill="#dc9c86"/>{stripes}'
         + strawberry(330, 410, -16, 1.02, '#a3352a') + strawberry(560, 800, 12, 1.32, '#8f2a22'))


def sunrise():
    s = f'<rect width="{W}" height="{H}" fill="#f0dcb6"/>'
    cx, cy = 450, 640
    for i in range(24):
        a0, a1 = math.radians(180 + i * 7.5), math.radians(180 + (i + .5) * 7.5)
        R = 900
        s += (f'<path d="M{cx} {cy}L{cx + R * math.cos(a0):.0f} {cy + R * math.sin(a0):.0f}'
              f'L{cx + R * math.cos(a1):.0f} {cy + R * math.sin(a1):.0f}Z" fill="#d98a3a"/>')
    for r, c in ((330, '#a93a2b'), (258, '#cf6b3d'), (188, '#e5a24b'), (118, '#f0cf8a')):
        s += f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="{c}"/>'
    s += ('<path d="M0 700C160 610 300 640 470 700S780 760 900 670V1200H0Z" fill="#8fa07a"/>'
          '<path d="M0 860C210 760 420 800 610 870S820 910 900 880V1200H0Z" fill="#4f6b49"/>'
          '<path d="M0 1030C240 940 520 960 900 1040V1200H0Z" fill="#2b4a38"/>')
    save('sunrise', s)


def bird():
    s = f'<rect width="{W}" height="{H}" fill="#6c7f5c"/>'
    s += '<path d="M0 1010H900V1200H0Z" fill="#4a2b1b"/>'
    crest = ''.join(f'<g transform="translate(470 330) rotate({a})">{cut_leaf(L, 25, c)}</g>'
                    for a, L, c in ((-62, 190, '#d99a35'), (-42, 236, '#e9bd66'), (-22, 262, '#d99a35'), (-2, 240, '#e9bd66')))
    s += crest
    s += ('<path d="M455 262C566 236 654 306 660 408C664 486 640 520 660 610C700 780 640 940 520 1012'
          'C470 1040 402 1050 352 1096L300 1176L262 1150C300 1060 296 980 292 880C286 700 330 600 352 500'
          'C338 400 356 286 455 262Z" fill="#f0e2ca"/>')
    s += ('<path d="M600 640C640 780 580 930 440 1010C400 1034 372 1040 340 1086C330 960 360 800 440 700'
          'C486 642 550 610 600 640Z" fill="#dcc6a4"/>')
    for i in range(4):
        s += f'<path d="M{430 + i * 34} {768 + i * 6}C{404 + i * 38} {842 - i * 8} {390 + i * 44} {900 - i * 24} {376 + i * 52} {950 - i * 42}" stroke="#bfa27c" stroke-width="9" fill="none" stroke-linecap="round"/>'
    s += '<ellipse cx="524" cy="440" rx="46" ry="38" fill="#d8957f"/>'
    s += '<path d="M640 352C706 346 742 396 722 470C716 492 700 496 694 474C684 440 662 430 640 428Z" fill="#33302b"/>'
    s += '<circle cx="570" cy="362" r="17" fill="#1b2420"/><circle cx="576" cy="356" r="5" fill="#f0e2ca"/>'
    s += '<path d="M456 1000v70M520 984v84" stroke="#33302b" stroke-width="18" stroke-linecap="round"/>'
    save('bird', s)


def lemons():
    random.seed(4)
    s = f'<rect width="{W}" height="{H}" fill="#c98a72"/>'
    s += '<path d="M300 700C300 620 600 620 600 700C640 820 640 960 560 1080H340C260 960 260 820 300 700Z" fill="#f0e2ca"/>'
    for i in range(5):
        s += f'<path d="M{286 - (i % 3) * 5} {770 + i * 58}H{614 + (i % 3) * 5}" stroke="#a93a2b" stroke-width="{14 if i % 2 else 6}"/>'
    s += '<rect y="1066" width="900" height="134" fill="#8f2a22"/>'
    stems = (('M450 690C440 520 380 420 250 330', 1), ('M450 690C452 500 470 330 450 170', 1), ('M455 690C480 540 560 440 680 360', 1))
    for d, _ in stems:
        s += f'<path d="{d}" stroke="#2f4d37" stroke-width="13" fill="none" stroke-linecap="round"/>'
    for x, y, r, L in ((250, 330, -70, 170), (300, 372, -10, 150), (356, 440, -100, 170), (400, 500, 20, 150), (450, 170, -20, 170),
                       (452, 250, 60, 170), (456, 330, -62, 160), (462, 430, 48, 150), (680, 360, 62, 170), (626, 398, 0, 160),
                       (560, 460, 96, 170), (510, 540, 40, 130)):
        s += f'<g {at(x, y, r)}>{cut_leaf(L, 42, random.choice(["#2f4d37", "#4f6b49", "#3a5a40"]), "#8fa07a")}</g>'
    for x, y, r in ((300, 520, 20), (540, 300, -24), (640, 560, 14), (380, 268, 30)):
        s += (f'<g {at(x, y, r)}><path d="M0 -92C16 -86 22 -78 30 -70C70 -50 70 40 28 66C20 76 12 84 0 90'
              f'C-12 84 -20 76 -28 66C-70 40 -70 -50 -30 -70C-22 -78 -14 -86 0 -92Z" fill="#e2a93f"/>'
              f'<path d="M-30 -30C-40 -6 -36 22 -26 38" stroke="#f3d592" stroke-width="10" fill="none" stroke-linecap="round"/></g>')
    save('lemons', s)


strawberries(); sunrise(); bird(); lemons()
