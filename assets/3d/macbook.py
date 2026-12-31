# Načas landing: procedural MacBook-style laptop, lid opening as an image sequence.
#
#   blender -b -P assets/3d/macbook.py -- --out <dir> [--frames 36] [--res 1400] [--samples 24] [--only 35] [--save assets/3d/macbook.blend]
#
# Builds the scene from scratch (no external assets, no logos), renders frames 0..N-1 with the lid going from
# closed to 110 degrees, and writes <out>/macbook.json with the image size and the display rectangle of the
# last frame in fractions of the image. The camera looks straight down the open display's normal, so the
# display projects to an exact rectangle and the landing can lay the live DOM app screen over it.
import bpy, bmesh, math, json, os, sys
from mathutils import Vector, Matrix

argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
def arg(name, default):
    return type(default)(argv[argv.index(name) + 1]) if name in argv else default
# On GitHub Actions (render.yml) everything this script writes under videos/ is uploaded as the artifact.
OUT = arg("--out", os.path.join(os.getcwd(), "videos", "macbook") if os.environ.get("GITHUB_ACTIONS") else "//frames")
FRAMES = arg("--frames", 36)
RES = arg("--res", 1400)
SAMPLES = arg("--samples", 28)
ONLY = arg("--only", -1)
SAVE = arg("--save", "")
OPEN_DEG = 110.0

# Dimensions in metres, MacBook Air 13-like proportions.
W, D = 0.3041, 0.2150          # footprint
BASE_T, LID_T = 0.0108, 0.0050  # thickness
CORNER = 0.0105                 # plan corner radius
DISP_W, DISP_H = 0.2860, 0.1857 # display, aspect 1.54
CHIN, TOP_BEZEL = 0.0193, 0.0100

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def material(name, color, metallic=0.0, rough=0.5, spec=0.5, coat=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes["Principled BSDF"]
    b.inputs["Base Color"].default_value = (*color, 1)
    b.inputs["Metallic"].default_value = metallic
    b.inputs["Roughness"].default_value = rough
    for key in ("Specular IOR Level", "Specular"):
        if key in b.inputs: b.inputs[key].default_value = spec; break
    if "Coat Weight" in b.inputs: b.inputs["Coat Weight"].default_value = coat
    return m

ALU = material("Aluminium", (0.80, 0.81, 0.83), metallic=1.0, rough=0.32)
ALU_PAD = material("Trackpad", (0.74, 0.75, 0.77), metallic=1.0, rough=0.22)
KEY = material("Keycap", (0.018, 0.019, 0.022), rough=0.55, spec=0.3)
WELL = material("KeyWell", (0.05, 0.05, 0.055), rough=0.7, spec=0.2)
GLASS = material("Bezel glass", (0.006, 0.006, 0.008), rough=0.04, spec=0.6, coat=1.0)
DISPLAY = material("Display", (0.010, 0.011, 0.014), rough=0.08, spec=0.5)
HINGE = material("Hinge", (0.10, 0.10, 0.11), metallic=1.0, rough=0.45)

def rounded_rect(w, h, r, seg=16):
    pts = []
    for cx, cy, a0 in ((w/2-r, h/2-r, 0), (-w/2+r, h/2-r, 90), (-w/2+r, -h/2+r, 180), (w/2-r, -h/2+r, 270)):
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            pts.append((cx + r * math.cos(a), cy + r * math.sin(a)))
    return pts

def slab(name, w, h, r, t, mat, bevel=0.0008, z0=0.0):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    vs = [bm.verts.new((x, y, z0)) for x, y in rounded_rect(w, h, r)]
    f = bm.faces.new(vs)
    ext = bmesh.ops.extrude_face_region(bm, geom=[f])
    bmesh.ops.translate(bm, vec=(0, 0, t), verts=[v for v in ext["geom"] if isinstance(v, bmesh.types.BMVert)])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    if bevel:
        m = ob.modifiers.new("Bevel", "BEVEL"); m.width = bevel; m.segments = 4; m.limit_method = "ANGLE"; m.angle_limit = math.radians(50)
    return ob


def plane(name, w, h, r, mat, z):
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bm.faces.new([bm.verts.new((x, y, z)) for x, y in rounded_rect(w, h, r, 6)])
    bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); scene.collection.objects.link(ob); ob.data.materials.append(mat)
    return ob

# --- Base -------------------------------------------------------------------------------------------------
base = slab("Base", W, D, CORNER, BASE_T, ALU, bevel=0.0012)
top = BASE_T
# Keyboard: rows of key units, same layout as the landing's CSS keyboard.
rows = [[1.0]*14, [1.0]*13 + [1.5], [1.5] + [1.0]*12 + [1.0], [1.8] + [1.0]*11 + [1.7], [2.3] + [1.0]*10 + [2.3], [1, 1, 1, 1.25, 5.0, 1.25, 1, 3.0]]
PITCH, GAP = 0.0186, 0.0024
kb_w = PITCH * 14.5
row_y0 = D/2 - 0.0185            # back edge of the function row
heights = [0.0105] + [PITCH - GAP] * 5
y = row_y0
keys = []
plane("KeyWell", kb_w + 0.004, 0.0105 + 5 * PITCH + 0.006, 0.003, WELL, top + 0.00005).location.y = row_y0 - (0.0105 + 5 * PITCH) / 2 + 0.0005
for i, units in enumerate(rows):
    h = heights[i]
    total = sum(units)
    unit = (kb_w + GAP) / total
    x = -kb_w / 2
    for u in units:
        k = slab("Key", unit * u - GAP, h, 0.0012, 0.0008, KEY, bevel=0.0003, z0=top - 0.0002)
        k.location = (x + (unit * u - GAP) / 2, y - h / 2, 0)
        keys.append(k)
        x += unit * u
    y -= h + GAP
# Trackpad
pad = plane("Trackpad", 0.1300, 0.0810, 0.006, ALU_PAD, top + 0.00004)
pad.location.y = -D/2 + 0.0110 + 0.0405
# Hinge barrel at the back edge
bpy.ops.mesh.primitive_cylinder_add(vertices=48, radius=0.0042, depth=W - 2 * 0.036, location=(0, D/2 - 0.0035, BASE_T - 0.0006), rotation=(0, math.radians(90), 0))
hinge = bpy.context.active_object; hinge.data.materials.append(HINGE)
for p in hinge.data.polygons: p.use_smooth = True

# --- Lid ---------------------------------------------------------------------------------------------------
pivot = bpy.data.objects.new("LidPivot", None); scene.collection.objects.link(pivot)
pivot.location = (0, D/2, BASE_T + 0.0012)
lid = slab("Lid", W, D, CORNER, LID_T, ALU, bevel=0.0010)
lid.location = (0, -D/2, 0); lid.parent = pivot
glass = plane("Bezel", W - 0.0018, D - 0.0018, CORNER - 0.0009, GLASS, 0.00006)
glass.location = (0, -D/2, 0); glass.parent = pivot
glass.rotation_euler = (math.pi, 0, 0)  # face down when closed (towards the keyboard)
disp_y = -(CHIN + DISP_H / 2)    # from the hinge towards the far edge
display = plane("Display", DISP_W, DISP_H, 0.0035, DISPLAY, 0.00012)
display.location = (0, disp_y, 0); display.parent = pivot
display.rotation_euler = (math.pi, 0, 0)

def set_open(deg):
    pivot.rotation_euler = (math.radians(-deg), 0, 0)
    bpy.context.view_layer.update()

# --- Floor (shadow catcher), lights, world -------------------------------------------------------------------
bpy.ops.mesh.primitive_plane_add(size=3, location=(0, 0, 0))
floor = bpy.context.active_object; floor.is_shadow_catcher = True
world = bpy.data.worlds.new("World"); scene.world = world; world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.20, 0.21, 0.23, 1)
world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.35
def area(name, loc, size, energy, target=(0, 0, 0.05)):
    l = bpy.data.lights.new(name, "AREA"); l.shape = "RECTANGLE"; l.size = size[0]; l.size_y = size[1]; l.energy = energy
    o = bpy.data.objects.new(name, l); scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
    return o
area("Key", (-0.85, -0.15, 0.85), (0.9, 0.6), 16)
area("Fill", (0.85, -0.10, 0.40), (0.6, 0.6), 5)
area("Top", (0.0, 0.25, 1.2), (1.2, 0.8), 10)
area("Rim", (0.0, 0.7, 0.5), (0.8, 0.3), 9)

# --- Camera: along the open display's normal, framed with lens shift -----------------------------------------
set_open(OPEN_DEG)
mw = display.matrix_world
centre = mw @ Vector((0, 0, 0))
normal = (mw.to_3x3() @ Vector((0, 0, 1))).normalized()  # plane normal faces the viewer once open
if normal.y > 0: normal = -normal
cam_data = bpy.data.cameras.new("Camera"); cam_data.lens = 60; cam_data.sensor_width = 36; cam_data.sensor_fit = "HORIZONTAL"
cam_data.clip_start = 0.01
cam = bpy.data.objects.new("Camera", cam_data); scene.collection.objects.link(cam); scene.camera = cam
DIST = 0.95
cam.location = centre + normal * DIST
cam.rotation_euler = (-normal).to_track_quat("-Z", "Y").to_euler()
bpy.context.view_layer.update()

def view_xy(p):
    v = cam.matrix_world.inverted() @ p
    return v.x / -v.z, v.y / -v.z
pts = []
for deg in (0.0, OPEN_DEG):
    set_open(deg)
    for ob in (base, lid):
        pts += [view_xy(ob.matrix_world @ Vector(c)) for c in ob.bound_box]
set_open(OPEN_DEG)
xmax = max(abs(x) for x, _ in pts) * 1.06
ymin = min(y for _, y in pts) - xmax * 0.10   # room for the contact shadow
ymax = max(y for _, y in pts) + xmax * 0.05
cam_data.lens = 18 / xmax                     # half sensor (18 mm) maps to xmax
aspect = (2 * xmax) / (ymax - ymin)
scene.render.resolution_x = RES
scene.render.resolution_y = int(round(RES / aspect / 2) * 2)
cam_data.shift_y = ((ymin + ymax) / 2) / (2 * xmax)
bpy.context.view_layer.update()

# Display rectangle in image fractions (top-left origin) at the open pose.
def to_img(p):
    x, y = view_xy(p)
    return (x / (2 * xmax) + 0.5, 0.5 - (y - (ymin + ymax) / 2) / (ymax - ymin))
corners = [display.matrix_world @ Vector((sx * DISP_W / 2, sy * DISP_H / 2, 0)) for sx in (-1, 1) for sy in (-1, 1)]
xs, ys = zip(*[to_img(c) for c in corners])
rect = {"x": min(xs), "y": min(ys), "w": max(xs) - min(xs), "h": max(ys) - min(ys)}

# Smooth shading split at hard edges.
for ob in scene.objects:
    if ob.type == "MESH" and ob is not floor:
        bpy.context.view_layer.objects.active = ob
        for o in scene.objects: o.select_set(o is ob)
        try:
            bpy.ops.object.shade_smooth_by_angle(angle=math.radians(40))
        except Exception:
            pass

# --- Render settings ------------------------------------------------------------------------------------------
ENGINE = arg("--engine", "CYCLES")
if ENGINE == "EEVEE":
    # Fast path: no shadow catcher in Eevee, so the floor is hidden and the page draws the contact shadow.
    ids = [i.identifier for i in scene.render.bl_rna.properties["engine"].enum_items]
    scene.render.engine = "BLENDER_EEVEE" if "BLENDER_EEVEE" in ids else "BLENDER_EEVEE_NEXT"
    scene.eevee.taa_render_samples = SAMPLES
    # Screen-space ray tracing adds grain on the glossy aluminium at low samples; probes and the world are enough.
    if hasattr(scene.eevee, "use_raytracing"): scene.eevee.use_raytracing = False
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.42, 0.43, 0.46, 1)
    floor.hide_render = True
else:
    scene.render.engine = "CYCLES"
scene.cycles.device = "CPU"
scene.cycles.samples = SAMPLES
scene.cycles.use_denoising = True
scene.render.film_transparent = True
FMT = arg("--format", "WEBP")
scene.render.image_settings.file_format = FMT
scene.render.image_settings.color_mode = "RGBA"
if FMT == "WEBP": scene.render.image_settings.quality = arg("--quality", 82)
EXT = {"WEBP": "webp", "PNG": "png"}[FMT]
# render.yml also renders the scene range with -a after this script; keep that to one frame.
scene.frame_start = scene.frame_end = 1
scene.view_settings.view_transform = "AgX" if "AgX" in [i.identifier for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items] else "Filmic"
scene.render.resolution_percentage = 100
scene.cycles.max_bounces = 6

if SAVE:
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(SAVE))

out = bpy.path.abspath(OUT)
os.makedirs(out, exist_ok=True)
with open(os.path.join(out, "macbook.json"), "w") as f:
    json.dump({"width": scene.render.resolution_x, "height": scene.render.resolution_y, "frames": FRAMES, "openDeg": OPEN_DEG, "path": "frames/f_###." + EXT,
               "screen": {k: round(v, 5) for k, v in rect.items()}}, f, indent=1)
for i in range(FRAMES):
    if ONLY >= 0 and i != ONLY: continue
    t = i / (FRAMES - 1)
    set_open(OPEN_DEG * t)
    scene.render.filepath = os.path.join(out, "f_%03d.%s" % (i, EXT))
    bpy.ops.render.render(write_still=True)
print("MACBOOK_DONE", json.dumps(rect))
