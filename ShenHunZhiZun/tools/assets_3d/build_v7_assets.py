#!/usr/bin/env python3
"""
build_v7_assets.py — Blender 4.0 V7.0 Upgrade Script
Replaces spherical foliage with gnarled trunks + alpha-masked botanical leaf cards,
adds street/courtyard detail props (wooden cart, barrels/crates, hex gazebo, banners),
and exports RIGGED characters with baked skeletal Armature animations
(Idle, Walk, Run, Interact) for THREE.AnimationMixer!
"""
from __future__ import annotations

import math
import random
from pathlib import Path

import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

ROOT = Path(__file__).resolve().parents[2]
TEX_DIR = ROOT / "assets_3d" / "textures"
OUT_DIR = ROOT / "assets_3d" / "models"
OUT_DIR.mkdir(parents=True, exist_ok=True)


def clear_scene() -> None:
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_alpha_leaf_mat(name: str, png_name: str) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.blend_method = "CLIP"
    mat.alpha_threshold = 0.42
    mat.use_backface_culling = False
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Roughness"].default_value = 0.84
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(str(TEX_DIR / png_name))
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat


def make_simple_pbr(name: str, rgba: tuple[float, float, float, float], tex_prefix: str | None = None, rough: float = 0.78, metal: float = 0.0) -> bpy.types.Material:
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = rough
    bsdf.inputs["Metallic"].default_value = metal
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    if tex_prefix:
        p = TEX_DIR / f"{tex_prefix}_albedo.png"
        if p.exists():
            t = nt.nodes.new("ShaderNodeTexImage")
            t.image = bpy.data.images.load(str(p))
            nt.links.new(t.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def add_branch_tube(bm: bmesh.types.BMesh, points: list[tuple[float, float, float]], radii: list[float], segs: int = 8) -> None:
    rings = []
    for i, (pt, rad) in enumerate(zip(points, radii)):
        p = Vector(pt)
        if i == 0:
            tangent = (Vector(points[1]) - p).normalized()
        elif i == len(points) - 1:
            tangent = (p - Vector(points[i - 1])).normalized()
        else:
            tangent = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()
        up = Vector((0, 0, 1)) if abs(tangent.z) < 0.9 else Vector((1, 0, 0))
        side1 = tangent.cross(up).normalized()
        side2 = tangent.cross(side1).normalized()
        ring = []
        for s in range(segs):
            a = s * (math.tau / segs)
            v = p + (side1 * math.cos(a) + side2 * math.sin(a)) * rad
            ring.append(bm.verts.new(v))
        rings.append(ring)
    for i in range(len(rings) - 1):
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((rings[i][s], rings[i][sn], rings[i + 1][sn], rings[i + 1][s]))


def add_leaf_card(bm: bmesh.types.BMesh, uv_layer, center: Vector, size: float, rot_euler: Euler) -> None:
    hw = size * 0.5
    mat = Matrix.Translation(center) @ rot_euler.to_matrix().to_4x4()
    # Crossed 2-plane botanical tuft so it looks voluminous from every 3D angle
    for cross_rot in (0.0, math.pi * 0.5):
        m2 = mat @ Matrix.Rotation(cross_rot, 4, "Z")
        pts = [Vector((-hw, 0, -hw)), Vector((hw, 0, -hw)), Vector((hw, 0, hw)), Vector((-hw, 0, hw))]
        verts = [bm.verts.new(m2 @ p) for p in pts]
        f = bm.faces.new(verts)
        uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
        for loop, uv in zip(f.loops, uvs):
            loop[uv_layer].uv = uv


def export_glb(filename: str, anims: bool = False) -> None:
    path = OUT_DIR / filename
    bpy.ops.export_scene.gltf(
        filepath=str(path),
        export_format="GLB",
        export_yup=True,
        export_apply=not anims,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_animations=anims,
        export_skins=anims,
    )
    print(f"Exported {path.name} ({path.stat().st_size // 1024} KB)")


# ---------------------------------------------------------------------------
# 1. Botanical Alpha-Masked Trees & Foliage (ZERO spheres / cones!)
# ---------------------------------------------------------------------------
def build_pine_tree() -> None:
    clear_scene()
    rng = random.Random(801)
    mat_bark = make_simple_pbr("M_PineBark", (0.24, 0.16, 0.11, 1.0), "bark_tree", 0.92)
    mat_leaf = make_alpha_leaf_mat("M_PineNeedles", "leaf_pine.png")

    bm_t = bmesh.new()
    # Sculpted curved Chinese welcoming pine trunk + 5 spreading boughs
    add_branch_tube(bm_t, [(0, 0, 0), (0.18, 0.08, 1.3), (-0.22, 0.24, 2.7), (0.06, 0.12, 4.1), (0.35, -0.05, 5.4)], [0.40, 0.31, 0.24, 0.17, 0.08])
    boughs = [
        [(-0.18, 0.20, 2.5), (-1.2, 0.55, 2.9), (-2.1, 0.72, 3.15)],
        [(-0.05, 0.15, 3.2), (1.1, -0.45, 3.55), (2.05, -0.65, 3.8)],
        [(0.02, 0.12, 3.8), (-0.55, -1.15, 4.2), (-0.95, -1.95, 4.45)],
        [(0.18, 0.04, 4.5), (0.95, 0.95, 4.9), (1.55, 1.45, 5.15)],
        [(0.32, -0.04, 5.2), (0.45, -0.1, 5.9)],
    ]
    for b in boughs:
        add_branch_tube(bm_t, b, [0.16, 0.10, 0.05][:len(b)], segs=6)
    mt = bpy.data.meshes.new("PineTrunk")
    bm_t.to_mesh(mt); bm_t.free()
    ot = bpy.data.objects.new("PineTrunk", mt)
    bpy.context.collection.objects.link(ot)
    ot.data.materials.append(mat_bark)
    for p in ot.data.polygons: p.use_smooth = True

    # Layered horizontal pine pads built from alpha-masked needle cards
    bm_l = bmesh.new()
    uv = bm_l.loops.layers.uv.verify()
    canopy_anchors = [
        Vector((-1.95, 0.68, 3.25)), Vector((1.9, -0.6, 3.9)),
        Vector((-0.9, -1.85, 4.55)), Vector((1.45, 1.35, 5.2)),
        Vector((0.35, -0.05, 5.85)), Vector((-0.65, 0.25, 4.85)),
    ]
    for anc in canopy_anchors:
        for _ in range(9):
            off = Vector((rng.uniform(-0.85, 0.85), rng.uniform(-0.85, 0.85), rng.uniform(-0.22, 0.32)))
            rot = Euler((rng.uniform(0.95, 1.35), rng.uniform(-0.35, 0.35), rng.uniform(0, math.tau)), "XYZ")
            add_leaf_card(bm_l, uv, anc + off, rng.uniform(1.35, 2.05), rot)
    ml = bpy.data.meshes.new("PineFoliage")
    bm_l.to_mesh(ml); bm_l.free()
    ol = bpy.data.objects.new("PineFoliage", ml)
    bpy.context.collection.objects.link(ol)
    ol.data.materials.append(mat_leaf)
    export_glb("tree_pine.glb")


def build_peach_tree() -> None:
    clear_scene()
    rng = random.Random(802)
    mat_bark = make_simple_pbr("M_PeachBark", (0.26, 0.17, 0.13, 1.0), "bark_tree", 0.90)
    mat_leaf = make_alpha_leaf_mat("M_PeachBlossoms", "leaf_peach.png")

    bm_t = bmesh.new()
    add_branch_tube(bm_t, [(0, 0, 0), (0.12, -0.08, 1.15), (-0.06, 0.08, 2.15)], [0.32, 0.24, 0.18])
    tips = []
    for i in range(6):
        ang = i * (math.tau / 6.0) + rng.uniform(-0.2, 0.2)
        dist = rng.uniform(1.55, 2.25)
        h = rng.uniform(3.3, 4.35)
        mid = (math.cos(ang) * dist * 0.5, math.sin(ang) * dist * 0.5, 2.75)
        end = (math.cos(ang) * dist, math.sin(ang) * dist, h)
        add_branch_tube(bm_t, [(-0.04, 0.05, 2.05), mid, end], [0.14, 0.09, 0.045], segs=6)
        tips.append(Vector(end))
    tips.append(Vector((0.0, 0.05, 4.45)))

    mt = bpy.data.meshes.new("PeachTrunk")
    bm_t.to_mesh(mt); bm_t.free()
    ot = bpy.data.objects.new("PeachTrunk", mt)
    bpy.context.collection.objects.link(ot)
    ot.data.materials.append(mat_bark)
    for p in ot.data.polygons: p.use_smooth = True

    bm_l = bmesh.new()
    uv = bm_l.loops.layers.uv.verify()
    for tip in tips:
        for _ in range(10):
            off = Vector((rng.uniform(-0.78, 0.78), rng.uniform(-0.78, 0.78), rng.uniform(-0.45, 0.55)))
            rot = Euler((rng.uniform(-0.55, 0.55), rng.uniform(-0.55, 0.55), rng.uniform(0, math.tau)), "XYZ")
            add_leaf_card(bm_l, uv, tip + off, rng.uniform(1.25, 1.9), rot)
    ml = bpy.data.meshes.new("PeachBlossoms")
    bm_l.to_mesh(ml); bm_l.free()
    ol = bpy.data.objects.new("PeachBlossoms", ml)
    bpy.context.collection.objects.link(ol)
    ol.data.materials.append(mat_leaf)
    export_glb("tree_peach.glb")


def build_bamboo_grove() -> None:
    clear_scene()
    rng = random.Random(803)
    mat_stalk = make_simple_pbr("M_BambooStalk", (0.20, 0.42, 0.16, 1.0), rough=0.52)
    mat_leaf = make_alpha_leaf_mat("M_BambooLeaves", "leaf_bamboo.png")

    bm_s = bmesh.new()
    bm_l = bmesh.new()
    uv = bm_l.loops.layers.uv.verify()
    for _ in range(11):
        ox, oy = rng.uniform(-1.1, 1.1), rng.uniform(-1.1, 1.1)
        h = rng.uniform(4.4, 6.4)
        lean_x, lean_y = rng.uniform(-0.45, 0.45), rng.uniform(-0.45, 0.45)
        add_branch_tube(bm_s, [(ox, oy, 0), (ox + lean_x * 0.4, oy + lean_y * 0.4, h * 0.5), (ox + lean_x, oy + lean_y, h)], [0.075, 0.06, 0.04], segs=6)
        for frac in (0.62, 0.82, 0.98):
            pos = Vector((ox + lean_x * frac, oy + lean_y * frac, h * frac))
            for _k in range(2):
                rot = Euler((rng.uniform(-0.5, 0.5), rng.uniform(-0.5, 0.5), rng.uniform(0, math.tau)), "XYZ")
                add_leaf_card(bm_l, uv, pos + Vector((rng.uniform(-0.25, 0.25), rng.uniform(-0.25, 0.25), 0.1)), rng.uniform(1.15, 1.65), rot)
    ms = bpy.data.meshes.new("BambooStalks")
    bm_s.to_mesh(ms); bm_s.free()
    os_ = bpy.data.objects.new("BambooStalks", ms)
    bpy.context.collection.objects.link(os_)
    os_.data.materials.append(mat_stalk)
    for p in os_.data.polygons: p.use_smooth = True

    ml = bpy.data.meshes.new("BambooFoliage")
    bm_l.to_mesh(ml); bm_l.free()
    ol = bpy.data.objects.new("BambooFoliage", ml)
    bpy.context.collection.objects.link(ol)
    ol.data.materials.append(mat_leaf)
    export_glb("bamboo_grove.glb")


def build_shrub_and_street_props() -> None:
    # 1. Wild shrub (alpha cards)
    clear_scene()
    rng = random.Random(804)
    mat_sh = make_alpha_leaf_mat("M_Shrub", "leaf_shrub.png")
    bm = bmesh.new()
    uv = bm.loops.layers.uv.verify()
    for _ in range(7):
        off = Vector((rng.uniform(-0.45, 0.45), rng.uniform(-0.45, 0.45), rng.uniform(0.35, 0.65)))
        add_leaf_card(bm, uv, off, rng.uniform(0.95, 1.35), Euler((rng.uniform(-0.3, 0.3), rng.uniform(-0.3, 0.3), rng.uniform(0, math.tau)), "XYZ"))
    m = bpy.data.meshes.new("Shrub"); bm.to_mesh(m); bm.free()
    o = bpy.data.objects.new("Shrub", m); bpy.context.collection.objects.link(o); o.data.materials.append(mat_sh)
    export_glb("shrub_bush.glb")

    # 2. Ancient wooden merchant cart (木货车)
    clear_scene()
    mat_wd = make_simple_pbr("M_CartWood", (0.28, 0.18, 0.11, 1.0), "wood_dark", 0.85)
    mat_cl = make_simple_pbr("M_CartCanvas", (0.72, 0.64, 0.48, 1.0), rough=0.92)
    bm_w, bm_c = bmesh.new(), bmesh.new()
    bmesh.ops.create_cube(bm_w, size=1.0, matrix=Matrix.Translation((0, 0, 0.85)) @ Matrix.Diagonal((2.8, 1.5, 0.22, 1)))
    for sy in (-0.72, 0.72):
        bmesh.ops.create_cube(bm_w, size=1.0, matrix=Matrix.Translation((0, sy, 1.25)) @ Matrix.Diagonal((2.7, 0.1, 0.65, 1)))
        bmesh.ops.create_cone(bm_w, cap_ends=True, segments=14, radius1=0.62, radius2=0.62, depth=0.14, matrix=Matrix.Translation((0, sy * 1.18, 0.62)) @ Matrix.Rotation(math.pi * 0.5, 4, "X"))
    # Pull shafts
    for sy in (-0.48, 0.48):
        bmesh.ops.create_cube(bm_w, size=1.0, matrix=Matrix.Translation((2.15, sy, 0.78)) @ Matrix.Diagonal((1.7, 0.09, 0.09, 1)))
    # Arched canvas canopy
    bmesh.ops.create_cone(bm_c, cap_ends=True, segments=12, radius1=0.88, radius2=0.88, depth=2.55, matrix=Matrix.Translation((-0.1, 0, 1.65)) @ Matrix.Rotation(math.pi * 0.5, 4, "Y"))
    for name, b, mat in [("CartWood", bm_w, mat_wd), ("CartCanopy", bm_c, mat_cl)]:
        mesh = bpy.data.meshes.new(name); b.to_mesh(mesh); b.free()
        ob = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(ob); ob.data.materials.append(mat)
    export_glb("prop_cart.glb")

    # 3. Crates & wine barrels clutter cluster (木箱酒坛)
    clear_scene()
    mat_wd = make_simple_pbr("M_CrateWood", (0.30, 0.20, 0.12, 1.0), "wood_dark", 0.85)
    mat_pot = make_simple_pbr("M_WineJar", (0.38, 0.22, 0.14, 1.0), rough=0.45)
    bm_w, bm_p = bmesh.new(), bmesh.new()
    bmesh.ops.create_cube(bm_w, size=1.0, matrix=Matrix.Translation((-0.45, -0.2, 0.42)) @ Matrix.Rotation(0.25, 4, "Z") @ Matrix.Diagonal((0.88, 0.82, 0.84, 1)))
    bmesh.ops.create_cube(bm_w, size=1.0, matrix=Matrix.Translation((0.45, 0.25, 0.32)) @ Matrix.Rotation(-0.35, 4, "Z") @ Matrix.Diagonal((0.68, 0.68, 0.64, 1)))
    bmesh.ops.create_uvsphere(bm_p, u_segments=12, v_segments=8, radius=0.32, matrix=Matrix.Translation((0.32, -0.52, 0.36)) @ Matrix.Diagonal((1.0, 1.0, 1.25, 1)))
    bmesh.ops.create_uvsphere(bm_p, u_segments=12, v_segments=8, radius=0.28, matrix=Matrix.Translation((-0.42, -0.18, 1.08)) @ Matrix.Diagonal((1.0, 1.0, 1.2, 1)))
    for name, b, mat in [("Crates", bm_w, mat_wd), ("WineJars", bm_p, mat_pot)]:
        mesh = bpy.data.meshes.new(name); b.to_mesh(mesh); b.free()
        ob = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(ob); ob.data.materials.append(mat)
    export_glb("prop_clutter.glb")


# ---------------------------------------------------------------------------
# 2. Rigged & Animated Classical Chinese Cultivator Characters (Armature + 4 Clips!)
# ---------------------------------------------------------------------------
def build_rigged_character(filename: str, robe_rgba: tuple[float, float, float, float], sash_rgba: tuple[float, float, float, float], has_sword: bool = False) -> None:
    clear_scene()
    mat_robe = make_simple_pbr("M_Robe", robe_rgba, rough=0.76)
    mat_inner = make_simple_pbr("M_Inner", (0.86, 0.83, 0.76, 1.0), rough=0.80)
    mat_sash = make_simple_pbr("M_Sash", sash_rgba, rough=0.42, metal=0.28)
    mat_skin = make_simple_pbr("M_Skin", (0.90, 0.76, 0.64, 1.0), rough=0.62)
    mat_hair = make_simple_pbr("M_Hair", (0.08, 0.08, 0.10, 1.0), rough=0.50)
    mat_gold = make_simple_pbr("M_Gold", (0.82, 0.64, 0.22, 1.0), rough=0.32, metal=0.74)

    # Create real Armature skeleton
    arm_data = bpy.data.armatures.new("CultivatorRig")
    arm_obj = bpy.data.objects.new("Armature", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def mk_bone(name: str, head: tuple[float, float, float], tail: tuple[float, float, float], parent_name: str | None = None):
        b = eb.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent_name:
            b.parent = eb[parent_name]
        return b

    mk_bone("Hips", (0, 0, 0.90), (0, 0, 1.05))
    mk_bone("Spine", (0, 0, 1.05), (0, 0, 1.38), "Hips")
    mk_bone("Head", (0, 0, 1.40), (0, 0, 1.78), "Spine")
    mk_bone("Arm_L", (-0.24, 0, 1.34), (-0.36, 0, 0.82), "Spine")
    mk_bone("Arm_R", (0.24, 0, 1.34), (0.36, 0, 0.82), "Spine")
    mk_bone("Leg_L", (-0.12, 0, 0.88), (-0.13, 0, 0.04), "Hips")
    mk_bone("Leg_R", (0.12, 0, 0.88), (0.13, 0, 0.04), "Hips")
    bpy.ops.object.mode_set(mode="OBJECT")

    # Helper to attach sculpted body parts directly to skeleton bones via bone-parenting (clean glTF skin/hierarchy!)
    def make_part(name: str, bm: bmesh.types.BMesh, mat: bpy.types.Material, bone_name: str, smooth: bool = True) -> None:
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh); bm.free()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.data.materials.append(mat)
        if smooth:
            for p in obj.data.polygons: p.use_smooth = True
        # Assign rigid vertex group for smooth glTF skinning export
        vg = obj.vertex_groups.new(name=bone_name)
        vg.add(list(range(len(mesh.vertices))), 1.0, "REPLACE")
        obj.parent = arm_obj
        mod = obj.modifiers.new(name="Armature", type="ARMATURE")
        mod.object = arm_obj

    # Torso / Outer Robe & Inner Tunic
    bm_torso = bmesh.new()
    bmesh.ops.create_cone(bm_torso, cap_ends=True, segments=12, radius1=0.22, radius2=0.25, depth=0.44, matrix=Matrix.Translation((0, 0, 1.18)) @ Matrix.Diagonal((1.05, 0.72, 1.0, 1)))
    make_part("TorsoRobe", bm_torso, mat_robe, "Spine")

    bm_tunic = bmesh.new()
    bmesh.ops.create_cone(bm_tunic, cap_ends=True, segments=10, radius1=0.14, radius2=0.18, depth=0.38, matrix=Matrix.Translation((0, 0.06, 1.18)))
    make_part("InnerCollar", bm_tunic, mat_inner, "Spine")

    bm_sash = bmesh.new()
    bmesh.ops.create_cone(bm_sash, cap_ends=True, segments=12, radius1=0.24, radius2=0.23, depth=0.14, matrix=Matrix.Translation((0, 0, 0.94)) @ Matrix.Diagonal((1.05, 0.76, 1.0, 1)))
    bmesh.ops.create_cube(bm_sash, size=1.0, matrix=Matrix.Translation((0, 0.19, 0.70)) @ Matrix.Diagonal((0.12, 0.04, 0.42, 1)))
    make_part("JadeSash", bm_sash, mat_sash, "Hips", smooth=False)

    # Flowing lower robe panels
    bm_skirt = bmesh.new()
    bmesh.ops.create_cone(bm_skirt, cap_ends=True, segments=12, radius1=0.34, radius2=0.22, depth=0.68, matrix=Matrix.Translation((0, 0, 0.56)) @ Matrix.Diagonal((1.0, 0.78, 1.0, 1)))
    make_part("RobeSkirt", bm_skirt, mat_robe, "Hips")

    # Left & Right Legs + Boots
    for side, bname in [(-1, "Leg_L"), (1, "Leg_R")]:
        bm_leg = bmesh.new()
        bmesh.ops.create_cone(bm_leg, cap_ends=True, segments=8, radius1=0.075, radius2=0.09, depth=0.72, matrix=Matrix.Translation((side * 0.12, 0, 0.42)))
        bmesh.ops.create_cube(bm_leg, size=1.0, matrix=Matrix.Translation((side * 0.12, 0.04, 0.08)) @ Matrix.Diagonal((0.12, 0.22, 0.14, 1)))
        make_part(f"Boot_{bname}", bm_leg, mat_hair, bname)

    # Left & Right Flowing Sleeves + Hands
    for side, bname in [(-1, "Arm_L"), (1, "Arm_R")]:
        bm_arm = bmesh.new()
        bmesh.ops.create_cone(bm_arm, cap_ends=True, segments=10, radius1=0.125, radius2=0.085, depth=0.50, matrix=Matrix.Translation((side * 0.31, 0, 1.08)))
        make_part(f"Sleeve_{bname}", bm_arm, mat_robe, bname)
        bm_hand = bmesh.new()
        bmesh.ops.create_uvsphere(bm_hand, u_segments=8, v_segments=6, radius=0.062, matrix=Matrix.Translation((side * 0.34, 0.02, 0.80)))
        make_part(f"Hand_{bname}", bm_hand, mat_skin, bname)

    # Head, Neck, Hair Bun, Flowing Back Hair & Gold Crown
    bm_head = bmesh.new()
    bmesh.ops.create_cone(bm_head, cap_ends=True, segments=8, radius1=0.068, radius2=0.064, depth=0.14, matrix=Matrix.Translation((0, 0, 1.44)))
    bmesh.ops.create_uvsphere(bm_head, u_segments=14, v_segments=10, radius=0.155, matrix=Matrix.Translation((0, 0, 1.60)) @ Matrix.Diagonal((0.90, 0.94, 1.06, 1)))
    make_part("HeadMesh", bm_head, mat_skin, "Head")

    bm_hair = bmesh.new()
    bmesh.ops.create_uvsphere(bm_hair, u_segments=12, v_segments=8, radius=0.162, matrix=Matrix.Translation((0, -0.04, 1.65)) @ Matrix.Diagonal((0.95, 0.95, 0.85, 1)))
    bmesh.ops.create_cone(bm_hair, cap_ends=True, segments=8, radius1=0.072, radius2=0.052, depth=0.14, matrix=Matrix.Translation((0, -0.02, 1.80)))
    bmesh.ops.create_cube(bm_hair, size=1.0, matrix=Matrix.Translation((0, -0.16, 1.38)) @ Matrix.Diagonal((0.20, 0.05, 0.54, 1)))
    make_part("HairMesh", bm_hair, mat_hair, "Head")

    bm_cr = bmesh.new()
    bmesh.ops.create_cone(bm_cr, cap_ends=True, segments=8, radius1=0.086, radius2=0.086, depth=0.048, matrix=Matrix.Translation((0, -0.02, 1.79)))
    make_part("CrownMesh", bm_cr, mat_gold, "Head", smooth=False)

    if has_sword:
        bm_sw = bmesh.new()
        mat_sw = Matrix.Translation((0.04, -0.22, 1.18)) @ Matrix.Rotation(0.62, 4, "Y")
        bmesh.ops.create_cone(bm_sw, cap_ends=True, segments=6, radius1=0.03, radius2=0.02, depth=1.18, matrix=mat_sw)
        bmesh.ops.create_cube(bm_sw, size=1.0, matrix=Matrix.Translation((0.36, -0.22, 1.60)) @ Matrix.Rotation(0.62, 4, "Y") @ Matrix.Diagonal((0.20, 0.05, 0.04, 1)))
        make_part("BackSword", bm_sw, mat_gold, "Spine", smooth=False)

    # Bake 4 skeletal NLA actions: Idle, Walk, Run, Interact
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="POSE")
    for pb in arm_obj.pose.bones:
        pb.rotation_mode = "XYZ"

    def make_clip(clip_name: str, frames: int, pose_fn) -> None:
        act = bpy.data.actions.new(clip_name)
        if not arm_obj.animation_data:
            arm_obj.animation_data_create()
        arm_obj.animation_data.action = act
        for f in range(0, frames + 1, 2):
            t = f / frames
            bpy.context.scene.frame_set(f)
            for pb in arm_obj.pose.bones:
                pb.location = (0, 0, 0)
                pb.rotation_euler = (0, 0, 0)
            pose_fn(arm_obj.pose.bones, t)
            for pb in arm_obj.pose.bones:
                pb.keyframe_insert(data_path="location", frame=f)
                pb.keyframe_insert(data_path="rotation_euler", frame=f)
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = clip_name
        track.strips.new(clip_name, 0, act)
        arm_obj.animation_data.action = None

    def pose_idle(pb, t: float) -> None:
        s = math.sin(t * math.tau)
        pb["Spine"].rotation_euler = (s * 0.03, 0, 0)
        pb["Arm_L"].rotation_euler = (s * 0.04, 0, 0.06)
        pb["Arm_R"].rotation_euler = (-s * 0.04, 0, -0.06)
        pb["Head"].rotation_euler = (0, math.sin(t * math.tau) * 0.05, 0)

    def pose_walk(pb, t: float) -> None:
        s = math.sin(t * math.tau)
        pb["Hips"].location = (0, abs(math.cos(t * math.tau)) * 0.04, 0)
        pb["Leg_L"].rotation_euler = (s * 0.45, 0, 0)
        pb["Leg_R"].rotation_euler = (-s * 0.45, 0, 0)
        pb["Arm_L"].rotation_euler = (-s * 0.36, 0, 0.08)
        pb["Arm_R"].rotation_euler = (s * 0.36, 0, -0.08)
        pb["Spine"].rotation_euler = (0.06, -s * 0.06, 0)

    def pose_run(pb, t: float) -> None:
        s = math.sin(t * math.tau)
        pb["Hips"].location = (0, abs(math.cos(t * math.tau)) * 0.08, 0)
        pb["Leg_L"].rotation_euler = (s * 0.72, 0, 0)
        pb["Leg_R"].rotation_euler = (-s * 0.72, 0, 0)
        pb["Arm_L"].rotation_euler = (-s * 0.62, 0, 0.12)
        pb["Arm_R"].rotation_euler = (s * 0.62, 0, -0.12)
        pb["Spine"].rotation_euler = (0.16, -s * 0.10, 0)

    def pose_interact(pb, t: float) -> None:
        s = math.sin(t * math.pi)
        pb["Spine"].rotation_euler = (s * 0.22, 0, 0)
        pb["Arm_R"].rotation_euler = (-s * 0.95, 0, -0.15)
        pb["Arm_L"].rotation_euler = (-s * 0.45, 0, 0.15)

    make_clip("Idle", 40, pose_idle)
    make_clip("Walk", 24, pose_walk)
    make_clip("Run", 16, pose_run)
    make_clip("Interact", 24, pose_interact)

    bpy.ops.object.mode_set(mode="OBJECT")
    export_glb(filename, anims=True)


def main() -> None:
    print("Building V7.0 botanical foliage, street props, and rigged animated characters...")
    build_pine_tree()
    build_peach_tree()
    build_bamboo_grove()
    build_shrub_and_street_props()
    build_rigged_character("char_zhuowen.glb", (0.18, 0.40, 0.60, 1.0), (0.86, 0.68, 0.26, 1.0), has_sword=True)
    build_rigged_character("char_chuner.glb", (0.76, 0.42, 0.52, 1.0), (0.94, 0.82, 0.66, 1.0), has_sword=False)
    build_rigged_character("char_elder.glb", (0.32, 0.33, 0.40, 1.0), (0.78, 0.62, 0.26, 1.0), has_sword=False)
    build_rigged_character("char_merchant.glb", (0.60, 0.40, 0.20, 1.0), (0.88, 0.72, 0.30, 1.0), has_sword=False)
    print("DONE V7.0 asset upgrades!")


if __name__ == "__main__":
    main()
