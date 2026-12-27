"""Setzt den Athleten zusammen: Grundform + glatter Kopf + Muskelrelief. Ergebnis: npz für Bilder (fein) und App (grob)."""
import sys, os
import numpy as np
import modell, muskeln

def nachbarn(n, fl):
    e = np.concatenate([np.stack([np.array([f[i] for f in fl if len(f) == k]) for i in range(k)], 1)[:, [a, (a + 1) % k]] for k in (3, 4) if any(len(f) == k for f in fl) for a in range(k)])
    e = np.concatenate([e, e[:, ::-1]]); e = np.unique(e, axis=0)
    return e
def glaette(V, e, wo, runden, staerke=.6):
    n = np.bincount(e[:, 0], minlength=len(V)).clip(1)
    for _ in range(runden):
        m = np.stack([np.bincount(e[:, 0], V[e[:, 1], k], len(V)) / n for k in range(3)], 1)
        V = V + (m - V) * (wo * staerke)[:, None]
    return V
def normalen(V, fl):
    N = np.zeros_like(V)
    for k in (3, 4):
        F = np.array([f for f in fl if len(f) == k])
        if not len(F): continue
        n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]) if k == 3 else np.cross(V[F[:, 2]] - V[F[:, 0]], V[F[:, 3]] - V[F[:, 1]])
        for i in range(k): np.add.at(N, F[:, i], n)
    return N / np.linalg.norm(N, axis=1, keepdims=True).clip(1e-9)
def stufe(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def kopf_innen(P):
    """Puppenkopf als Rechenform (negativ = innen): Schädel, Gesicht und Hals, weich verschmolzen."""
    el = lambda c, r: (np.linalg.norm((P - c) / r, axis=1) - 1) * min(r)
    a = el(np.array([0, -.040, 1.727]), np.array([.0755, .0955, .0790])); b = el(np.array([0, -.092, 1.668]), np.array([.0560, .0600, .0690]))
    h0, h1 = np.array([0, -.004, 1.50]), np.array([0, -.044, 1.68]); t = np.clip((P - h0) @ (h1 - h0) / ((h1 - h0) @ (h1 - h0)), 0, 1); n = np.linalg.norm(P - h0 - t[:, None] * (h1 - h0), axis=1) - .0525
    w = lambda p, q, k: -k * np.logaddexp(-p / k, -q / k)
    return w(w(a, b, .010), n, .0045)

def kopf_neu(V, W, fl, ik, ih):
    """Kopf oberhalb des Halses abschneiden und durch Ringe der glatten Form ersetzen, Naht auf Naht."""
    schnitt = 1.572 + .42 * V[:, 1]
    fl = [f for f in fl if not all(V[i, 2] > schnitt[i] for i in f)]
    k = {(a, b) for f in fl for a, b in zip(f, f[1:] + f[:1])}
    nach = {b: a for (a, b) in k if (b, a) not in k and V[a, 2] > 1.4}
    a = next(iter(nach)); ring = [a]
    while nach[ring[-1]] != a: ring.append(nach[ring[-1]])
    P0 = V[ring]; c0 = np.array([0, P0[:, 1].mean(), P0[:, 2].mean()]); n = len(ring)
    w = np.arctan2(P0[:, 0], -(P0[:, 1] - c0[1]))
    # Winkel gleichmäßiger verteilen, je weiter oben
    ziel = np.unwrap(w); sinn = np.sign(ziel[-1] - ziel[0]); gleich = ziel[0] + sinn * 2 * np.pi * np.arange(n) / n; gleich += (ziel - gleich).mean()
    neig = np.polyfit(P0[:, 1], P0[:, 2], 1)[0]
    ringe, Wn = [ring], []
    top = 1.8055; T = np.linspace(0, 1, 33)[1:-1]; T = np.where(T < .6, T * 1.1, .66 + .34 * np.sin((T - .6) / .4 * np.pi / 2))
    for q, t in enumerate(T):
        z = c0[2] + (top - c0[2]) * t; cy = c0[1] + (-.045 - c0[1]) * min(1, t * 2.8); ne = neig * max(0, 1 - t * 1.6)
        ww = ziel + (gleich - ziel) * min(1, t * 2); D = np.stack([np.sin(ww), -np.cos(ww), -np.cos(ww) * ne], 1); D /= np.linalg.norm(D, axis=1, keepdims=True)
        o = np.array([0, cy, z]); lo, hi = np.zeros(n), np.full(n, .16)
        for _ in range(24): mi = (lo + hi) / 2; d = kopf_innen(o + D * mi[:, None]) < 0; lo = np.where(d, mi, lo); hi = np.where(d, hi, mi)
        X = o + D * lo[:, None]; m = max(0, 1 - (q + 1) / 3)
        r0 = np.linalg.norm(P0 - c0, axis=1); X = X * (1 - m) + (o + D * r0[:, None]) * m
        i = len(V); V = np.vstack([V, X]); g = np.zeros((n, W.shape[1])); h = float(stufe(np.array(z), 1.57, 1.64)); g[:, ik] = h; g[:, ih] = 1 - h; W = np.vstack([W, g]); ringe.append(list(range(i, i + n)))
    i = len(V); V = np.vstack([V, [0, -.045, top]]); g = np.zeros((1, W.shape[1])); g[0, ik] = 1; W = np.vstack([W, g])
    for a, b in zip(ringe[:-1], ringe[1:]):
        for j in range(n): l = (j + 1) % n; fl.append([a[j], a[l], b[l], b[j]])
    for j in range(n): fl.append([ringe[-1][j], ringe[-1][(j + 1) % n], i])
    return V, W, fl

def verfeinere(V, W, fl, extra=()):
    """Catmull-Clark: aus jeder Fläche werden vier. Liefert auch glatte Gewichte."""
    F3 = [f for f in fl]; n = len(V)
    A = [V, W, *extra]
    kanten = {}; paare = []; kf = []
    for fi, f in enumerate(F3):
        for a, b in zip(f, f[1:] + f[:1]):
            s = (a, b) if a < b else (b, a)
            if s not in kanten: kanten[s] = len(paare); paare.append(s); kf.append([])
            kf[kanten[s]].append(fi)
    P = np.array(paare); m = len(P)
    flink = np.array([x[0] for x in kf]); frecht = np.array([x[1] if len(x) > 1 else x[0] for x in kf]); rand = np.array([len(x) < 2 for x in kf])
    neu = []
    for X in A:
        FM = np.stack([X[f].mean(0) for f in F3])
        KM = (X[P[:, 0]] + X[P[:, 1]]) / 2
        K = np.where(rand[:, None], KM, (KM * 2 + FM[flink] + FM[frecht]) / 4)
        val = np.bincount(P.ravel(), minlength=n).clip(1)
        KS = np.stack([np.bincount(P.ravel(), np.repeat(KM[:, c], 2), n) for c in range(X.shape[1])], 1) / val[:, None]
        idx = np.concatenate([np.array(f) for f in F3]); wh = np.repeat(np.arange(len(F3)), [len(f) for f in F3]); fv = np.bincount(idx, minlength=n).clip(1)
        FS = np.stack([np.bincount(idx, FM[wh, c], n) for c in range(X.shape[1])], 1) / fv[:, None]
        E = (FS + 2 * KS + (val[:, None] - 3) * X) / val[:, None]
        rp = np.zeros(n, bool); rp[P[rand].ravel()] = True
        E[rp] = X[rp]
        neu.append(np.concatenate([E, K, FM]))
    aus = []
    for fi, f in enumerate(F3):
        k = [n + kanten[(a, b) if a < b else (b, a)] for a, b in zip(f, f[1:] + f[:1])]
        for i in range(len(f)): aus.append([f[i], k[i], n + m + fi, k[i-1]])
    return neu, aus

def baue():
    v, fl, fg = modell.lade(); sk = modell.skelett(v); namen = list(sk)
    W = modell.gewichte(namen)[:modell.KOERPER]; V = v[:modell.KOERPER]
    fl = [f for f, g in zip(fl, fg) if g == 'body']
    V, W, fl = kopf_neu(V, W, fl, namen.index('head'), namen.index('neck_01'))
    # unbenutzte Punkte entfernen
    ben = np.unique(np.concatenate([np.array(f) for f in fl])); neu = -np.ones(len(V), int); neu[ben] = np.arange(len(ben))
    V, W = V[ben], W[ben]; fl = [[int(neu[i]) for i in f] for f in fl]
    e = nachbarn(len(V), fl)
    V = glaette(V, e, stufe(V[:, 2], 1.50, 1.54) * (1 - stufe(V[:, 2] - V[:, 1] * .4, 1.60, 1.64)), 8)
    # Hose: Po-Falte und Schritt glätten
    hose = stufe(V[:, 2], .80, .86) * (1 - stufe(V[:, 2], .98, 1.02)) * (1 - stufe(np.abs(V[:, 0]), .035, .075))
    V = glaette(V, e, hose, 45)
    # Brustwarzen und Nabel weg
    V = glaette(V, e, stufe(V[:, 2], 1.27, 1.29) * (1 - stufe(V[:, 2], 1.36, 1.38)) * (V[:, 1] < -.05) * (np.abs(V[:, 0]) < .19), 5)
    V = glaette(V, e, stufe(V[:, 2], 1.03, 1.05) * (1 - stufe(V[:, 2], 1.14, 1.16)) * (V[:, 1] < -.05) * (np.abs(V[:, 0]) < .04), 12)
    # Füße ersetzen: Laufschuh als eigene glatte Form
    fl = [f for f in fl if not all(V[i, 2] < .066 for i in f)]
    for seite, n in ((1, 'l'), (-1, 'r')):
        S, SF = schuh(sk); S = S * [seite, 1, 1]; SW = np.zeros((len(S), W.shape[1])); z = stufe(-S[:, 1], .125, .165)
        SW[:, namen.index('foot_' + n)] = 1 - z; SW[:, namen.index('ball_' + n)] = z
        fl += [[i + len(V) for i in (f if seite > 0 else f[::-1])] for f in SF]; V = np.vstack([V, S]); W = np.vstack([W, SW])
    ben = np.unique(np.concatenate([np.array(f) for f in fl])); neu = -np.ones(len(V), int); neu[ben] = np.arange(len(ben))
    V, W = V[ben], W[ben]; fl = [[int(neu[i]) for i in f] for f in fl]
    return V, W, fl, sk, namen

def schuh(sk):
    """Schuh aus Querschnitten von der Ferse bis zur Spitze. Sohle steht leicht über."""
    mx = sk['foot_l']['kopf'][0] + .002
    #      y     Mitte  halbe Breite  Höhe
    Q = [(.062, -.002, .012, .050), (.056, -.002, .028, .070), (.040, -.002, .037, .088), (.015, -.001, .041, .098), (-.015, 0, .042, .100), (-.045, .001, .043, .092), (-.075, .003, .045, .078),
         (-.105, .005, .049, .066), (-.140, .006, .052, .057), (-.175, .004, .050, .049), (-.205, .001, .043, .042), (-.225, -.003, .031, .034), (-.236, -.005, .014, .024)]
    n, V, F = 28, [], []
    for y, c, b, h in Q:
        for i in range(n):
            w = 2 * np.pi * i / n; cx, cz = np.cos(w), np.sin(w)
            x = b * np.sign(cx) * abs(cx) ** .75; z = np.sign(cz) * abs(cz) ** (.95 if cz > 0 else .45)
            hoch = h * .42 + (h * .58 * z if z > 0 else h * .42 * z)
            spitze = .006 * stufe(-y, .18, .236)
            V.append([mx + c + x * (1 - .10 * max(z, 0)), y, hoch * (1 - spitze / h) + spitze])
    for q in range(len(Q) - 1):
        for i in range(n): j = (i + 1) % n; F.append([q * n + j, q * n + i, (q + 1) * n + i, (q + 1) * n + j])
    for q, um in ((0, 0), (len(Q) - 1, 1)):
        k = len(V); V.append(np.mean(V[q * n:q * n + n], 0))
        for i in range(n): j = (i + 1) % n; F.append([q * n + i, q * n + j, k] if not um else [q * n + j, q * n + i, k])
    return np.array(V), F

def relief(V, fl, sk, tief=.0022, hoch=.0042):
    g, nr, bauch, furche, maske = muskeln.karte(V, sk)
    N = normalen(V, fl)
    sanft = 1 - .65 * stufe(np.abs(V[:, 0]), .30, .5)          # am Unterarm feiner
    e = nachbarn(len(V), fl)
    h = (bauch * hoch - furche * tief) * sanft
    h = glaette(np.repeat(h[:, None], 3, 1), e, np.ones(len(V)), 3)[:, 0]
    V = V + N * h[:, None]
    stoff = kleidung(V)
    a = stoff_maske = np.clip(stoff[1] / .004, 0, 1)
    innen = stufe(V[:, 2], .77, .82) * (1 - stufe(V[:, 2], .885, .92)) * (1 - stufe(np.abs(V[:, 0]), .055, .10))
    V = V + N * (a * np.where(stoff[0] == 1, .0045 + .014 * innen, .0))[:, None]
    return V, g, nr, bauch, furche, maske, stoff[0], stoff[1]

def kleidung(V):
    """0 = Haut, 1 = Hose, 2 = Schuh, 3 = Sohle. Dazu der Abstand zum Saum (außen negativ), damit Kanten scharf werden."""
    x, y, z = np.abs(V[:, 0]), V[:, 1], V[:, 2]
    bund = 1.012 - .018 * np.exp(-(x / .07) ** 2) * (y < 0)
    hose = np.where(x < .28, np.minimum(bund - z, z - (.745 + .02 * (x - .1) / .1)), -1)
    schuh = .112 - z
    sohle = .017 - z
    a = np.where(hose > -.02, 1, np.where(sohle > 0, 3, np.where(schuh > -.02, 2, 0)))
    return a, np.where(a == 1, hose, np.where(a == 3, sohle, np.where(a == 2, schuh, -1)))

if __name__ == '__main__':
    ziel = sys.argv[1]
    V, W, fl, sk, namen = baue()
    for name, stufen in (('app', 1), ('fein', 2)):
        X, Y, F = V, W, fl
        for _ in range(stufen): (X, Y), F = verfeinere(X, Y, F)
        X, g, nr, bauch, furche, maske, stoff, saum = relief(X, F, sk)
        print(name, X.shape, len(F), np.bincount(g))
        np.savez(f'{ziel}/{name}.npz', V=X, W=Y, F=np.array(F), g=g, nr=nr, bauch=bauch, furche=furche, maske=maske, stoff=stoff, saum=saum, namen=namen,
                 kopf=np.array([sk[n]['kopf'] for n in namen]), ende=np.array([sk[n]['ende'] for n in namen]), eltern=np.array([namen.index(sk[n]['eltern']) if sk[n]['eltern'] in namen else -1 for n in namen]))
