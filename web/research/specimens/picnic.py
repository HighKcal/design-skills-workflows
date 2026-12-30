"""Original picnic still lifes. One scene unit represents roughly ten centimetres."""

import math
from math import cos, sin, pi

import bpy
from mathutils import Vector

from stage import (
    add, ball, box, color, disk, finish, group, illuminate, material, mesh,
    pipe, shape, sky, studio, tube, turn,
)

view, output, scene = studio(("tune", "evening", "tea"), ratio=0.69)
ivory = material("Ivory shell", "fff2d7", 0.28)
butter = material("Melon", "ffba02", 0.27, 0.11)
tomato = material("Tomato", "ea2815", 0.29)
amber = material("Vermilion", "ff4620", 0.26, 0.08)
cocoa = material("Saddle leather", "6b2813", 0.55, grain=("9a4926", 90, (1, 1, 1), 0.001))
inner = material("Inside the strap", "431c0a")
black = material("Black vinyl", "171b1c", 0.52)
screen = material("Radio dial", "283b2a", 0.24)
foil = material("Tuning ring", "e6e1c9", 0.32, 0.88)
nickel = material("Polished", "edeee9", 0.17, 0.94)
brass = material("Brass", "ffbc53", 0.24, 0.84)
jungle = material("Leaf", "00583b", 0.27, 0.16)
pine = material("Shaded leaf", "063723", 0.32)
skyblue = material("Lake", "0054c1", 0.23, 0.12)
darkblue = material("Enamel", "09204c", 0.25)
straw = [
    material("Willow", a, 0.61, grain=(b, 20, (3, 4, 3), 0.002))
    for a, b in [
        ("a55921", "e49748"),
        ("bf702e", "fbb85b"),
        ("9b5225", "ca843d"),
        ("ae6026", "eea14f"),
    ]
]

# A folded cloth in continuous 3D coordinates, including the darker crossover of a check.
def blanket():
    cross, stripe, plain = {
        "tune": ("528337", "aac95e", "fffedc"),
        "evening": ("2861ad", "72b5df", "f0f9ff"),
        "tea": ("bc262d", "fa7b56", "fff6d1"),
    }[view]
    cloth = material("Gingham", plain, 0.86)
    graph = cloth.node_tree
    make = graph.nodes.new
    link = graph.links.new
    pos = make("ShaderNodeTexCoord").outputs["Object"]
    axes = make("ShaderNodeSeparateXYZ")
    link(pos, axes.inputs[0])

    def calc(op, a, b):
        n = make("ShaderNodeMath")
        n.operation = op
        for field, v in zip(n.inputs, [a, b]):
            if isinstance(v, (int, float)):
                field.default_value = v
            else:
                link(v, field)
        return n.outputs[0]

    def band(d):
        t = calc("FRACT", calc("MULTIPLY", axes.outputs[d], 1.13), 0)
        body = calc("LESS_THAN", t, 0.44)
        edge = calc("MULTIPLY", calc("GREATER_THAN", t, 0.496), calc("LESS_THAN", t, 0.533))
        return calc("ADD", body, edge)

    strands = calc("MULTIPLY", calc("ADD", band(0), band(1)), 0.5)
    ramp = make("ShaderNodeValToRGB")
    for e, hue in zip(ramp.color_ramp.elements, [plain, cross]):
        e.color = color(hue)
    ramp.color_ramp.elements.new(0.5).color = color(stripe)
    link(strands, ramp.inputs["Fac"])
    cloth_bsdf = graph.nodes.get("Principled BSDF")
    link(ramp.outputs[0], cloth_bsdf.inputs["Base Color"])
    noise = make("ShaderNodeTexNoise")
    noise.inputs["Scale"].default_value = 195
    link(pos, noise.inputs["Vector"])
    detail = make("ShaderNodeBump")
    detail.inputs["Distance"].default_value = 0.004
    detail.inputs["Strength"].default_value = 0.76
    link(noise.outputs["Fac"], detail.inputs["Height"])
    link(detail.outputs[0], cloth_bsdf.inputs["Normal"])

    def height(x, y):
        fade = min(1, max(0, (x * x + 1.7 * y * y - 4.0) / 16))
        return -0.012 + fade * (
            0.061 * sin(x * 2.3 - 1.7 * y + sin(1.9 * y))
            + 0.048 * sin(y * 3.9 + x * 0.9)
            + 0.018 * sin(x * 6.5 + 4.1 * y + sin(3 * x))
        )

    count = 269
    v = [0.094 * (i - count // 2) for i in range(count)]
    points = [(x, y, height(x, y)) for y in v for x in v]
    faces = [
        (p, p + 1, p + count + 1, p + count)
        for p in range(count * (count - 1))
        if p % count < count - 1
    ]
    mesh(points, faces, cloth, smooth=True).rotation_euler.z = -0.23


def ring(o, radius, width, m, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=radius, minor_radius=width, major_segments=80,
        minor_segments=12, location=o, rotation=rot,
    )
    return shape(bpy.context.object, m, smooth=True)


def profile(o, path, m, steps=80):
    # Revolve a closed cross-section so the inside and lip are visible from above.
    x, y, z = o
    pts = [
        (x + r * cos(2 * pi * i / steps), y + r * sin(2 * pi * i / steps), z + h)
        for r, h in path for i in range(steps)
    ]
    faces = []
    for j in range(len(path)):
        a, b = j * steps, ((j + 1) % len(path)) * steps
        for i in range(steps):
            k = (i + 1) % steps
            faces.append((a + i, a + k, b + k, b + i))
    mesh(pts, faces, m, smooth=True)


def blossom(center, diameter, white=ivory, dot=butter):
    x, y, z = center
    for j in range(7):
        a = j * pi * 2 / 7
        p = (x + 0.31 * diameter * cos(a), y, z + 0.31 * diameter * sin(a))
        petal = ball(p, (0.202 * diameter, 0.012, 0.115 * diameter), white)
        petal.rotation_euler.y = -a
    ball((x, y - 0.012, z), (0.15 * diameter, 0.014, 0.15 * diameter), dot)


def mug(m):
    profile((0, 0, 0), [
        (0.001, 0), (0.297, 0), (0.316, 0.011), (0.331, 0.034),
        (0.36, 0.577), (0.362, 0.595), (0.333, 0.595), (0.304, 0.062),
        (0.288, 0.048), (0.001, 0.048),
    ], ivory)
    pipe([(0.361, 0, 0.50), (0.52, 0, 0.49), (0.56, 0, 0.35),
          (0.51, 0, 0.20), (0.35, 0, 0.14)], 0.044, m)
    ring((0, 0, 0.596), 0.351, 0.026, m)
    ring((0, 0, 0.09), 0.332, 0.008, m)
    blossom((0, -0.339, 0.31), 0.274, m)


def basket():
    # Split willow strips go alternately in front of and behind each upright.
    ends = []
    for side in range(4):
        # Start at the top right and follow the long and short sides.
        angle = side * pi / 2
        for i in range(5):
            phi = angle + (i / 5) * pi / 2
            cx = 1.36 * (1 if side in (0, 3) else -1)
            cy = 0.73 * (1 if side < 2 else -1)
            nx, ny = cos(phi), sin(phi)
            ends.append((cx + 0.31 * nx, cy + 0.31 * ny, nx, ny))
        nx, ny = -sin(angle), cos(angle)
        steps = 24 if side % 2 == 0 else 12
        length = 2.72 if side % 2 == 0 else 1.46
        for i in range(steps):
            ends.append((cx + 0.31 * nx - length * i / steps * ny,
                         cy + 0.31 * ny + length * i / steps * nx, nx, ny))

    def point(i, z, offset):
        x, y, nx, ny = ends[i]
        return (x * (0.87 + 0.072 * z) + nx * offset, y * (0.87 + 0.072 * z) + ny * offset, z)

    for row in range(21):
        z = 0.055 + row * 0.083
        vertices, faces = [], []
        lip = row in (0, 1, 17, 18, 20)
        for i in range(len(ends)):
            off = 0.045 if lip else 0.027 * cos((row + i) * pi)
            for r, h in [(-0.056, -0.039), (0.024, -0.039), (0.024, 0.039), (-0.056, 0.039)]:
                vertices.append(point(i, z + h, off + r))
            start, stop = i * 4, ((i + 1) % len(ends)) * 4
            for j in range(4):
                k = (j + 1) % 4
                faces.append((start + j, stop + j, stop + k, start + k))
        mesh(vertices, faces, straw[(row * 13 + row // 2) % 4], 0.014)
    for i, (x, y, nx, ny) in enumerate(ends):
        tube(point(i, 0.025, 0.002), point(i, 1.714, 0.002), 0.043, straw[i % 4], 0.002, n=8)

    box((0, 0, 0.84), (3.02, 1.807, 1.68), inner, 0.26)
    for j in range(-10, 11):
        y = j * 0.094
        width = 3.228 - max(abs(y) - 0.76, 0) ** 2 * 3.8
        box((0, y, 1.715), (width, 0.09, 0.055), straw[abs(j) % 4], 0.02)
    for i in (-1, 1):
        x = 0.90 * i
        box((x, 0, 1.775), (0.255, 2.14, 0.064), cocoa, 0.027)
        for sign in (-1, 1):
            box((x, sign * 1.01, 0.9), (0.256, 0.08, 1.78), cocoa, 0.034,
                (-sign * 0.073, 0, 0))
            ball((x, sign * 1.095, 1.47), (0.05, 0.037, 0.05), brass)
        box((x, -1.064, 1.00), (0.32, 0.081, 0.374), brass, 0.038)
        box((x, -1.102, 0.82), (0.23, 0.06, 0.596), cocoa, 0.029)
        box((x, -1.142, 1.00), (0.264, 0.027, 0.062), brass, 0.012)
        for j in range(3):
            ball((x, -1.133, 0.62 + j * 0.098), (0.017, 0.009, 0.017), inner)
        box((i * 0.70, 0, 1.80), (0.236, 0.252, 0.117), brass, 0.049)
    pipe([(-0.72, 0, 1.80), (-0.57, 0, 2.13), (0, 0, 2.185),
          (0.57, 0, 2.13), (0.72, 0, 1.80)], 0.083, cocoa)
    box((0, -1.097, 1.04), (0.67, 0.059, 0.41), jungle, 0.028)
    blossom((0, -1.131, 1.04), 0.31)


def radio():
    for x in (-0.97, 0.97):
        box((x, 0, 0.055), (0.236, 0.68, 0.106), black, 0.045)
    box((0, 0, 0.936), (2.766, 1.018, 1.718), tomato, 0.164)
    box((0, -0.486, 0.934), (2.636, 0.124, 1.568), amber, 0.061)
    # Recessed fabric speaker, with a perforated cream cover.
    def roundel(x, y, z, radius, depth, m, edge=0.012):
        tube((x, y, z), (x, y - depth, z), radius, m, edge, n=72)

    cx, cz = -0.503, 0.928
    roundel(cx, -0.532, cz, 0.701, 0.083, cocoa)
    roundel(cx, -0.584, cz, 0.69, 0.068, ivory)
    ring((cx, -0.636, cz), 0.655, 0.018, brass, (pi / 2, 0, 0))
    points, faces = [], []
    for j in range(-12, 13):
        for i in range(-11, 12):
            dx = 0.059 * (i + (j % 2) / 2)
            dz = j * 0.051
            if math.hypot(dx, dz) < 0.61:
                start = len(points)
                for k in range(10):
                    t = 2 * pi * k / 10
                    points.append((cx + dx + 0.020 * cos(t), -0.6526, cz + dz + 0.020 * sin(t)))
                faces.append(tuple(range(start, start + 10)))
    mesh(points, faces, black)
    box((0.751, -0.552, 1.28), (0.86, 0.08, 0.378), brass, 0.036)
    box((0.751, -0.593, 1.28), (0.795, 0.039, 0.315), screen, 0.015)
    for j in range(29):
        h = 0.096 if j % 4 == 0 else 0.048
        box((0.41 + 0.024 * j, -0.62, 1.39 - h / 2), (0.009, 0.009, h), ivory, 0)
    box((0.75, -0.623, 1.23), (0.69, 0.008, 0.01), ivory, 0)
    box((0.897, -0.63, 1.28), (0.023, 0.016, 0.258), amber, 0.006)
    for x, r, a in [(0.548, 0.227, -0.8), (1.016, 0.155, 1.3)]:
        roundel(x, -0.542, 0.681, r, 0.118, black)
        roundel(x, -0.63, 0.681, r * 0.93, 0.097, ivory)
        ring((x, -0.713, 0.681), r * 0.816, 0.015, nickel, (pi / 2, 0, 0))
        box((x + sin(a) * r * 0.5, -0.73, 0.681 + cos(a) * r * 0.5),
            (0.028, 0.016, r * 0.55), tomato, 0.005, (0, a, 0))
    for i in range(4):
        box((-0.87 + 0.23 * i, -0.088, 1.824), (0.203, 0.351, 0.117), ivory, 0.027)
    # Folding carry handle and telescoping antenna.
    for sign in (-1, 1):
        tube((sign * 1.32, 0.024, 1.385), (sign * 1.49, 0.024, 1.385), 0.123, nickel)
        box((sign * 1.415, 0.024, 1.87), (0.08, 0.203, 1.085), foil, 0.03)
    box((0, 0.024, 2.374), (2.907, 0.206, 0.095), foil, 0.042)
    box((0, 0.024, 2.374), (1.716, 0.276, 0.176), ivory, 0.071)
    side = -1 if view == "evening" else 1
    base = Vector((0.89 * side, 0.32, 1.773))
    tip = Vector((1.791 * side, 0.32, 3.002))
    ball(base, (0.158,) * 3, black)
    for i in range(3):
        tube(base.lerp(tip, i / 3), base.lerp(tip, (i + 1) / 3), 0.026 - i * 0.006, nickel)
    ball(tip, (0.047,) * 3, tomato)


def flask():
    disk(0, 0, 0, 0.529, 0.18, pine, 0.05)
    disk(0, 0, 0.11, 0.567, 1.949, butter, 0.106)
    ring((0, 0, 0.21), 0.561, 0.014, ivory)
    for h in (0.28, 1.89):
        ring((0, 0, h), 0.564, 0.009, ivory)
    disk(0, 0, 1.983, 0.493, 0.173, nickel, 0.018)
    disk(0, 0, 2.072, 0.519, 0.543, jungle, 0.085)
    disk(0, 0, 2.093, 0.531, 0.06, pine, 0.018)
    disk(0, 0, 2.604, 0.423, 0.033, pine, 0.014)
    blossom((0, -0.562, 1.083), 0.488, ivory, tomato)
    pipe([(-0.52, 0, 1.79), (-0.83, 0, 1.78), (-0.924, 0, 1.522),
          (-0.922, 0, 0.917), (-0.828, 0, 0.614), (-0.53, 0, 0.59)], 0.092, jungle)


def lantern():
    globe = material("Lantern diffuser", "ffe8a6", 0.49, shine=1.3)
    disk(0, 0, 0, 0.60, 0.13, darkblue, 0.059)
    disk(0, 0, 0.049, 0.579, 0.378, skyblue, 0.119)
    disk(0, 0, 0.314, 0.515, 0.224, darkblue, 0.052)
    disk(0, 0, 0.461, 0.454, 1.335, globe, 0.181)
    for i in range(6):
        a = i * pi / 3
        x, y = 0.469 * cos(a), 0.469 * sin(a)
        tube((x, y, 0.413), (x, y, 1.712), 0.018, nickel)
    for h in (0.535, 0.876, 1.315, 1.578):
        ring((0, 0, h), 0.474, 0.022, nickel)
    tube((0, 0, 1.595), (0, 0, 1.971), 0.689, skyblue, 0.021, 0.318, 70)
    ring((0, 0, 1.607), 0.677, 0.024, darkblue)
    disk(0, 0, 1.89, 0.294, 0.22, darkblue, 0.031)
    disk(0, 0, 2.08, 0.358, 0.109, skyblue, 0.049)
    tube((0, -0.52, 0.244), (0, -0.671, 0.244), 0.135, ivory, 0.024)
    for k in (-1, 1):
        pipe([(0.48 * k, 0, 0.26), (0.712 * k, 0, 0.588), (0.732 * k, 0, 1.68),
              (0.63 * k, 0, 1.866), (0.221 * k, 0, 1.918)], 0.058, skyblue)
    pipe([(-0.656, 0, 1.709), (-0.792, 0.105, 2.21), (-0.598, 0.2, 2.65),
          (0, 0.265, 2.881), (0.598, 0.2, 2.65), (0.792, 0.105, 2.21),
          (0.656, 0, 1.709)], 0.033, nickel)


def lay_out():
    blanket()
    if view == "tune":
        group(basket, -1.39, 1.616, spin=-0.178)
        group(flask, -2.216, -0.972, spin=0.23)
        group(radio, 1.637, -0.003, spin=0.255)
        group(lambda: mug(jungle), -0.32, -1.52, spin=-0.492)
        group(lambda: mug(tomato), 1.001, -1.82, spin=0.31)
    elif view == "evening":
        group(basket, 1.374, 1.696, spin=0.174)
        group(radio, -1.696, -0.1, spin=-0.242)
        group(lantern, 2.38, -0.94, spin=-0.144)
        group(lambda: mug(jungle), -1.406, -1.82, spin=0.046)
        group(lambda: mug(tomato), 0.372, -1.548, spin=-0.22)
    else:
        group(basket, -0.28, 1.398, spin=0.13)
        group(lantern, 2.173, -0.09, spin=0.33)
        group(flask, -2.252, -0.952, spin=-0.082)
        group(lambda: mug(jungle), -0.37, -0.796, spin=0.218)
        group(lambda: mug(tomato), 0.65, -1.763, spin=-0.059)


lay_out()
sky(0.405, "fffdeb")
illuminate("SUN", (-6.98, -4.5, 9.96), (0, 0, 0), 5.6, 0.124, "fff2dd")
illuminate("AREA", (1.4, -4.1, 7.7), (0, 0, 0), 305, 4.9, "fff9ef")
illuminate("AREA", (4, 4, 4.8), (1, 0, 1), 174, 2.68, "f1faff", 5.1)
camera = bpy.data.cameras.new("Picnic")
camera.lens = 61
scene.camera = add("Camera", camera, (0, -11.325, 8.843))
turn(scene.camera, (0, 0, 1.038))
scene.view_settings.exposure = -0.91
finish(output)
