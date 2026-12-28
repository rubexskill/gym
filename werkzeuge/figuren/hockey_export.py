"""Hockey-Szenen für die App: python hockey_export.py <npz> <hockey.json> [ids…]
Je Bild: Drehung aller Knochen ohne Finger, Ort des Beckens, Schläger (Ort, Drehung), Ball (Ort, Größe) und wie sehr die Muskeln gerade arbeiten. Die Orte der übrigen Knochen rechnet die App aus.
Die Finger stehen nur zweimal drin: Faust und locker, dazu je Bild, wie fest die Hand zu ist."""
import sys, json, os
import numpy as np
from concurrent.futures import ProcessPoolExecutor
from bilder import lade
from export import quat, b64
from koerper import normalen
from spieler import *
import hockey
from pose import haut
def rechne(a):
    npz, id = a; d, sk = lade(npz); S = SZENEN[id].loese(sk); teile = [n for n in sk.namen if n[:-2].rsplit('_', 1)[0] not in ('index', 'middle', 'ring', 'pinky', 'thumb') and n != 'Root']; Q, P, G, B, K, F = [], [], [], [], [], []; pts = []
    for i in range(S.n):
        h = S.bild(sk, i); h.fertig(); Q.append([quat(h.R[sk.i[n]]) for n in teile]); P.append(h.p[sk.i['pelvis']]); k, dd, w, n = h.S; G.append([*k, *quat(np.stack([w, n, -dd], 1))]); B.append(h.ball if h.ball is not None else [0, 0, 0, 0]); K.append([h.faust[0], h.faust[1], S.wert('kraft', i / S.n)])
        if i % 6 == 0: R, p = h.fertig(); pts.append(haut(d['V'][::23], d['W'][::23], sk.H, R, p)); pts.append(np.array([k, k + w * .07, k - dd * LANG])); pts += [v(h.ball[:3])[None]] if h.ball is not None and h.ball[3] > .5 and np.linalg.norm(h.ball[:3] - k) < .30 else []
    def halb(q):
        q = np.array(q)
        for j in range(1, len(q)): u = (q[j - 1] * q[j]).sum(-1, keepdims=True) < 0; q[j] = np.where(u, -q[j], q[j])
        return q
    Q = halb(Q); G = np.array(G); G[:, 3:] = halb(G[:, 3:]); az, ho = np.radians(S.az), np.radians(S.hoch); q = v([np.cos(az), np.sin(az), 0]); b = v([np.sin(az) * np.cos(ho), -np.cos(az) * np.cos(ho), np.sin(ho)]); o = np.cross(b, q); pts = np.vstack(pts); x, y = pts @ q, pts @ o
    # Ausschnitt mit echter Perspektive: alles, was sich bewegt, passt ins Bild
    mi, gr = q * (x.max() + x.min()) / 2 + o * (y.max() + y.min()) / 2 + b * (pts @ b).mean(), 2.
    for _ in range(12): ab = gr * 85 / 36; f = ab / (ab - (pts - mi) @ b); px, py = (pts - mi) @ q * f, (pts - mi) @ o * f; mi = mi + q * (px.max() + px.min()) / 2 + o * (py.max() + py.min()) / 2; gr = max(np.ptp(px), np.ptp(py)) * 1.06 * S.zoom
    x, y = px, py
    return id, dict(dauer=S.dauer, bilder=S.n, az=S.az, hoch=S.hoch, mitte=[round(float(a), 3) for a in mi], groesse=round(float(gr), 3), breit=round(float(np.ptp(x)), 2), hochkant=round(float(np.ptp(y)), 2), **({'linien': S.linien, 'weg': [[round(float(a), 4) for a in S.weg(i / S.n)] for i in range(S.n + 1)]} if S.linien else {}),
        q=b64(np.round(Q * 32767).astype('<i2')), p=b64(np.round(np.array(P) * 10000).astype('<i2')), s=b64(np.hstack([np.round(G[:, :3] * 10000), np.round(G[:, 3:] * 32767)]).astype('<i2')), ball=b64(np.round(np.array(B) * 8000).clip(-32767, 32767).astype('<i2')), kraft=b64(np.round(np.array(K) * 255).astype('u1')))
def finger(npz):
    d, sk = lade(npz); aus = {}
    for name, zu in (('faust', 1.), ('locker', .35)):
        h = Spieler(sk); R = {}
        for se in 'lr':
            Rh = h.R[sk.i['hand_' + se]] if h.R[sk.i['hand_' + se]] is not None else np.eye(3); h.folge('lowerarm_' + se, np.eye(3)); h.folge('hand_' + se, np.eye(3)); h.finger(se, zu, np.eye(3))
        aus[name] = {n: [round(float(x), 4) for x in quat(h.R[sk.i[n]])] for n in sk.namen if n[:-2].rsplit('_', 1)[0] in ('index', 'middle', 'ring', 'pinky', 'thumb')}
    return aus
if __name__ == '__main__':
    npz, ziel = sys.argv[1:3]; ids = sys.argv[3:] or list(SZENEN); alt = json.load(open(ziel))['szenen'] if sys.argv[3:] and os.path.exists(ziel) else {}
    with ProcessPoolExecutor(4) as ex: neu = dict(ex.map(rechne, [(npz, i) for i in ids]))
    d, sk = lade(npz); teile = [n for n in sk.namen if n[:-2].rsplit('_', 1)[0] not in ('index', 'middle', 'ring', 'pinky', 'thumb') and n != 'Root']
    sz = {**alt, **neu}; json.dump(dict(namen=sk.namen, teile=teile, eltern=[int(e) for e in sk.eltern], schlaeger=dict(lang=LANG, haken=HAKEN, halb=HALB, dicke=DICKE), ball=BALL, finger=finger(npz), szenen={k: sz[k] for k in SZENEN if k in sz}), open(ziel, 'w'), separators=(',', ':'))
    print(os.path.getsize(ziel) // 1024, 'KB', list(sz))
