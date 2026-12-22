"""Alkyon 1.14.132 (tackle-3d-b): εικόνες 3D για ψαροντούφεκο, βέργα, λάστιχο, μαχαίρι με Blender (pip install bpy), στο στυλ των img/tk3.
python3 tools/tackle-art/blender3d.py <gun|shaft|band|knife|net|ll|trap|all> [out_dir] [samples=96] → PNG 960×600· μετά σμίκρυνση σε 480×300 webp (img/tk3/g-<είδος>.webp) και python3 tools/tackle-art/t3list.py
m-tk-art-gear: TK3_SQUARE=1 → PNG 840×840 (<είδος>-sq.png) → 420×420 webp img/tk3/k-<είδος>.webp (κάρτες «Είδος»).
Σμίκρυνση: PIL resize LANCZOS, WebP quality ~60–70, method=6."""
import bpy, math, sys, os
from mathutils import Vector

ITEM = sys.argv[1] if len(sys.argv) > 1 else 'all'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/home/claude/work/t3'
SAMPLES = int(sys.argv[3]) if len(sys.argv) > 3 else 64
os.makedirs(OUT, exist_ok=True)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SAMPLES
    sc.cycles.use_denoising = True
    sc.render.film_transparent = True
    sc.render.resolution_x, sc.render.resolution_y = 960, 600
    sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'
    sc.view_settings.view_transform = 'Standard'
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.78, 0.80, 0.83, 1); bg.inputs[1].default_value = 0.35
    return sc

def mat(name, col, metal=0.0, rough=0.4, coat=0.0, sss=0.0):
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*col, 1); b.inputs['Metallic'].default_value = metal; b.inputs['Roughness'].default_value = rough
    if coat: b.inputs['Coat Weight'].default_value = coat
    return m

def setmat(o, m):
    o.data.materials.clear(); o.data.materials.append(m); return o

def smooth(o, bevel=0.0, seg=3, sub=0):
    if bevel:
        md = o.modifiers.new('b', 'BEVEL'); md.width = bevel; md.segments = seg; md.limit_method = 'ANGLE'
    if sub:
        md = o.modifiers.new('s', 'SUBSURF'); md.levels = sub; md.render_levels = sub
    bpy.context.view_layer.objects.active = o; o.select_set(True)
    try: bpy.ops.object.shade_smooth()
    except Exception: pass
    o.select_set(False)
    return o

def box(name, loc, size, m, bevel=0.0, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(location=loc, rotation=rot); o = bpy.context.object; o.name = name
    o.scale = (size[0] / 2, size[1] / 2, size[2] / 2); bpy.ops.object.transform_apply(scale=True)
    return smooth(setmat(o, m), bevel)

def cyl(name, p0, p1, r, m, verts=32, cap=True):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=r, depth=d.length, location=(p0 + p1) / 2,
                                        end_fill_type='NGON' if cap else 'NOTHING')
    o = bpy.context.object; o.name = name
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return smooth(setmat(o, m), r * 0.25 if cap else 0, 2)

def cone(name, p0, p1, r0, r1, m, verts=32):
    p0, p1 = Vector(p0), Vector(p1); d = p1 - p0
    bpy.ops.mesh.primitive_cone_add(vertices=verts, radius1=r0, radius2=r1, depth=d.length, location=(p0 + p1) / 2)
    o = bpy.context.object; o.name = name
    o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = Vector((0, 0, 1)).rotation_difference(d.normalized())
    return smooth(setmat(o, m))

def tube(name, pts, r, m, res=24, closed=False):
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'; cu.bevel_depth = r; cu.bevel_resolution = 6; cu.use_fill_caps = True
    sp = cu.splines.new('BEZIER'); sp.bezier_points.add(len(pts) - 1); sp.use_cyclic_u = closed
    for bp, p in zip(sp.bezier_points, pts):
        bp.co = p; bp.handle_left_type = bp.handle_right_type = 'AUTO'
    sp.resolution_u = res
    o = bpy.data.objects.new(name, cu); bpy.context.collection.objects.link(o); o.data.materials.append(m)
    return o

def prism(name, outline, depth, m, bevel=0.0, z=0.0):
    """εξώθηση πολυγώνου (x,y) κατά z (πάχος depth, κέντρο στο z)"""
    me = bpy.data.meshes.new(name); n = len(outline)
    vs = [(x, y, z - depth / 2) for x, y in outline] + [(x, y, z + depth / 2) for x, y in outline]
    fs = [list(range(n))[::-1], list(range(n, 2 * n))] + [[i, (i + 1) % n, n + (i + 1) % n, n + i] for i in range(n)]
    me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    return smooth(setmat(o, m), bevel, 3)

def lights(sc, target=(0, 0, 0)):
    def area(name, loc, energy, size, col=(1, 1, 1)):
        L = bpy.data.lights.new(name, 'AREA'); L.energy = energy; L.size = size; L.color = col
        o = bpy.data.objects.new(name, L); sc.collection.objects.link(o); o.location = loc
        d = Vector(target) - Vector(loc); o.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    area('key', (-2.5, -3.0, 4.0), 300, 2.2)
    area('fill', (3.5, -2.5, 1.5), 55, 4.0, (0.92, 0.96, 1))
    area('rim', (0.5, 4.0, 3.0), 320, 2.0)

def camera(sc, loc, target, lens=50, ortho=None):
    c = bpy.data.cameras.new('cam'); c.lens = lens
    if ortho: c.type = 'ORTHO'; c.ortho_scale = ortho
    o = bpy.data.objects.new('cam', c); sc.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); sc.camera = o

# ---------- υλικά ----------
def M():
    return dict(
        steel=mat('steel', (0.62, 0.64, 0.67), 1.0, 0.18),
        dsteel=mat('dsteel', (0.55, 0.57, 0.60), 1.0, 0.3),
        black=mat('black', (0.025, 0.027, 0.03), 0.0, 0.45),
        rubber=mat('rubber', (0.03, 0.033, 0.036), 0.0, 0.75),
        teak=mat('teak', (0.16, 0.065, 0.025), 0.0, 0.3, coat=0.7),
        carbon=mat('carbon', (0.06, 0.07, 0.08), 0.3, 0.28, coat=0.8),
        amber=mat('amber', (0.50, 0.09, 0.02), 0.0, 0.3),
        dyneema=mat('dyneema', (0.86, 0.86, 0.82), 0.0, 0.7),
        orange=mat('orange', (0.95, 0.42, 0.05), 0.0, 0.5),
        bright=mat('bright', (0.86, 0.87, 0.89), 1.0, 0.12),
        hookb=mat('hookb', (0.95, 0.96, 0.98), 0.7, 0.18),
        nylon=mat('nylon', (0.16, 0.26, 0.22), 0.0, 0.5),
        rope=mat('rope', (0.10, 0.22, 0.42), 0.0, 0.8),
        lead=mat('lead', (0.30, 0.31, 0.33), 0.6, 0.45),
        cork=mat('cork', (0.95, 0.62, 0.08), 0.0, 0.5),
        wire=mat('wire', (0.08, 0.20, 0.12), 0.2, 0.4, coat=0.5),
        mono=mat('mono', (0.52, 0.58, 0.62), 0.0, 0.3),
        wicker=mat('wicker', (0.36, 0.24, 0.11), 0.0, 0.75),
        foam=mat('foam', (0.20, 0.21, 0.22), 0.0, 0.85),
        mainl=mat('mainl', (0.10, 0.17, 0.27), 0.0, 0.7),
        wickerd=mat('wickerd', (0.25, 0.16, 0.07), 0.0, 0.8),
    )

# ---------- αντικείμενα (μήκη σε «μονάδες»· x = κατά μήκος) ----------
def gun(m):
    L0, L1 = -1.2, 1.15                        # κάννη
    box('barrel', ((L0 + L1) / 2, 0, 0), (L1 - L0, 0.26, 0.24), m['teak'], 0.08)
    box('head', (L1 + 0.09, 0, 0.03), (0.24, 0.40, 0.34), m['black'], 0.08)
    # λαβή (πιστόλι), σκανδάλη, προφυλακτήρας
    prism('grip', [(-0.62, -0.08), (-0.40, -0.08), (-0.58, -0.66), (-0.86, -0.70), (-0.88, -0.58)], 0.2, m['black'], 0.05)
    for o in bpy.data.objects:
        if o.name == 'grip': o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, 0, 0)
    tube('guard', [(-0.42, 0, -0.10), (-0.26, 0, -0.32), (-0.06, 0, -0.12)], 0.03, m['black'])
    box('trigger', (-0.30, 0, -0.18), (0.05, 0.05, 0.18), m['dsteel'], 0.015, (0, 0.25, 0))
    box('butt', (L0 - 0.07, 0, 0), (0.16, 0.28, 0.26), m['black'], 0.07)
    # βέργα πάνω στην κάννη, μύτη μπροστά
    cyl('shaft', (L0 + 0.15, 0, 0.17), (L1 + 0.55, 0, 0.17), 0.04, m['steel'])
    cone('tip', (L1 + 0.55, 0, 0.17), (L1 + 0.75, 0, 0.17), 0.04, 0.0, m['steel'])
    box('flopper', (L1 + 0.46, 0, 0.2), (0.16, 0.02, 0.02), m['steel'], 0.006, (0, -0.3, 0))
    # λάστιχα: από τις πλευρές του κεφαλιού πίσω ως την εγκοπή της βέργας (dyneema)
    nx = -0.05
    for s in (-1, 1):
        tube('band%d' % s, [(L1 + 0.06, s * 0.2, 0.06), (L1 - 0.4, s * 0.21, 0.1), (L1 - 0.8, s * 0.16, 0.15), (nx + 0.05, s * 0.08, 0.19)], 0.07, m['amber'])
    tube('wish', [(nx + 0.05, -0.08, 0.19), (nx - 0.06, 0, 0.21), (nx + 0.05, 0.08, 0.19)], 0.022, m['dyneema'])
    # νήμα κάτω από την κάννη
    tube('line', [(L1 + 0.02, 0, -0.13), (0.5, 0, -0.14), (0.0, 0, -0.14)], 0.01, m['dyneema'])
    return dict(cam=((1.2, -4.6, 2.0), (0.05, 0, -0.02)), tilt=math.radians(20), rotz=math.radians(-22))

def shaft(m):
    A, B = -1.45, 1.45
    cyl('rod', (A, 0, 0), (B, 0, 0), 0.065, m['bright'])
    cone('tip', (B, 0, 0), (B + 0.34, 0, 0), 0.065, 0.0, m['bright'])
    # flopper (πτερύγιο) με πείρο
    prism('flop', [(B - 0.45, 0.0), (B - 0.02, 0.0), (B - 0.08, 0.09), (B - 0.40, 0.07)], 0.025, m['steel'], 0.006)
    for o in bpy.data.objects:
        if o.name == 'flop': o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, 0, 0.06)
    cyl('pin', (B - 0.08, -0.06, 0.07), (B - 0.08, 0.06, 0.07), 0.016, m['dsteel'])
    # εγκοπές (πτερύγια στο πίσω μέρος για το wishbone)
    for x in (A + 0.25, A + 0.55):
        prism('fin%.2f' % x, [(x - 0.07, 0.0), (x + 0.07, 0.0), (x + 0.04, 0.13), (x - 0.05, 0.13)], 0.035, m['dsteel'], 0.008)
    for o in bpy.data.objects:
        if o.name.startswith('fin'): o.rotation_euler = (math.pi / 2, 0, 0); o.location = (0, 0, 0.05)
    # τρύπα για το νήμα στο πίσω άκρο
    bpy.ops.mesh.primitive_torus_add(location=(A - 0.02, 0, 0), major_radius=0.08, minor_radius=0.022, rotation=(math.pi / 2, 0, 0))
    setmat(bpy.context.object, m['steel'])
    tube('line', [(A - 0.1, 0, 0), (A - 0.25, 0.05, -0.1), (A - 0.4, 0.12, -0.06)], 0.014, m['dyneema'])
    return dict(cam=((1.0, -4.0, 2.2), (0, 0, 0)), tilt=math.radians(24), rotz=math.radians(-20))

def band(m):
    # δύο λάστιχα σε σχήμα U, ενωμένα στο πίσω άκρο με dyneema (wishbone), βιδωτά άκρα μπροστά
    for i, y in enumerate((-0.16, 0.16)):
        pts = [(-0.95, y * 0.3, 0.0), (-0.55, y * 1.2, 0.0), (0.2, y * 1.7, 0.0), (0.95, y * 1.7, 0.0)]
        tube('b%d' % i, pts, 0.12, m['amber'])
        cyl('ins%d' % i, (0.95, y * 1.7, 0), (1.25, y * 1.7, 0), 0.1, m['steel'])
        bpy.ops.mesh.primitive_torus_add(location=(1.3, y * 1.7, 0), major_radius=0.08, minor_radius=0.024, rotation=(0, math.pi / 2, 0))
        setmat(bpy.context.object, m['steel'])
    tube('wish', [(-0.95, -0.06, 0), (-1.15, -0.05, 0.01), (-1.27, 0, 0.02), (-1.15, 0.05, 0.01), (-0.95, 0.06, 0)], 0.035, m['dyneema'])
    box('crimp', (-0.95, 0, 0), (0.12, 0.13, 0.1), m['dsteel'], 0.025)
    return dict(cam=((0.6, -2.6, 2.8), (0.05, 0, 0)), rotz=math.radians(-18), tilt=math.radians(8))

def knife(m):
    # λάμα (πρίσμα με μύτη), οδόντωση πάνω, λαβή λαστιχένια, κοντάκι μεταλλικό
    blade = [(0.0, -0.15), (1.05, -0.15), (1.42, 0.03), (1.20, 0.15), (0.0, 0.15)]
    prism('blade', blade, 0.055, m['steel'], 0.01)
    for i in range(11):
        x = 0.10 + i * 0.085
        prism('ser%d' % i, [(x, 0.145), (x + 0.075, 0.145), (x + 0.06, 0.19)], 0.035, m['steel'], 0.004)
    prism('edge', [(0.05, -0.148), (1.03, -0.148), (1.39, 0.03), (1.32, 0.05), (1.0, -0.09), (0.05, -0.09)], 0.058, m['dsteel'], 0.004)
    box('guard', (-0.05, 0, 0), (0.1, 0.46, 0.17), m['black'], 0.035)
    prism('handle', [(-0.08, -0.15), (-0.85, -0.17), (-0.9, -0.13), (-0.9, 0.13), (-0.85, 0.17), (-0.08, 0.15)], 0.19, m['rubber'], 0.06)
    for i in range(4):
        box('rib%d' % i, (-0.25 - i * 0.15, 0, 0), (0.05, 0.33, 0.2), m['black'], 0.02)
    box('pommel', (-0.95, 0, 0), (0.12, 0.28, 0.17), m['dsteel'], 0.045)
    for o in bpy.data.objects:
        if o.type == 'MESH': o.rotation_euler = (math.pi / 2, 0, 0) if o.name.startswith(('blade', 'ser', 'handle', 'edge')) else o.rotation_euler
    for o in bpy.data.objects:
        if o.name.startswith(('blade', 'ser', 'handle', 'edge')): o.location = (0, 0, 0)
    return dict(cam=((0.9, -3.0, 2.0), (0.2, 0, 0)), rotz=math.radians(-20), tilt=math.radians(16))


# ---------- m-tk-art-gear (21/12/2026): δίχτυ, παραγάδι, κλουβί ----------
def ellip(name, loc, r, m):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=32, ring_count=16, location=loc); o = bpy.context.object; o.name = name
    o.scale = r; bpy.ops.object.transform_apply(scale=True); return smooth(setmat(o, m))

def wiremesh(name, vs, fs, th, m):
    me = bpy.data.meshes.new(name); me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); setmat(o, m)
    md = o.modifiers.new('w', 'WIREFRAME'); md.thickness = th; md.use_even_offset = True; md.use_replace = True
    return smooth(o)

def net(m):
    X0, X1, ZB, ZT = (-0.8, 0.8, -0.55, 0.55) if SQUARE else (-1.5, 1.5, -0.55, 0.55)  # τετράγωνη: πιο κοντό κομμάτι, να γεμίζει την κάρτα
    wave = lambda x, z: 0.10 * math.sin(x * 2.1) + 0.04 * math.sin(z * 4 + x)
    sag = lambda x: -0.06 * (1 - (x / 1.6) ** 2)
    H = ZT - ZB; step = 0.2
    # μάτια διχτυού: διαγώνιες κλωστές προς τις δύο μεριές
    k = 0; x = X0 - H
    while x < X1:
        for dr in (1, -1):
            pts = []
            for i in range(9):
                t = i / 8; xx = x + t * H if dr > 0 else x + H - t * H; zz = ZB + t * H
                if X0 <= xx <= X1: pts.append((xx, wave(xx, zz), zz + sag(xx) * (zz - ZB) / H))
            if len(pts) > 1: tube('m%d' % k, pts, 0.015 if SQUARE else 0.014, m['nylon'], res=8); k += 1
        x += step
    # πάνω σχοινί με φελλούς, κάτω σχοινί με μολύβια
    top = [(x, wave(x, ZT), ZT + sag(x)) for x in [X0 + i * (X1 - X0) / 12 for i in range(13)]]
    bot = [(x, wave(x, ZB), ZB) for x in [X0 + i * (X1 - X0) / 12 for i in range(13)]]
    tube('top', top, 0.022, m['rope']); tube('bot', bot, 0.026, m['rope'])
    for xe in (X0, X1): tube('side%.1f' % xe, [(xe, wave(xe, ZB), ZB), (xe, wave(xe, 0), sag(xe) * 0.5), (xe, wave(xe, ZT), ZT + sag(xe))], 0.012, m['nylon'])
    for i, (x, y, z) in enumerate(top[1:-1:2]): ellip('f%d' % i, (x, y, z), (0.085, 0.07, 0.06) if SQUARE else (0.13, 0.09, 0.075), m['cork'])
    for i, (x, y, z) in enumerate(bot[1:-1:2]): ellip('s%d' % i, (x, y, z), (0.06, 0.04, 0.04), m['lead'])
    return dict(cam=((0.6, -4.6, 1.2), (0, 0, 0)), rotz=math.radians(-12), tilt=math.radians(6))

def hook(name, base, m, s=1.0):
    # m-tk-art-ll3 (ChatGPT P2 του ll2): ~12% φωτεινότερο μέταλλο ώστε τα αγκίστρια να ξεχωρίζουν στα 390 px
    bx, by, bz = base
    tube(name, [(bx, by, bz), (bx, by, bz - 0.20 * s), (bx + 0.035 * s, by, bz - 0.27 * s), (bx + 0.095 * s, by, bz - 0.22 * s), (bx + 0.10 * s, by, bz - 0.13 * s)], 0.0125 * s, m['hookb'], res=16)
    cone(name + 'p', (bx + 0.10 * s, by, bz - 0.13 * s), (bx + 0.085 * s, by, bz - 0.085 * s), 0.016 * s, 0.0, m['hookb'], 12)
    bpy.ops.mesh.primitive_torus_add(location=(bx, by, bz + 0.012 * s), major_radius=0.018 * s, minor_radius=0.005 * s, rotation=(math.pi / 2, 0, 0))
    setmat(bpy.context.object, m['hookb'])

def ll(m):
    """m-tk-art-ll2 (ChatGPT P2): παραγάδι στο κοφίνι — τυλιγμένη μάνα μέσα, αγκίστρια καρφωμένα στον φελλό του χείλους, σημαδούρα δίπλα."""
    R0, R1, H, NS = 0.60, 0.74, 0.42, 64
    vs, fs = [], []
    for j in range(7):
        t = j / 6; r = R0 + (R1 - R0) * t
        for i in range(NS):
            a = 2 * math.pi * i / NS; vs.append((r * math.cos(a), r * math.sin(a), H * t))
    for j in range(6):
        for i in range(NS):
            a, b = j * NS + i, j * NS + (i + 1) % NS; fs.append([a, b, b + NS, a + NS])
    c = len(vs); vs.append((0, 0, 0)); fs += [[c, (i + 1) % NS, i] for i in range(NS)]
    me = bpy.data.meshes.new('tub'); me.from_pydata(vs, [], fs); me.update()
    o = bpy.data.objects.new('tub', me); bpy.context.collection.objects.link(o); setmat(o, m['wicker'])
    md = o.modifiers.new('s', 'SOLIDIFY'); md.thickness = 0.03; smooth(o)
    for k in range(1, 6):  # πλέξη: οριζόντιες βέργες
        t = k / 6; bpy.ops.mesh.primitive_torus_add(location=(0, 0, H * t), major_radius=R0 + (R1 - R0) * t + 0.012, minor_radius=0.014, major_segments=72)
        smooth(setmat(bpy.context.object, m['wickerd']))
    # φελλός στο χείλος
    bpy.ops.mesh.primitive_torus_add(location=(0, 0, H + 0.01), major_radius=R1, minor_radius=0.05, major_segments=72)
    smooth(setmat(bpy.context.object, m['foam']))  # agent P2: σκούρο αφρώδες χείλος, όχι λαμπερό κίτρινο
    # μάνα τυλιγμένη μέσα (σπείρα, λίγες στρώσεις)
    for layer in range(3):
        z = 0.20 + layer * 0.045; pts = []
        for i in range(160):
            t = i / 159; a = t * 2 * math.pi * 4.5 + layer; r = 0.20 + (R0 - 0.06 - 0.20) * t
            pts.append((r * math.cos(a), r * math.sin(a), z + 0.01 * math.sin(a * 3)))
        tube('coil%d' % layer, pts, 0.022, m['mainl'], res=4)
    ellip('hub', (0, 0, 0.24), (0.2, 0.2, 0.03), m['wickerd'])  # agent P3: κρύβει τις άκρες της σπείρας στο κέντρο
    # αγκίστρια στον φελλό, κρέμονται έξω από το μπροστινό χείλος
    n = 3 if SQUARE else 4  # agent P2: λιγότερα, μεγαλύτερα αγκίστρια που διαβάζονται στα ~80 px
    for i in range(n):
        a = math.radians(-90 + (i - (n - 1) / 2) * (34 if SQUARE else 27))
        x, y = (R1 + 0.06) * math.cos(a), (R1 + 0.06) * math.sin(a)
        hook('h%d' % i, (x, y, H + 0.02), m, 1.85 if SQUARE else 1.7)
        ci, si = math.cos(a), math.sin(a)  # παράμαλλο: από το μάτι, πάνω από τον φελλό, μέσα στο κοφίνι
        tube('sn%d' % i, [(x, y, H + 0.03), (R1 * ci, R1 * si, H + 0.09), ((R0 - 0.1) * ci, (R0 - 0.1) * si, H - 0.02), ((R0 - 0.22) * ci, (R0 - 0.22) * si, 0.30)], 0.008, m['mono'], res=8)
    # η άκρη της μάνας βγαίνει προς τη σημαδούρα
    if SQUARE:  # τετράγωνη κάρτα: σημαδούρα πίσω δεξιά, να μη φαρδαίνει η εικόνα
        tube('lead', [(R0 * 0.6, 0.35, 0.30), (R1 * 0.7, R1 * 0.7, H + 0.08), (R1 * 0.8, R1 * 0.9, H + 0.25)], 0.016, m['mainl'])
        ellip('buoy', (R1 * 0.82, R1 * 0.95, H + 0.38), (0.15, 0.15, 0.15), m['orange'])
    else:
        tube('lead', [(R0 * 0.8, 0.1, 0.30), (R1, 0.15, H + 0.08), (R1 + 0.25, 0.2, 0.35), (R1 + 0.45, 0.15, 0.30)], 0.016, m['mainl'])
        ellip('buoy', (R1 + 0.55, 0.12, 0.34), (0.17, 0.17, 0.17), m['orange'])
    return dict(cam=((0.5, -3.2, 2.4), (0, 0, 0.2)), rotz=math.radians(-8), tilt=0)

def trap(m):
    R, A, B, NS, NR = 0.55, -0.85, 0.85, 40, 15
    vs, fs = [], []
    for j in range(NR):
        x = A + (B - A) * j / (NR - 1)
        for i in range(NS):
            a = 2 * math.pi * i / NS; vs.append((x, R * math.cos(a), R * math.sin(a)))
    for j in range(NR - 1):
        for i in range(NS):
            a, b = j * NS + i, j * NS + (i + 1) % NS; fs.append([a, b, b + NS, a + NS])
    # πίσω καπάκι (επίπεδο πλέγμα)
    c = len(vs); vs.append((A, 0, 0)); fs += [[c, i, (i + 1) % NS] for i in range(NS)]
    wiremesh('cage', vs, fs, 0.011, m['wire'])
    # χωνί εισόδου μπροστά, προς τα μέσα
    vs2, fs2, NF = [], [], 5
    for j in range(NF):
        t = j / (NF - 1); x = B - 0.5 * t; r = R * (1 - 0.72 * t)
        for i in range(NS):
            a = 2 * math.pi * i / NS; vs2.append((x, r * math.cos(a), r * math.sin(a)))
    for j in range(NF - 1):
        for i in range(NS):
            a, b = j * NS + i, j * NS + (i + 1) % NS; fs2.append([a, b, b + NS, a + NS])
    wiremesh('funnel', vs2, fs2, 0.008, m['wire'])
    for x in (A, 0.0, B):
        bpy.ops.mesh.primitive_torus_add(location=(x, 0, 0), major_radius=R, minor_radius=0.026, rotation=(0, math.pi / 2, 0), major_segments=64)
        smooth(setmat(bpy.context.object, m['bright']))  # ChatGPT P2: φωτεινότερα στεφάνια
    bpy.ops.mesh.primitive_torus_add(location=(B - 0.5, 0, 0), major_radius=R * 0.28, minor_radius=0.018, rotation=(0, math.pi / 2, 0))
    smooth(setmat(bpy.context.object, m['dsteel']))
    # σχοινί από πάνω προς σημαδούρα
    tube('rope', [(0, 0, R), (0.08, 0.04, R + 0.14), (0.22, 0.06, R + 0.26)], 0.018, m['rope'])
    ellip('buoy', (0.28, 0.06, R + 0.34), (0.12, 0.12, 0.12), m['orange'])
    return dict(cam=((1.6, -4.0, 1.9), (0, 0, 0.1)), rotz=math.radians(-28), tilt=math.radians(6))

def frame(sc, dirv, margin=0.035):
    bpy.context.view_layer.update(); dg = bpy.context.evaluated_depsgraph_get()
    pts = []
    for o in sc.objects:
        if o.type in ('MESH', 'CURVE'):
            oe = o.evaluated_get(dg); me = oe.to_mesh(); pts += [oe.matrix_world @ v.co for v in me.vertices]; oe.to_mesh_clear()
    ctr = sum(pts, Vector()) / len(pts); d = dirv.normalized()
    c = bpy.data.cameras.new('cam'); c.type = 'ORTHO'
    o = bpy.data.objects.new('cam', c); sc.collection.objects.link(o); o.location = ctr + d * 20
    o.rotation_euler = (-d).to_track_quat('-Z', 'Y').to_euler(); bpy.context.view_layer.update()
    inv = o.matrix_world.inverted(); q = [inv @ p for p in pts]
    xs = [p.x for p in q]; ys = [p.y for p in q]; asp = sc.render.resolution_x / sc.render.resolution_y
    w = max(xs) - min(xs); h = max(ys) - min(ys)
    c.ortho_scale = max(w, h * asp) * (1 + 2 * margin)
    c.shift_x = (max(xs) + min(xs)) / 2 / c.ortho_scale; c.shift_y = (max(ys) + min(ys)) / 2 / c.ortho_scale
    sc.camera = o

ITEMS = dict(gun=gun, shaft=shaft, band=band, knife=knife, net=net, ll=ll, trap=trap)
SQUARE = os.environ.get('TK3_SQUARE') == '1'  # m-tk-art-gear: τετράγωνη εκδοχή για τις κάρτες «Είδος» (k-<είδος>.webp)

def render(name):
    sc = reset(); m = M(); cfg = ITEMS[name](m)
    if SQUARE: sc.render.resolution_x = sc.render.resolution_y = 840
    rz = cfg.get('rotz', 0); ty = cfg.get('tilt', 0)
    if rz or ty:
        e = bpy.data.objects.new('root', None); sc.collection.objects.link(e)
        for o in list(sc.collection.objects) + list(bpy.context.collection.objects):
            if o is not e and o.parent is None and o.type in ('MESH', 'CURVE'): o.parent = e
        e.rotation_euler = (0, -ty, rz)
    lights(sc); frame(sc, Vector(cfg['cam'][0]) - Vector(cfg['cam'][1]))
    sc.render.filepath = os.path.join(OUT, name + ('-sq' if SQUARE else '') + '.png'); bpy.ops.render.render(write_still=True)
    print('ok', sc.render.filepath)

for n in (ITEMS if ITEM == 'all' else [ITEM]): render(n)
