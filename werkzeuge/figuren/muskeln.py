"""Muskelkarte: Jeder Muskel ist ein Band auf der Haut (Ansatz → Ursprung). Jeder Hautpunkt gehört zum nächsten Band.
Zwischen zwei Muskeln entsteht eine feine Furche, der Muskelbauch wölbt sich leicht vor."""
import numpy as np

# Muskelgruppen der App (Reihenfolge = Nummer im Modell, 0 = keine)
GRUPPEN = ['nichts', 'brust', 'schulterVorn', 'schulterSeite', 'schulterHinten', 'bizeps', 'trizeps', 'unterarme', 'bauch', 'seite',
           'trapez', 'latissimus', 'obererRuecken', 'untererRuecken', 'po', 'abduktoren', 'quadrizeps', 'adduktoren', 'beinbeuger', 'waden', 'schienbein']

# (Gruppe, Achse, [(Lage 0..1 oder Höhe, Winkel, halbe Breite in cm), …])
# Achse 'rumpf': Höhe in m, Winkel 0 = vorne, 90 = links, 180 = hinten. 'oa' Oberarm, 'ua' Unterarm, 'os' Oberschenkel, 'us' Unterschenkel: 0 = oben, 1 = unten.
B = [
 # Brust: fächert vom Brustbein zur Achsel
 ('brust', 'rumpf', [[(1.425, 14, 1.7), (1.425, 34, 2.2), (1.405, 52, 2.2)], [(1.375, 8, 1.9), (1.365, 26, 3.4), (1.375, 50, 2.6)], [(1.315, 9, 1.7), (1.305, 26, 2.8), (1.335, 47, 2.4)]]),
 # Bauch: drei Reihen und ein langes Feld unten
 ('bauch', 'rumpf', [(1.232, 7, 2.0), (1.232, 17, 2.1)]),
 ('bauch', 'rumpf', [(1.174, 8, 2.0), (1.174, 19, 2.1)]),
 ('bauch', 'rumpf', [(1.116, 8, 2.0), (1.116, 19, 2.1)]),
 ('bauch', 'rumpf', [(1.062, 9, 2.0), (1.0, 8, 2.0), (.955, 6, 1.0)]),
 ('seite', 'rumpf', [(1.13, 42, 2.0), (1.07, 48, 3.0), (1.02, 48, 2.0)]),
 ('seite', 'rumpf', [(1.12, 78, 2.2), (1.07, 82, 2.6)]),
 ('seite', 'rumpf', [(1.25, 40, 1.2), (1.235, 58, 1.3)]),
 ('seite', 'rumpf', [(1.205, 38, 1.2), (1.19, 58, 1.4)]),
 # Rücken
 ('trapez', 'rumpf', [(1.555, 150, 1.6), (1.51, 135, 2.0), (1.475, 118, 2.0), (1.462, 106, 1.6)]),
 ('trapez', 'rumpf', [(1.475, 172, 2.2), (1.44, 160, 2.6), (1.44, 140, 1.7)]),
 ('trapez', 'rumpf', [(1.39, 173, 2.2), (1.31, 174, 1.7), (1.23, 176, 1.0)]),
 ('obererRuecken', 'rumpf', [(1.385, 152, 2.2), (1.375, 135, 2.6), (1.39, 118, 2.0)]),
 ('obererRuecken', 'rumpf', [(1.325, 140, 1.4), (1.345, 122, 1.8), (1.365, 108, 1.5)]),
 ('latissimus', 'rumpf', [[(1.335, 98, 2.2), (1.28, 106, 3.8), (1.22, 118, 4.4), (1.15, 138, 3.6), (1.08, 158, 2.0)], [(1.285, 142, 2.8), (1.21, 154, 2.6), (1.15, 160, 2.0)]]),
 ('untererRuecken', 'rumpf', [(1.14, 172, 1.7), (1.07, 170, 2.0), (1.02, 172, 1.8)]),
 # Schulter
 ('schulterVorn', 'schulter', [(-.04, 12, 2.0), (.16, 6, 2.7), (.34, 8, 2.0), (.50, 26, 1.0)]),
 ('schulterSeite', 'schulter', [(-.02, 72, 2.4), (.20, 72, 3.2), (.38, 64, 2.2), (.56, 56, 1.0)]),
 ('schulterHinten', 'schulter', [(.0, 150, 2.3), (.20, 138, 2.8), (.38, 118, 1.9), (.48, 100, 1.0)]),
 # Arme
 ('bizeps', 'oa', [(.42, -28, 1.8), (.60, -12, 2.9), (.80, -5, 2.5), (.96, 0, 1.2)]),
 ('trizeps', 'oa', [(.40, 130, 1.8), (.58, 128, 2.4), (.76, 130, 1.7)]),
 ('trizeps', 'oa', [(.34, -150, 2.0), (.58, -160, 2.7), (.80, -170, 1.9)]),
 ('unterarme', 'ua', [(.02, 65, 2.0), (.22, 70, 2.6), (.48, 80, 1.9), (.74, 95, 1.0)]),
 ('unterarme', 'ua', [(.06, -60, 2.0), (.26, -60, 2.7), (.50, -60, 1.9), (.76, -60, 1.0)]),
 ('unterarme', 'ua', [(.14, 160, 1.8), (.36, 160, 2.0), (.60, 160, 1.3)]),
 # Po und Hüfte
 ('po', 'os', [[(-.17, 168, 3.6), (-.08, 168, 5.2), (.03, 170, 5.0)], [(-.12, 140, 3.4), (-.02, 140, 4.4), (.08, 146, 3.4)], [(-.15, -168, 2.6), (-.06, -160, 3.6), (.02, -165, 3.4)]]),
 ('abduktoren', 'os', [(-.20, 80, 2.8), (-.10, 88, 3.4), (.0, 92, 2.2)]),
 # Oberschenkel
 ('quadrizeps', 'os', [(.08, 8, 2.0), (.30, 4, 3.4), (.55, 2, 3.3), (.76, 0, 1.8)]),
 ('quadrizeps', 'os', [(.14, 58, 2.8), (.40, 55, 4.0), (.66, 50, 3.2), (.84, 38, 1.7)]),
 ('quadrizeps', 'os', [(.55, -48, 2.0), (.74, -45, 3.1), (.88, -38, 2.0)]),
 ('adduktoren', 'os', [(.12, -50, 2.4), (.26, -66, 3.4), (.42, -78, 3.0), (.58, -90, 1.7)]),
 ('beinbeuger', 'os', [(.24, 150, 2.6), (.48, 145, 3.4), (.74, 135, 2.3), (.92, 115, 1.1)]),
 ('beinbeuger', 'os', [(.24, -160, 2.6), (.48, -158, 3.3), (.74, -142, 2.3), (.92, -120, 1.1)]),
 # Unterschenkel
 ('waden', 'us', [(.05, 158, 1.8), (.20, 150, 3.0), (.34, 150, 2.6), (.42, 155, 1.3)]),
 ('waden', 'us', [(.05, -158, 1.8), (.20, -145, 3.2), (.36, -145, 2.8), (.46, -152, 1.3)]),
 ('waden', 'us', [(.36, 95, 1.5), (.52, 110, 1.6), (.68, 140, 1.4), (.78, 175, 1.1)]),
 ('waden', 'us', [(.40, -88, 1.3), (.54, -105, 1.5), (.68, -140, 1.3)]),
 ('schienbein', 'us', [(.10, 38, 1.7), (.28, 34, 2.0), (.50, 26, 1.5), (.70, 12, .9)]),
]

def einheit(a): return a / np.linalg.norm(a)

def achsen(sk):
    """Anfang, Ende und die Richtung „vorne“ je Körperteil (linke Seite)."""
    k = lambda n: sk[n]['kopf']
    s, e, h = k('upperarm_l'), k('lowerarm_l'), k('hand_l')
    beuge = einheit((h - e) - np.dot(h - e, einheit(e - s)) * einheit(e - s))
    vorn = np.array([0, -1., 0])
    return {'oa': (s, e, beuge), 'schulter': (s, e, beuge), 'ua': (e, h, beuge), 'os': (k('thigh_l'), k('calf_l'), vorn), 'us': (k('calf_l'), k('foot_l'), vorn)}

def _treffer(ort, richt, V, weit):
    """Hautpunkt in dieser Richtung: der äußerste Punkt nahe am Strahl."""
    d = V - ort; t = d @ richt
    ab = np.linalg.norm(d - np.outer(t, richt), axis=1)
    ok = (t > 0) & (ab < .014) & (t < weit)
    if not ok.any(): ok = (t > 0) & (ab < .03) & (t < weit)
    if not ok.any(): return None
    i = np.where(ok)[0]
    return V[i[np.argmax(t[i])]]

def baender(V, sk):
    ax = achsen(sk); aus = []
    for gruppe, teil, punkte in B:
        P, R = [], []
        for strang in (punkte if isinstance(punkte[0], list) else [punkte]):
            l = []
            for t, w, br in strang:
                w = np.radians(w); weit = .24
                if teil == 'rumpf': ort = np.array([0, .0, t]); r = np.array([np.sin(w), -np.cos(w), 0])
                else:
                    a, e, vorn = ax[teil]; ri = einheit(e - a); q = einheit(vorn - vorn @ ri * ri); s = np.cross(ri, q)
                    if s[0] < 0 and teil in ('os', 'us'): s = -s
                    if teil in ('oa', 'schulter', 'ua') and s[2] < 0: s = -s      # außen am Arm = oben
                    ort = a + ri * np.linalg.norm(e - a) * t; r = np.cos(w) * q + np.sin(w) * s
                    weit = {'oa': .09, 'schulter': .10, 'ua': .07, 'us': .10, 'os': .17 if t < .1 else .11}[teil]
                p = _treffer(ort, r, V if teil == 'rumpf' else V[V[:, 0] > .004], weit)
                if p is not None: l.append((p, br / 100))
            for (a, ra), (b, rb) in zip(l[:-1], l[1:]):
                for u in np.linspace(0, 1, 14): P.append(a + (b - a) * u); R.append(ra + (rb - ra) * u)
        aus.append((GRUPPEN.index(gruppe), np.array(P), np.array(R)))
    return aus

def karte(V, sk):
    """Für jeden Punkt: Muskelgruppe, Band-Nummer, Stärke 0..1 (Muskelbauch) und Nähe zur Furche 0..1."""
    X = V.copy(); X[:, 0] = np.abs(X[:, 0])
    band = baender(V, sk)
    S = np.stack([np.min(np.linalg.norm(X[:, None] - P[None], axis=2) - R[None], axis=1) if len(X) < 4000 else
                  np.concatenate([np.min(np.linalg.norm(T[:, None] - P[None], axis=2) - R[None], axis=1) for T in np.array_split(X, 60)]) for _, P, R in band], 1)
    o = np.argsort(S, 1); i = np.arange(len(X)); s1, s2 = S[i, o[:, 0]], S[i, o[:, 1]]
    g = np.array([b[0] for b in band])[o[:, 0]]; nr = o[:, 0] + 1
    RAND = .009
    weg = s1 > RAND; g[weg] = 0; nr[weg] = 0
    abstand = np.minimum(s2 - s1, np.where(weg, 1, (RAND - s1)) * 1.6)      # 0 an der Grenze
    furche = np.exp(-(np.abs(np.where(weg, (s1 - RAND) * 1.6, abstand)) / .0042) ** 2)
    furche = np.where(weg | (RAND - s1 < s2 - s1), furche * .3, furche)      # nur zwischen zwei Muskeln deutlich, nach außen weich
    bauch = np.where(weg, 0, np.clip(abstand / .045, 0, 1))
    maske = np.where(weg, -(s1 - RAND), np.minimum(abstand / 1.6, .02))      # Abstand zur Grenze in Metern, außen negativ
    return g, nr, bauch * bauch * (3 - 2 * bauch), furche, maske
