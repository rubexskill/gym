"""Modell und Bewegungen für die App: python export.py <npz> <zielordner>
modell.bin: Punkte (int16, 0,1 mm-Raster), Normalen (int8), Muskelnummer, Kanten-Abstände, je 4 Knochen + Gewichte, Dreiecke.
bewegungen.json: je Übung 9 Zwischenbilder mit Lage und Drehung aller Knochen (int16) und den Geräten."""
import sys, json, base64
import numpy as np
from bilder import lade, ausschnitt
from bewegungen import U
from koerper import normalen
from muskeln import GRUPPEN
BILDER = 9
def quat(R):
    R = np.asarray(R); t = np.trace(R)
    q = np.array([1 + R[0, 0] - R[1, 1] - R[2, 2], 1 - R[0, 0] + R[1, 1] - R[2, 2], 1 - R[0, 0] - R[1, 1] + R[2, 2], 1 + t]); k = np.argmax(q)
    if k == 3: v = [R[2, 1] - R[1, 2], R[0, 2] - R[2, 0], R[1, 0] - R[0, 1], q[3]]
    elif k == 0: v = [q[0], R[0, 1] + R[1, 0], R[0, 2] + R[2, 0], R[2, 1] - R[1, 2]]
    elif k == 1: v = [R[0, 1] + R[1, 0], q[1], R[1, 2] + R[2, 1], R[0, 2] - R[2, 0]]
    else: v = [R[0, 2] + R[2, 0], R[1, 2] + R[2, 1], q[2], R[1, 0] - R[0, 1]]
    return np.array(v) / np.linalg.norm(v)
def glatt(l):
    for a, b in zip(l[:-1], l[1:]):
        if a @ b < 0: b *= -1
    return l
b64 = lambda a: base64.b64encode(np.asarray(a).tobytes()).decode()
if __name__ == '__main__':
    d, sk = lade(sys.argv[1]); aus = sys.argv[2]; V, F = d['V'], d['F']; n = len(V)
    # Knochen, die nichts tragen, raus
    W = d['W'].copy(); o = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, o, 1); w /= w.sum(1, keepdims=True); g = np.round(w * 255).astype(int); g[:, 0] += 255 - g.sum(1)
    N = normalen(V, [list(map(int, f)) for f in F]); T = np.concatenate([F[:, [0, 1, 2]], F[:, [0, 2, 3]]]).astype(np.uint32)
    # Dreiecke für den Grafikspeicher sortieren (nach Lage), Punkte in Reihenfolge der Nutzung
    r = np.argsort((V[T].mean(1)[:, 2] * 40).astype(int) * 1000 + (np.arctan2(*V[T].mean(1)[:, :2].T) * 40).astype(int), kind='stable'); T = T[r]; _, erst = np.unique(T.ravel(), return_index=True); folge = T.ravel()[np.sort(erst)]; neu = np.zeros(n, np.uint32); neu[folge] = np.arange(len(folge)); T = neu[T]; n = len(folge)
    assert n < 65536
    p = lambda a: a[folge]
    teile = [np.round(p(V) * 10000).astype('<i2'), np.zeros((n, 0), 'i1'), np.hstack([np.round(p(N) * 127), np.zeros((n, 1))]).astype('i1'), p(d['g'])[:, None].astype('u1'), np.clip(np.round(p(d['maske']) * 8000) + 128, 0, 255)[:, None].astype('u1'),
             p(d['stoff'])[:, None].astype('u1'), np.clip(np.round(p(d['saum']) * 8000) + 128, 0, 255)[:, None].astype('u1'), np.round(p(d['bauch']) * 255)[:, None].astype('u1'), np.round(p(d['furche']) * 255)[:, None].astype('u1'), np.zeros((n, 2), 'u1'), p(o).astype('u1'), p(g).astype('u1'), T.astype('<u2')]
    roh = b''.join([teile[0].tobytes() + b'\0' * (-len(teile[0].tobytes()) % 4), teile[2].tobytes(), np.hstack(teile[3:10]).astype('u1').tobytes(), teile[10].tobytes(), teile[11].tobytes(), teile[12].tobytes()])
    open(f'{aus}/modell.bin', 'wb').write(np.array([n, len(T) * 3], '<u4').tobytes() + roh)
    B = {}
    for id, inf in U.items():
        Q, P, G = [], [], []
        for u in np.linspace(0, 1, BILDER): h, ger = inf['fn'](sk, float(u)); R, p_ = h.fertig(); Q.append(np.array([quat(x) for x in R])); P.append(p_); G.append(ger)
        glatt(Q) if 0 else None
        Q = np.array(Q)
        for k in range(Q.shape[1]):
            for b in range(1, BILDER):
                if Q[b - 1, k] @ Q[b, k] < 0: Q[b, k] *= -1
        fest = lambda a: np.ptp(np.array(a), axis=0).max() < 1e-4
        ge = []
        for i, f in enumerate(G[0]):
            alle = [x[i] for x in G]; rd = lambda a: [round(float(x), 4) for x in np.ravel(a)]
            wert = lambda k: rd(alle[0][k]) if fest([a[k] for a in alle]) else rd([a[k] for a in alle])
            if f[0] == 'zyl': ge.append(['z', f[1], round(float(f[2]), 4), wert(3), wert(4)])
            elif f[0] == 'kugel': ge.append(['k', f[1], round(float(f[2]), 4), wert(3)])
            else:
                qs = [quat(a[4]) for a in alle]; ge.append(['b', f[1], rd(f[2]), wert(3), rd(qs[0]) if fest(qs) else rd(glatt(qs))])
        mi, gr = ausschnitt(d, sk, id)
        B[id] = dict(**({'ablauf': inf['ablauf']} if inf.get('ablauf', 'pendel') != 'pendel' else {}), az=inf['az'], hoch=inf['hoch'], dauer=inf['dauer'], bild=inf['bild'], mitte=[round(float(x), 3) for x in mi], groesse=round(float(gr), 3), q=b64(np.round(Q * 32767).astype('<i2')), p=b64(np.round(np.array(P) * 10000).astype('<i2')), geraete=ge)
    json.dump(dict(bilder=BILDER, knochen=sk.namen, ruhe=[[round(float(x), 4) for x in h] for h in sk.H], gruppen=GRUPPEN, uebungen=B), open(f'{aus}/bewegungen.json', 'w'), separators=(',', ':'))
    print(n, len(T))
