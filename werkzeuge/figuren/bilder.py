"""Bilder rechnen: python bilder.py <npz> <ausgabe> [vorschau|fertig] [ids…]"""
import sys, json, os, warnings; warnings.filterwarnings('ignore')
import numpy as np, bpy
from mathutils import Vector, Matrix
from pose import Skelett, haut, dreh, ein
from bewegungen import U
import hockey
from muskeln import GRUPPEN
hier = os.path.dirname(os.path.abspath(__file__))
MAT = dict(stahl=((.62, .63, .66), .28, 1), scheibe=((.030, .031, .036), .50, 0), scheibenring=((.085, .087, .095), .45, 0), polster=((.040, .041, .048), .55, 0), gestell=((.13, .133, .145), .42, .5), seil=((.10, .10, .11), .5, 0), griff=((.045, .045, .05), .6, 0), holz=((.20, .15, .105), .6, 0), ball=((.055, .056, .065), .6, 0), matte=((.050, .055, .072), .8, 0), band=((.75, .28, .05), .5, 0), schlaeger=((.62, .64, .68), .35, 0), schlaegergriff=((.05, .30, .75), .6, 0), hockeyball=((.90, .90, .88), .4, 0))
def lade(npz):
    d = np.load(npz); return d, Skelett(d['namen'], d['kopf'], d['ende'], d['eltern'])
def material(name, farbe, rau, metall):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*farbe, 1); b.inputs['Roughness'].default_value = rau; b.inputs['Metallic'].default_value = metall; return m
def hautmaterial(leucht):
    m = bpy.data.materials.new('haut'); m.use_nodes = True; nt = m.node_tree; b = nt.nodes['Principled BSDF']; b.inputs['Roughness'].default_value = .46; b.inputs['Sheen Weight'].default_value = .15
    def attr(n): a = nt.nodes.new('ShaderNodeAttribute'); a.attribute_name = n; return a
    f, g = attr('farbe'), attr('glut'); nt.links.new(f.outputs['Color'], b.inputs['Base Color']); nt.links.new(g.outputs['Color'], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = leucht; return m
def weich(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
GRUEN = np.array([.012, .52, .075]); GRUEN2 = np.array([.018, .20, .060])
def farben(d, muskeln):
    ma = weich(d['maske'], -.0012, .0018)[:, None]; n = len(d['g']); st = weich(d['saum'], 0, .0025)[:, None]; stoff = d['stoff']
    k = np.array([muskeln.get(x, 0) for x in GRUPPEN])[d['g']][:, None]
    grund = np.array([.135, .139, .156]) * (1 - ma) + np.array([.190, .195, .215]) * ma
    S = np.array([[0, 0, 0], [.012, .013, .016], [.016, .017, .021], [.22, .22, .24]])[stoff]; grund = grund * (1 - st) + S * st
    an = ma * (k > 0); hell = np.where(k >= 1, 1, 0); g = GRUEN * hell + GRUEN2 * (1 - hell); tief = .72 + .28 * d['bauch'][:, None]
    return grund * (1 - an) + g * an * tief, g * an * tief * np.where(k >= 1, .62, .16)
def szene(px, proben):
    bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene; r = sc.render; r.engine = 'CYCLES'; sc.cycles.samples = proben; sc.cycles.use_denoising = True; sc.cycles.max_bounces = 4; r.resolution_x = r.resolution_y = px; r.film_transparent = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Punchy'; r.use_persistent_data = True
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.36, .39, .46, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .55; return sc
def licht(sc, ort, ziel, kraft, groesse, farbe=(1, 1, 1)):
    l = bpy.data.lights.new('l', 'AREA'); l.energy = kraft; l.size = groesse; l.color = farbe; o = bpy.data.objects.new('l', l); o.location = ort; o.rotation_euler = (Vector(ziel) - Vector(ort)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o)
def geraet(sc, form, mats):
    if form[0] == 'zyl':
        _, f, r, a, b = form; bpy.ops.mesh.primitive_cylinder_add(vertices=48 if r > .03 else 20, radius=r, depth=np.linalg.norm(b - a), location=(a + b) / 2); o = bpy.context.object; o.rotation_euler = Vector(b - a).to_track_quat('Z', 'Y').to_euler(); kante = min(.006, r * .3, np.linalg.norm(b - a) * .3)
    elif form[0] == 'box':
        _, f, g, m, R = form; bpy.ops.mesh.primitive_cube_add(size=1); o = bpy.context.object; o.data.transform(Matrix.Diagonal((*g, 1))); o.matrix_world = Matrix.Translation(m) @ Matrix(R.tolist()).to_4x4(); kante = min(.022 if f == 'polster' else .008, min(g) * .42)
    else: _, f, r, m = form; bpy.ops.mesh.primitive_uv_sphere_add(segments=48, ring_count=24, radius=r, location=m); o = bpy.context.object; kante = 0
    o.data.shade_smooth()
    if kante: mo = o.modifiers.new('b', 'BEVEL'); mo.width = kante; mo.segments = 3; mo.limit_method = 'ANGLE'; mo.harden_normals = True
    o.data.materials.append(mats[f]); return o
def rechne(d, sk, id, u, datei, px, proben, muskeln, rahmen=None):
    inf = U[id]; h, ger = inf['fn'](sk, u); R, p = h.fertig(); V = haut(d['V'], d['W'], sk.H, R, p)
    sc = szene(px, proben); m = bpy.data.meshes.new('k'); m.from_pydata(V.tolist(), [], d['F'].tolist()); m.shade_smooth(); o = bpy.data.objects.new('k', m); sc.collection.objects.link(o)
    f, g = farben(d, muskeln)
    for n, x in (('farbe', f), ('glut', g)): a = m.color_attributes.new(n, 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.hstack([x, np.ones((len(x), 1))]).ravel())
    m.materials.append(hautmaterial(1.0)); mats = {k: material(k, *x) for k, x in MAT.items()}
    for form in ger: geraet(sc, form, mats)
    bpy.ops.mesh.primitive_plane_add(size=30, location=(0, 0, -.0145 if any(x[1] == 'matte' and x[2][2] < .02 for x in ger) else 0)); bpy.context.object.is_shadow_catcher = True
    az, ho = np.radians(inf['az']), np.radians(inf['hoch']); blick = np.array([np.sin(az) * np.cos(ho), -np.cos(az) * np.cos(ho), np.sin(ho)]); c, s = rahmen
    k = bpy.data.cameras.new('c'); k.lens = 85; k.sensor_width = 36; ab = s * 85 / 36; co = bpy.data.objects.new('c', k); co.location = c + blick * ab; co.rotation_euler = Vector(-blick).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(co); sc.camera = co
    q = np.array([np.cos(az), np.sin(az), 0]); vo = np.array([np.sin(az), -np.cos(az), 0])
    licht(sc, c + vo * 1.6 - q * 1.7 + [0, 0, 2.3], c, 105, 1.3); licht(sc, c - vo * 1.9 + q * 1.5 + [0, 0, 1.7], c, 150, .8, (.72, .84, 1)); licht(sc, c - vo * 1.6 - q * 2.0 + [0, 0, .9], c, 60, .8, (.8, .9, 1)); licht(sc, c + vo * 2.2 + q * 1.8 + [0, 0, .5], c, 16, 2)
    sc.render.filepath = datei; bpy.ops.render.render(write_still=True); return h.warn
def ausschnitt(d, sk, id):
    """Bildmitte und Größe so, dass Körper und Geräte in beiden Endlagen hineinpassen (lange Stangen dürfen anschneiden)."""
    inf = U[id]; az, ho = np.radians(inf['az']), np.radians(inf['hoch']); q = np.array([np.cos(az), np.sin(az), 0]); b = np.array([np.sin(az) * np.cos(ho), -np.cos(az) * np.cos(ho), np.sin(ho)]); o = np.cross(b, q); P = []
    for u in (0, .5, 1):
        h, ger = inf['fn'](sk, u); R, p = h.fertig(); P.append(haut(d['V'][::9], d['W'][::9], sk.H, R, p))
        for x in ger:
            if x[1] in ('scheibe', 'polster', 'griff', 'ball', 'holz', 'hockeyball', 'schlaeger') and x[0] != 'zyl': P.append(np.clip(np.atleast_2d(x[3]), -2.1 if id.startswith('hockey_') else -.9, 2.0))
            if x[1] in ('hockeyball', 'schlaeger') and x[0] == 'kugel': P.append(np.atleast_2d(x[3]) - [0, 0, .11])
            if x[0] == 'zyl' and x[1] == 'scheibe': P.append(np.clip(np.stack([x[3], x[4]]), -.80, 2.2) + [0, 0, x[2] * .8]); P.append(np.clip(np.stack([x[3], x[4]]), -.80, 2.2) - [0, 0, x[2] * .8])
            if x[0] == 'zyl' and x[1] == 'stahl' and id in ('klimmzuege', 'beinheben'): P.append(np.clip(np.stack([x[3], x[4]]), -.5, 2.4))
    P = np.vstack(P); a, c = P @ q, P @ o; mi = q * (a.max() + a.min()) / 2 + o * (c.max() + c.min()) / 2 + b * (P @ b).mean(); return mi, max(np.ptp(a), np.ptp(c)) * 1.13 * inf['zoom']
if __name__ == '__main__':
    d, sk = lade(sys.argv[1]); aus, art = sys.argv[2:4]; ids = sys.argv[4:] or [x for x in U if not x.startswith('hockey_')]; os.makedirs(aus, exist_ok=True); fertig = art == 'fertig'
    ub = {x['id']: x for x in json.load(open(f'{hier}/../../daten/uebungen.json'))['uebungen']} if os.path.exists(f'{hier}/../../daten/uebungen.json') else {}
    for id in ids:
        ra = ausschnitt(d, sk, id); mu = ub.get(id, {}).get('muskeln', {})
        for u in (0, 1): w = rechne(d, sk, id, u, f'{aus}/{id}-{u}.png', 680 if fertig else 300, 48 if fertig else 6, mu, ra); w and print(id, u, w, flush=True)
