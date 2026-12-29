"""Hockeyspieler in Schleifen: eine Szene ist eine Handvoll Bahnen über die Zeit (0…1), aus denen jedes Bild gerechnet wird.

Was hier sicher ist, egal welche Szene:
 - Füße stehen fest auf dem Feld, bis sie abheben (Schritte in Feldkoordinaten, die Figur läuft darüber).
 - Der Schläger ist starr. Links oben am Griff, rechts tiefer. Beide Hände werden genau auf den Schaft gerechnet.
 - Der Oberkörper gibt nach, bis beide Hände wirklich hinkommen (`loese`).
 - Liegt der Schläger auf, dann liegt er auf dem Boden, nicht darüber oder darin.
Links = +x, Blick nach -y, Meter. Schläger: d = Griff → Keule, w = wohin der Haken zeigt, n = flache Seite (w × d)."""
import numpy as np
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from scipy.optimize import least_squares
from pose import Haltung, dreh, ein, rahmen, X, Y, Z
v = np.array
LANG, HAKEN, HALB, DICKE, BALL = .88, .046, .0205, .0115, .037
FPS = 30

# ── Bahnen ────────────────────────────────────────────────
def bahn(k):
    """Schlüsselwerte [(Zeit, Wert), …] rundum verbinden: weich, ohne überzuschwingen. Gleiche Nachbarwerte stehen still."""
    if not isinstance(k, list): w = np.asarray(k, float); return lambda t: w
    k = sorted(k, key=lambda x: x[0])
    if len(k) == 1: w = np.asarray(k[0][1], float); return lambda t: w
    z = v([a for a, _ in k], float); w = v([np.atleast_1d(np.asarray(b, float)) for _, b in k]); skalar = np.ndim(k[0][1]) == 0
    p = PchipInterpolator(np.concatenate([z - 1, z, z + 1]), np.concatenate([w, w, w])); return (lambda t: float(p(t % 1)[0])) if skalar else (lambda t: p(t % 1))
def glatt(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)
def zwischen(x, k): return float(np.interp(x, [a for a, _ in k], [b for _, b in k]))
_schwung = PchipInterpolator([0, .22, .5, .78, 1], [0, .10, .5, .90, 1])

class Fuss:
    """start = (x, y, Drehung nach außen). schritte = [(ab, an, (x, y, Drehung), Höhe, Ferse beim Abheben), …] in Feldkoordinaten."""
    def __init__(s, start, schritte=(), ferse=6, art='flach'):
        s.fb = bahn(ferse) if isinstance(ferse, list) else None    # Ferse eines stehenden Fußes darf sich über die Zeit heben (Ausfallschritt)
        s.start, s.sch, s.ferse, s.art = start, sorted(schritte), ferse, art
    def bei(s, t, D):
        """(Ballen x, y), Höhe, Drehung, Ferse hoch in Grad. Schritte dürfen über das Ende der Runde hinausgehen."""
        if not s.sch: return v(s.start[:2], float), 0., s.start[2], s.fb(t % 1) if s.fb else s.ferse, 1.
        folge = [(ab + m, an + m, v([*(v(z[:2], float) + m * D), z[2]]), *r) for m in (-2, -1, 0, 1) for ab, an, z, *r in s.sch]
        i = max(k for k, f in enumerate(folge) if f[0] <= t); ab, an, z, hoch, fe = folge[i]; vor = folge[i - 1][2]
        if t < an:
            x = (t - ab) / (an - ab); q = float(_schwung(x)) if s.art == 'lauf' else glatt(x); p = vor + (z - vor) * q
            if s.art == 'lauf': h = hoch * zwischen(x, [(0, 0), (.12, .30), (.28, .82), (.42, 1), (.58, .86), (.78, .42), (.92, .08), (1, 0)]); f = zwischen(x, [(0, fe), (.18, fe * 1.35), (.38, fe * 1.25), (.62, fe * .55), (.85, 2), (1, s.ferse)])
            else: h = hoch * np.sin(np.pi * x) ** 1.0; f = fe * (1 - x) + s.ferse * x + 6 * np.sin(np.pi * x)
            return p[:2], h, p[2], f, 0.
        nab, _, _, _, nfe = folge[i + 1]; x = (t - an) / max(nab - t + t - an, 1e-6); f = s.ferse + (nfe - s.ferse) * glatt((x - .52) / .48); return z[:2], 0., z[2], f, 1.

# ── Schläger ──────────────────────────────────────────────
W_ = np.radians(np.linspace(0, 186, 12))
def rand_unten(k, d, w):
    """Punkte an der Außenkante von Schaft und Haken."""
    m = k + w * HAKEN; p = [m - w * HAKEN * np.cos(t) + d * HAKEN * np.sin(t) + (-w * np.cos(t) + d * np.sin(t)) * HALB for t in W_]
    return np.array(p + [k - d * x - s * w * HALB for x in (.1, .3, .5) for s in (-1, 1)])
def schlaeger(k, stiel, haken, boden):
    """k: unteres Schaftende. stiel: Richtung zur Hand. boden 0…1: wie sehr der Schläger aufliegt."""
    d = -ein(stiel); w = ein(haken - haken @ d * d); k = v(k, float); lo = rand_unten(k, d, w)[:, 2].min(); h = lo * (1 - boden); k = k - Z * (lo - max(h, 0))
    return k, d, w, np.cross(w, d)
def treffpunkt(S): k, d, w, n = S; return k + w * HAKEN * .7 + n * (DICKE + BALL) - d * .01

# ── Körper ────────────────────────────────────────────────
def handrichtung(arm, a, flaeche, sg, vz, rolle=0):
    """Wohin die Finger quer zum Schaft zeigen: zum einen, wie der Unterarm kommt, zum anderen der Doppel-V-Griff. Links liegt die Handfläche an der flachen Seite, rechts dagegen."""
    q = arm - arm @ a * a
    if flaeche is not None: p = -vz * flaeche; p = dreh(a, rolle * vz) @ p if rolle else p; q = q + .75 * np.cross(a, p) * sg
    return ein(q)
class Spieler(Haltung):
    def fuss(s, se, ballen, hoch, aus, ferse, knie):
        """Fuß über den Ballen setzen: geht die Ferse hoch, bleibt der Ballen liegen. Ferse unter 0: die Spitze hebt sich, die Ferse liegt."""
        sk = s.sk; vz = 1 if se == 'l' else -1; f0, b0 = sk['foot_' + se], sk['ball_' + se] * [1, 1, 0]; R = dreh(Z, vz * aus) @ dreh(X, ferse) @ dreh(Z, -vz * 2)
        dp = b0 if ferse >= 0 else f0 * [1, 1, 0] + v([0, .045, 0]); Rz = dreh(Z, vz * (aus - 2)); fest = v([*ballen, hoch]) + (Rz @ (dp - b0) if ferse < 0 else 0)
        s.bein(se, fest + R @ (f0 - dp), knie, aus, ferse); s.stand = getattr(s, 'stand', {}); s.stand[se] = s.ort('ball_' + se, b0); return s
    def schaue(s, ziel, menge=1.):
        """Kopf zum Ziel drehen, so weit der Hals es zulässt."""
        auge = s.p[s.sk.i['head']]; r = s.brust.T @ ein(v(ziel, float) - auge); gier = np.degrees(np.arctan2(r[0], -r[1])); steig = np.degrees(np.arcsin(np.clip(r[2], -1, 1)))
        gier = np.clip(gier, -62, 62) * menge; steig = np.clip(steig + 12, -42, 58) * menge
        R = s.brust @ dreh(Z, gier * .4) @ dreh(X, -steig * .45); s.folge('neck_01', R); s.folge('head', s.brust @ dreh(Z, gier) @ dreh(X, -steig)); return s
    def greif(s, se, griff, achse, ellbogen, rolle=0, faust=1., flaeche=None):
        """Hand um den Schaft. achse: vom kleinen Finger zum Daumen. Der Schaft darf schräg durch die Hand laufen (bis 30°), so wie beim echten Griff."""
        sk = s.sk; vz = 1 if se == 'l' else -1; H = sk.hand[se]; griff = v(griff, float); a0 = ein(achse); u, l, h = (f'{n}_{se}' for n in ('upperarm', 'lowerarm', 'hand')); n0 = ein(np.cross(ein(sk[l] - sk[u]), ein(sk[h] - sk[l])))
        sg = np.sign(np.dot(np.cross(H['f'], H['a']), H['p'])); arm = None; reck = 0.
        for runde in range(70):
            o = s.p[sk.i[u]]; r = s.brust.T @ ein(griff - s.brust @ v([vz * .19, 0, 0]) - s.p[sk.i['clavicle_' + se]]); steig = np.degrees(np.arcsin(np.clip(ein(griff - o) @ (s.brust @ Z), -1, 1)))
            s.schulter(se, np.clip((steig + 30) * .30, -4, 32), np.clip(-r[1] * 22 - 4, -14, 24) + reck); o = s.p[sk.i[u]]
            neu = ein(griff - o) if arm is None else arm; q = handrichtung(neu, a0, flaeche, sg, vz, rolle)
            schief = np.clip(np.arctan2(neu @ a0, np.linalg.norm(neu - neu @ a0 * a0)), -.52, .52); f = q * np.cos(schief) + a0 * np.sin(schief); a = a0 * np.cos(schief) - q * np.sin(schief); p = np.cross(f, a) * sg
            hg = griff - f * (H['lang'] * .93) - p * .026; reck = np.clip(reck + (np.linalg.norm(hg - o) - .525) * 60, 0, 20)    # weit weg: die Schulter schiebt mit nach vorn
            en, R2 = s._kette(u, l, h, hg, ellbogen, n0); echt = ein(en - s.p[sk.i[l]]); arm = echt if arm is None else ein(arm * .72 + echt * .28)
        s.knick = getattr(s, 'knick', {}); s.knick[se] = float(np.degrees(np.arccos(np.clip(f @ echt, -1, 1))))
        Rh = np.stack([f, a, p], 1) @ H['R'].T; rel = Rh @ R2.T; tw = 2 * np.arctan2(np.dot([rel[2, 1] - rel[1, 2], rel[0, 2] - rel[2, 0], rel[1, 0] - rel[0, 1]], echt), 1 + np.trace(rel)); tw = (tw + np.pi) % (2 * np.pi) - np.pi
        s.tw = {**getattr(s, 'tw', {}), se: float(np.degrees(tw))}
        s.setze(l, dreh(echt, np.degrees(tw) * .55) @ R2, s.p[sk.i[l]]); s.setze(h, Rh, en); s.finger(se, faust, Rh); s.mitte = getattr(s, 'mitte', {}); s.mitte[se] = en + f * (H['lang'] * .93) + p * .026; return s

# ── Szene ─────────────────────────────────────────────────
STANDARD = dict(neigung=0, drehung=0, kipp=0, rund=0, twist=0, seit=0, haken=(0, -1, 0), boden=1., rechts=.34, links=.045, el=(.80, -.10, -.75), er=(-.75, .55, -.45), rolle=0, kraft=.5, knie_l=(.22, -1, 0), knie_r=(-.22, -1, 0), frei=0., frei_ort=(-.30, -.22, -.18), blick_menge=1., sicht=(0, -2.4, .5), fest_r=1., knie_mit=0.)
class Szene:
    def __init__(s, id, dauer, az, hoch, L, R, D=(0, 0), weg=None, ball=None, blick='ball', linien=None, zoom=1., mitte=None, soll=(), **k):
        s.id, s.dauer, s.az, s.hoch, s.L, s.R, s.D, s.ball, s.blick, s.linien, s.zoom, s.fest_mitte = id, dauer, az, hoch, L, R, v(D, float), ball, blick, linien, zoom, mitte; s.soll = soll; s.n = round(dauer * FPS)
        s.weg = weg or (lambda t: s.D * t); s.k = {**STANDARD, **k}; s.b = {a: bahn(b) for a, b in s.k.items()}; s.gib = None
    def wert(s, n, t): return s.b[n](t)
    def knie(s, se, t):
        """Wohin das Knie zeigt. knie_mit: dreht sich mit dem Körper (Wende)."""
        p = s.wert('knie_' + se, t); return dreh(Z, float(s.wert('drehung', t))) @ p if s.wert('knie_mit', t) else p
    def rumpf(s, sk, t, x=None):
        g = {n: s.wert(n, t) for n in ('becken', 'neigung', 'drehung', 'kipp', 'rund', 'twist', 'seit')}
        if x is not None: g['becken'] = g['becken'] + x[0:3]; g.update({n: g[n] + x[j] for n, j in (('neigung', 3), ('rund', 4), ('twist', 5), ('seit', 6))})
        return Spieler(sk, **g)
    def stock(s, t, x=None):
        st = ein(s.wert('stiel', t)); r = s.wert('rechts', t); k = s.wert('oben', t) - st * LANG if 'oben' in s.b else s.wert('keule', t)
        if x is not None: q = ein(np.cross(Z, st) + 1e-9 * X); st = dreh(Z, x[7]) @ dreh(q, x[8]) @ st; r = r + x[9]
        return (*schlaeger(k, st, s.wert('haken', t), s.wert('boden', t)), r)
    def griffe(s, S): k, d, w, n, r = S; o = k - d * LANG; return o + d * s.links_, o + d * r
    def strich(s, sk, t, x, fe):
        """Strichmännchen für den Löser: Gelenkpunkte ohne Hände und Finger, dafür schnell. x[10], x[11]: Ellbogen um die Achse Schulter–Hand schwenken."""
        h = s.rumpf(sk, t, x); S = s.stock(t, x); T = {}; g = s.griffe(S); P = lambda n: h.p[sk.i[n]]; fr = s.wert('frei', t)
        for se, gr, sw in (('l', g[0], x[10]), ('r', g[1], x[11])):
            if se == 'r' and fr > 0: gr = gr * (1 - fr) + (P('upperarm_r') + h.brust @ s.wert('frei_ort', t)) * fr
            o = P('upperarm_' + se); q_ = ein(gr - o); H = sk.hand[se]; vz = 1 if se == 'l' else -1; frei = se == 'r' and fr > 0; pol = dreh(gr - o, sw) @ dreh(Z, s.wert('drehung', t) + s.wert('twist', t)) @ ein(s.wert('e' + se, t))
            for _ in range(2):    # Handgelenk so, wie die Hand den Schaft wirklich greift
                if frei: hg = gr - q_ * .10
                else: sg = np.sign(np.dot(np.cross(H['f'], H['a']), H['p'])); q = handrichtung(q_, S[1], S[3] * (s.wert('fest_r', t) if se == 'r' else 1), sg, vz, s.wert('rolle', t) if se == 'l' else 0); sch = np.clip(np.arctan2(q_ @ S[1], np.linalg.norm(q_ - q_ @ S[1] * S[1])), -.52, .52); hg = gr - (q * np.cos(sch) + S[1] * np.sin(sch)) * H['lang'] * .93 - np.cross(q, S[1]) * sg * .026
                s._zwei(T, 'arm_' + se, o, hg, .265, .278, pol); q_ = ein(T[f'arm_{se}_2'][1] - T[f'arm_{se}_2'][0])
            T['weit_' + se] = np.linalg.norm(hg - o)
            if fr < .5 or se == 'l': T['dreh_' + se] = s._handdrehung(sk, se, T, S[1], S[3] * (s.wert('fest_r', t) if se == 'r' else 1), s.wert('rolle', t) if se == 'l' else 0)
            s._zwei(T, 'bein_' + se, P('thigh_' + se), fe[se], .437, .462, s.knie(se, t))
        T['rumpf'] = (P('spine_01') + h.brust @ v([0, -.02, .02]), P('spine_03') + h.brust @ v([0, -.02, .16])); k = P('head') + h.brust @ v([0, -.04, .07]); T['kopf'] = (k, k + h.brust @ v([0, 0, .04])); T['stock'] = (S[0] - S[1] * LANG, S[0]); T['h'] = h; T['S'] = S; return T
    @staticmethod
    def _handdrehung(sk, se, T, d, fl, rolle):
        """Wie weit der Unterarm verdreht wäre, in Grad. 0 = Daumen oben bei gebeugtem Ellbogen, natürlich sind etwa ±85."""
        if not hasattr(sk, 'ruh'):
            sk.ruh = {}
            for q in 'lr': u, l, h = (sk[f'{x}_{q}'] for x in ('upperarm', 'lowerarm', 'hand')); n0 = ein(np.cross(ein(l - u), ein(h - l))); H = sk.hand[q]; sk.ruh[q] = (rahmen(h - l, n0).T @ H['p'], np.sign(np.dot(np.cross(H['f'], H['a']), H['p'])))
        (o, k), (_, z) = T[f'arm_{se}_1'], T[f'arm_{se}_2']; f = ein(z - k); n = np.cross(k - o, z - k); r, sg = sk.ruh[se]; pr = rahmen(f, n) @ r
        q = handrichtung(f, d, fl, sg, 1 if se == 'l' else -1, rolle); p = np.cross(q, d) * sg; p = p - p @ f * f; sch = np.clip(np.arctan2(f @ d, np.linalg.norm(f - f @ d * d)), -.52, .52)
        return np.degrees(np.arctan2(np.cross(pr, p) @ f, pr @ p)) * min(1, np.linalg.norm(p) / .35), np.degrees(np.arccos(np.clip((q * np.cos(sch) + d * np.sin(sch)) @ f, -1, 1)))
    @staticmethod
    def _zwei(T, n, o, z, a, b, pol):
        d = z - o; w = np.linalg.norm(d); d = d / w; g = min(max(w, .06), (a + b) * .998); q = ein(pol - pol @ d * d); x = (a * a - b * b + g * g) / (2 * g); k = o + d * x + q * np.sqrt(max(a * a - x * x, 0)); T[n + '_1'] = (o, k); T[n + '_2'] = (k, o + d * g)
    def loese(s, sk):
        """Kommen die Hände nicht an den Schaft oder steckt ein Arm im Körper, geben Rücken, Becken, Schläger und Ellbogen nach. Danach über die Zeit geglättet, damit nichts zuckt."""
        gew = v([28, 28, 34, .11, .10, .08, .11, .07, .11, 12., .025, .025]); s.links_ = float(s.wert('links', 0)); T = np.arange(0, s.n, 2) / s.n; E = np.zeros((len(T), 12)); null = v([0, 0])
        def knoechel(t):
            h = Spieler(sk, s.wert('becken', t)); aus = {}
            for se, F in (('l', s.L), ('r', s.R)): p, ho, a, fe, _ = F.bei(t, s.D); h.fuss(se, p - s.weg(t), ho, a, fe, (0, -1, 0)); dp = h.stand[se]; f = Spieler(sk); R = dreh(Z, (1 if se == 'l' else -1) * a) @ dreh(X, fe); aus[se] = dp + R @ (sk['foot_' + se] - sk['ball_' + se] * [1, 1, 0])
            return aus
        FE = [knoechel(t) for t in T]
        def rest(i, z, st):
            t = T[i]; fr = s.wert('frei', t); x = z / gew; B = s.strich(sk, t, x, FE[i]); aus = []
            for se in 'lr': w = B['weit_' + se]; aus += [0, 0] if se == 'r' and fr > .02 else [60 * st * max(0, w - .524), 30 * st * max(0, .33 - w)]
            for se in 'lr': aus.append(40 * st * max(0, np.linalg.norm(FE[i][se] - B[f'bein_{se}_1'][0]) - .885)); dr, kn = B.get('dreh_' + se, (0, 0)); aus += [.030 * st * max(0, abs(dr) - 80), .05 * st * max(0, kn - 42)]
            p, q = np.array([B[a] for a, _, _ in NAH]), np.array([B[b] for _, b, _ in NAH]); p = p[:, 0, None] + (p[:, 1] - p[:, 0])[:, None] * PROBE; q = q[:, 0, None] + (q[:, 1] - q[:, 0])[:, None] * PROBE; ab = np.sqrt(((p[:, :, None] - q[:, None]) ** 2).sum(-1)).min((1, 2))
            return np.concatenate([.35 * z, aus, 28 * st * np.maximum(0, ABST - ab)])
        # Alle Bilder auf einmal (Gauß-Newton): jedes Bild soll passen, und benachbarte Bilder sollen glatt ineinander übergehen
        m = len(T); Z_ = np.zeros((m, 12)); D2 = np.eye(m) * -2 + np.roll(np.eye(m), 1, 0) + np.roll(np.eye(m), -1, 0); GL = np.kron(D2.T @ D2 * (3.0 * (m / 54) ** 2), np.eye(12)); daempf = 1.
        for runde in range(20):
            st = min(4., 1 + runde * .3); A = GL.copy(); g = GL @ Z_.ravel()
            for i in range(m):
                r0 = rest(i, Z_[i], st); J = np.empty((len(r0), 12))
                for j in range(12): zj = Z_[i].copy(); zj[j] += .02; J[:, j] = (rest(i, zj, st) - r0) / .02
                k = slice(i * 12, i * 12 + 12); A[k, k] += J.T @ J + np.eye(12) * daempf; g[k] += J.T @ r0
            dz = -np.linalg.solve(A, g).reshape(m, 12); Z_ = Z_ + dz * min(1, 1.2 / max(1e-9, np.abs(dz).max())); daempf = max(.05, daempf * .7)
        E = Z_ / gew
        t2 = np.arange(s.n) / s.n; per = lambda c: PchipInterpolator(np.concatenate([T - 1, T, T + 1]), np.concatenate([c, c, c]))(t2); s.E = np.stack([per(c) for c in E.T], 1)
        # Blick: zum Ball, solange einer da ist, sonst nach vorn (oder wohin die Szene sagt)
        z = []
        for t in t2: b = v(s.ball(t), float) if s.ball else v([0, 0, 0, 0.]); vor = v(s.wert('sicht', t), float); g = glatt(b[3]) if s.blick == 'ball' else 0; q = b[:3] * g + vor * (1 - g); q[1] = min(q[1], -.75); z.append(q)
        s.sehe = gaussian_filter1d(np.array(z), 3.0, axis=0, mode='wrap'); return s
    def x_(s, t): i = (t % 1) * s.n; a = int(i); return s.E[a % s.n] * (1 - i + a) + s.E[(a + 1) % s.n] * (i - a)
    def treff(s, t, hoch=None):
        """Wo der Ball liegt, wenn er zur Zeit t an der flachen Seite anliegt. hoch: so weit über dem Haken am Schaft."""
        k, d, w, n, _ = s.stock(t, s.x_(t)); p = k + n * (DICKE + BALL) + (w * HAKEN * .7 if hoch is None else -d * hoch); return p
    def bild(s, sk, i):
        t = i / s.n; x = s.E[i]; h = s.rumpf(sk, t, x); S = s.stock(t, x); k, d, w, n, r = S; o = k - d * LANG; versatz = v([*s.weg(t), 0])
        for se, F in (('l', s.L), ('r', s.R)): p, ho, aus, fe, steht = F.bei(t, s.D); h.fuss(se, p - versatz[:2], ho, aus, fe, s.knie(se, t)); h.steht = {**getattr(h, 'steht', {}), se: steht}
        ball = v(s.ball(t), float) if s.ball else None
        h.schaue(s.sehe[i], s.wert('blick_menge', t))
        gl, gr = s.griffe(S); fr = s.wert('frei', t); po = lambda se, z, w: dreh(z - h.p[sk.i['upperarm_' + se]], w) @ dreh(Z, s.wert('drehung', t) + s.wert('twist', t)) @ ein(s.wert('e' + se, t)); h.greif('l', gl, d, po('l', gl, x[10]), s.wert('rolle', t), flaeche=n)
        if fr > 0:    # rechte Hand hat losgelassen
            q = h.p[sk.i['upperarm_r']] + h.brust @ s.wert('frei_ort', t); g = gr * (1 - fr) + q * fr; a = ein(d * (1 - fr) + h.brust @ v([0, -1., .2]) * fr)
            h.greif('r', g, a, po('r', g, x[11]), 0, 1 - .65 * fr, flaeche=n * (1 - fr) * s.wert('fest_r', t))
        else: h.greif('r', gr, d, po('r', gr, x[11]), flaeche=n * s.wert('fest_r', t))
        h.fr = fr; h.faust = (1., 1 - .65 * fr); h.S = (k, d, w, n); h.griff = (gl, gr); h.ball = ball; return h

def rollt(p): p = v(p, float); p[2] = BALL; return p
def ballweg(t, *st):
    """Stücke (von, bis, Funktion der Zeit → x, y, z). Zwischen den Stücken ist kein Ball da; am Rand wird er kurz ein- und ausgeblendet."""
    for a, e, f, *r in st:
        if a <= t <= e: g = r[0] if r else (.03, .03); s = min(1, (t - a) / g[0] if g[0] else 1, (e - t) / g[1] if g[1] else 1); return v([*f(t), max(0, s)])
    return v([0, 0, -1, 0.])
def weg_von(a, b, t0, t1, brems=0.):
    """Von a nach b. brems > 0: wird langsamer (Rollreibung), < 0: wird schneller."""
    a, b = v(a, float), v(b, float); return lambda t: a + (b - a) * (lambda x: x + brems * x * (1 - x))(np.clip((t - t0) / (t1 - t0), 0, 1))

# Wer sich nicht zu nahe kommen darf: (Teil, Teil, Abstand der Mittellinien)
PROBE = np.linspace(0, 1, 7)[None, :, None]
NAH = [(f'arm_{a}_2', 'rumpf', .185) for a in 'lr'] + [(f'arm_{a}_{k}', f'bein_{b}_{m}', .165 if k == 1 else .15) for a in 'lr' for b in 'lr' for k in (1, 2) for m in (1, 2) if not (k == 1 and m == 2)] + [(f'arm_{a}_2', 'kopf', .16) for a in 'lr'] + [('stock', f'bein_{b}_{m}', .12 if m == 1 else .10) for b in 'lr' for m in (1, 2)] + [('stock', 'rumpf', .17), ('stock', 'kopf', .15), ('arm_l_2', 'arm_r_2', .09), ('arm_l_2', 'arm_r_1', .10), ('arm_r_2', 'arm_l_1', .10)]
ABST = np.array([c for _, _, c in NAH])

def flach(stiel, seite):
    """Wohin der Haken zeigen muss, damit die flache Seite nach `seite` schaut."""
    return np.cross(-ein(stiel), ein(seite))
def gang(weg, gier, takte, spur=.19, vor=0., stand=.5, hoch=.06, ferse=16, art='flach', sohle=4, aus=12, erst='l'):
    """Schritte unter einen Weg legen: takte = Zeiten, zu denen abwechselnd links und rechts aufsetzt. Jeder Fuß steht da, wo der Körper in der Mitte des Stands ist.
    vor: so weit vor dem Körper (in Blickrichtung) setzt er auf. stand: Anteil der Zeit am Boden. Alles auch als Funktion der Zeit."""
    f = lambda a, t: a(t) if callable(a) else a; n = len(takte); sch = {'l': [], 'r': []}
    for i, t in enumerate(takte):
        se = 'lr'[(i + (erst == 'r')) % 2]; vz = 1 if se == 'l' else -1; dauer = (takte[(i + 2) % n] + ((i + 2) // n) - t); st = dauer * f(stand, t); davor = t - takte[(i - 2) % n] + (1 if i < 2 else 0); ab = t - davor * (1 - f(stand, t - davor)); mi = t + st / 2; g = f(gier, mi); q = v([*weg(mi), 0]) + dreh(Z, g) @ v([vz * f(spur, t), -f(vor, t), 0])
        sch[se].append((ab, t, (q[0], q[1], aus + vz * g), f(hoch, t), f(ferse, t)))
    return (Fuss((0, 0, 0), sch['l'], ferse=sohle, art=art), Fuss((0, 0, 0), sch['r'], ferse=sohle, art=art))

SZENEN = {}
def szene(id, **k): SZENEN[id] = Szene(id, **k); return SZENEN[id]
