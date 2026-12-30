"""Small scene-building helpers for original WebP plates. Use studio() before drawing."""

import argparse
import os
import random
from math import cos, sin
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
from mathutils import Matrix, Vector


def studio(variants, *, ratio=0.72, width=1600, samples=72):
    global scene
    opt = argparse.ArgumentParser()
    opt.add_argument("view", choices=variants)
    opt.add_argument("output", type=Path)
    opt.add_argument("--width", type=int, default=width)
    opt.add_argument("--samples", type=int, default=samples)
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
    scene.render.resolution_y = round(args.width * ratio)
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.render.image_settings.file_format = "WEBP"
    scene.render.image_settings.quality = 94
    scene.render.image_settings.color_mode = "RGB"
    scene.render.use_file_extension = True
    scene.render.use_overwrite = False
    scene.world = bpy.data.worlds.new("Light outside")
    scene.world.use_nodes = True
    return args.view, dest, scene


def finish(dest):
    with TemporaryDirectory(prefix="render-", dir=dest.parent) as temp:
        target = Path(temp).resolve() / "finished.webp"
        scene.render.filepath = str(target)
        bpy.ops.render.render(write_still=True)
        os.link(target, dest)
    print(dest, dest.stat().st_size, scene.render.resolution_x, scene.render.resolution_y)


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
    BG = scene.world.node_tree.nodes.get("Background")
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
