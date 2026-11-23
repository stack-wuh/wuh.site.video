# -*- coding: utf-8 -*-
"""v13 · 3D 资产试点：城墙段 + 城楼（Blender 无头建模 → GLB → three.js/Remotion）

背景：v12《致郭襄》的水墨 3D 舞台（InkStage）里，城墙/城楼还是 three.js 手写的
box + 四棱锥（pilots/P1Fireworks.tsx buildCity），近景一推就露馅。这个脚本把这两件
换成真模型，并定死导入端的资产契约。

产出：
  public/zhi-guo-xiang/three/city-wall.glb     36m 城墙段（收分墙身 + 垛口 + 内女墙）
  public/zhi-guo-xiang/three/gate-tower.glb    城楼（台基 + 檐柱 + 格子窗 + 额枋 + 斗拱
                                                + 起翘庑殿顶 + 正脊/垂脊/檐口）
  videos/zhi-guo-xiang/assets/3d/city-assets.blend   可继续手改的源文件
  out/asset-preview/*.png                            3 角度预览（Cycles CPU）

资产契约（导入端必须遵守，改契约=改三个文件）：
  1. 单位米；glTF Y-up；**原点在资产底面中心，底面贴 y=0**（three.js 里直接摆位置）；
  2. 材质槽名是语义槽：ink-stone / ink-wall / ink-roof / ink-wood / ink-detail，
     导入端按槽名换水墨 ShaderMaterial——GLB 里的颜色只服务 Blender 预览，不进正片；
  3. 有 UV（盒式投影，1 UV 单位 ≈ 3 m），导入端 uMapScale 直接用，不必再展开；
  4. 面数预算：单件 < 60k 三角面（本脚本实测打印），保证 1080p 实时逐帧不吃亏。

运行：
  .tools/Blender.app/Contents/MacOS/Blender -b --factory-startup \
    -P scripts/blender/build_city_assets.py -- [--preview] [--no-export] [--res 960x540]

只改预览不重导：加 --preview-only。
"""

import math
import os
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector

# ── 路径 ────────────────────────────────────────────────────────────────
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
PUBLIC = os.path.join(ROOT, 'public', 'zhi-guo-xiang', 'three')
PREVIEW = os.path.join(ROOT, 'out', 'asset-preview')
SRC = os.path.join(ROOT, 'videos', 'zhi-guo-xiang', 'assets', '3d')

ARGV = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


def arg(name, default=None):
    """支持 `--flag` / `--key=value` / `--key value` 三种写法。"""
    for i, a in enumerate(ARGV):
        if a == name:
            nxt = ARGV[i + 1] if i + 1 < len(ARGV) else None
            if default is not None and nxt is not None and not nxt.startswith('--'):
                return nxt
            return True
        if a.startswith(name + '='):
            return a.split('=', 1)[1]
    return default


DO_EXPORT = arg('--no-export') is None
DO_PREVIEW = arg('--preview') is not None or arg('--preview-only') is not None
RES = arg('--res', '1280x720')
ONLY_PREVIEW = arg('--preview-only') is not None

# ── 材质（只服务预览；导入端按槽名换水墨 shader）────────────────────────
MAT_ORDER = ['ink-stone', 'ink-wall', 'ink-roof', 'ink-wood', 'ink-detail']
MAT_COLOR = {
    'ink-stone': (0.70, 0.66, 0.60),
    'ink-wall': (0.93, 0.90, 0.85),
    'ink-roof': (0.78, 0.74, 0.66),
    'ink-wood': (0.36, 0.26, 0.19),
    'ink-detail': (0.55, 0.48, 0.41),
}
MI = {name: i for i, name in enumerate(MAT_ORDER)}
MATS = {}


def build_materials():
    for name in MAT_ORDER:
        m = bpy.data.materials.new(name)
        m.use_nodes = True
        bsdf = m.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Base Color'].default_value = (*MAT_COLOR[name], 1.0)
        bsdf.inputs['Roughness'].default_value = 0.85
        MATS[name] = m


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.engine = 'CYCLES'
    bpy.context.scene.cycles.device = 'CPU'
    build_materials()


# ── 基元 ────────────────────────────────────────────────────────────────
def add_box(bm, center, size, mi, rot_z=0.0):
    """轴对齐盒（可绕 Z 转），中心 center，尺寸 size。"""
    res = bmesh.ops.create_cube(bm, size=1.0)
    verts = res['verts']
    m = (
        Matrix.Translation(Vector(center))
        @ Matrix.Rotation(rot_z, 4, 'Z')
        @ Matrix.Diagonal(Vector((size[0], size[1], size[2], 1.0)))
    )
    bmesh.ops.transform(bm, matrix=m, verts=verts)
    faces = set()
    for v in verts:
        faces.update(v.link_faces)
    for f in faces:
        f.material_index = mi
    return verts


def add_cylinder(bm, center, radius, height, mi, segments=16, radius2=None):
    res = bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segments,
        radius1=radius,
        radius2=radius if radius2 is None else radius2,
        depth=height,
    )
    verts = res['verts']
    m = Matrix.Translation(Vector(center))
    bmesh.ops.transform(bm, matrix=m, verts=verts)
    faces = set()
    for v in verts:
        faces.update(v.link_faces)
    for f in faces:
        f.material_index = mi
    return verts


def tube(bm, pts, radius, mi, segments=8, cap=True):
    """沿折线扫一个圆截面（垂脊/檐口用）。"""
    rings = []
    for i, p in enumerate(pts):
        if i == 0:
            t = pts[1] - pts[0]
        elif i == len(pts) - 1:
            t = pts[-1] - pts[-2]
        else:
            t = pts[i + 1] - pts[i - 1]
        t = t.normalized()
        ref = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
        b1 = t.cross(ref).normalized()
        b2 = t.cross(b1).normalized()
        ring = []
        for k in range(segments):
            a = 2 * math.pi * k / segments
            ring.append(bm.verts.new(p + (b1 * math.cos(a) + b2 * math.sin(a)) * radius))
        rings.append(ring)
    faces = []
    for i in range(len(rings) - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(segments):
            f = bm.faces.new((r0[k], r0[(k + 1) % segments], r1[(k + 1) % segments], r1[k]))
            f.material_index = mi
            faces.append(f)
    if cap:
        f0 = bm.faces.new(tuple(reversed(rings[0])))
        f1 = bm.faces.new(tuple(rings[-1]))
        for f in (f0, f1):
            f.material_index = mi
            faces.append(f)
    bmesh.ops.recalc_face_normals(bm, faces=faces)
    for f in faces:
        f.smooth = True
    return faces


# ── 城墙段 ──────────────────────────────────────────────────────────────
def build_wall(bm, length=36.0, height=9.0, thick_bottom=6.0, thick_top=5.0):
    """收分墙体 + 外侧垛口 + 内侧女墙；原点在底面中心。"""
    hl = length / 2.0
    hb = thick_bottom / 2.0
    ht = thick_top / 2.0
    v = lambda x, y, z: bm.verts.new((x, y, z))

    bot = [v(-hl, -hb, 0), v(hl, -hb, 0), v(hl, hb, 0), v(-hl, hb, 0)]
    top = [v(-hl, -ht, height), v(hl, -ht, height), v(hl, ht, height), v(-hl, ht, height)]
    quads = [
        (bot[0], bot[1], top[1], top[0]),  # 外侧（-Y）收分面
        (bot[1], bot[2], top[2], top[1]),  # +X 端
        (bot[2], bot[3], top[3], top[2]),  # 内侧（+Y）
        (bot[3], bot[0], top[0], top[3]),  # -X 端
        (top[0], top[1], top[2], top[3]),  # 马道顶面
        (bot[3], bot[2], bot[1], bot[0]),  # 底
    ]
    for q in quads:
        f = bm.faces.new(q)
        f.material_index = MI['ink-wall']

    # 外侧垛口：2.2m 垛 + 1.2m 口，沿墙长均布
    step, merlon_w = 3.4, 2.2
    x = -hl + step / 2
    while x < hl - merlon_w / 2:
        add_box(
            bm,
            (x, -ht + 0.42, height + 0.85),
            (merlon_w, 0.84, 1.7),
            MI['ink-wall'],
        )
        # 垛口下的小射孔（只做视觉凹槽感：一块深色薄板）
        add_box(
            bm,
            (x, -ht - 0.06, height + 0.62),
            (0.3, 0.08, 0.36),
            MI['ink-detail'],
        )
        x += step

    # 内侧女墙
    # 女墙底面必须沉进墙里（height - 0.1），底面对齐马道顶面 = 共面 z-fighting 黑条
    add_box(bm, (0, ht - 0.3, height + 0.45), (length - 0.2, 0.6, 1.1), MI['ink-wall'])
    return bm


# ── 城楼 ────────────────────────────────────────────────────────────────
def build_roof_surface(bm, z0, A, B, H, ridge_half, lift=0.95, power=1.35, nx=56, ny=44):
    """庑殿顶曲面：凹面 + 四角起翘。返回顶面面片（法线朝上，由 solidify 加厚）。"""
    grid = []
    for i in range(nx + 1):
        x = -A + 2 * A * i / nx
        row = []
        for j in range(ny + 1):
            y = -B + 2 * B * j / ny
            d = max(abs(y), abs(x) - ridge_half, 0.0)
            d = min(d, B)
            z = z0 + H * (1.0 - (d / B) ** power)
            # 翼角起翘：只在四个角附近生效
            t = (abs(x) / A) ** 5 * (abs(y) / B) ** 5
            z += lift * t
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)
    for i in range(nx):
        for j in range(ny):
            f = bm.faces.new((grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]))
            f.material_index = MI['ink-roof']
            f.smooth = True
    return grid


def build_roof(bm, z0, A, B, H, ridge_half, lift=0.95):
    """庑殿顶 + 正脊 + 四条垂脊 + 檐口封边（檐口用 tube 一圈）。"""
    grid = build_roof_surface(bm, z0, A, B, H, ridge_half, lift=lift)

    # 正脊
    add_box(
        bm,
        (0, 0, z0 + H + 0.16),
        (2 * ridge_half + 0.9, 0.52, 0.34),
        MI['ink-detail'],
    )
    # 正脊两端的鸱吻（简化：小斜块）
    for sx in (-1, 1):
        add_box(
            bm,
            (sx * (ridge_half + 0.42), 0, z0 + H + 0.42),
            (0.36, 0.42, 0.62),
            MI['ink-detail'],
        )

    # 四条垂脊：从正脊端点到檐角，沿屋面走
    for sx in (-1, 1):
        for sy in (-1, 1):
            pts = []
            steps = 14
            for k in range(steps + 1):
                u = k / steps
                x = sx * (ridge_half + (A - ridge_half) * u)
                y = sy * (B * u)
                d = max(abs(y), abs(x) - ridge_half)
                z = z0 + H * (1.0 - (min(d, B) / B) ** 1.35)
                z += lift * ((abs(x) / A) ** 5) * ((abs(y) / B) ** 5)
                pts.append(Vector((x, y, z + 0.10)))
            tube(bm, pts, 0.13, MI['ink-detail'], segments=6)

    # 檐口封边（四边一圈细线，让檐口在剪影上"厚"一点）
    for sy in (-1, 1):
        pts = []
        for k in range(29):
            x = -A + 2 * A * k / 28
            y = sy * B
            z = z0 + lift * ((abs(x) / A) ** 5) * 1.0
            pts.append(Vector((x, y, z + 0.02)))
        tube(bm, pts, 0.10, MI['ink-detail'], segments=5)
    for sx in (-1, 1):
        pts = []
        for k in range(17):
            y = -B + 2 * B * k / 16
            x = sx * A
            z = z0 + lift * ((abs(y) / B) ** 5)
            pts.append(Vector((x, y, z + 0.02)))
        tube(bm, pts, 0.10, MI['ink-detail'], segments=5)
    return grid


def build_skirt_roof(bm, z_in, z_out, a_in, b_in, a_out, b_out, lift=0.30):
    """腰檐（重檐的下檐）：四片梯形斜板 + 檐口封边，四角起翘。

    内缘贴在楼身四周、外缘伸出——这是中国楼阁"重檐"的读法；四片梯形在
    45° 斜脊处共边（外角 a_out,b_out 与内角 a_in,b_in 同步），故不会漏缝。
    """
    for sy in (-1, 1):  # 前后两面（沿 X 展开）
        rows = []
        for m in range(3):
            t = m / 2
            z = z_in + (z_out - z_in) * t
            row = []
            for k in range(13):
                u = -1 + 2 * k / 12
                # 内缘只到 ±a_in，外缘到 ±a_out（角上自动形成 45° 斜脊）
                a = a_in + (a_out - a_in) * t
                b = b_in + (b_out - b_in) * t
                corner = abs(u) ** 5
                row.append(
                    bm.verts.new((u * a, sy * b, z + lift * t * corner))
                )
            rows.append(row)
        for m in range(2):
            for k in range(12):
                left, right = rows[m][k], rows[m][k + 1]
                up_l, up_r = rows[m + 1][k], rows[m + 1][k + 1]
                # 保证法线朝上（内外圈 z 递减，按行列顺序给面）
                f = bm.faces.new((left, right, up_r, up_l))
                f.material_index = MI['ink-roof']
                f.smooth = True
    for sx in (-1, 1):  # 两侧（沿 Y 展开）
        rows = []
        for m in range(3):
            t = m / 2
            z = z_in + (z_out - z_in) * t
            row = []
            for k in range(13):
                u = -1 + 2 * k / 12
                a = a_in + (a_out - a_in) * t
                b = b_in + (b_out - b_in) * t
                corner = abs(u) ** 5
                row.append(
                    bm.verts.new((sx * a, u * b, z + lift * t * corner))
                )
            rows.append(row)
        for m in range(2):
            for k in range(12):
                left, right = rows[m][k], rows[m][k + 1]
                up_l, up_r = rows[m + 1][k], rows[m + 1][k + 1]
                f = bm.faces.new((left, right, up_r, up_l))
                f.material_index = MI['ink-roof']
                f.smooth = True

    # 檐口封边：外缘一圈细管（让腰檐在剪影上"厚"一点）
    for sy in (-1, 1):
        pts = [Vector(((-1 + 2 * k / 24) * a_out, sy * b_out,
                       z_out + lift * (abs(-1 + 2 * k / 24) ** 5))) for k in range(25)]
        tube(bm, pts, 0.09, MI['ink-detail'], segments=5)
    for sx in (-1, 1):
        pts = [Vector((sx * a_out, (-1 + 2 * k / 24) * b_out,
                       z_out + lift * (abs(-1 + 2 * k / 24) ** 5))) for k in range(25)]
        tube(bm, pts, 0.09, MI['ink-detail'], segments=5)


def build_lattice_panel(bm, axis, fixed, a0, a1, z0, z1, mi=MI['ink-wood']):
    """一间格子窗：下槛板 + 竖棂 + 横棂。

    axis='x' → 板面在 y=fixed 平面、沿 X 展开；axis='y' 则相反。
    厚度固定 0.12（朝外/朝内都行，视觉上不影响水墨剪影）。
    """
    w = a1 - a0
    ca = (a0 + a1) / 2

    def put(ca_, cf_, z_, sa_, sf_, sz_):
        if axis == 'x':
            add_box(bm, (ca_, cf_, z_), (sa_, sf_, sz_), mi)
        else:
            add_box(bm, (cf_, ca_, z_), (sf_, sa_, sz_), mi)

    # 下槛板
    put(ca, fixed, z0 + 0.55, w, 0.14, 1.1)
    gy0, gy1 = z0 + 1.1, z1
    gh = gy1 - gy0
    nv, nh = 6, 4
    for k in range(nv + 1):
        put(a0 + w * k / nv, fixed, (gy0 + gy1) / 2, 0.075, 0.12, gh)
    for k in range(nh + 1):
        put(ca, fixed, gy0 + gh * k / nh, w, 0.12, 0.075)


def loft_box(bm, z0, z1, half_bottom, half_top, mi):
    """上下不同截面的四棱台（城台/收分基座）。"""
    hbx, hby = half_bottom
    htx, hty = half_top
    bot = [
        bm.verts.new((-hbx, -hby, z0)),
        bm.verts.new((hbx, -hby, z0)),
        bm.verts.new((hbx, hby, z0)),
        bm.verts.new((-hbx, hby, z0)),
    ]
    top = [
        bm.verts.new((-htx, -hty, z1)),
        bm.verts.new((htx, -hty, z1)),
        bm.verts.new((htx, hty, z1)),
        bm.verts.new((-htx, hty, z1)),
    ]
    quads = [
        (bot[0], bot[1], top[1], top[0]),
        (bot[1], bot[2], top[2], top[1]),
        (bot[2], bot[3], top[3], top[2]),
        (bot[3], bot[0], top[0], top[3]),
        (top[0], top[1], top[2], top[3]),
        (bot[3], bot[2], bot[1], bot[0]),
    ]
    for q in quads:
        bm.faces.new(q).material_index = mi


def prism(bm, profile_xz, y0, y1, mi):
    """XZ 平面闭合多边形沿 Y 方向拉伸成柱体（门洞切割体用）。"""
    front = [bm.verts.new((x, y0, z)) for (x, z) in profile_xz]
    back = [bm.verts.new((x, y1, z)) for (x, z) in profile_xz]
    n = len(profile_xz)
    bm.faces.new(tuple(reversed(front))).material_index = mi
    bm.faces.new(tuple(back)).material_index = mi
    for i in range(n):
        a, b = i, (i + 1) % n
        f = bm.faces.new((front[a], front[b], back[b], back[a]))
        f.material_index = mi


def arch_profile(half_w=3.0, spring=4.4, r=3.0, steps=18):
    """券门剖面：直墙到 spring，再接半圆拱，顶点 = spring + r。"""
    pts = [(-half_w, -0.3), (half_w, -0.3), (half_w, spring)]
    for k in range(1, steps):
        th = math.pi * k / steps
        pts.append((r * math.cos(th), spring + r * math.sin(th)))
    pts.append((-half_w, spring))
    return pts


# ── 城台（含门洞）─────────────────────────────────────────────────────
def build_gate_base(bm):
    """城台：收分台体 + 券门洞（布尔）+ 压顶 + 垛口。原点在底面中心，高 9m = 城墙高。"""
    loft_box(bm, 0.0, 9.0, (12.0, 8.0), (11.5, 7.5), MI['ink-stone'])
    add_box(bm, (0, 0, 9.12), (23.6, 15.6, 0.3), MI['ink-stone'])  # 压顶 / 马道边石
    # 束腰暗线（水墨里读作石缝）
    add_box(bm, (0, 0, 2.0), (24.3, 16.3, 0.12), MI['ink-detail'])

    # 台顶垛口：前后两排 + 两端
    for sy in (-1, 1):
        x = -10.9
        while x <= 10.9:
            add_box(bm, (x, sy * 7.15, 9.99), (2.2, 0.8, 1.6), MI['ink-wall'])
            x += 3.3
    for sx in (-1, 1):
        y = -6.6
        while y <= 6.6:
            add_box(bm, (sx * 11.02, y, 9.99), (0.8, 2.2, 1.6), MI['ink-wall'])
            y += 3.3


def gate_cutter():
    bm = bmesh.new()
    prism(bm, arch_profile(), -9.0, 9.0, MI['ink-stone'])
    obj = finish(bm, 'gate-cutter', recalc=True)
    return obj


def apply_boolean(target, cutter):
    mod = target.modifiers.new('arch', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = cutter
    mod.solver = 'FAST'  # EXACT 在这堆互相穿插的松散体上报错式删面（实测 324→36 tris），FAST 稳
    with bpy.context.temp_override(object=target, active_object=target, selected_objects=[target]):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.data.objects.remove(cutter, do_unlink=True)


def recalc_normals(obj):
    """布尔之后重算外法线——FAST solver 会在切口中留下翻面，Cycles 渲成黑块。"""
    bm = bmesh.new()
    bm.from_mesh(obj.data)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bm.to_mesh(obj.data)
    bm.free()


# ── 城楼（立在城台上，局部坐标已含 +9m）────────────────────────────────
def build_gate_tower(bm):
    """城楼：z 从 9（城台顶）起，重檐庑殿顶；原点仍在底面中心。"""
    top = 9.27  # 城台压顶面

    # ① 台明（楼身石座）
    add_box(bm, (0, 0, top + 0.10), (16.6, 11.4, 0.40), MI['ink-stone'])

    # ② 平台栏杆
    for sy in (-1, 1):
        for k in range(9):
            add_box(bm, (-8.0 + 16.0 * k / 8, 5.3 * sy, top + 0.95), (0.2, 0.2, 1.1), MI['ink-detail'])
        add_box(bm, (0, 5.3 * sy, top + 1.46), (16.1, 0.16, 0.16), MI['ink-detail'])
        add_box(bm, (0, 5.3 * sy, top + 1.06), (16.1, 0.12, 0.12), MI['ink-detail'])
    for sx in (-1, 1):
        for k in range(7):
            add_box(bm, (8.0 * sx, -5.3 + 10.6 * k / 6, top + 0.95), (0.2, 0.2, 1.1), MI['ink-detail'])
        add_box(bm, (8.0 * sx, 0, top + 1.46), (0.16, 10.7, 0.16), MI['ink-detail'])
        add_box(bm, (8.0 * sx, 0, top + 1.06), (0.12, 10.7, 0.12), MI['ink-detail'])

    # ③ 檐柱：3 开间 × 2 深
    col_z0, col_z1 = 9.55, 17.0
    col_h = col_z1 - col_z0
    for x in (-5.4, -1.8, 1.8, 5.4):
        for y in (-3.2, 3.2):
            add_cylinder(bm, (x, y, col_z0 + col_h / 2), 0.30, col_h, MI['ink-wood'], segments=14)

    # ④ 窗下实墙
    win_z0, win_z1 = 11.0, 16.6
    for sy in (-1, 1):
        add_box(bm, (0, 2.9 * sy, (9.8 + win_z0) / 2), (11.4, 0.22, win_z0 - 9.8), MI['ink-wall'])
    for sx in (-1, 1):
        add_box(bm, (5.4 * sx, 0, (9.8 + win_z0) / 2), (0.22, 6.2, win_z0 - 9.8), MI['ink-wall'])

    # ⑤ 格子窗
    for sy in (-1, 1):
        for x0, x1 in ((-5.4, -1.8), (-1.8, 1.8), (1.8, 5.4)):
            build_lattice_panel(bm, 'x', 2.86 * sy, x0 + 0.32, x1 - 0.32, win_z0, win_z1)
    for sx in (-1, 1):
        build_lattice_panel(bm, 'y', 5.22 * sx, -2.4, 2.4, win_z0, win_z1)

    # ⑥ 腰檐（重檐下檐）
    build_skirt_roof(bm, z_in=14.6, z_out=13.55, a_in=5.75, b_in=3.55,
                     a_out=7.75, b_out=5.35, lift=0.32)
    y = -3.4
    while y <= 3.4:
        for sx in (-1, 1):
            add_box(bm, (sx * 6.15, y, 13.52), (0.5, 0.4, 0.34), MI['ink-detail'])
        y += 1.15

    # ⑦ 匾额
    add_box(bm, (0, -3.02, 12.9), (2.4, 0.16, 1.0), MI['ink-stone'])
    add_box(bm, (0, -3.10, 12.9), (2.06, 0.1, 0.72), MI['ink-detail'])

    # ⑧ 额枋 / 平板枋 / 斗拱
    add_box(bm, (0, 0, 17.25), (12.6, 7.4, 0.55), MI['ink-wood'])
    add_box(bm, (0, 0, 17.67), (13.4, 8.2, 0.24), MI['ink-detail'])
    z = 17.86
    x = -6.2
    while x <= 6.2:
        for sy in (-1, 1):
            add_box(bm, (x, sy * 3.9, z), (0.46, 0.62, 0.42), MI['ink-detail'])
        x += 1.24
    y = -3.0
    while y <= 3.0:
        for sx in (-1, 1):
            add_box(bm, (sx * 6.3, y, z), (0.62, 0.46, 0.42), MI['ink-detail'])
        y += 1.5

    # ⑨ 庑殿顶
    A, B = 7.8, 5.6
    build_roof(bm, z0=18.15, A=A, B=B, H=4.7, ridge_half=A - B, lift=1.0)


# ── 收尾：UV 盒式投影 + 法线 + 导出 ─────────────────────────────────────
def box_uv(bm, scale=1.0 / 3.0):
    bm.normal_update()
    uv = bm.loops.layers.uv.verify()
    for f in bm.faces:
        n = f.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in f.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                loop[uv].uv = (co.x * scale, co.y * scale)
            elif ax >= ay:
                loop[uv].uv = (co.y * scale, co.z * scale)
            else:
                loop[uv].uv = (co.x * scale, co.z * scale)


def finish(bm, name, smooth=False, recalc=True, uv_scale=1.0 / 3.0):
    if recalc:
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    box_uv(bm, uv_scale)
    me = bpy.data.meshes.new(name)
    for m in MAT_ORDER:
        me.materials.append(MATS[m])
    bm.to_mesh(me)
    bm.free()
    if smooth:
        for p in me.polygons:
            p.use_smooth = True
    obj = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(obj)
    return obj


def mesh_stats(obj):
    me = obj.data
    tris = sum(len(p.vertices) - 2 for p in me.polygons)
    mats = sorted({MAT_ORDER[p.material_index] for p in me.polygons})
    bb = [Vector(c) for c in obj.bound_box]
    mn = Vector((min(v.x for v in bb), min(v.y for v in bb), min(v.z for v in bb)))
    mx = Vector((max(v.x for v in bb), max(v.y for v in bb), max(v.z for v in bb)))
    return tris, mats, mn, mx


def export_glb(objs, path):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        use_selection=True,
        export_apply=True,
        export_yup=True,
        export_normals=True,
        export_texcoords=True,
        export_materials='EXPORT',
    )
    print(f'[export] {path}  {os.path.getsize(path)/1024:.0f} KB')


# ── 预览渲染 ────────────────────────────────────────────────────────────
def setup_world_and_lights():
    sc = bpy.context.scene
    world = bpy.data.worlds.new('preview')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.94, 0.92, 0.88, 1.0)
    bg.inputs['Strength'].default_value = 0.35
    sc.world = world

    sun_data = bpy.data.lights.new('sun', 'SUN')
    sun_data.energy = 4.2
    sun_data.angle = math.radians(4)
    sun = bpy.data.objects.new('sun', sun_data)
    bpy.context.collection.objects.link(sun)
    sun.rotation_euler = (math.radians(52), math.radians(6), math.radians(38))

    fill_data = bpy.data.lights.new('fill', 'AREA')
    fill_data.energy = 260
    fill_data.size = 40
    fill = bpy.data.objects.new('fill', fill_data)
    bpy.context.collection.objects.link(fill)
    fill.location = (-30, -40, 30)
    fill.rotation_euler = (math.radians(52), 0, math.radians(-36))


def render_view(name, location, target, res, samples=48, lens=42):
    sc = bpy.context.scene
    cam_data = bpy.data.cameras.new('cam')
    cam_data.lens = lens
    cam = bpy.data.objects.new('cam', cam_data)
    bpy.context.collection.objects.link(cam)
    cam.location = Vector(location)
    cam.rotation_euler = (Vector(target) - Vector(location)).to_track_quat('-Z', 'Y').to_euler()
    sc.camera = cam

    w, h = [int(v) for v in res.split('x')]
    sc.render.engine = 'CYCLES'
    sc.cycles.device = 'CPU'
    sc.cycles.samples = samples
    sc.cycles.use_denoising = True
    sc.render.resolution_x, sc.render.resolution_y = w, h
    sc.render.resolution_percentage = 100
    sc.render.film_transparent = False
    sc.view_settings.view_transform = 'Standard'
    sc.view_settings.look = 'None'
    path = os.path.join(PREVIEW, f'{name}.png')
    sc.render.filepath = path
    bpy.ops.render.render(write_still=True)
    print(f'[preview] {path}')
    bpy.data.objects.remove(cam, do_unlink=True)


def do_preview(wall, base, tower):
    os.makedirs(PREVIEW, exist_ok=True)
    # 城墙两段接在城台两侧（墙段 36m，城台 23m 宽，重叠 2m 收口）
    flanks = []
    for sx in (-1, 1):
        w2 = wall.copy()
        w2.data = wall.data
        bpy.context.collection.objects.link(w2)
        w2.location = (sx * 29.6, 0.0, 0.0)
        w2.hide_render = False
        flanks.append(w2)
    # 原件要藏起来：否则它会留在 x=0 和城台/城楼穿模，Cycles 渲成黑条（踩过一次）
    wall.hide_render = True

    setup_world_and_lights()
    render_view('city-3q', (62, -96, 46), (0, 0, 12), RES, lens=46)
    render_view('city-front', (0, -150, 24), (0, 0, 13), RES, lens=62)
    render_view('gate-arch', (7, -34, 7.0), (0, 0, 5.4), RES, lens=36)
    render_view('gate-tower-detail', (19, -31, 24), (0, 0, 15), RES, lens=48)
    for w2 in flanks:
        bpy.data.objects.remove(w2, do_unlink=True)
    wall.hide_render = False


# ── main ────────────────────────────────────────────────────────────────
def main():
    reset_scene()

    bm_wall = bmesh.new()
    build_wall(bm_wall)
    wall = finish(bm_wall, 'city-wall')

    bm_base = bmesh.new()
    build_gate_base(bm_base)
    base = finish(bm_base, 'gate-base')
    apply_boolean(base, gate_cutter())
    recalc_normals(base)

    bm_tower = bmesh.new()
    build_gate_tower(bm_tower)
    tower = finish(bm_tower, 'gate-tower')

    for obj in (wall, base, tower):
        tris, mats, mn, mx = mesh_stats(obj)
        print(f'[stats] {obj.name}: tris={tris} mats={mats} '
              f'bounds=({mn.x:.1f},{mn.y:.1f},{mn.z:.1f})..({mx.x:.1f},{mx.y:.1f},{mx.z:.1f})')

    if DO_EXPORT:
        os.makedirs(PUBLIC, exist_ok=True)
        os.makedirs(SRC, exist_ok=True)
        export_glb([wall], os.path.join(PUBLIC, 'city-wall.glb'))
        export_glb([base, tower], os.path.join(PUBLIC, 'city-gate.glb'))
        bpy.ops.wm.save_as_mainfile(filepath=os.path.join(SRC, 'city-assets.blend'))

    if DO_PREVIEW:
        do_preview(wall, base, tower)


if __name__ == '__main__':  # Blender -P 下为 __main__；被 import 时不自动执行
    main()
