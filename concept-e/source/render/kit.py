"""Small modelling kit for the Kindred Moon rooms (Blender 5, run with the `bpy` wheel)."""
import math
import os
import random

import bpy  # has to come first: it registers bmesh and mathutils
import bmesh
from mathutils import Matrix, Vector, noise

HERE = os.path.dirname(os.path.abspath(__file__))


def rgb(hex_):
    """sRGB hex to linear RGBA."""
    v = [int(hex_[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4 for c in v) + (1,)


C = dict(
    pine='#2b4a38', pine_deep='#1c3226', leaf='#6f8757', sage='#8fa07a', strawberry='#a93a2b',
    blush='#d8957f', butter='#e9bd66', ochre='#bf7f2a', milk='#f0e2ca', plaster='#d3ae8d',
    walnut='#4d2c1b', oak='#a8743f', ink='#1b2420', brass='#b48a4a',
)


# ---------------------------------------------------------------- scene

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    s.cycles.device = 'CPU'
    s.cycles.use_denoising = True
    s.cycles.denoiser = 'OPENIMAGEDENOISE'
    s.cycles.max_bounces = 6
    s.cycles.diffuse_bounces = 4
    s.cycles.transmission_bounces = 6
    s.cycles.caustics_reflective = False
    s.cycles.caustics_refractive = False
    s.cycles.sample_clamp_indirect = 4
    s.view_settings.view_transform = 'AgX'
    s.view_settings.look = 'AgX - Medium High Contrast'
    return s


def world(color, strength):
    w = bpy.data.worlds.new('w')
    bpy.context.scene.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes['Background']
    bg.inputs[0].default_value = rgb(color)
    bg.inputs[1].default_value = strength


def camera(loc, target, lens=50, fstop=None, focus=None, shift=(0, 0)):
    cam = bpy.data.cameras.new('cam')
    ob = add('cam', cam)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    cam.lens = lens
    cam.shift_x, cam.shift_y = shift
    if fstop:
        cam.dof.use_dof = True
        cam.dof.aperture_fstop = fstop
        cam.dof.focus_distance = (Vector(focus or target) - Vector(loc)).length
    bpy.context.scene.camera = ob
    return ob


def render(path, w, h, samples=96, exposure=0.0):
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 100
    s.cycles.samples = samples
    s.cycles.use_adaptive_sampling = True
    s.cycles.adaptive_threshold = .02
    s.view_settings.exposure = exposure
    s.render.image_settings.file_format = 'PNG'
    s.render.image_settings.compression = 15
    s.render.filepath = path
    bpy.ops.render.render(write_still=True)


def add(name, data, mat=None, parent=None):
    ob = bpy.data.objects.new(name, data)
    bpy.context.scene.collection.objects.link(ob)
    if mat is not None:
        data.materials.append(mat)
    if parent:
        ob.parent = parent
    return ob


def group(name, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    e = add(name, None)
    e.location = loc
    e.rotation_euler = rot
    e.scale = (scale,) * 3
    return e


# ---------------------------------------------------------------- materials

_mats = {}


def _principled(name, color, rough=.6, **kw):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = rgb(C.get(color, color))
    b.inputs['Roughness'].default_value = rough
    for k, v in kw.items():
        b.inputs[k.replace('_', ' ')].default_value = v
    return m, b


def paint(color, rough=.55, bump=.0, scale=60, **kw):
    """Painted surface with a faint brush or roller texture."""
    key = ('paint', color, rough, bump, scale, tuple(sorted(kw.items())))
    if key in _mats:
        return _mats[key]
    m, b = _principled('paint ' + color, color, rough, **kw)
    if bump:
        nt = m.node_tree
        tc = nt.nodes.new('ShaderNodeTexCoord')
        n = nt.nodes.new('ShaderNodeTexNoise')
        n.inputs['Scale'].default_value = scale
        n.inputs['Detail'].default_value = 5
        bp = nt.nodes.new('ShaderNodeBump')
        bp.inputs['Strength'].default_value = bump
        bp.inputs['Distance'].default_value = .01
        nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
        nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    _mats[key] = m
    return m


def wood(dark, mid, light, stretch=(1.4, 16, 16), rough=.42, coat=.15):
    """Long-grained wood. `stretch` is the noise scale per object axis; the small one is the grain."""
    key = ('wood', dark, mid, light, stretch)
    if key in _mats:
        return _mats[key]
    m, b = _principled('wood', mid, rough, Coat_Weight=coat, Coat_Roughness=.3)
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    mp = nt.nodes.new('ShaderNodeMapping')
    mp.inputs['Scale'].default_value = stretch
    oi = nt.nodes.new('ShaderNodeObjectInfo')
    addv = nt.nodes.new('ShaderNodeVectorMath')
    addv.operation = 'ADD'
    mul = nt.nodes.new('ShaderNodeMath')
    mul.operation = 'MULTIPLY'
    mul.inputs[1].default_value = 30
    nt.links.new(oi.outputs['Random'], mul.inputs[0])
    nt.links.new(tc.outputs['Object'], mp.inputs['Vector'])
    nt.links.new(mp.outputs['Vector'], addv.inputs[0])
    nt.links.new(mul.outputs[0], addv.inputs[1])
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = 1.6
    n.inputs['Detail'].default_value = 9
    n.inputs['Roughness'].default_value = .62
    n.inputs['Distortion'].default_value = 1.1
    nt.links.new(addv.outputs[0], n.inputs['Vector'])
    r = nt.nodes.new('ShaderNodeValToRGB')
    e = r.color_ramp.elements
    e[0].position, e[0].color = .32, rgb(dark)
    e[1].position, e[1].color = .7, rgb(light)
    mid_e = r.color_ramp.elements.new(.5)
    mid_e.color = rgb(mid)
    nt.links.new(n.outputs['Fac'], r.inputs[0])
    nt.links.new(r.outputs[0], b.inputs['Base Color'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = .12
    bp.inputs['Distance'].default_value = .004
    nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
    nt.links.new(bp.outputs['Normal'], b.inputs['Normal'])
    _mats[key] = m
    return m


def walnut(stretch=(1.4, 16, 16)):
    return wood('#2b160d', '#52301d', '#7a4a2b', stretch)


def oak(stretch=(1.4, 16, 16)):
    return wood('#7d4f27', '#a8733f', '#c4925a', stretch)


def cloth(color, rib=0, axis='X', nap=.5, scale=350):
    """Woven cloth; `rib` > 0 gives corduroy with that many ribs per metre."""
    key = ('cloth', color, rib, axis)
    if key in _mats:
        return _mats[key]
    m, b = _principled('cloth ' + color, color, .92, Sheen_Weight=nap, Sheen_Roughness=.4)
    b.inputs['Sheen Tint'].default_value = rgb(C.get(color, color))
    b.inputs['Specular IOR Level'].default_value = .2
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    n = nt.nodes.new('ShaderNodeTexNoise')
    n.inputs['Scale'].default_value = scale
    nt.links.new(tc.outputs['Object'], n.inputs['Vector'])
    bp = nt.nodes.new('ShaderNodeBump')
    bp.inputs['Strength'].default_value = .35
    bp.inputs['Distance'].default_value = .002
    nt.links.new(n.outputs['Fac'], bp.inputs['Height'])
    last = bp
    if rib:
        w = nt.nodes.new('ShaderNodeTexWave')
        w.wave_type = 'BANDS'
        w.bands_direction = axis
        w.inputs['Scale'].default_value = rib / 20 * math.pi
        w.inputs['Distortion'].default_value = .25
        nt.links.new(tc.outputs['UV'], w.inputs['Vector'])
        b2 = nt.nodes.new('ShaderNodeBump')
        b2.inputs['Strength'].default_value = .8
        b2.inputs['Distance'].default_value = .006
        nt.links.new(w.outputs['Fac'], b2.inputs['Height'])
        nt.links.new(bp.outputs['Normal'], b2.inputs['Normal'])
        last = b2
        # the valleys between ribs sit a little darker
        mix = nt.nodes.new('ShaderNodeMix')
        mix.data_type = 'RGBA'
        base = rgb(C.get(color, color))
        mix.inputs['A'].default_value = tuple(c * .55 for c in base[:3]) + (1,)
        mix.inputs['B'].default_value = base
        nt.links.new(w.outputs['Fac'], mix.inputs['Factor'])
        nt.links.new(mix.outputs['Result'], b.inputs['Base Color'])
    nt.links.new(last.outputs['Normal'], b.inputs['Normal'])
    _mats[key] = m
    return m


def metal(color='brass', rough=.28):
    return _cached('metal', color, rough, lambda: _principled('metal', color, rough, Metallic=1)[0])


def glass(rough=.0):
    return _cached('glass', '', rough,
                   lambda: _principled('glass', '#ffffff', rough, Transmission_Weight=1, IOR=1.2)[0])


def _cached(kind, color, rough, make):
    key = (kind, color, rough)
    if key not in _mats:
        _mats[key] = make()
    return _mats[key]


def glow(color, strength):
    m = bpy.data.materials.new('glow')
    m.use_nodes = True
    nt = m.node_tree
    nt.nodes.clear()
    e = nt.nodes.new('ShaderNodeEmission')
    e.inputs[0].default_value = rgb(color)
    e.inputs[1].default_value = strength
    o = nt.nodes.new('ShaderNodeOutputMaterial')
    nt.links.new(e.outputs[0], o.inputs[0])
    return m


def picture(path, rough=.7):
    m, b = _principled('picture', '#ffffff', rough)
    nt = m.node_tree
    t = nt.nodes.new('ShaderNodeTexImage')
    t.image = bpy.data.images.load(path, check_existing=True)
    nt.links.new(t.outputs[0], b.inputs['Base Color'])
    return m


def forget_materials():
    _mats.clear()


# ---------------------------------------------------------------- geometry

def _finish(bm, name, mat, smooth=40, parent=None):
    me = bpy.data.meshes.new(name)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    if smooth:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons))
        me.set_sharp_from_angle(angle=math.radians(smooth))
    return add(name, me, mat, parent)


def box(size, loc, mat, bevel=.004, seg=3, rot=(0, 0, 0), parent=None, name='box'):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, profile=.5, affect='EDGES')
    ob = _finish(bm, name, mat, parent=parent)
    ob.location = loc
    ob.rotation_euler = rot
    return ob


def ball(r, loc, mat, seg=48, scale=(1, 1, 1), rot=(0, 0, 0), parent=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg // 2, radius=r)
    ob = _finish(bm, 'ball', mat, 180, parent)
    ob.location, ob.scale, ob.rotation_euler = loc, scale, rot
    return ob


def lathe(profile, loc, mat, seg=72, smooth=35, parent=None, rot=(0, 0, 0), scale=(1, 1, 1)):
    """Spin a list of (radius, z) points around z."""
    bm = bmesh.new()
    rings = []
    for r, z in profile:
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / seg),
                                        r * math.sin(2 * math.pi * i / seg), z)) for i in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for i in range(seg):
            j = (i + 1) % seg
            if len(a) == 1 and len(b) == 1:
                continue
            if len(a) == 1:
                bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1:
                bm.faces.new((a[i], a[j], b[0]))
            else:
                bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ob = _finish(bm, 'lathe', mat, smooth, parent)
    ob.location, ob.rotation_euler, ob.scale = loc, rot, scale
    return ob


def smooth_profile(pts, n=8):
    """Catmull-Rom through (r, z) points, for soft turned shapes."""
    out = []
    p = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(p) - 2):
        for k in range(n):
            t = k / n
            out.append(tuple(max(0 if a == 0 else -9, .5 * (
                2 * p[i][a] + (p[i + 1][a] - p[i - 1][a]) * t
                + (2 * p[i - 1][a] - 5 * p[i][a] + 4 * p[i + 1][a] - p[i + 2][a]) * t * t
                + (3 * p[i][a] - p[i - 1][a] - 3 * p[i + 1][a] + p[i + 2][a]) * t ** 3)) for a in (0, 1)))
    out.append(pts[-1])
    return out


def tube(points, r, mat, parent=None, cyclic=False, loc=(0, 0, 0), rot=(0, 0, 0), smooth=True, taper=None):
    cu = bpy.data.curves.new('tube', 'CURVE')
    cu.dimensions = '3D'
    cu.bevel_depth = r
    cu.bevel_resolution = 6
    cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER' if smooth else 'POLY')
    pts = sp.bezier_points if smooth else sp.points
    pts.add(len(points) - 1)
    for i, (p, q) in enumerate(zip(pts, points)):
        if smooth:
            p.co = q
            p.handle_left_type = p.handle_right_type = 'AUTO'
        else:
            p.co = (*q, 1)
        if taper:
            p.radius = taper[i]
    sp.use_cyclic_u = cyclic
    ob = add('tube', cu, mat, parent)
    ob.location, ob.rotation_euler = loc, rot
    return ob


def slab(outline, depth, mat, bevel=.004, parent=None, loc=(0, 0, 0), rot=(0, 0, 0), holes=()):
    """Extrude a closed 2D outline (list of (x, y)) and round its edge."""
    cu = bpy.data.curves.new('slab', 'CURVE')
    cu.dimensions = '2D'
    cu.fill_mode = 'BOTH'
    cu.extrude = max(depth / 2 - bevel, .0001)
    cu.bevel_depth = bevel
    cu.bevel_resolution = 4
    cu.offset = -bevel
    for ring in (outline, *holes):
        sp = cu.splines.new('POLY')
        sp.points.add(len(ring) - 1)
        for p, (x, y) in zip(sp.points, ring):
            p.co = (x, y, 0, 1)
        sp.use_cyclic_u = True
    ob = add('slab', cu, mat, parent)
    ob.location, ob.rotation_euler = loc, rot
    return ob


def spline_loop(ctrl, n=14):
    """Closed Catmull-Rom loop through 2D control points."""
    out = []
    k = len(ctrl)
    for i in range(k):
        p0, p1, p2, p3 = (ctrl[(i + d) % k] for d in (-1, 0, 1, 2))
        for s in range(n):
            t = s / n
            out.append(tuple(.5 * (2 * p1[a] + (p2[a] - p0[a]) * t
                                   + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t
                                   + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t ** 3) for a in (0, 1)))
    return out


def cushion(size, loc, mat, puff=.5, rot=(0, 0, 0), parent=None, sub=5, crumple=.0, seed=1):
    """A stuffed cushion: a box whose faces swell in the middle."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=2)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=2 ** sub - 1, use_grid_fill=True)
    # lay the ribs out before the cube is stuffed, so they run up and over like cut cloth
    uv = bm.loops.layers.uv.new()
    for f in bm.faces:
        c = f.calc_center_median()
        across, along = (1, 2) if abs(c.x) > max(abs(c.y), abs(c.z)) else (0, 2 if abs(c.y) > abs(c.z) else 1)
        for loop in f.loops:
            loop[uv].uv = (loop.vert.co[across] * size[across] / 2, loop.vert.co[along] * size[along] / 2)
    rnd = Vector((seed * 3.1, seed * 1.7, seed * .9))
    for v in bm.verts:
        x, y, z = v.co
        sx, sy, sz = (math.copysign(abs(c) ** 1.0, c) for c in (x, y, z))
        s = Vector((sx * math.sqrt(max(0, 1 - y * y / 2 - z * z / 2 + y * y * z * z / 3)),
                    sy * math.sqrt(max(0, 1 - z * z / 2 - x * x / 2 + z * z * x * x / 3)),
                    sz * math.sqrt(max(0, 1 - x * x / 2 - y * y / 2 + x * x * y * y / 3))))
        c = v.co.lerp(s * 1.18, puff)
        if crumple:
            c += Vector((1, 1, 1)) * crumple * noise.noise(c * 2.2 + rnd)
        v.co = Vector((c.x * size[0] / 2, c.y * size[1] / 2, c.z * size[2] / 2))
    ob = _finish(bm, 'cushion', mat, 180, parent)
    ob.location, ob.rotation_euler = loc, rot
    return ob


def leaf(length, width, mat, curl=.25, fold=.18, fiddle=.0, parent=None, matrix=None):
    """One leaf along +Y with a folded midrib. `fiddle` pinches the middle like a fiddle-leaf fig."""
    bm = bmesh.new()
    ny, nx = 16, 8
    grid = []
    for j in range(ny + 1):
        t = j / ny
        w = math.sin(math.pi * min(1, t ** .75)) ** .8 * width / 2
        w *= 1 - fiddle * math.exp(-((t - .36) / .13) ** 2)
        row = []
        for i in range(nx + 1):
            s = i / nx * 2 - 1
            wave = .012 * length * math.sin(t * 17 + s * 2) * abs(s)
            row.append(bm.verts.new((s * w, t * length,
                                     abs(s) * w * fold * 2 - curl * length * t * t + wave)))
        grid.append(row)
    for a, b in zip(grid, grid[1:]):
        for i in range(nx):
            bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    ob = _finish(bm, 'leaf', mat, 180, parent)
    if matrix:
        ob.matrix_basis = matrix
    return ob


def leaf_mat(color, back=None, vein='#9fb07a'):
    key = ('leaf', color)
    if key in _mats:
        return _mats[key]
    m, b = _principled('leaf', color, .38, Coat_Weight=.25, Coat_Roughness=.25)
    nt = m.node_tree
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Object'], sep.inputs[0])
    ab = nt.nodes.new('ShaderNodeMath')
    ab.operation = 'ABSOLUTE'
    nt.links.new(sep.outputs['X'], ab.inputs[0])
    r = nt.nodes.new('ShaderNodeValToRGB')
    r.color_ramp.elements[0].color = rgb(vein)
    r.color_ramp.elements[1].position = .0035
    r.color_ramp.elements[1].color = rgb(C.get(color, color))
    nt.links.new(ab.outputs[0], r.inputs[0])
    nt.links.new(r.outputs[0], b.inputs['Base Color'])
    _mats[key] = m
    return m


# ---------------------------------------------------------------- lights

def area(loc, target, size, power, color='#ffffff', spread=math.pi, camera_visible=False):
    li = bpy.data.lights.new('area', 'AREA')
    li.shape = 'RECTANGLE'
    li.size, li.size_y = size
    li.energy = power
    li.color = rgb(color)[:3]
    li.spread = spread
    ob = add('area', li)
    ob.location = loc
    ob.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
    ob.visible_camera = camera_visible
    return ob


def point(loc, power, color='#ffffff', radius=.03):
    li = bpy.data.lights.new('point', 'POINT')
    li.energy = power
    li.color = rgb(color)[:3]
    li.shadow_soft_size = radius
    ob = add('point', li)
    ob.location = loc
    ob.visible_camera = False
    return ob


def window_light(loc, target, image, power, color='#ffd9a0', angle=36, radius=.012, roll=0):
    """Late sun through a window: a spot that projects an image of panes, blinds and leaves."""
    li = bpy.data.lights.new('window', 'SPOT')
    li.energy = power
    li.spot_size = math.radians(angle)
    li.spot_blend = .02
    li.shadow_soft_size = radius
    li.color = rgb(color)[:3]
    li.use_nodes = True
    nt = li.node_tree
    em = nt.nodes['Emission']
    tc = nt.nodes.new('ShaderNodeTexCoord')
    sep = nt.nodes.new('ShaderNodeSeparateXYZ')
    nt.links.new(tc.outputs['Normal'], sep.inputs[0])
    half = math.tan(math.radians(angle / 2))
    comb = nt.nodes.new('ShaderNodeCombineXYZ')
    for axis in 'XY':
        div = nt.nodes.new('ShaderNodeMath')
        div.operation = 'DIVIDE'
        nt.links.new(sep.outputs[axis], div.inputs[0])
        nt.links.new(sep.outputs['Z'], div.inputs[1])
        mad = nt.nodes.new('ShaderNodeMath')
        mad.operation = 'MULTIPLY_ADD'
        mad.inputs[1].default_value = (-1 if axis == 'X' else -1) / (2 * half)
        mad.inputs[2].default_value = .5
        nt.links.new(div.outputs[0], mad.inputs[0])
        nt.links.new(mad.outputs[0], comb.inputs[axis])
    img = nt.nodes.new('ShaderNodeTexImage')
    img.image = bpy.data.images.load(image, check_existing=True)
    img.image.colorspace_settings.name = 'Non-Color'
    img.extension = 'CLIP'
    nt.links.new(comb.outputs[0], img.inputs[0])
    nt.links.new(img.outputs[0], em.inputs['Color'])
    ob = add('window', li)
    ob.location = loc
    q = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y')
    ob.rotation_euler = (q.to_matrix() @ Matrix.Rotation(roll, 3, 'Z')).to_euler()
    ob.visible_camera = False
    return ob
