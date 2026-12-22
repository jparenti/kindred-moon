"""The keepsakes. Every prop stands on z=0 and faces -y (towards the camera)."""
import math
import os
import random

import bpy
import bmesh
from mathutils import Matrix, Vector

from kit import *  # noqa: F401,F403
from kit import _finish, _principled

pi = math.pi


def art(name):
    return os.path.join(HERE, name)


def moon_lamp(loc, r=.17, lit=True, parent=None):
    """The full moon, brought indoors: a globe on a small turned base."""
    g = group('moon lamp', loc)
    lathe([(0, 0), (.62 * r, 0), (.64 * r, .03 * r), (.64 * r, .12 * r), (.58 * r, .17 * r), (.3 * r, .22 * r),
           (.26 * r, .3 * r), (.34 * r, .38 * r), (.42 * r, .42 * r), (0, .42 * r)], (0, 0, 0), walnut(), parent=g)
    lathe([(.43 * r, .40 * r), (.45 * r, .43 * r), (.43 * r, .46 * r), (.38 * r, .46 * r)], (0, 0, 0), metal(), parent=g)
    m = bpy.data.materials.new('moon')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = bpy.data.images.load(art('moon.jpg'), check_existing=True)
    tc = nt.nodes.new('ShaderNodeTexCoord')
    nt.links.new(tc.outputs['Generated'], tex.inputs['Vector'])
    tex.projection = 'SPHERE'
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    e = ramp.color_ramp.elements
    nt.links.new(tex.outputs['Color'], ramp.inputs[0])
    if lit:
        e[0].position, e[0].color = .10, rgb('#cf8430')
        e[1].position, e[1].color = .72, rgb('#ffe2a4')
        nt.links.new(ramp.outputs[0], b.inputs['Emission Color'])
        b.inputs['Emission Strength'].default_value = 2.7
        b.inputs['Base Color'].default_value = (0, 0, 0, 1)
        b.inputs['Specular IOR Level'].default_value = 0
    else:
        e[0].position, e[0].color = .12, rgb('#b9a78a')
        e[1].position, e[1].color = .74, rgb('#f5ead6')
        nt.links.new(ramp.outputs[0], b.inputs['Base Color'])
        b.inputs['Subsurface Weight'].default_value = .3
        b.inputs['Subsurface Radius'].default_value = (.02, .015, .01)
        b.inputs['Roughness'].default_value = .55
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = .5
    bump.inputs['Distance'].default_value = .004
    nt.links.new(tex.outputs['Color'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    ball(r, (0, 0, 1.4 * r), m, seg=96, rot=(math.radians(-6), 0, math.radians(172)), parent=g)
    if parent:
        g.parent = parent
    return g


def framed(image, w, h, loc, wood_mat, border=.022, mat_w=.05, rot=(0, 0, 0)):
    """A framed print hung flat on a wall whose face looks to -y; `loc` is the picture's centre."""
    g = group('frame', loc, rot)
    d = .024
    for sx in (-1, 1):
        box((border, d, h + 2 * border), (sx * (w / 2 + border / 2), -d / 2, 0), wood_mat, .003, parent=g)
        box((w, d, border), (0, -d / 2, sx * (h / 2 + border / 2)), wood_mat, .003, parent=g)
    box((w, .004, h), (0, -.006, 0), paint('#efe4d0', .85), 0, parent=g)
    if image:
        me = bpy.data.meshes.new('print')
        a, b = w / 2 - mat_w, h / 2 - mat_w
        me.from_pydata([(-a, -.0085, -b), (a, -.0085, -b), (a, -.0085, b), (-a, -.0085, b)], [], [(0, 1, 2, 3)])
        uv = me.uv_layers.new()
        for i, c in enumerate(((0, 0), (1, 0), (1, 1), (0, 1))):
            uv.data[i].uv = c
        add('print', me, picture(image), g)
    return g


def flat_file(size, loc, rows=4, cols=1, body=None):
    """Low cabinet of shallow drawers with brass label pulls."""
    w, d, h = size
    g = group('flat file', loc)
    m = body or walnut()
    box((w, d, h), (0, 0, h / 2), m, .006, parent=g)
    box((w + .03, d + .025, .028), (0, -.004, h + .014), m, .005, parent=g)
    gap = .008
    dw, dh = (w - .05 - gap * (cols - 1)) / cols, (h - .05 - gap * (rows - 1)) / rows
    for c in range(cols):
        for r in range(rows):
            x = -w / 2 + .025 + dw / 2 + c * (dw + gap)
            z = .025 + dh / 2 + r * (dh + gap)
            box((dw, .02, dh), (x, -d / 2 - .006, z), m, .004, parent=g)
            box((.105, .006, .042), (x, -d / 2 - .018, z + .004), metal(), .002, parent=g)
            box((.088, .004, .024), (x, -d / 2 - .0215, z + .009), paint('#efe4d0', .9), 0, parent=g)
            tube([(x - .034, -d / 2 - .02, z - .014), (x - .03, -d / 2 - .036, z - .022), (x + .03, -d / 2 - .036, z - .022),
                  (x + .034, -d / 2 - .02, z - .014)], .0035, metal(), g)
    return g


def books(loc, specs, parent=None):
    """A lying stack. specs: (width, depth, height, colour, turn in degrees)."""
    g = group('books', loc)
    z = 0
    for w, d, h, col, turn in specs:
        b = group('book', (0, 0, z), (0, 0, math.radians(turn)))
        b.parent = g
        t = .004
        cover = paint(col, .75, .15, 300)
        box((w, d, t), (0, 0, t / 2), cover, .0015, parent=b)
        box((w, d, t), (0, 0, h - t / 2), cover, .0015, parent=b)
        box((w, .006, h), (0, -d / 2 + .001, h / 2), cover, .003, parent=b)
        box((w - .012, d - .012, h - 2 * t), (0, .004, h / 2), paint('#e9dcc0', .95, .4, 700), 0, parent=b)
        for k in (-.36, .36):
            box((.004, .001, h * .62), (w * k, -d / 2 - .0022, h / 2), metal(), 0, parent=b)
        z += h
    if parent:
        g.parent = parent
    return g, z


def television(loc, turn=0, scale=1):
    g = group('tv', loc, (0, 0, math.radians(turn)), scale)
    w, d, h = .40, .24, .27
    shell = paint('blush', .35, 0, Coat_Weight=.4)
    face = paint('#e8d9bd', .4)
    box((w, d, h), (0, 0, .06 + h / 2), shell, .028, 6, parent=g)
    box((w - .03, .02, h - .03), (0, -d / 2 - .002, .06 + h / 2), face, .018, 5, parent=g)
    screen, _ = _principled('screen', '#20302a', .12, Coat_Weight=1)
    box((.235, .02, .185), (-.05, -d / 2 - .008, .06 + h / 2), paint('walnut', .5), .024, 6, parent=g)
    cushion((.222, .03, .172), (-.05, -d / 2 - .012, .06 + h / 2), screen, .22, parent=g, sub=4)
    for i, z in enumerate((.06, -.005)):
        lathe([(0, 0), (.022, 0), (.024, .004), (.021, .018), (0, .02)], (.132, -d / 2 - .012, .06 + h / 2 + z), metal(),
              rot=(pi / 2, 0, 0), parent=g)
    for i in range(5):
        box((.055, .004, .0045), (.132, -d / 2 - .013, .06 + h / 2 - .055 - i * .011), paint('walnut', .5), 0, parent=g)
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe([(0, 0), (.007, 0), (.013, .07), (0, .07)], (sx * .14, sy * .07, 0), walnut(), parent=g,
                  rot=(sy * -.15, sx * .18, 0), seg=24)
    lathe([(.036, 0), (.03, .02), (0, .026)], (0, .02, .06 + h), paint('walnut', .5), parent=g)
    for sx in (-1, 1):
        tip = (sx * .16, .02, .06 + h + .27)
        tube([(sx * .008, .02, .06 + h + .015), tip], .0022, metal('#c9c0b0', .25), g, smooth=False)
        ball(.006, tip, metal('#c9c0b0', .25), 20, parent=g)
    return g


def vase(loc, seed=3, height=.17):
    """Ribbed vase with a loose handful of dried stems."""
    g = group('vase', loc)
    prof = smooth_profile([(.036, 0), (.06, .02), (.075, .07), (.062, .12), (.034, .155), (.04, height)])
    ob = lathe([(0, 0)] + prof + [(.034, height), (.028, height - .03), (0, height - .03)], (0, 0, 0),
               paint('milk', .45, .1, 120), seg=128, parent=g)
    for v in ob.data.vertices:
        a = math.atan2(v.co.y, v.co.x)
        k = 1 + .022 * math.cos(a * 22) * min(1, max(0, (height - v.co.z) / .05))
        v.co.x *= k
        v.co.y *= k
    rnd = random.Random(seed)
    stem = paint('#6a6a3e', .8)
    for i in range(9):
        a = rnd.uniform(0, 2 * pi)
        lean = rnd.uniform(.04, .17)
        top = Vector((math.cos(a) * lean * 1.25, math.sin(a) * lean * .7, height + rnd.uniform(.17, .36)))
        base = Vector((0, 0, height - .03))
        mid = base.lerp(top, .5) + Vector((0, 0, .03))
        tube([base, mid, top], .0021, stem, g)
        if i % 3 == 0:
            for k in range(22):
                t = k / 21
                p = top + Vector((rnd.uniform(-1, 1) * .014 * math.sin(pi * t ** .7 + .2), rnd.uniform(-1, 1) * .014, -t * .13 + .03))
                ball(rnd.uniform(.0045, .0075), p, paint('#d8b98a', .95), 10, scale=(1, 1, 1.7), parent=g)
        else:
            flower = paint(rnd.choice(('ochre', 'butter', '#c9702f')), .9)
            for ring, n, rr, tilt in ((0, 11, .021, .35), (1, 8, .014, .9)):
                for k in range(n):
                    b = 2 * pi * k / n + ring * .3
                    ball(.0085, top + Vector((math.cos(b) * rr, math.sin(b) * rr, ring * .008)), flower, 12,
                         scale=(1.35, .7, .45), rot=(0, -tilt, b), parent=g)
            ball(.011, top + Vector((0, 0, .008)), paint('#5e3a1c', .95, .8, 500), 16, scale=(1, 1, .7), parent=g)
    return g


def nesting_dolls(loc, heights=(.23, .165, .115, .075), gap=.012, colors=('strawberry', 'pine', 'ochre', 'blush')):
    """Plain, faceless nesting dolls: generations, one inside the other."""
    g = group('dolls', loc)
    x = 0
    placed = []
    for h, col in zip(heights, colors):
        r = h * .29
        x += r
        d = group('doll', (x, 0, 0))
        d.parent = g
        prof = smooth_profile([(.58, 0), (.86, .05), (1, .2), (.96, .36), (.74, .52), (.66, .6), (.72, .72), (.66, .86), (.4, .96), (0, 1)], 8)
        prof = [(a * r, b * h) for a, b in prof]
        cut = .47 * h
        lower = [(0, 0)] + [p for p in prof if p[1] <= cut]
        upper = [p for p in prof if p[1] > cut]
        lathe(lower + [(lower[-1][0] - .0015, cut + .0004)], (0, 0, 0), paint(col, .3, 0, Coat_Weight=.5, Coat_Roughness=.12), parent=d)
        lathe([(upper[0][0] - .0015, cut + .0014)] + upper, (0, 0, 0),
              paint(col, .3, 0, Coat_Weight=.5, Coat_Roughness=.12), parent=d)
        # face: a pale disc set into the scarf, left blank on purpose
        ball(r * .5, (0, -r * .262, h * .755), paint('milk', .4, 0, Coat_Weight=.4), 40, scale=(1, .98, 1), parent=d)
        # apron: one butter-coloured full moon
        ball(r * .5, (0, -r * .553, h * .24), paint('butter', .35, 0, Coat_Weight=.4), 40, scale=(1, .94, 1), parent=d)
        placed.append(d)
        x += r + gap
    for d in placed:
        d.location.x -= (x - gap) / 2
    return g


def disco_ball(loc, r=.12, hang=.5):
    g = group('disco', loc)
    m = metal('#d8cdbb', .06)
    bm = bmesh.new()
    rows = int(pi * r / .0125)
    rnd = random.Random(2)
    for i in range(rows):
        th = pi * (i + .5) / rows
        n = max(4, int(2 * pi * math.sin(th) * r / .0125))
        for k in range(n):
            ph = 2 * pi * (k + .5) / n
            nrm = Vector((math.sin(th) * math.cos(ph), math.sin(th) * math.sin(ph), math.cos(th)))
            nrm = (nrm + Vector([rnd.gauss(0, .011) for _ in range(3)])).normalized()
            c = nrm * r
            u = Vector((-math.sin(ph), math.cos(ph), 0))
            u = (u - nrm * u.dot(nrm)).normalized()
            v = nrm.cross(u)
            s = .0058
            vs = [bm.verts.new(c + u * a * s + v * b * s) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
            bm.faces.new(vs)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces:
        if f.normal.dot(f.calc_center_median()) < 0:
            f.normal_flip()
    _finish(bm, 'facets', m, 0, g)
    ball(r * .985, (0, 0, 0), paint('#2a2420', .6), 48, parent=g)
    lathe([(0, 0), (.02, 0), (.02, .02), (.006, .024), (0, .024)], (0, 0, r - .003), metal(), parent=g)
    if hang:
        tube([(0, 0, r + .02), (0, 0, r + hang)], .0012, paint('#3a2c22', .8), g, smooth=False)
    return g


def guitar(loc, rot=(0, 0, 0), scale=1, color='#d9a75e'):
    """Acoustic guitar hung on the wall; origin at the sound hole, neck towards +z."""
    g = group('guitar', loc, rot, scale)
    right = [(0, .235), (.075, .232), (.13, .2), (.142, .15), (.122, .095), (.118, .04), (.15, -.03), (.19, -.11), (.185, -.2),
             (.12, -.262), (0, -.278)]
    ctrl = right + [(-x, y) for x, y in reversed(right[1:-1])]
    ring = spline_loop(ctrl, 8)
    face = wood('#b87d3c', color, '#e6bd7c', (18, 1.2, 18), rough=.25, coat=.5)
    side = walnut()
    up = (pi / 2, 0, 0)
    slab(ring, .088, side, .003, g, (0, .0, 0), up)
    slab([(x * .985, y * .985) for x, y in ring], .008, face, .002, g, (0, -.046, 0), up)
    circ = lambda r: [(r * math.cos(2 * pi * i / 48), r * math.sin(2 * pi * i / 48)) for i in range(48)]
    slab(circ(.058), .003, paint('walnut', .4), .0008, g, (0, -.0505, .02), up)
    slab(circ(.053), .003, paint('butter', .4), .0008, g, (0, -.0515, .02), up)
    slab(circ(.048), .003, paint('#120c08', .9), .0008, g, (0, -.0525, .02), up)
    box((.13, .012, .022), (0, -.054, -.145), side, .004, parent=g)
    box((.052, .022, .47), (0, -.052, .02 + .058 + .225), side, .006, parent=g)
    box((.05, .006, .5), (0, -.065, .06 + .235), paint('#241510', .4), .002, parent=g)
    for i in range(13):
        z = .55 - .55 * (1 - 2 ** (-i / 12)) * 1.45
        box((.05, .002, .0022), (0, -.0688, z), metal(), 0, parent=g)
    head = [(-.028, 0), (.028, 0), (.038, .03), (.036, .15), (.018, .165), (-.018, .165), (-.036, .15), (-.038, .03)]
    slab(head, .018, side, .003, g, (0, -.05, .553), (pi / 2 - .12, 0, 0))
    for sx in (-1, 1):
        for k in range(3):
            tube([(sx * .034, -.045, .59 + k * .042), (sx * .054, -.045, .59 + k * .042)], .0024, metal('#cfc6b6', .2), g, smooth=False)
            ball(.0085, (sx * .058, -.045, .59 + k * .042), paint('milk', .3), 16, scale=(1, .5, .8), parent=g)
    for k in range(6):
        x = -.0185 + k * .0074
        tube([(x * 1.25, -.063, -.145), (x, -.0712, .55), (x * 1.1, -.052, .6)], .0006, metal('#d6c7a4', .2), g, smooth=False)
    return g


def fig_tree(loc, height=1.5, seed=5, pot='strawberry', lean=(-.03, 0), spread=1.0):
    g = group('fig', loc)
    lathe([(0, 0), (.12, 0), (.125, .01), (.16, .27), (.17, .275), (.17, .31), (.15, .31), (.145, .27), (0, .265)], (0, 0, 0),
          paint(pot, .7, .2, 80), parent=g)
    lathe([(.147, .272), (.08, .286), (0, .29)], (0, 0, 0), paint('#2a1a12', 1, 1, 90), parent=g)
    rnd = random.Random(seed)
    bark = paint('#6b5138', .9, .6, 60)
    top = Vector((lean[0], lean[1], height))
    pts = [Vector((0, 0, .28)), Vector((.02, .01, .28 + (height - .28) * .35)), Vector((-.015, 0, .28 + (height - .28) * .7)), top]
    tube(pts, .013, bark, g, taper=(1, .85, .7, .4))
    mats = [leaf_mat(c) for c in ('#33512f', '#3f6138', '#2a4529', '#4d7042')]
    n = 46
    for i in range(n):
        t = i / (n - 1)
        z = .28 + (height - .28) * (.30 + .72 * t)
        ang = i * 2.399 + rnd.uniform(-.3, .3)
        L = rnd.uniform(.17, .25) * (1.05 - .35 * t) * spread
        pitch = rnd.uniform(-.1, .55) + .55 * t
        off = Vector((math.cos(ang), math.sin(ang), 0)) * rnd.uniform(.02, .07)
        base = Vector((pts[-1].x * t, 0, z)) + off
        tube([base - off * 1.05 - Vector((0, 0, .02)), base], .0032, paint('#7f8a55', .7), g, smooth=False)
        m = Matrix.Translation(base) @ Matrix.Rotation(ang - pi / 2, 4, 'Z') @ Matrix.Rotation(pitch, 4, 'X') @ Matrix.Rotation(rnd.uniform(-.35, .35), 4, 'Y')
        leaf(L, L * .66, mats[rnd.randrange(4)], curl=rnd.uniform(.15, .5), fiddle=.3, parent=g, matrix=m)
    return g


def mug(loc, color='strawberry', turn=0, tea=True):
    g = group('mug', loc, (0, 0, turn))
    lathe([(0, 0), (.034, 0), (.039, .005), (.041, .09), (.039, .093), (.037, .09), (.035, .012), (0, .01)], (0, 0, 0),
          paint(color, .3, 0, Coat_Weight=.5), parent=g)
    tube([(.038, 0, .075), (.064, 0, .07), (.068, 0, .045), (.058, 0, .026), (.038, 0, .022)], .0055,
         paint(color, .3, 0, Coat_Weight=.5), g)
    if tea:
        lathe([(.0372, .078), (0, .078)], (0, 0, 0), paint('#6d3413', .08), parent=g)
    return g


# ---------------------------------------------------------------- shelf keepsakes

def clear_glass():
    """Glass that lets shadow rays through, so what is inside stays lit."""
    m = bpy.data.materials.new('clear')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    g = nt.nodes.new('ShaderNodeBsdfGlass')
    g.inputs['IOR'].default_value = 1.12
    g.inputs['Roughness'].default_value = 0
    gl = nt.nodes.new('ShaderNodeBsdfGlossy')
    gl.inputs['Roughness'].default_value = .02
    fr = nt.nodes.new('ShaderNodeFresnel')
    fr.inputs['IOR'].default_value = 1.45
    a = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(fr.outputs[0], a.inputs[0])
    nt.links.new(g.outputs[0], a.inputs[1])
    nt.links.new(gl.outputs[0], a.inputs[2])
    t = nt.nodes.new('ShaderNodeBsdfTransparent')
    lp = nt.nodes.new('ShaderNodeLightPath')
    b = nt.nodes.new('ShaderNodeMixShader')
    nt.links.new(lp.outputs['Is Shadow Ray'], b.inputs[0])
    nt.links.new(a.outputs[0], b.inputs[1])
    nt.links.new(t.outputs[0], b.inputs[2])
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(b.outputs[0], o.inputs[0])
    return m


def toy_house(loc, s=1, lit=True, parent=None, turn=-24, wall='milk', roof='strawberry'):
    """A plain wooden house with one window lit."""
    g = group('house', loc, (0, 0, math.radians(turn)), s)
    w, d, h = .15, .12, .12
    body = slab([(-w / 2, 0), (w / 2, 0), (w / 2, h), (0, h + .075), (-w / 2, h)], d, paint(wall, .5, .12, 200), .0025, g,
                (0, 0, .012), (pi / 2, 0, 0))
    ang = math.atan2(.075, w / 2)
    L = math.hypot(.075, w / 2) + .022
    for sx in (-1, 1):
        box((L, d + .034, .011), (sx * (w / 4 + .004), 0, .012 + h + .0375 + .006), paint(roof, .5, .12, 200), .002,
            rot=(0, sx * ang, 0), parent=g)
    box((.026, .026, .06), (.04, .02, .012 + h + .075), paint(roof, .5, .12, 200), .002, parent=g)
    box((w + .05, d + .05, .014), (0, 0, .006), oak(), .003, parent=g)
    warm = glow('#ffbd62', 7) if lit else paint('#2a2420', .3)
    dark = paint('#3a4a3c', .4)
    fy = -d / 2 - .001
    for x, z, m in ((-.036, .092, warm), (.036, .092, dark)):
        box((.034, .003, .036), (x, fy, z), m, 0, parent=g)
        fr = paint('walnut', .5)
        for dx, dz, sw, sh in ((0, .019, .042, .004), (0, -.019, .042, .004), (.019, 0, .004, .042), (-.019, 0, .004, .042),
                               (0, 0, .0025, .036), (0, 0, .034, .0025)):
            box((sw, .006, sh), (x + dx, fy - .002, z + dz), fr, 0, parent=g)
    box((.034, .005, .058), (0, fy, .041), paint('pine', .45), .001, parent=g)
    ball(.0028, (.010, fy - .004, .04), metal(), 12, parent=g)
    if parent:
        g.parent = parent
    return g


def snow_globe(loc, r=.105):
    g = group('globe', loc)
    lathe([(0, 0), (.098, 0), (.1, .006), (.092, .05), (.082, .062), (.08, .07), (0, .07)], (0, 0, 0), walnut(), parent=g)
    lathe([(.083, .058), (.0855, .063), (.083, .069)], (0, 0, 0), metal(), parent=g)
    c = .062 + r * .86
    ball(r, (0, 0, c), clear_glass(), 96, parent=g)
    lathe([(0, .03)] + smooth_profile([(0.0, .034), (.03, .03), (.06, .012), (.078, -.004)]) + [(0, -.004)], (0, 0, .066),
          paint('#f3ecdf', .9, .5, 160), parent=g)
    toy_house((.012, 0, .094), .42, False, g, -18)
    for x, y, h in ((-.042, .012, .056), (-.028, -.022, .04), (.052, .02, .046)):
        for k in range(3):
            lathe([(h * (.34 - k * .08), 0), (0, h * .46)], (x, y, .078 + h * (.12 + k * .25)), paint('#33512f', .8), seg=24, parent=g)
        lathe([(.003, 0), (.003, h * .3)], (x, y, .074), walnut(), seg=12, parent=g)
    rnd = random.Random(11)
    flake = paint('#fffaf0', .6)
    for _ in range(150):
        while True:
            p = Vector([rnd.uniform(-1, 1) for _ in range(3)])
            if p.length < .9 and p.z > -.45:
                break
        ball(rnd.uniform(.0011, .0023), p * r + Vector((0, 0, c)), flake, 8, parent=g)
    return g


def pot_plant(loc, pot='#b5603f', r=.052, h=.085, leaves=16, seed=4, scale=1.0, empty=False):
    g = group('pot', loc)
    clay = paint(pot, .85, .25, 90)
    lathe([(0, 0), (.72 * r, 0), (.75 * r, .003), (.97 * r, h * .74), (1.1 * r, h * .75), (1.13 * r, h), (1.02 * r, h),
           (.93 * r, h * .8), (.7 * r, h * (.12 if empty else .8)), (0, h * (.1 if empty else .8))], (0, 0, 0), clay, parent=g)
    if empty:
        return g
    lathe([(.95 * r, h * .8), (.5 * r, h * .87), (0, h * .88)], (0, 0, 0), paint('#2a1a12', 1, 1, 120), parent=g)
    rnd = random.Random(seed)
    mats = [leaf_mat(c) for c in ('#476b3a', '#38582f', '#5a7d45')]
    for i in range(leaves):
        a = i * 2.399 + rnd.uniform(-.2, .2)
        t = i / leaves
        lean = (.115 * (1 - t) + .018) * scale
        z = h + (.05 + .20 * t) * scale
        tip = Vector((math.cos(a) * lean, math.sin(a) * lean * .8, z))
        tube([(0, 0, h * .85), (tip.x * .35, tip.y * .35, h + (z - h) * .65), tip], .0021, paint('#7f8a55', .6), g)
        L = rnd.uniform(.075, .105) * scale
        m = (Matrix.Translation(tip) @ Matrix.Rotation(a - pi / 2, 4, 'Z') @ Matrix.Rotation(rnd.uniform(-.1, .5) * (.3 + t), 4, 'X')
             @ Matrix.Rotation(rnd.uniform(-.5, .5), 4, 'Y'))
        leaf(L, L * .74, mats[i % 3], curl=.45, parent=g, matrix=m)
    return g


def alarm_clock(loc, r=.092, turn=12):
    g = group('clock', loc, (0, 0, math.radians(turn)))
    zc = r + .034
    shell = paint('ochre', .3, 0, Coat_Weight=.6)
    front = (pi / 2, 0, 0)
    lathe([(0, 0), (r * .97, 0), (r, .006), (r, .062), (r * 1.03, .066), (r * 1.03, .074), (r * .93, .076), (r * .92, .068), (0, .068)],
          (0, .036, zc), shell, parent=g, rot=front, seg=96)
    face = paint('#f3e7cf', .6)
    lathe([(r * .925, .0685), (0, .0685)], (0, .036, zc), face, parent=g, rot=front, seg=96)
    y = .036 - .070
    ink = paint('#2a1c14', .5)
    for i in range(60):
        a = i * pi / 30
        big = i % 5 == 0
        rr = r * (.80 if big else .85)
        box((.0032 if big else .0012, .001, .011 if big else .004), (math.sin(a) * rr, y, zc + math.cos(a) * rr), ink, 0,
            rot=(0, a, 0), parent=g)
    for ang, ln, wd in ((-52, .046, .006), (62, .066, .0045)):
        a = math.radians(ang)
        box((wd, .0016, ln), (math.sin(a) * ln * .42, y - .002, zc + math.cos(a) * ln * .42), ink, .0006, rot=(0, a, 0), parent=g)
    lathe([(0, 0), (.006, 0), (.006, .004), (0, .005)], (0, y - .001, zc), metal(), parent=g, rot=front, seg=24)
    for sx in (-1, 1):
        a = sx * .62
        c = Vector((math.sin(a) * (r + .022), .004, zc + math.cos(a) * (r + .022)))
        dome = smooth_profile([(.036, 0), (.034, .012), (.022, .024), (0, .029)])
        lathe(dome, c, metal(), parent=g, rot=(0, a, 0))
        tube([c - Vector((math.sin(a), 0, math.cos(a))) * .024, c + Vector((math.sin(a), 0, math.cos(a))) * .03], .0025, metal(), g, smooth=False)
        tube([(sx * r * .52, .004, zc - r * .8), (sx * r * .84, .004, 0)], .0055, metal(), g, smooth=False)
        ball(.0085, (sx * r * .85, .004, .006), metal(), 20, parent=g)
    tube([(-.03, .004, zc + r + .046), (-.022, .004, zc + r + .066), (.022, .004, zc + r + .066), (.03, .004, zc + r + .046)], .003, metal(), g)
    tube([(0, .004, zc + r), (0, .004, zc + r + .034)], .0024, metal(), g, smooth=False)
    ball(.0075, (0, .004, zc + r + .037), metal(), 20, scale=(1.5, 1, .8), parent=g)
    return g


def cassette(loc, color, label, rot=(0, 0, 0), parent=None):
    g = group('cassette', loc, rot)
    w, h, d = .1, .063, .011
    box((w, d, h), (0, 0, h / 2), paint(color, .38, 0, Coat_Weight=.3), .003, parent=g)
    box((w * .86, .001, h * .58), (0, -d / 2 - .0003, h * .57), paint(label, .8), 0, parent=g)
    box((w * .86, .0012, h * .09), (0, -d / 2 - .0006, h * .74), paint('strawberry' if label != 'butter' else 'pine', .8), 0, parent=g)
    box((w * .46, .0014, h * .2), (0, -d / 2 - .0008, h * .5), paint('#241a14', .25), .0004, parent=g)
    for sx in (-1, 1):
        lathe([(0, 0), (.0062, 0), (.0062, .0012), (.004, .0012), (0, .0012)], (sx * w * .16, -d / 2 - .0012, h * .5), paint('milk', .5),
              parent=g, rot=(pi / 2, 0, 0), seg=24)
    slab([(-.032, 0), (.032, 0), (.028, .012), (-.028, .012)], .0025, paint(color, .38, 0, Coat_Weight=.3), .0006, g,
         (0, -d / 2 - .001, .001), (pi / 2, 0, 0))
    if parent:
        g.parent = parent
    return g


def headphones(loc, turn=0, r=.075, color='strawberry'):
    """Foam-padded headphones standing on their cushions."""
    g = group('headphones', loc, (0, 0, math.radians(turn)))
    zc = .118
    arc = [(r * 1.02 * math.cos(a), 0, zc + r * 1.05 * math.sin(a)) for a in [pi * i / 20 for i in range(21)]]
    tube(arc, .0028, metal('#cdbfa8', .2), g)
    arc2 = arc[6:15]
    tube([(x, 0, z + .002) for x, _, z in arc2], .0085, cloth('walnut'), g)
    for sx in (-1, 1):
        tube([(sx * r * 1.02, 0, zc), (sx * r * 1.0, 0, .052)], .0034, metal('#cdbfa8', .2), g, smooth=False)
        lathe([(0, 0), (.03, 0), (.034, .003), (.034, .01), (0, .012)], (sx * (r + .002), 0, .046), paint('#2a1c14', .4),
              parent=g, rot=(0, sx * pi / 2, 0))
        cushion((.024, .09, .09), (sx * (r - .009), 0, .046), cloth(color, nap=.8, scale=900), .95, parent=g, sub=5)
    return g


def rainbow(loc, colors=('strawberry', '#c4623a', 'ochre', 'butter', '#6f8757', 'pine'), t=.021, depth=.05, spill=True):
    """Stacking wooden rainbow in the brand's own colours."""
    g = group('rainbow', loc)
    n = len(colors)
    for i, col in enumerate(colors):
        R = .155 - i * (t + .0014)
        ring = [(R * math.cos(a), R * math.sin(a)) for a in [pi * k / 60 for k in range(61)]]
        ring += [((R - t) * math.cos(a), (R - t) * math.sin(a)) for a in [pi * k / 60 for k in range(60, -1, -1)]]
        slab(ring, depth, paint(col, .55, .07, 130), .0025, g, (0, -.004 * i * spill, 0), (pi / 2, 0, 0))
    return g


def armchair(loc, turn, color, seed=1, pillow=None):
    """A low, well-stuffed corduroy armchair."""
    g = group('chair', loc, (0, 0, math.radians(turn)))
    c = cloth(color, 95, nap=.45)
    cushion((.60, .62, .24), (0, -.03, .40), c, .34, parent=g, crumple=.02, seed=seed)
    cushion((.66, .27, .60), (0, .30, .66), c, .42, rot=(-.17, 0, 0), parent=g, crumple=.022, seed=seed + 1)
    for sx in (-1, 1):
        cushion((.21, .78, .42), (sx * .38, .02, .41), c, .42, rot=(0, sx * .05, 0), parent=g, crumple=.018, seed=seed + 2 + sx)
    cushion((.86, .78, .15), (0, .03, .255), c, .12, parent=g)
    for sx in (-1, 1):
        for sy in (-1, 1):
            lathe([(0, 0), (.013, 0), (.024, .2), (0, .2)], (sx * .33, .03 + sy * .28, 0), walnut(), parent=g,
                  rot=(sy * -.1, sx * .1, 0), seg=32)
    if pillow:
        flower_pillow((.02, .10, .60), pillow, g)
    return g


def flower_pillow(loc, color, parent):
    """Seven fat petals around a full, round middle."""
    g = group('flower', loc, (math.radians(72), 0, math.radians(4)))
    g.parent = parent
    c = cloth(color, 150)
    for i in range(7):
        a = 2 * pi * i / 7 + .2
        cushion((.15, .13, .09), (math.cos(a) * .125, math.sin(a) * .125, 0), c, .92, rot=(0, 0, a), parent=g, sub=4, seed=i)
    cushion((.14, .14, .11), (0, 0, .024), cloth('butter', 150), .96, parent=g, sub=4)
    return g


def radio(loc, turn=0, lit=False):
    """A small table radio, dial glowing when it is on."""
    g = group('radio', loc, (0, 0, math.radians(turn)))
    w, d, h = .235, .10, .145
    box((w, d, h), (0, 0, .012 + h / 2), oak((1.4, 16, 16)), .018, 6, parent=g)
    f = -d / 2
    box((w - .022, .008, h - .022), (0, f, .012 + h / 2), paint('milk', .45), .003, parent=g)
    box((.104, .006, h - .042), (-.049, f - .004, .012 + h / 2), paint('#7a4a2b', .8), .002, parent=g)
    for i in range(9):
        box((.104, .008, .0052), (-.049, f - .008, .032 + i * .0128), paint('milk', .45), .001, parent=g)
    box((.092, .006, .044), (.056, f - .003, .012 + h * .72), glow('#ffcf82', 3.2) if lit else paint('#e8c98c', .3), .002, parent=g)
    for i in range(9):
        box((.0014, .002, .022 if i % 2 else .014), (.0195 + i * .0092, f - .0075, .012 + h * .72), paint('walnut', .5), 0, parent=g)
    box((.0026, .003, .040), (.066, f - .009, .012 + h * .72), paint('strawberry', .4), 0, parent=g)
    for x in (.031, .081):
        lathe([(0, 0), (.0165, 0), (.0165, .012), (.0145, .016), (0, .016)], (x, f - .004, .012 + h * .27), metal(), rot=(pi / 2, 0, 0), parent=g)
    for sx in (-1, 1):
        for sy in (-1, 1):
            ball(.009, (sx * .09, sy * .032, .007), paint('walnut', .5), 20, parent=g)
    tube([(.095, .02, .012 + h), (.165, .02, .012 + h + .17)], .0018, metal('#c9c0b0', .25), g, smooth=False)
    ball(.0045, (.165, .02, .012 + h + .17), metal('#c9c0b0', .25), 20, parent=g)
    return g


def toy_wagon(loc, turn=0, s=1):
    """The family car, in wood: a long roof, four windows and a stripe."""
    g = group('wagon', loc, (0, 0, math.radians(turn)), s)
    R = (pi / 2, 0, 0)
    lower = spline_loop([(-.105, .022), (.105, .022), (.112, .04), (.105, .056), (.04, .062), (-.105, .060), (-.112, .04)], 8)
    cabin = spline_loop([(-.104, .056), (.052, .056), (.028, .094), (.0, .099), (-.09, .099), (-.102, .088)], 8)
    slab(lower, .088, paint('strawberry', .35, Coat_Weight=.4), .006, g, rot=R)
    slab(cabin, .078, paint('milk', .4, Coat_Weight=.3), .006, g, rot=R)
    for x, w in ((-.078, .034), (-.036, .036), (.008, .034)):
        for sy in (-1, 1):
            box((w, .003, .024), (x, sy * .0395, .078), paint('#2b3b33', .15, Coat_Weight=1), .001, parent=g)
    for sy in (-1, 1):
        box((.20, .003, .008), (-.002, sy * .0445, .042), oak((1.4, 16, 16)), .001, parent=g)
        for x in (-.066, .066):
            lathe([(0, 0), (.021, 0), (.022, .003), (.022, .011), (.019, .014), (0, .014)], (x, sy * .040, .021), paint('#2a2018', .6), rot=(sy * pi / 2, 0, 0), parent=g)
            lathe([(0, 0), (.009, 0), (0, .004)], (x, sy * .054, .021), metal(), rot=(sy * pi / 2, 0, 0), parent=g)
    ball(.006, (.110, -.026, .044), paint('butter', .2), 16, parent=g)
    return g
