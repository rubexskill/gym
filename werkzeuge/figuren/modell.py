"""Körpermodell aus dem MakeHuman-Grundnetz (CC0): Form mischen, Skelett und Gewichte lesen.
Pfad zu den MakeHuman-Daten (Ordner mpfb2 aus dem PyPI-Paket `anny`) in der Umgebungsvariable MPFB2."""
import gzip, json, os
import numpy as np

D = os.environ['MPFB2']
KOERPER = 13380   # Punkte 0..13379 sind die Haut, der Rest Hilfsflächen

def ziel(name):
    """Formziel: verschiebt einzelne Punkte."""
    v = np.zeros((19158, 3))
    with gzip.open(f'{D}/targets/{name}.target.gz', 'rt') as f:
        for z in f:
            t = z.split()
            if len(t) == 4 and not z.startswith('#'): v[int(t[0])] = [float(x) for x in t[1:]]
    return v

def lade():
    v, fl, gruppe, fg = [], [], '', []
    for z in open(f'{D}/3dobjs/base.obj'):
        t = z.split()
        if not t: continue
        if t[0] == 'v': v.append([float(x) for x in t[1:4]])
        elif t[0] == 'g': gruppe = t[1]
        elif t[0] == 'f': fl.append([int(x.split('/')[0]) - 1 for x in t[1:]]); fg.append(gruppe)
    v = np.array(v)
    m = 'macrodetails/'
    for name, w in [(m+'caucasian-male-young', .34), (m+'african-male-young', .33), (m+'asian-male-young', .33),
                    (m+'universal-male-young-maxmuscle-averageweight', .62), (m+'universal-male-young-averagemuscle-averageweight', .28), (m+'universal-male-young-averagemuscle-minweight', .10),
                    (m+'proportions/male-young-maxmuscle-averageweight-idealproportions', .75)]:
        v = v + w * ziel(name)
    v = v * .1
    v = np.stack([v[:, 0], -v[:, 2], v[:, 1]], 1)   # z nach oben, Blick nach -y
    v[:, 2] -= v[:KOERPER, 2].min()
    v *= 1.80 / v[:KOERPER, 2].max()
    return v, fl, fg

def skelett(v):
    r = json.load(open(f'{D}/rigs/standard/rig.game_engine.json'))
    g = json.load(open(f'{D}/mesh_metadata/basemesh_vertex_groups.json'))
    def ort(e):
        if e.get('strategy') == 'CUBE':
            a, b = g[e['cube_name']][0]; return v[a:b+1].mean(0)
        if e.get('strategy') == 'VERTEX': return v[e['vertex_index']]
        if e.get('strategy') == 'MEAN': return v[e['vertex_indices']].mean(0)
        raise ValueError(e)
    return {n: dict(kopf=ort(b['head']), ende=ort(b['tail']), eltern=b['parent']) for n, b in r.items()}

def gewichte(namen):
    w = json.load(open(f'{D}/rigs/standard/weights.game_engine.json'))['weights']
    W = np.zeros((19158, len(namen)))
    for i, n in enumerate(namen):
        for a, x in w.get(n, []): W[a, i] = x
    s = W.sum(1, keepdims=True); s[s == 0] = 1
    return W / s
