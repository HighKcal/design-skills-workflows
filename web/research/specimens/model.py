"""Build small studio interiors from first principles. Units are metres."""

import argparse
import math
import random
import os
from tempfile import TemporaryDirectory
from math import cos, sin, pi
from pathlib import Path

import bpy
from mathutils import Vector, Matrix

opt = argparse.ArgumentParser()
opt.add_argument("room", choices=("dawn", "noon", "dusk"))
opt.add_argument("output", type=Path)
opt.add_argument("--width", type=int, default=1600)
opt.add_argument("--samples", type=int, default=72)
args = opt.parse_args()
dest = args.output

if Path.cwd() != Path(__file__).resolve().parents[2]:
    opt.error("Run from web/")
if (
    dest.is_absolute()
    or len(dest.parts) < 2
    or dest.parts[0] != "work"
    or dest.resolve() != Path.cwd() / dest
    or dest.suffix != ".webp"
    or dest.is_symlink()
    or not dest.parent.is_dir()
    or dest.exists()
):
    opt.error("Supply an unused WebP path in an existing directory under work/")
if not (320 <= args.width <= 3200 and 1 <= args.samples <= 300):
    opt.error("Choose width 320–3200 and samples 1–300")
random.seed(45)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = args.samples
scene.cycles.seed = 15
scene.cycles.max_bounces = 7
scene.cycles.diffuse_bounces = 4
scene.cycles.glossy_bounces = 4
scene.cycles.transmission_bounces = 4
scene.cycles.use_denoising = True
scene.cycles.adaptive_threshold = 0.023
scene.render.threads_mode = "FIXED"
scene.render.threads = 4
scene.render.resolution_percentage = 100
scene.render.resolution_x = args.width
scene.render.resolution_y = round(args.width * 0.72)
scene.view_settings.view_transform = "AgX"
scene.view_settings.look = "AgX - Medium High Contrast"
scene.render.image_settings.file_format = "WEBP"
scene.render.image_settings.quality = 94
scene.render.image_settings.color_mode = "RGB"
scene.render.use_file_extension = True
scene.render.use_overwrite = False
scene.world = bpy.data.worlds.new("Light outside")
scene.world.use_nodes = True
BG = scene.world.node_tree.nodes.get("Background")


def color(code):
    return tuple(((int(code[i : i + 2], 16) / 255 + 0.055) / 1.055) ** 2.4 for i in (0, 2, 4)) + (1.0,)


def material(name, value, roughness=0.58, metal=0, *, grain=None, shine=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    tree = m.node_tree

    def node(kind):
        return tree.nodes.new("ShaderNode" + kind)

    link = tree.links.new
    bsdf = tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color(value)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metal
    if shine:
        bsdf.inputs["Emission Color"].default_value = color(value)
        bsdf.inputs["Emission Strength"].default_value = shine
    if grain:
        other, scale, stretch, bump = grain
        noise = node("TexNoise")
        noise.inputs["Scale"].default_value = scale
        noise.inputs["Detail"].default_value = 4
        noise.inputs["Roughness"].default_value = 0.66
        noise.inputs["Distortion"].default_value = 0.27
        transform = node("VectorMath")
        transform.operation = "MULTIPLY"
        transform.inputs[1].default_value = stretch
        link(node("TexCoord").outputs["Object"], transform.inputs[0])
        link(transform.outputs[0], noise.inputs["Vector"])
        ramp = node("ValToRGB")
        for part, amount, hue in zip(ramp.color_ramp.elements, (0.22, 0.80), (value, other)):
            part.position = amount
            part.color = color(hue)
        link(noise.outputs["Fac"], ramp.inputs["Fac"])
        link(ramp.outputs[0], bsdf.inputs["Base Color"])
        if bump:
            relief = node("Bump")
            relief.inputs["Strength"].default_value = 0.42
            relief.inputs["Distance"].default_value = bump
            link(noise.outputs["Fac"], relief.inputs["Height"])
            link(relief.outputs["Normal"], bsdf.inputs["Normal"])
    return m


def add(name, data, p):
    obj = bpy.data.objects.new(name, data)
    scene.collection.objects.link(obj)
    obj.location = p
    return obj


def shape(obj, m, bevel=0, smooth=False):
    obj.name = m.name
    obj.data.materials.append(m)
    if smooth or bevel:
        for polygon in obj.data.polygons:
            polygon.use_smooth = True
    if bevel:
        b = obj.modifiers.new("Soft edge", "BEVEL")
        b.width = bevel
        b.segments = 5
        b.harden_normals = True
        b.profile = 0.52
        w = obj.modifiers.new("Normals", "WEIGHTED_NORMAL")
        w.keep_sharp = True
    return obj


def mesh(points, faces, m, bevel=0, smooth=False):
    d = bpy.data.meshes.new(m.name)
    d.from_pydata(points, [], faces)
    d.update()
    return shape(add(m.name, d, (0, 0, 0)), m, bevel, smooth)


def box(p, v, m, r=0.003, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=p)
    obj = bpy.context.object
    obj.data.transform(Matrix.Diagonal((*v, 1.0)))
    obj.rotation_euler = rot
    return shape(obj, m, r)


def ball(p, v, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=40, ring_count=24, radius=1, location=p)
    obj = bpy.context.object
    obj.data.transform(Matrix.Diagonal((*v, 1.0)))
    return shape(obj, m, smooth=True)


def tube(a, b, r, m, edge=0.0015, top=None, n=36):
    a, b = Vector(a), Vector(b)
    axis = b - a
    bpy.ops.mesh.primitive_cone_add(
        vertices=n, radius1=r, radius2=r if top is None else top, depth=axis.length, location=(a + b) * 0.5
    )
    obj = bpy.context.object
    obj.rotation_euler = axis.to_track_quat("Z", "Y").to_euler()
    return shape(obj, m, edge)


def disk(x, y, z, r, h, m, edge=0.003):
    return tube((x, y, z), (x, y, z + h), r, m, edge, n=80)


def pipe(points, r, m):
    path = bpy.data.curves.new(m.name, "CURVE")
    path.dimensions = "3D"
    path.resolution_u = 10
    path.bevel_depth = r
    path.bevel_resolution = 3
    path.use_fill_caps = True
    s = path.splines.new("BEZIER")
    s.bezier_points.add(len(points) - 1)
    for k, p in zip(s.bezier_points, points):
        k.co = p
        k.handle_left_type = k.handle_right_type = "AUTO"
    obj = add(m.name, path, (0, 0, 0))
    obj.data.materials.append(m)
    return obj


def turn(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()


def group(fn, x, y, z=0, spin=0, s=1):
    start = set(scene.objects)
    fn()
    transform = Matrix.Translation((x, y, z)) @ Matrix.Rotation(spin, 4, "Z") @ Matrix.Scale(s, 4)
    bpy.context.view_layer.update()
    for o in set(scene.objects) - start:
        o.matrix_world = transform @ o.matrix_world


def illuminate(style, p, target, watts, size, hue="ffffff", height=None):
    light = bpy.data.lights.new(style, type=style)
    light.energy = watts
    light.color = color(hue)[:3]
    if style == "AREA":
        light.shape = "RECTANGLE"
        light.size = size
        light.size_y = height or size
    if style == "SUN":
        light.angle = size
    if style in ("SPOT", "POINT"):
        light.shadow_soft_size = size
    obj = add(style, light, p)
    turn(obj, target)
    return light


def sky(strength, hue):
    BG.inputs["Color"].default_value = color(hue)
    BG.inputs["Strength"].default_value = strength


def photo(x, y, z, angle, focal=38, shift=0):
    data = bpy.data.cameras.new("Studio camera")
    data.lens = focal
    data.sensor_width = 36
    data.shift_y = shift
    data.clip_start = 0.05
    scene.camera = add("Studio camera", data, (x, y, z))
    turn(scene.camera, (x + sin(angle), y + cos(angle), z))


chalk = material("Chalk", "e9e3d4", 0.88, grain=("fff9ef", 9, (1, 1, 1), 0.001))
chrome = material("Chrome", "dce1e1", 0.17, 1)
black = material("Black oxide", "242119", 0.37, 0.52)
paper = material("Off white", "f8efd7")
slate = material("Concrete", "96938b", 0.48, grain=("cbc7bc", 2.2, (1.3, 1, 1), 0.006))
orange = material("Tomato", "eb3917", 0.27, 0.13)
walnut = material("Oak", "69361b", 0.36, grain=("c48448", 3, (0.7, 10, 21), 0.002))
silk = material("Soft silver", "bcbab5", 0.3, 0.86)
ink = material("Cable", "100f12", 0.55)
lamp = material("Opal", "fff4ca", 0.32, shine=2.4)
blue = material("Cobalt velvet", "0b2aab", 0.65, grain=("2e4cca", 230, (1, 1, 1), 0.0008))
welt = material("Piping", "2940b4", 0.78)
flax = material("Linen", "e2d6bd", 0.87, grain=("fff8e2", 150, (1, 1, 1), 0.0014))
leaf = material("Green", "385339", 0.54)


def seat():
    for x in (-0.336, 0.336):
        for y in (-0.27, 0.27):
            disk(x, y, 0, 0.05, 0.08, black)
    box((0, 0, 0.18), (0.84, 0.74, 0.24), blue, 0.103)
    box((0, -0.08, 0.35), (0.78, 0.64, 0.24), blue, 0.105)
    box((0, 0.30, 0.56), (0.91, 0.32, 0.74), blue, 0.153, (-0.1, 0, 0))
    for x in (-0.385, 0.385):
        box((x, -0.03, 0.44), (0.25, 0.78, 0.52), blue, 0.119)
    box((0, 0.257, 0.64), (0.69, 0.251, 0.49), blue, 0.104, (-0.11, 0, 0))
    for k in range(1, 11):
        x = (k - 5.5) * 0.061
        tube((x, 0.119, 0.56), (x, 0.141, 0.824), 0.0342, blue, 0.026)
    for x in (-0.399, 0.399):
        pipe([(x, -0.296, 0.698), (x, -0.252, 0.704), (x, 0.09, 0.704), (x, 0.224, 0.699)], 0.006, welt)


def coffee():
    tube((0, 0, 0.024), (0, 0, 0.20), 0.18, orange, 0.012, 0.09)
    disk(0, 0, 0.012, 0.179, 0.024, orange)
    tube((0, 0, 0.2), (0, 0, 0.39), 0.09, orange, 0.012, 0.18)
    disk(0, 0, 0.375, 0.294, 0.034, orange, 0.012)
    for i, m in enumerate((ink, paper, blue, paper)):
        box((-0.014, 0.015, 0.4175 + 0.014 * i), (0.191, 0.252, 0.013), m, 0.001, (0, 0, 0.1 - 0.12 * i))


def tallLamp():
    disk(0, 0, 0, 0.186, 0.038, chrome, 0.011)
    disk(0, 0, 0.038, 0.014, 1.63, silk)
    disk(0, 0, 1.53, 0.041, 0.17, black)
    ball((0, 0, 1.72), (0.225, 0.225, 0.235), lamp)
    pipe(
        [
            (0, 0, 0.02),
            (0.2, 0.3, 0.014),
            (0.6, 0.16, 0.014),
            (0.95, 0.33, 0.012),
            (1.21, 0.51, 0.014),
            (1.25, 0.56, 0.069),
            (1.25, 0.556, 0.211),
        ],
        0.006,
        ink,
    )
    tube((1.25, 0.541, 0.211), (1.25, 0.63, 0.211), 0.022, ink)
    box((1.25, 0.647, 0.211), (0.14, 0.026, 0.085), paper, 0.009)
    tube((1.3, 0.626, 0.211), (1.3, 0.657, 0.211), 0.02, black)


def stand():
    for i in range(3):
        a = 2 * pi * i / 3 + 0.29
        h = 0.263 - i * 0.068
        d = 0.534 - i * 0.06
        target = (d * cos(a), d * sin(a))
        pipe(
            [
                (0, 0, h),
                (target[0] * 0.73, target[1] * 0.73, h - 0.036),
                (target[0] * 0.94, target[1] * 0.94, h - 0.08),
                (*target, 0.03),
            ],
            0.016,
            chrome,
        )
        disk(*target, 0, 0.021, 0.06, black)
    for i, (z, r, h) in enumerate([(0.082, 0.031, 0.98), (1.05, 0.022, 0.66), (1.67, 0.015, 0.65)]):
        disk(0, 0, z, r, h, chrome)
        disk(0, 0, z + h - 0.06, r + 0.012, 0.081, black)
        tube((0.01, 0, z + h - 0.04), (0.053, 0, z + h - 0.04), 0.01, chrome)
        box((0.059, 0, z + h - 0.04), (0.015, 0.061, 0.022), black, 0.006)
    tube((0, -0.058, 2.34), (0, 0.044, 2.34), 0.071, black, 0.005)
    tube((0, -0.114, 2.34), (0, -0.05, 2.34), 0.022, chrome)
    box((0, -0.118, 2.34), (0.118, 0.025, 0.035), black, 0.008, (0, 0.66, 0))
    tube((-0.99, 0, 2.18), (0.36, 0, 2.4), 0.014, chrome)
    tube((-0.98, 0, 2.18), (-0.98, 0, 2.001), 0.018, black)
    a = Vector((-0.98, -0.08, 1.993))
    b = Vector((-0.62, 0.24, 1.96))
    v = b - a
    tube(a - v * 0.29, a, 0.106, black, 0.005)
    tube(a, a + v * 0.6, 0.123, black, 0.017)
    tube(a + v * 0.26, a + v * 0.29, 0.125, orange, 0.001)
    for i in range(6):
        tube(a + v * (0.32 + i * 0.039), a + v * (0.333 + i * 0.039), 0.127, ink, 0.001)
    tube(a + v * 0.593, a + v * 0.89, 0.105, black, 0.003)
    tube(a + v * 0.89, b + v * 0.3, 0.106, black, 0.004, 0.245, 80)
    tube(b + v * 0.3, b + v * 0.306, 0.225, paper, 0.001, n=80)
    pipe(
        [
            a - v * 0.26,
            (-0.74, -0.24, 1.63),
            (-0.24, -0.12, 1.18),
            (-0.08, -0.066, 0.673),
            (-0.097, -0.116, 0.074),
            (-0.075, -0.165, 0.021),
            (0.019, -0.171, 0.012),
            (0.158, -0.149, 0.011),
            (0.292, -0.072, 0.011),
            (0.69, 0.23, 0.009),
            (0.917, 0.89, 0.011),
        ],
        0.007,
        ink,
    )


def backlane():
    outside = material("Sky", "ebf1f4", shine=2.9)
    h = box((-15, 0, 3), (0.04, 45, 38), outside)
    h.visible_shadow = False
    h.visible_diffuse = False
    h.visible_glossy = False
    buildings = material("Outside concrete", "b8c3d2", shine=1.2)
    window = material("Reflection", "9cafbf", shine=1)
    for offset, z in [(2.0, -1.0), (5.6, -0.26), (9.22, 0.98), (14.0, 2.6), (17.0, 0.72)]:
        box((-12, offset, z - 3), (0.89, 3.56, 6), buildings)
        box((-11.55, offset, z - 0.16), (0.28, 3.78, 0.14), chalk)
        for k in range(3):
            for j in range(3):
                box((-11.54, offset + (k - 1) * 1.25, z - 0.89 - j * 1.52), (0.065, 0.99, 1.0), window)
    tube((-8, 5.0, -2.2), (-8, 5.0, 1.45), 0.12, walnut, 0.004, 0.038)
    # Instance the repeated meshes. Creating hundreds via operators rebuilds the view layer each time.
    sprig = tube((0, 0, 0), (0, 0, 1), 0.008, walnut, 0, 0.0045, 6)
    blade = ball((0, 0, 0), (0.11, 0.081, 0.049), leaf)
    for item in (sprig, blade):
        scene.collection.objects.unlink(item)
    for _ in range(28):
        pos = Vector((-8, 5.0, random.uniform(-0.55, 1.39)))
        tip = pos + Vector((random.uniform(-1, 1), random.uniform(-1.5, 1.5), random.uniform(0.85, 1.98)))
        tube(pos, tip, 0.024, walnut, 0.002, 0.007)
        for j in range(15):
            fig = tip + Vector(
                (random.uniform(-0.37, 0.37), random.uniform(-0.37, 0.37), random.uniform(-0.27, 0.27))
            )
            stem = add("Stem", sprig.data, (tip + fig) * 0.5)
            stem.rotation_euler = (fig - tip).to_track_quat("Z", "Y").to_euler()
            stem.scale.z = (fig - tip).length
            o = add("Leaf", blade.data, fig)
            o.rotation_euler = (random.random(), random.random(), random.random())


def track():
    y = 4.12
    for x in (-1.87, 1.87):
        box((x, y + 0.17, 3.225), (0.035, 0.38, 0.052), black)
        box((x, y + 0.29, 3.23), (0.08, 0.115, 0.24), black)
    tube((-1.95, y, 3.22), (1.95, y, 3.22), 0.026, ink)
    tube((-1.81, y, 3.22), (1.81, y, 3.22), 0.076, flax)
    box((0, y + 0.071, 3.09), (3.615, 0.006, 0.257), flax)
    tube((-1.82, y + 0.071, 2.96), (1.82, y + 0.071, 2.96), 0.016, chrome)
    pipe(
        [
            (1.94, y - 0.026, 3.22),
            (1.94, y - 0.026, 2.15),
            (1.925, y, 0.969),
            (1.938, y + 0.03, 2.12),
            (1.941, y + 0.03, 3.22),
        ],
        0.004,
        black,
    )


def loft():
    sky(1.17, "c7ddff")
    box((0, 0.55, -0.14), (8, 9, 0.28), slate)
    box((0, 4.65, 2.45), (8, 0.3, 5.2), chalk)
    box((4, 0, 2.7), (0.3, 10, 5.6), chalk)
    box((0, 0.55, 4.73), (8.5, 9.6, 0.24), chalk)
    for y in (-2.05, -0.75, 0.55, 1.85, 3.15, 4.45):
        box((-0.12, y, 4.43), (8.35, 0.17, 0.36), chalk)
        box((-0.16, y + 0.30, 4.58), (8.34, 0.052, 0.11), black)
    for x in (-3.82,):
        box((x, 0.5, 0.22), (0.22, 8.8, 0.44), chalk)
        box((x, 0.5, 4.21), (0.22, 8.8, 0.84), chalk)
        box((x, 4.16, 2.12), (0.22, 1.24, 4.4), chalk)
        box((x, 0.4, 0.46), (0.47, 7.6, 0.07), chalk)
        for i in range(10):
            y = 3.58 - i * 0.782
            box((x, y, 2.1), (0.14, 0.05, 3.4), black)
        for z in (0.49, 1.32, 2.14, 2.96, 3.77):
            box((x, 0, z), (0.108, 7.25, 0.05), black)
        for y in (-1.1, 1.2, 3.56):
            box((x + 0.089, y, 2.18), (0.34, 0.205, 4.36), chalk)
    box((-3.26, 4.52, 2.4), (1.42, 0.29, 5.1), chalk)
    for x in (-2.77, 2.54):
        box((x, 4.39, 2.19), (0.4, 0.4, 4.55), chalk, 0.013)
    box((0, 4.464, 0.066), (8, 0.087, 0.13), chalk)
    box((-3.81, 4.28, 2.4), (0.39, 1.18, 5.1), chalk)
    track()
    group(stand, 2.067, 0.99, spin=0.14)
    group(seat, -1.16, 2.29, spin=-0.395, s=1.29)
    group(coffee, -0.015, 2.466, spin=0.26, s=1.1)
    group(tallLamp, 0.655, 3.81)
    backlane()
    illuminate("SUN", (-7, 0, 3.12), (0, 4.7, 0), 11.5, 0.019, "ffe1b1")
    illuminate("AREA", (-4, -0.4, 2), (0, 1, 1), 215, 3.9, "deedff", 5.4)
    photo(1.64, -2.8, 1.24, -0.345, 28.85, 0.01)
    scene.view_settings.exposure = -0.68


def archway(x, y, z, r, h, d, m):
    # Both spring points share a flat front. Join two rings with quads.
    pts = []
    steps = 64
    for i in range(steps + 1):
        a = pi * (1 - i / steps)
        u = x + cos(a) * r
        t = z + sin(a) * r
        for v, w in ((y, t), (y + d, t), (y + d, h), (y, h)):
            pts.append((u, v, w))
    quads = []
    for i in range(steps):
        for j in range(4):
            k = i * 4 + j
            nxt = i * 4 + (j + 1) % 4
            quads.append((k, nxt, nxt + 4, k + 4))
    mesh(pts, quads, m)
    tube((x - r, y, z), (x - r, y, 0.004), 0.009, m)
    tube((x + r, y, z), (x + r, y, 0.004), 0.009, m)


def pot(hues, scale=1):
    body = [
        (0.13, 0.004),
        (0.145, 0.008),
        (0.156, 0.025),
        (0.162, 0.061),
        (0.204, 0.12),
        (0.252, 0.285),
        (0.256, 0.309),
        (0.247, 0.383),
        (0.211, 0.445),
        (0.127, 0.492),
        (0.113, 0.525),
        (0.112, 0.579),
        (0.119, 0.591),
        (0.114, 0.6),
        (0.084, 0.6),
        (0.087, 0.529),
        (0.092, 0.488),
        (0.175, 0.416),
        (0.208, 0.323),
        (0.19, 0.17),
        (0.111, 0.042),
        (0.011, 0.04),
    ]
    pts = []
    quads = []
    n = 64
    for i, (r, h) in enumerate(body):
        for j in range(n):
            t = j * 2 * pi / n
            pts.append((scale * cos(t) * r, scale * sin(t) * r, scale * h))
            if i:
                a = i * n + j
                b = i * n + (j + 1) % n
                quads.append((a - n, b - n, b, a))
    o = mesh(pts, quads, hues, smooth=True)
    if hues == sea_blue:
        o.data.materials.append(chalk)
        for k, poly in enumerate(o.data.polygons):
            if k // n in [5, 8, 10, 13]:
                poly.material_index = 1


def prickly():
    mint = material("Pear", "709253", 0.66, grain=("a2b861", 57, (1, 1, 1), 0.0023))
    dark = material("Spine", "285140", 0.73)
    scarlet = material("Bud", "fb3a2c", 0.4)

    def pad(mat, a, b, w):
        a = Vector(a)
        b = Vector(b)
        d = b - a
        o = ball((a + b) * 0.5, (w, 0.049, d.length * 0.62), mat)
        a1 = d.normalized()
        a2 = Vector((0.22, 1.0, 0.02)).cross(a1).normalized()
        q = Matrix((a2, a1.cross(a2), a1)).transposed().to_quaternion()
        o.rotation_euler = q.to_euler()
        for i in range(-2, 3):
            for j in range(-2, 3):
                u = i / 3
                v = j / 3
                t = 0.049 * math.sqrt(1 - u * u - v * v)
                at = o.location + q @ Vector((w * u, -t, d.length * 0.62 * v))
                ball(at, (0.006, 0.006, 0.006), dark)

    axes = [
        ((0, 0, 0.67), (0.03, 0.055, 1.28), 0.19),
        ((0.02, 0.02, 1.14), (0.38, 0, 1.54), 0.158),
        ((0.02, 0.046, 1.26), (-0.14, 0.034, 1.74), 0.206),
        ((-0.094, 0.04, 1.72), (-0.056, 0.08, 2.1), 0.142),
        ((-0.17, 0.057, 1.55), (-0.537, 0, 1.83), 0.136),
        ((0.36, 0, 1.5), (0.491, 0.017, 1.79), 0.083),
        ((0, 0, 0.96), (-0.369, -0.051, 1.23), 0.138),
    ]
    pot(honey, 1.34)
    for i, (a, b, w) in enumerate(axes):
        pad(leaf if i in (0, 1, 3, 6) else mint, a, b, w)
        if i > 2:
            ball(Vector(b) + Vector((0.014, -0.01, 0.028)), (0.035, 0.035, 0.058), scarlet)


def citrus():
    lemon = material("Lemon", "ffe306", 0.36, grain=("ffba08", 180, (1, 1, 1), 0.002))
    disk(0, 0, 0, 0.199, 0.016, ochre, 0.007)
    for i in range(5):
        a = i * 2 * pi / 5
        r = 0.114
        x, y = r * cos(a), r * sin(a)
        o = ball((x, y, 0.059), (0.062, 0.042, 0.043), lemon)
        o.rotation_euler = (0, 0, a)
    ball((-0.01, 0.012, 0.099), (0.067, 0.044, 0.044), lemon)
    ball((0.019, 0.024, 0.036), (0.06, 0.03, 0.006), leaf)


sea_blue = material("Azurite", "1155bd", 0.25)
coral = material("Ochre", "d66541", 0.71, grain=("f39a6e", 12, (1, 1, 1), 0.004))
sand = material("Sand", "dd995d", 0.74, grain=("ffc589", 12, (1, 1, 1), 0.008))
honey = material("Clay", "ca4413", 0.54, grain=("eb8034", 22, (1, 1, 1), 0.009))
ochre = material("Marigold", "ffb30c", 0.27)


def terrace():
    sky(2.17, "a1c4fc")
    outside = material("Painted sky", "66bdfb", shine=1.06)
    plate = box((0, 62, 7), (230, 0.035, 144), outside)
    plate.visible_shadow = False
    plate.visible_diffuse = False
    plate.visible_glossy = False
    water = material("Far sea", "197d9f", 0.42, shine=0.32)
    box((0, 20, -3.74), (52, 0.3, 9.5), water)
    box((0, 0.35, -0.13), (9.6, 14, 0.252), sand)
    for i in range(-7, 8):
        for j in range(-5, 6):
            box((0.62 * i, 0.62 * j, -0.009), (0.611, 0.611, 0.017), sand, 0.003)
    box((0, -0.35, 4.5), (9.6, 8.3, 0.36), coral)
    for x in (-4.5, 4.5):
        box((x, 0.1, 2.3), (0.32, 12, 5.5), coral)
    for x in (-4.02, -1.34, 1.34, 4.02):
        box((x, 3.63, 2.22), (0.68, 0.46, 4.44), coral, 0)
    for x in (-2.68, 0, 2.68):
        archway(x, 3.4, 2.15, 1, 4.44, 0.46, coral)
    box((0, 6.27, 0.23), (9.7, 0.65, 0.46), chalk, 0.065)
    box((3.48, 2.1, 0.215), (1.5, 2.6, 0.43), chalk, 0.11)
    group(lambda: pot(ochre), 3.16, 1.485, 0.438, s=1.23)
    group(prickly, -2.54, 2.91, s=1.05)
    group(lambda: pot(chalk), -2.083, 2.734, s=1.03)
    group(lambda: pot(honey), -2.946, 2.452, s=0.926)
    disk(0.006, 1.58, -0.001, 0.387, 0.922, chalk, 0.025)
    disk(-0.714, 1.157, -0.001, 0.32, 0.514, chalk, 0.021)
    group(lambda: pot(sea_blue), 0.106, 1.576, 0.922, s=0.997)
    group(citrus, -0.639, 1.164, 0.514, s=1.16)
    illuminate("SUN", (5.1, 6.5, 5.41), (0, 0.3, 0), 18, 0.019, "ffe2b3")
    illuminate("AREA", (1.5, -2.5, 2.32), (0, 3.45, 1.67), 235, 5.2, "ffe0cc", 3.6)
    photo(1.05, -3.58, 1.37, -0.313, 36, -0.002)
    scene.view_settings.exposure = -0.79


scarlet = material("Scarlet", "b60a13", 0.43, grain=("e02812", 65, (1, 1, 1), 0.001))
mirror = material("Steel", "fbfbfe", 0.104, 1)


def sweep():
    pts = [(-5, -4, 0), (5, -4, 0)]
    for i in range(32):
        a = i * pi / 62
        y = 3.48 + 1.1 * sin(a)
        z = 1.1 - 1.1 * cos(a)
        pts.extend([(-5, y, z), (5, y, z)])
    pts.extend([(-5, 4.58, 6.5), (5, 4.58, 6.5)])
    quads = [(j, j + 1, j + 3, j + 2) for j in range(0, len(pts) - 2, 2)]
    mesh(pts, quads, scarlet, smooth=True)


def steel_loop(p, r, t, rot):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=r, minor_radius=t, major_segments=130, minor_segments=40, location=p, rotation=rot
    )
    shape(bpy.context.object, mirror, smooth=True)


def stool():
    disk(0, 0, 0.001, 0.273, 0.035, mirror, 0.009)
    disk(0, 0, 0.028, 0.039, 0.516, mirror, 0.005)
    tube((0, 0, 0.51), (0, 0, 0.62), 0.055, silk, 0.011, 0.226)
    disk(0, 0, 0.6, 0.27, 0.035, mirror, 0.009)
    disk(0, 0, 0.62, 0.299, 0.108, ink, 0.032)
    steel_loop((0, 0, 0.204), 0.216, 0.018, (0, 0, 0))
    for a in [0, 2 * pi / 3, -2 * pi / 3]:
        tube((0, 0, 0.186), (0.21 * cos(a), 0.21 * sin(a), 0.205), 0.011, chrome)


def dusk():
    sky(0.033, "bfcdee")
    sweep()
    box((0, -4.25, 3), (14, 0.24, 6.2), ink)
    box((0, 0, 5.84), (12, 10, 0.15), ink)
    for k in (-1, 1):
        box((5 * k, 0, 3), (0.16, 10, 6.2), ink)
    lit = material("White silk", "ffffff", shine=5.0)
    for x, z, d in [(-3.8, 2.0, 0.76), (3.8, 2.5, 1.2)]:
        box((x, 1.0, z), (0.057, d, 3.1), lit)
    group(stool, -1.552, 1.824, spin=0.61, s=1.35)
    steel_loop((0.031, 2.49, 1.04), 0.845, 0.215, (1.35, 0.09, 0.52))
    ball((0.565, 1.48, 0.362), (0.362, 0.362, 0.362), mirror)
    ball((-0.467, 1.026, 0.153), (0.153, 0.153, 0.153), mirror)
    group(stand, 2.082, 0.803, spin=-0.172, s=1.19)
    light = illuminate("SPOT", (-3.3, -2.4, 3.6), (-0.721, 4.58, 1.94), 7950, 0.043, "ffeaca")
    light.spot_size = 0.367
    light.spot_blend = 0.021
    illuminate("AREA", (3.5, 0.15, 2.7), (0, 1.4, 1), 115, 1.3, "d2deff", 2.64)
    illuminate("AREA", (-2.0, 2.46, 3.9), (0, 1.4, 1), 265, 0.73, "fff8e3", 3.2)
    photo(-0.27, -3.82, 1.392, 0.062, 34.35, 0.018)
    scene.view_settings.exposure = -0.74


if args.room == "dawn":
    loft()
elif args.room == "noon":
    terrace()
else:
    dusk()
with TemporaryDirectory(prefix="render-", dir=dest.parent) as temp:
    target = Path(temp).resolve() / "finished.webp"
    scene.render.filepath = str(target)
    bpy.ops.render.render(write_still=True)
    os.link(target, dest)
print(dest, dest.stat().st_size, scene.render.resolution_x, scene.render.resolution_y)
