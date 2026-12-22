"""Evening light and storybook props for Golden Dot, on top of the modelling kit in concept-e.

Blender 5 through the `bpy` wheel. Everything here is lit the same way as the hills on the site:
an apricot glow low on the left, a soft green sky everywhere else, and a pale moon high on the right.
"""
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(HERE, '..', '..', '..', '..', 'concept-e', 'source', 'render'))

from props import *  # noqa: F401,F403,E402
import bpy  # noqa: E402

E = dict(cream='#f3e3c2', sage='#8d9b6b', butter='#e6bd68', brick='#a9502f', clay='#c4713f', moss='#3f5a3b',
         bark='#5a3c26', grass='#5d6e3a', deep='#2f4a34', honey='#d99a3f', trim='#fbf1da', slate='#59614e',
         window='#ffd684')


def evening(transparent=True, sky=.62, glow_=3.0, moon=.9, view='Standard'):
    s = reset()
    s.view_settings.view_transform = view
    s.view_settings.look = 'None'
    s.render.film_transparent = transparent
    world('#8f9c74', sky)
    sun((-1, -.75, .42), glow_, '#ffbd78', 14)
    sun((.8, -.5, 1.1), moon, '#fbeecb', 6)
    return s


def sun(direction, power, color, soft=5):
    li = bpy.data.lights.new('sun', 'SUN')
    li.energy = power
    li.color = rgb(color)[:3]
    li.angle = math.radians(soft)
    ob = add('sun', li)
    ob.rotation_euler = Vector(direction).to_track_quat('Z', 'Y').to_euler()
    return ob


def ortho(center, width, tilt=6, dist=60):
    """A flat, picture-book view: no perspective, looking very slightly down."""
    cam = bpy.data.cameras.new('cam')
    cam.type = 'ORTHO'
    cam.ortho_scale = width
    cam.clip_end = 400
    ob = add('cam', cam)
    t = math.radians(tilt)
    c = Vector(center)
    ob.location = c + Vector((0, -math.cos(t) * dist, math.sin(t) * dist))
    ob.rotation_euler = (math.pi / 2 - t, 0, 0)
    bpy.context.scene.camera = ob
    return ob


def flat(color, rough=.95):
    c = E.get(color, color)
    return paint(c, rough, .0, Specular_IOR_Level=.08)


def siding(color, boards=5.5):
    """Painted clapboard: a soft shadow under every board."""
    c = E.get(color, color)
    m, b = principled(c)
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = boards
    nt.links.new(sep.outputs['Z'], mul.inputs[0])
    fr = nt.nodes.new('ShaderNodeMath')
    fr.operation = 'FRACT'
    nt.links.new(mul.outputs[0], fr.inputs[0])
    r = nt.nodes.new('ShaderNodeValToRGB')
    base = rgb(c)
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0, tuple(v * .62 for v in base[:3]) + (1,)
    e[1].position, e[1].color = .2, base
    nt.links.new(fr.outputs[0], r.inputs[0])
    nt.links.new(r.outputs[0], b.inputs['Base Color'])
    return m


def principled(c):
    m = bpy.data.materials.new('p')
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(c)
    b.inputs['Roughness'].default_value = .95
    b.inputs['Specular IOR Level'].default_value = .08
    return m, b


def mottled(a, b_, scale=3.0, detail=6, contrast=(.35, .65), coords='Object'):
    """Two colors of paint worked into each other: grass, leaves, water."""
    m, b = principled(E.get(a, a))
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    n.inputs['Detail'].default_value = detail
    n.inputs['Roughness'].default_value = .65
    nt.links.new(tc.outputs[coords], n.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB')
    e = r.color_ramp.elements
    e[0].position, e[0].color = contrast[0], rgb(E.get(a, a))
    e[1].position, e[1].color = contrast[1], rgb(E.get(b_, b_))
    nt.links.new(n.outputs['Fac'], r.inputs[0])
    nt.links.new(r.outputs[0], b.inputs['Base Color'])
    return m


def clump(loc, r, mat, seed=0, rough=.22, squash=.92, parent=None, sub=6, fine=1.0):
    """A leafy ball: an icosphere pushed in and out by noise."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=sub, radius=1)
    off = Vector((seed * 7.3, seed * 2.9, seed * 5.1))
    for v in bm.verts:
        n = noise.noise(v.co * 2.3 + off) * rough + (noise.noise(v.co * 6.5 + off) * .55 + noise.noise(v.co * 15 + off) * .5 + noise.noise(v.co * 31 + off) * .3) * rough * fine
        v.co = v.co * (1 + n)
        v.co.z *= squash
    ob = finish(bm, 'clump', mat, 180, parent)
    ob.location = loc
    ob.scale = (r, r, r)
    return ob


def finish(bm, name, mat, smooth, parent):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
    return add(name, me, mat, parent)


def tree(x, y, z, h, leaves=('#4f6636', '#83904a'), seed=1, wide=1.0):
    """A round, full tree."""
    rnd = random.Random(seed)
    m = mottled(*leaves, scale=5, detail=8, contrast=(.36, .66))
    tube([(x, y, z - .3), (x + .04 * h * rnd.uniform(-1, 1), y, z + h * .3), (x, y, z + h * .55)], .035 * h, flat('bark'), taper=[1.25, .9, .5])
    R = h * .3 * wide
    clump((x, y, z + h * .66), R * 1.08, m, seed)
    for i in range(7):
        a = i / 7 * math.tau + rnd.uniform(-.3, .3)
        q = rnd.uniform(.55, .85)
        clump((x + math.cos(a) * R * q * 1.1, y + math.sin(a) * R * .55 * q, z + h * (.64 + .02 * rnd.uniform(-1, 1)) + math.sin(a * 2) * R * .28), R * rnd.uniform(.5, .68), m, seed * 13 + i)
    clump((x + R * .1, y, z + h * .66 + R * .72), R * .62, m, seed + 77)


def window(x, z, w, h, y=0, parent=None, lit=True, cross=True, trim='trim', strength=1.0):
    t = flat(trim)
    box((w + .22, .08, h + .22), (x, y - .03, z), t, .02, parent=parent)
    box((w, .06, h), (x, y - .06, z), glow(E['window'], strength) if lit else flat('#46523c'), 0, parent=parent)
    if cross:
        box((.06, .05, h), (x, y - .1, z), t, 0, parent=parent)
        box((w, .05, .06), (x, y - .108, z + h * .06), t, 0, parent=parent)
    box((w + .36, .16, .09), (x, y - .07, z - h / 2 - .11), t, .01, parent=parent)


def gable(w, d, h, rise, wall, roof, parent, over=.35, front=True):
    """Walls and a pitched roof. `front` turns the gable toward us."""
    if front:
        prof = [(-w / 2, 0), (w / 2, 0), (w / 2, h), (0, h + rise), (-w / 2, h)]
        slab(prof, d, wall, .01, parent=parent, rot=(math.pi / 2, 0, 0), loc=(0, d / 2, 0))
        L = math.hypot(w / 2 + over, rise * (w / 2 + over) / (w / 2))
        a = math.atan2(rise, w / 2)
        for s in (-1, 1):
            cx = s * (w / 2 + over) / 2
            box((L, d + over * 2, .16), (cx, d / 2, h + rise - math.tan(a) * abs(cx) + .1), roof, .03, rot=(0, s * a, 0), parent=parent)
    else:
        box((w, d, h), (0, d / 2, h / 2), wall, .01, parent=parent)
        slab([(0, 0), (d, 0), (d / 2, rise)], w, wall, .01, parent=parent, rot=(math.pi / 2, 0, math.pi / 2), loc=(0, 0, h))
        L = math.hypot(d / 2 + over, rise * (d / 2 + over) / (d / 2))
        a = math.atan2(rise, d / 2)
        for s in (-1, 1):
            cy = s * (d / 2 + over) / 2
            box((w + over * 2, L, .16), (0, d / 2 + cy, h + rise - math.tan(a) * abs(cy) + .1), roof, .03, rot=(-s * a, 0, 0), parent=parent)


def porch(w, d, h, x, parent, roof, posts=4, rail=True, steps=1.6, light=True):
    t = flat('trim')
    box((w, d, .35), (x, -d / 2, .17), flat('#c9ab78'), .02, parent=parent)
    box((w + .5, d + .45, .14), (x, -d / 2 - .05, h + .22), roof, .03, rot=(math.radians(9), 0, 0), parent=parent)
    box((w + .1, .12, .22), (x, -d + .1, h + .0), t, .01, parent=parent)
    for i in range(posts):
        px = x - w / 2 + .12 + (w - .24) * i / (posts - 1)
        box((.15, .15, h - .35), (px, -d + .12, .35 + (h - .35) / 2), t, .02, parent=parent)
    if rail:
        gap = steps / 2
        for a, b in ((x - w / 2, x - gap), (x + gap, x + w / 2)):
            if b - a < .3:
                continue
            box((b - a, .07, .07), ((a + b) / 2, -d + .12, 1.05), t, 0, parent=parent)
            n = max(2, int((b - a) / .22))
            for i in range(n + 1):
                box((.045, .045, .7), (a + (b - a) * i / n, -d + .12, .7), t, 0, parent=parent)
    for i in range(3):
        box((steps, .4, .13), (x, -d - .2 - i * .32, .29 - i * .11), flat('#c9ab78'), .01, parent=parent)
    if light:
        li = point((0, 0, 0), 42, '#ffc06a', .15)
        li.parent = parent
        li.location = (x, -d * .55, h - .35)


def door(x, parent, color='brick', y=0, h=2.1):
    box((1.12, .08, h + .14), (x, y - .03, .35 + h / 2), flat('trim'), .02, parent=parent)
    box((.92, .07, h), (x, y - .07, .35 + h / 2), flat(color), .02, parent=parent)
    box((.5, .05, .62), (x, y - .11, .35 + h * .74), glow(E['window'], 1), 0, parent=parent)


def chimney(x, y, z, parent, h=1.6):
    box((.62, .62, h), (x, y, z), flat('#b0603c'), .02, parent=parent)
    box((.76, .76, .14), (x, y, z + h / 2), flat('#8f4a2e'), .02, parent=parent)


def picket(x0, x1, y, ground, step=.34):
    t = flat('trim')
    n = int((x1 - x0) / step)
    for i in range(n + 1):
        x = x0 + step * i
        z = ground(x)
        slab([(-.08, 0), (.08, 0), (.08, .75), (0, .88), (-.08, .75)], .05, t, .004, loc=(x, y, z), rot=(math.pi / 2, 0, 0))
        if i < n:
            z2 = ground(x + step)
            for k in (.25, .6):
                tube([(x, y + .05, z + k), (x + step, y + .05, z2 + k)], .03, t, smooth=False)


def mailbox(x, y, z, color='brick'):
    box((.1, .1, 1.0), (x, y, z + .5), flat('bark'), .01)
    lathe([(0, 0), (.19, 0), (.2, .02), (.2, .5), (.19, .52), (0, .52)], (x, y + .1, z + 1.12), flat(color), rot=(math.pi / 2, 0, math.pi / 2 * 0))
    box((.02, .12, .2), (x + .21, y - .2, z + 1.25), flat('honey'), .003)


def lantern(x, y, z, s=1.0, power=8):
    """A small porch lantern with a flame-colored heart."""
    g = group('lantern', (x, y, z), scale=s)
    t = flat('#4a3a26')
    lathe([(0, 0), (.095, 0), (.095, .025), (.07, .035), (0, .035)], (0, 0, 0), t, 32, parent=g)
    lathe([(0, .035), (.058, .035), (.066, .12), (.058, .21), (0, .21)], (0, 0, 0), glow('#ffcf78', 1), 32, parent=g)
    lathe([(.085, .21), (.06, .25), (.03, .28), (0, .285)], (0, 0, 0), t, 32, parent=g)
    for a in (.6, 2.2, 3.8, 5.4):
        tube([(math.cos(a) * .078, math.sin(a) * .078, .03), (math.cos(a) * .078, math.sin(a) * .078, .215)], .006, t, g, smooth=False)
    tube([(-.05, 0, .26), (-.045, 0, .34), (0, 0, .375), (.045, 0, .34), (.05, 0, .26)], .006, t, g)
    point((x, y - .16 * s, z + .16 * s), power, '#ffc06a', .06)
