"""Haltungen: Becken und Rücken direkt, Arme und Beine über Zielpunkte (Hand am Griff, Fuß am Boden). Links = +x, Blick nach -y, Meter."""
import numpy as np

def ein(v): v = np.asarray(v, float); return v / max(np.linalg.norm(v), 1e-9)
def dreh(achse, grad):
    a = ein(achse); w = np.radians(grad); K = np.array([[0, -a[2], a[1]], [a[2], 0, -a[0]], [-a[1], a[0], 0]])
    return np.eye(3) + np.sin(w) * K + (1 - np.cos(w)) * K @ K
def rahmen(d, n):
    d = ein(d); n = ein(n - np.dot(n, d) * d); return np.stack([d, n, np.cross(d, n)], 1)
X, Y, Z = np.eye(3)

class Skelett:
    def __init__(s, namen, kopf, ende, eltern):
        s.namen = list(namen); s.i = {n: k for k, n in enumerate(s.namen)}; s.H = np.array(kopf); s.eltern = list(eltern); s.H0 = s.H.copy()
        s.hand = {}
        for se in 'lr':
            h = lambda n: s.H[s.i[f'{n}_{se}']]
            f = ein(h('middle_01') - h('hand')); a = h('index_01') - h('pinky_01'); a = ein(a - a @ f * f); p = np.cross(f, a)
            spitze = h('middle_03') - h('middle_01')
            if spitze @ p < 0: p = -p
            s.hand[se] = dict(f=f, a=a, p=p, R=np.stack([f, a, p], 1), lang=np.linalg.norm(h('middle_01') - h('hand')))
    def __getitem__(s, n): return s.H[s.i[n]]

class Haltung:
    def __init__(s, sk, becken=(0, 0, .955), neigung=0, drehung=0, kipp=0, rund=0, twist=0, seit=0, kopf=0, kopfdreh=0):
        """neigung: Oberkörper samt Becken nach vorn. rund: Rücken zusätzlich beugen (+) oder strecken (-)."""
        s.sk = sk; n = len(sk.namen); s.R = [np.eye(3)] * n; s.p = [None] * n; s.warn = []
        B = dreh(Z, drehung) @ dreh(Y, kipp) @ dreh(X, neigung)
        mitte = (sk['thigh_l'] + sk['thigh_r']) / 2
        s.setze('pelvis', B, np.array(becken) + B @ (sk['pelvis'] - mitte)); s.setze('Root', np.eye(3), sk['Root'])
        R = B
        for k, a in (('spine_01', .3), ('spine_02', .35), ('spine_03', .35)):
            R = R @ dreh(Z, twist * a) @ dreh(Y, seit * a) @ dreh(X, rund * a); s.folge(k, R)
        s.brust = R
        for se in 'lr': s.folge('thigh_' + se, B)
        R = R @ dreh(X, kopf * .5) @ dreh(Z, kopfdreh * .4); s.folge('neck_01', R); s.folge('head', R @ dreh(X, kopf * .5) @ dreh(Z, kopfdreh * .6))
        for se in 'lr': s.schulter(se, 0, 0)
    def setze(s, n, R, p): k = s.sk.i[n]; s.R[k] = R; s.p[k] = p
    def ort(s, n, punkt):
        k = s.sk.i[n]; return s.p[k] + s.R[k] @ (np.asarray(punkt) - s.sk.H[k])
    def folge(s, n, R):
        k = s.sk.i[n]; e = s.sk.namen[s.sk.eltern[k]]; s.setze(n, R, s.ort(e, s.sk.H[k]))
    def schulter(s, se, hoch, vor):
        """Schlüsselbein: hoch und nach vorn, in Grad."""
        v = 1 if se == 'l' else -1
        s.folge('clavicle_' + se, s.brust @ dreh(Y, -v * hoch) @ dreh(Z, -v * vor)); s.folge('upperarm_' + se, s.brust)
    # ── zwei Knochen auf ein Ziel ─────────────────────────────
    def _kette(s, a, b, c, ziel, pol, n0):
        A, Bk, C = s.sk[a], s.sk[b], s.sk[c]; o = s.p[s.sk.i[a]]; l1, l2 = np.linalg.norm(Bk - A), np.linalg.norm(C - Bk)
        d = ziel - o; w = np.linalg.norm(d); g = min(max(w, abs(l1 - l2) + .01), (l1 + l2) * .9985)
        if w > (l1 + l2) * 1.012: s.warn.append(f'{a}: {100 * (w - l1 - l2):.0f} cm zu weit')
        d = d / w; q = np.asarray(pol, float); q = ein(q - q @ d * d)
        x = (l1 * l1 - l2 * l2 + g * g) / (2 * g); h = np.sqrt(max(l1 * l1 - x * x, 0)); kn = o + d * x + q * h; en = o + d * g
        n = ein(np.cross(kn - o, en - kn)) if h > .004 else ein(np.cross(q, d)); u0, v0 = ein(Bk - A), ein(C - Bk)
        R1 = rahmen(kn - o, n) @ rahmen(u0, n0).T; R2 = rahmen(en - kn, n) @ rahmen(v0, n0).T
        s.setze(a, R1, o); s.setze(b, R2, kn); return en, R2
    def bein(s, se, fuss, knie=(0, -1, 0), aus=8, spitze=0, kippen=0):
        """fuss: Knöchel-Punkt. aus: Fußspitze nach außen, spitze: Ferse hoch (+) in Grad. Fuß wird in der Welt ausgerichtet."""
        v = 1 if se == 'l' else -1; sk = s.sk; t, c, f = (f'{n}_{se}' for n in ('thigh', 'calf', 'foot'))
        # Beugerichtung in Ruhe: Knie nach vorn
        d = sk[f] - sk[t]; k = sk[c] - sk[t]; vorn = np.array([0, -1., 0]); n0 = ein(np.cross(ein(sk[c] - sk[t]), -vorn))
        en, _ = s._kette(t, c, f, np.asarray(fuss, float), np.asarray(knie, float), n0)
        R = dreh(Z, v * aus) @ dreh(Y, v * kippen) @ dreh(X, spitze) @ dreh(Z, -v * 2)
        s.setze(f, R, en); s.folge('ball_' + se, R if spitze <= 0 else dreh(Z, v * aus) @ dreh(X, min(0, spitze - 5)) )
        return s
    def beinfrei(s, se, fuss, knie=(0, -1, 0), beuge=0):
        """Fuß in der Luft: folgt dem Schienbein. beuge: Zehen strecken (+)."""
        s.bein(se, fuss, knie); c = s.R[s.sk.i['calf_' + se]]; f = c @ dreh(X, beuge); s.setze('foot_' + se, f, s.p[s.sk.i['foot_' + se]]); s.folge('ball_' + se, f); return s
    def arm(s, se, griff, achse, ellbogen, faust=1., hoch=None, vor=None, offen=None, knick=0, ruhig=False):
        """ruhig: für Griffe fast in Richtung des Unterarms (Hockeyschläger) gedämpft annähern, sonst rutscht die Hand daneben. griff: Mitte der Stange in der Hand. achse: vom kleinen Finger zum Daumen. ellbogen: wohin der Ellbogen zeigt.
        offen=(richtung, handfläche): flache Hand, z. B. auf dem Boden; griff ist dann der Handballen."""
        sk = s.sk; v = 1 if se == 'l' else -1; H = sk.hand[se]; griff = np.asarray(griff, float); achse = ein(achse) if achse is not None else None
        u, l, h = (f'{n}_{se}' for n in ('upperarm', 'lowerarm', 'hand')); n0 = ein(np.cross(ein(sk[l] - sk[u]), ein(sk[h] - sk[l])))
        f = ein(griff - s.p[sk.i[u]])
        for runde in range(60 if ruhig else 6):
            r = s.brust.T @ ein(griff - s.brust @ np.array([v * .19, 0, 0]) - s.p[sk.i['clavicle_' + se]])
            steig = np.degrees(np.arcsin(np.clip(ein(s.R[sk.i[u]] @ ein(sk[l] - sk[u]) if runde else griff - s.p[sk.i[u]]) @ (s.brust @ Z), -1, 1)))
            ho = hoch if hoch is not None else np.clip((steig + 35) * .30, -2, 34); vo = vor if vor is not None else np.clip(-r[1] * 14, -14, 14)
            s.schulter(se, ho, vo)
            if offen is not None:
                f, p = ein(offen[0]), ein(offen[1]); p = ein(p - p @ f * f); sg = np.sign(np.dot(np.cross(H['f'], H['a']), H['p'])); a = np.cross(p, f) * sg
                ziel = griff + p * -.030
            else:
                a = achse; f = ein(f - f @ a * a); p = np.cross(f, a) * np.sign(np.dot(np.cross(H['f'], H['a']), H['p']))
                if knick: f = dreh(a, knick * v) @ f; p = np.cross(f, a) * np.sign(np.dot(np.cross(H['f'], H['a']), H['p']))
                ziel = griff - f * (H['lang'] * .93) - p * .026
            en, R2 = s._kette(u, l, h, ziel, ellbogen, n0)
            if offen is None and ruhig: f = ein(f * .8 + ein(en - s.p[sk.i[l]]) * .2) if runde < 59 else f
            elif offen is None: f = ein(en - s.p[sk.i[l]])
        if offen is None: f = ein(f - f @ a * a); f = dreh(a, knick * v) @ f if knick else f; p = np.cross(f, a) * np.sign(np.dot(np.cross(H['f'], H['a']), H['p']))
        Rh = np.stack([f, a, p], 1) @ H['R'].T
        # Unterarm dreht zur Hälfte mit der Hand mit
        ax = ein(en - s.p[sk.i[l]]); rel = Rh @ R2.T; tw = 2 * np.arctan2(np.dot([rel[2, 1] - rel[1, 2], rel[0, 2] - rel[2, 0], rel[1, 0] - rel[0, 1]], ax), 1 + np.trace(rel)); tw = (tw + np.pi) % (2 * np.pi) - np.pi
        s.tw = np.degrees(tw)
        s.setze(l, dreh(ax, np.degrees(tw) * .55) @ R2, s.p[sk.i[l]]); s.setze(h, Rh, en)
        s.finger(se, faust if offen is None else 0, Rh); return s
    def finger(s, se, zu, Rh):
        sk = s.sk; H = sk.hand[se]
        for n, sp in (('index', 0), ('middle', 0), ('ring', 0), ('pinky', 0)):
            # Finger parallel zur Hand ausrichten, dann um die Querachse beugen
            d = ein(sk[f'{n}_02_{se}'] - sk[f'{n}_01_{se}']); q = d - d @ H['p'] * H['p']; w = np.degrees(np.arctan2(np.cross(ein(q), H['f']) @ H['p'], ein(q) @ H['f']))
            gerade = dreh(H['p'], w * (.85 if zu else .5)); achse = np.cross(ein(q), H['p'])
            R = Rh
            for k, g in (('01', 62), ('02', 78), ('03', 48)):
                R = R @ (gerade if k == '01' else np.eye(3)); ac = achse
                R = R @ dreh(ac, g * zu + (0 if zu else {'01': -14, '02': -6, '03': -4}[k])); s.folge(f'{n}_{k}_{se}', R)
        # Daumen: greift von der anderen Seite um die Stange und legt sich über die Finger
        for k, (f, a, p) in (('01', (.62, .62, .55)), ('02', (.62, .10, .80)), ('03', (.80, -.45, .35))):
            d = sk[f'thumb_0{int(k) + 1}_{se}'] - sk[f'thumb_{k}_{se}'] if k != '03' else sk['thumb_03_' + se] - sk['thumb_02_' + se]
            d = ein(d); t = ein(d * (1 - zu) + zu * ein(f * H['f'] + a * H['a'] + p * H['p'])); ax = np.cross(d, t); w = np.degrees(np.arctan2(np.linalg.norm(ax), d @ t))
            s.folge(f'thumb_{k}_{se}', Rh @ (dreh(ax, w) if w > .1 else np.eye(3)))
    def fertig(s):
        for k, n in enumerate(s.sk.namen):
            if s.p[k] is None: s.folge(n, s.R[s.sk.eltern[k]] if s.sk.eltern[k] >= 0 else np.eye(3))
        return np.array(s.R), np.array(s.p)

def haut(V, W, H, R, p):
    """Lineares Skinning."""
    A = np.zeros_like(V)
    for k in range(len(H)):
        w = W[:, k]; m = w > 1e-4
        if m.any(): A[m] += w[m, None] * ((V[m] - H[k]) @ R[k].T + p[k])
    return A
