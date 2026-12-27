"""Alle Übungen als Bewegung zwischen u=0 (Start) und u=1 (Ende). Jede Funktion liefert (Haltung, Geräte)."""
import numpy as np
from pose import Haltung, dreh, ein, X, Y, Z
from geraete import *
v = np.array
U = {}
def uebung(id, az=35, hoch=10, bild=1, dauer=2.6, zoom=1.):
    """az: Blickwinkel (0 = von vorne, 90 = von seiner linken Seite), bild: welches Ende das Kartenbild zeigt."""
    def f(fn): U[id] = dict(fn=fn, az=az, hoch=hoch, bild=bild, dauer=dauer, zoom=zoom); return fn
    return f
def L(a, b, u): return v(a, float) + (v(b, float) - v(a, float)) * u
S2 = (('l', 1), ('r', -1))
def sp(p, s): p = v(p, float); return p * [s, 1, 1]
def fuesse(h, x=.14, y=0., aus=10, knie=(.18, -1, 0), z=.074, spitze=0):
    for se, s in S2: h.bein(se, (s * x, y, z), sp(knie, s), aus, spitze)
def arme(h, g, achse, ell, **k):
    for se, s in S2: h.arm(se, sp(g, s), sp(achse, s), sp(ell, s), **k)
def haengt(h, x=.30, y=-.02, z=None, faust=.35):
    """Arme locker neben dem Körper."""
    for se, s in S2: q = h.p[h.sk.i['upperarm_' + se]]; h.arm(se, (s * x, q[1] + y, q[2] - .60 if z is None else z), (0, -1, 0), (s * .3, 1, 0), faust=faust)
def schulter(h): return (h.p[h.sk.i['upperarm_l']] + h.p[h.sk.i['upperarm_r']]) / 2
def liege(w, g, ab=.10, dicke=.118):
    w = np.radians(w); d = v([0, np.cos(w), np.sin(w)]); n = v([0, -np.sin(w), np.cos(w)]); return dict(becken=v(g) + d * ab + n * dicke, neigung=-(90 - np.degrees(w))), d, n

# ───────────── Drücken
@uebung('bankdruecken', az=52, hoch=20, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, -.34, .558), -90, rund=-12, kopf=8); fuesse(h, .25, -.66, 14, (.35, -.7, 1))
    b = L((0, .10, 1.155), (0, .015, .735), u); arme(h, (.40, b[1], b[2]), (-1, 0, 0), (1, -.55, -.75))
    return h, bank(.42, -.52) + langhantel(b) + [box('gestell', (.06, .06, 1.02), (s * .56, .36, .51)) for s in (-1, 1)] + [box('gestell', (.06, .5, .05), (s * .56, .36, .025)) for s in (-1, 1)] + [box('stahl', (.05, .10, .03), (s * .56, .32, 1.02)) for s in (-1, 1)]
@uebung('kh_bankdruecken', az=52, hoch=18, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, -.34, .558), -90, rund=-10, kopf=8); fuesse(h, .25, -.66, 14, (.35, -.7, 1)); s = schulter(h)
    q = L((.20, s[1] - .02, 1.155), (.385, s[1] - .10, .73), u); arme(h, q, (-1, -.2, 0), (1, -.4, -.8))
    return h, bank(.42, -.52) + sum([kurzhantel(sp(q, t), sp((-1, -.2, 0), t)) for t in (1, -1)], [])
@uebung('schraegbankdruecken', az=48, hoch=14, bild=0)
def _(sk, u):
    g = (0, 0, .47); k, d, n = liege(38, g); h = Haltung(sk, **k, rund=-6, kopf=6); fuesse(h, .24, -.50, 14, (.35, -1, .6))
    s = schulter(h); q = L(s + v([.24, -.02, .60]), s + v([.36, -.09, .10]), u); arme(h, q, (-1, 0, 0) if 0 else (-1, -.12, 0), (1, -.3, -.8))
    return h, schraegbank(g, 38) + sum([kurzhantel(sp(q, s), sp((-1, -.12, 0), s)) for s in (1, -1)], [])
@uebung('liegestuetze', az=62, hoch=16, bild=1)
def _(sk, u):
    w = L(-0, 0, u);
    fz = .125; h = Haltung(sk, (0, .10 + .03 * u, L(.375, .195, u)), 90 - L(15.5, 5, u), kopf=-12); s = schulter(h)
    for se, q in S2: h.bein(se, (q * .10, .98, fz), (0, 0, -1), 0, 62)
    for se, q in S2: h.arm(se, (q * .29, -.42, .0), None, (q * 1, .85, .25), offen=((-q * .10, -1, 0), (0, 0, -1)))
    return h, matte(2.2, .8, .25)
@uebung('dips', az=40, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, L(.02, .10, u), L(1.235, .985, u)), L(8, 28, u), kopf=L(0, -14, u))
    for se, s in S2: h.beinfrei(se, h.p[sk.i['thigh_' + se]] + v([-s * .05, .42, -.60]), (0, -1, -.3), 30)
    arme(h, (.285, -.04, 1.14), (0, -1, 0), (.25, 1, .1))
    g = [];
    for s in (-1, 1): g += [zyl('stahl', .019, (s * .285, -.40, 1.14), (s * .285, .34, 1.14)), box('gestell', (.06, .06, 1.12), (s * .285, .34, .56)), box('gestell', (.06, .9, .05), (s * .285, .05, .025))]
    return h, g + [box('gestell', (.57, .06, .06), (0, .34, .30))]
@uebung('schulterdruecken', az=30, hoch=8, bild=0)
def _(sk, u):
    g = (0, 0, .47); k, d, n = liege(82, g); h = Haltung(sk, **k); fuesse(h, .22, -.44, 14, (.3, -1, .5))
    s = schulter(h); q = L(s + v([.20, -.03, .60]), s + v([.34, -.05, .16]), u); arme(h, q, (-1, 0, 0), (1, -.35, -.5))
    return h, schraegbank(g, 82, lehne=.74) + sum([kurzhantel(sp(q, s)) for s in (1, -1)], [])
@uebung('seitheben', az=16, hoch=6, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .02, .950), 6, kopf=-3); fuesse(h, .15); s = schulter(h); w = np.radians(L(12, 88, u)); q = s + v([.21 + .56 * np.sin(w), -.06 - .10 * np.sin(w), -.58 * np.cos(w)]); ac = ein((0 - .15 * u, -1, -.12 * u)); arme(h, q, ac, (.2, 1, .35), hoch=L(0, 14, u))
    return h, sum([kurzhantel(sp(q, s), sp(ac, s)) for s in (1, -1)], [])
@uebung('kabelfliegende', az=24, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .0, .925), 14, kopf=-8); h.bein('l', (.12, -.24, .074), (.1, -1, 0), 6); h.bein('r', (-.13, .30, .10), (-.1, -1, 0), 10, 18)
    s = schulter(h); q = L(s + v([.66, -.10, .02]), s + v([.07, -.52, -.16]), u); arme(h, q, (0, -.3, 1) if 0 else L((0, -.6, .8), (-.1, -.2, 1), u), (.9, .5, -.25))
    g = []
    for s in (1, -1): o = v([s * 1.18, .16, 1.66]); g += turm(.16, 2.05, s * 1.24)[:2] + rolle(o, Y) + seil(o, sp(q, s) + v([s * .07, .02, .02])) + [zyl('griff', .014, sp(q, s) - Z * .06, sp(q, s) + Z * .06)]
    return h, g
def _trizepskabel(sk, u):
    h = Haltung(sk, (0, .02, .935), 13, kopf=-6); fuesse(h, .13, .01, 8); s = schulter(h); w = np.radians(L(72, 4, u)); e = s + v([.0, -.06, -.27]); q = v([.075 + .05 * u, e[1] - .345 * np.sin(w), e[2] - .345 * np.cos(w) + .0]); arme(h, q, (-.25, -.35 * u, 1 - .35 * u), (.10, 1, -.25))
    o = v([0, -.62, 2.0]); k = v([0, q[1] - .02, q[2] + .13]); g = turm(-.70, 2.1) + rolle(o) + seil(o, k)
    for s in (1, -1): g += [zyl('griff', .014, k, sp(q, s) - v([0, 0, .055])), kugel('griff', .022, sp(q, s) - v([0, 0, .06]))]
    return h, g
uebung('trizepsdruecken', az=62, hoch=8, bild=1)(_trizepskabel)
@uebung('trizeps_ueberkopf', az=58, hoch=8, bild=1)
def _(sk, u):
    g = (0, 0, .47); k, d, n = liege(84, g); h = Haltung(sk, **k); fuesse(h, .20, -.42, 12, (.3, -1, .5)); s = schulter(h); q = L(s + v([.045, .02, .60]), s + v([.045, .29, .22]), u); arme(h, q, L((-.35, .0, -1) if 0 else (0, 1, .25), (0, .1, 1), u) if 0 else L((-1, .25, 0), (-1, -.05, .1), u), (.30, -1, .7), hoch=24)
    m = v([0, q[1], q[2]]); r = ein(L((0, .05, -1), (0, .35, -1), u)); hm = m + r * .06
    return h, schraegbank(g, 84, lehne=.52) + kurzhantel(hm, r, 1.12)

# ───────────── Ziehen
@uebung('klimmzuege', az=158, hoch=4, bild=1)
def _(sk, u):
    zb = 2.28; h = Haltung(sk, (0, L(0, .06, u), L(1.165, 1.62, u)), L(0, -14, u), rund=L(0, -10, u), kopf=L(-10, -6, u))
    for se, s in S2: h.beinfrei(se, h.p[sk.i['thigh_' + se]] + v([-s * .06, .34, -.72]), (0, -1, 0), 35)
    arme(h, (.36, 0, zb), (-1, 0, 0), (1, .25, -.8) , hoch=L(26, 4, u))
    return h, stange(zb, 0, 1.5)
@uebung('latzug', az=150, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .02, .60), L(-4, -16, u), rund=L(0, -8, u), kopf=-6); fuesse(h, .20, -.40, 8, (.2, -1, .5)); s = schulter(h)
    b = L((0, -.12, 1.655), (0, -.20, 1.06), u); q = v([.42, b[1], b[2]]); arme(h, q, (-1, 0, -.18), (1, .35, -.9), hoch=L(26, 0, u))
    o = v([0, -.22, 2.12]); g = [box('polster', (.34, .36, .07), (0, .03, .445)), box('gestell', (.08, .08, .41), (0, .02, .205)), box('gestell', (.10, 1.05, .05), (0, -.30, .025)), box('polster', (.52, .11, .11), (0, -.33, .72)), box('gestell', (.05, .05, .7), (0, -.44, .36))]
    g += turm(-.82, 2.16) + [box('gestell', (.09, .70, .08), (0, -.52, 2.16))] + rolle(o) + seil(o, b + v([0, 0, .03])) + [zyl('stahl', .0135, b - X * .36, b + X * .36)] + [zyl('stahl', .0135, b + X * s * .36, b + v([s * .56, 0, -.07])) for s in (1, -1)]
    return h, g
@uebung('rudern', az=68, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .20, .845), 52, rund=-6, kopf=-26); fuesse(h, .15, .02, 10, (.12, -1, 0)); s = schulter(h)
    b = L((0, s[1] + .02, s[2] - .605), (0, s[1] + .24, s[2] - .285), u); arme(h, (.27, b[1], b[2]), (-1, 0, 0), (.45, 1, .5), vor=L(10, -10, u))
    return h, langhantel(b)
@uebung('kabelrudern', az=58, hoch=12, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .10, .50), L(14, -6, u), rund=L(8, -8, u), kopf=-2)
    for se, s in S2: h.bein(se, (s * .12, -.70, .42), (0, -.2, 1), 4, -58)
    s = schulter(h); q = L((.055, s[1] - .60, .92), (.075, s[1] - .17, .80), u); arme(h, q, (-.0, -.12, 1), (.35, 1, -.45), vor=L(14, -12, u))
    k = v([0, q[1] - .09, q[2]]); o = v([0, -1.22, .82]); g = [box('polster', (.36, .52, .07), (0, .10, .345)), box('gestell', (.08, 1.5, .06), (0, -.45, .24)), box('gestell', (.40, .05, .05), (0, .28, .025)), box('gestell', (.06, .05, .28), (0, .28, .14)), box('scheibe', (.52, .04, .34), (0, -.86, .36), dreh(X, 28))]
    g += turm(-1.32, 1.5) + rolle(o) + seil(o, k) + [zyl('griff', .014, sp(q, s) - Z * .06, sp(q, s) + Z * .06) for s in (1, -1)] + [zyl('stahl', .009, sp(q, s) + Z * .06 * t, k) for s in (1, -1) for t in (1, -1)]
    return h, g
@uebung('kh_rudern', az=65, hoch=12, bild=1)
def _(sk, u):
    h = Haltung(sk, (-.02, .22, .80), 72, rund=-4, twist=L(0, -6, u), kopf=-28)
    h.bein('l', (.24, .30, .074), (.1, -1, 0), 12); h.bein('r', (-.13, .66, .53), (-.05, -.35, -1), 0, 88)
    h.arm('r', (-.17, -.34, .44), None, (-.4, 1, .1), offen=((0, -1, 0), (0, 0, -1)))
    s = h.p[sk.i['upperarm_l']]; q = L((s[0] + .03, s[1] - .02, s[2] - .60), (s[0] + .02, s[1] + .24, s[2] - .25), u); h.arm('l', q, (0, -1, 0), (.25, 1, .6), vor=L(8, -12, u))
    b = [(f[0], f[1], f[2], f[3] + v([-.13, 0, 0]), f[4]) for f in bank(-.55, .75)]
    return h, b + kurzhantel(q, Y)
@uebung('face_pulls', az=38, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .06, .945), -3); h.bein('l', (.13, -.12, .074), (.1, -1, 0), 8); h.bein('r', (-.13, .18, .074), (-.1, -1, 0), 14); s = schulter(h)
    q = L(s + v([.07, -.60, .10]), s + v([.30, -.10, .24]), u); arme(h, q, L((-.2, -.2, 1), (-.45, .45, 1), u) if 0 else L((0, -.1, 1), (-.25, .55, .8), u), L((1, .4, -.3), (1, .3, .05), u), hoch=L(6, 12, u), vor=L(10, -14, u))
    o = v([0, -1.18, 1.62]); k = v([0, (q[1] - .20 + .06 * u), q[2] + .0]); g = turm(-1.28, 2.0) + rolle(o) + seil(o, k)
    for s in (1, -1): g += [zyl('griff', .012, k, sp(q, s))]
    return h, g
@uebung('reverse_fly', az=30, hoch=12, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .20, .86), 62, rund=-4, kopf=-30); fuesse(h, .14, .03, 8, (.1, -1, 0)); s = schulter(h); w = np.radians(L(6, 84, u)); q = s + v([.16 + .50 * np.sin(w), -.04, -.56 * np.cos(w)]); ac = ein(L((-.1, -1, 0), (0, -1, -.1), u)); arme(h, q, ac, (.4, .5, 1), vor=L(8, -14, u))
    return h, sum([kurzhantel(sp(q, s), sp(ac, s), .85) for s in (1, -1)], [])
def _curl(neutral):
    def f(sk, u):
        h = Haltung(sk, (0, .015, .955), 1); fuesse(h, .13); s = schulter(h); w = np.radians(L(6, 132, u)); e = s + v([.235, -.0 - .03 * u, -.262]); q = v([e[0] + .035, e[1] - .345 * np.sin(w), e[2] - .345 * np.cos(w)])
        ac = v([0, -np.cos(w), -np.sin(w)]) * -1 if 0 else (ein([0, -np.cos(w - .0), np.sin(w)]) if neutral else ein(L((.25, -.9, 0), (1, 0, .12), min(1, u * 1.8))))
        arme(h, q, ac, (.25, 1, -.35)); return h, sum([kurzhantel(sp(q, s), sp(ac, s)) for s in (1, -1)], [])
    return f
uebung('bizepscurls', az=28, hoch=6, bild=1)(_curl(False)); uebung('hammercurls', az=42, hoch=6, bild=1)(_curl(True))
@uebung('sz_curls', az=40, hoch=6, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .015, .955), 0); fuesse(h, .13); s = schulter(h); w = np.radians(L(8, 128, u)); e = s + v([.215, -.02, -.262]); q = v([.225, e[1] - .345 * np.sin(w), e[2] - .345 * np.cos(w)]); arme(h, q, (1, 0, 0), (.25, 1, -.3))
    return h, langhantel((0, q[1], q[2]), breite=1.25, scheiben=((.125, .03), (.10, .022)))

# ───────────── Beine
def _knie(u, z0=.955, z1=.50, y1=.26, nei=40, x=.17, knie=(.42, -1, 0), aus=16):
    return dict(becken=(0, L(.01, y1, u), L(z0, z1, u)), neigung=L(3, nei, u)), x, knie, aus
@uebung('kniebeugen', az=48, hoch=8, bild=1)
def _(sk, u):
    k, x, kn, aus = _knie(u); h = Haltung(sk, **k, rund=L(0, -8, u), kopf=L(0, -22, u)); fuesse(h, x, 0, aus, kn); s = schulter(h); R = h.brust; m = s + R @ v([0, .118, .035]); q = m + v([.40, 0, 0]); arme(h, q, (-1, 0, 0), (.35, .75, -1) , hoch=6, vor=-14, knick=0)
    return h, langhantel(m)
@uebung('frontkniebeugen', az=42, hoch=8, bild=1)
def _(sk, u):
    k, x, kn, aus = _knie(u, z1=.48, y1=.20, nei=24); h = Haltung(sk, **k, rund=L(0, -6, u), kopf=L(0, -12, u)); fuesse(h, x, 0, aus, kn); s = schulter(h); m = s + h.brust @ v([0, -.135, .055]); q = m + v([.27, 0, 0]); arme(h, q + v([0, 0, 0]), (-1, 0, .1), (.35, -1, .0), hoch=16, vor=12)
    return h, langhantel(m)
@uebung('goblet_squat', az=36, hoch=8, bild=1)
def _(sk, u):
    k, x, kn, aus = _knie(u, z1=.46, y1=.20, nei=24, x=.20, aus=22, knie=(.6, -1, 0)); h = Haltung(sk, **k, kopf=L(0, -12, u)); fuesse(h, x, 0, aus, kn); s = schulter(h); m = s + h.brust @ v([0, -.235, -.02]); r = h.brust @ v([0, .0, -1]); q = m + h.brust @ v([.058, 0, -.05]); arme(h, q, h.brust @ v([-.15, .2, 1]), (.45, .1, -1))
    return h, kettlebell(m, r, h.brust @ X)
@uebung('kreuzheben', az=58, hoch=8, bild=0)
def _(sk, u):
    h = Haltung(sk, (0, L(.31, .02, u), L(.625, .952, u)), L(60, 0, u), rund=L(-6, 0, u), kopf=L(-30, 0, u)); fuesse(h, .13, .05, 8, (.18, -1, 0)); s = schulter(h); b = L((0, -.075, .228), (0, -.115, s[2] - .60), u); arme(h, (.27, b[1], b[2]), (-1, 0, 0), (.4, 1, 0), vor=2)
    return h, langhantel(b)
@uebung('rum_kreuzheben', az=66, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, L(.02, .26, u), L(.952, .885, u)), L(0, 70, u), rund=L(0, -8, u), kopf=L(0, -30, u)); fuesse(h, .12, .03, 6, (.05, -1, 0)); s = schulter(h); b = L((0, -.115, s[2] - .605), (0, -.13, .52), u); arme(h, (.26, b[1], b[2]), (-1, 0, 0), (.4, 1, .2), vor=4)
    return h, langhantel(b)
@uebung('beinpresse', az=66, hoch=16, bild=1, zoom=1.1)
def _(sk, u):
    g = (0, 0, .36); k, d, n = liege(42, g); h = Haltung(sk, **k, kopf=10); r = ein([0, -np.cos(np.radians(45)), np.sin(np.radians(45))]); pl = v([0, -.16, .42]) + r * L(.80, .47, u)
    nn = r; ob = v([0, r[2], -r[1]]) * 1.; 
    for se, s in S2: h.bein(se, pl + v([s * .16, 0, 0]) - r * .080 - v([0, .7, .7]) * .02, (s * .35, .25, 1), 8, -45 - 0)
    arme(h, (.30, .10, .40), (0, -1, 0), (.4, 1, .1), faust=1)
    R = np.stack([X, ob, r], 1); a = schraegbank(g, 42, lehne=.84, sitz=.28)
    gl = [zyl('stahl', .022, v([s * .34, -.30, .30]), v([s * .34, -.30, .30]) + r * 1.15) for s in (1, -1)]
    return h, a + [box('scheibe', (.62, .46, .035), pl + r * .02, R), box('gestell', (.72, .10, .10), pl + r * .09, R)] + gl + [zyl('scheibe', .15, pl + r * .10 + X * s * .38, pl + r * .10 + X * s * .46) for s in (1, -1)] + [zyl('griff', .014, (s * .30, .03, .40), (s * .30, .17, .40)) for s in (1, -1)] + [box('gestell', (.06, .06, 1.12), (s * .34, -1.10, .56)) for s in (1, -1)] + [box('gestell', (.74, .06, .05), (0, -1.10, .025))]
@uebung('beinstrecker', az=58, hoch=10, bild=1)
def _(sk, u):
    g = (0, 0, .52); k, d, n = liege(76, g); h = Haltung(sk, **k); w = np.radians(L(4, 78, u))
    kn = v([.13, k['becken'][1] - .425, .60]); fu = []
    for se, s in S2: q = kn * [s, 1, 1] + v([0, -np.sin(w), -np.cos(w)]) * .462; h.beinfrei(se, q, (0, -1, .6), -4); fu.append(q)
    arme(h, (.27, -.05, .50), (0, -1, 0), (.4, 1, 0)); f = v([0, kn[1], kn[2]]); r = v([0, -np.sin(w), -np.cos(w)]); vv = v([0, -np.cos(w), np.sin(w)]); m = f + r * .40 + vv * .085
    return h, schraegbank(g, 76, lehne=.74, sitz=.40) + [zyl('polster', .05, m - X * .22, m + X * .22), zyl('gestell', .02, f + X * .25 + r * 0, m + X * .25), zyl('gestell', .02, m + X * .18, m + X * .26), zyl('scheibenring', .055, f + X * .23, f + X * .28)] + [zyl('griff', .014, (s * .27, -.12, .50), (s * .27, .02, .50)) for s in (1, -1)]
@uebung('beinbeuger', az=60, hoch=16, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .0, .60), 90, rund=-4, kopf=-14); w = np.radians(L(4, 108, u)); f = v([0, .43, .585])
    for se, s in S2: h.beinfrei(se, v([s * .12, 0, 0]) + f + v([0, np.cos(w), np.sin(w)]) * .462, (0, .2, -1), 10)
    arme(h, (.20, -.70, .36), (-.1, 0, 1) if 0 else (-1, 0, 0), (1, .5, -.1), faust=1)
    r = v([0, np.cos(w), np.sin(w)]); vv = v([0, -np.sin(w), np.cos(w)]); m = f + r * .42 + vv * .095
    return h, bank(-.74, .36, .485) + [zyl('polster', .05, m - X * .22, m + X * .22), zyl('gestell', .02, f + X * .25, m + X * .25), zyl('gestell', .02, m + X * .18, m + X * .26), zyl('scheibenring', .055, f + X * .22, f + X * .28), box('gestell', (.05, .05, .56), (.25, .43, .28)), box('gestell', (.05, .30, .05), (.25, .43, .025)), zyl('griff', .014, (-.26, -.70, .36), (.26, -.70, .36)), box('gestell', (.05, .05, .10), (0, -.70, .40))]
@uebung('ausfallschritte', az=62, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, 0, L(.875, .56, u)), L(2, 8, u), kopf=-3); h.bein('l', (.12, -.36, .074), (.05, -1, 0), 4); h.bein('r', (-.12, .47, .135), (0, -1, -.5), 0, 50); s = schulter(h); q = (.31, s[1], s[2] - .605); arme(h, q, (0, -1, 0), (.3, 1, 0))
    return h, sum([kurzhantel(sp(q, s), Y) for s in (1, -1)], [])
@uebung('bulgarisch', az=62, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .02, L(.90, .58, u)), L(6, 20, u), kopf=L(0, -10, u)); h.bein('l', (.12, -.20, .074), (.05, -1, 0), 4); h.bein('r', (-.12, .76, .545), (0, -.6, -1), 0, 118); s = schulter(h); q = (.31, s[1], s[2] - .605); arme(h, q, (0, -1, 0), (.3, 1, 0))
    b = [box('polster', (.95, .30, .075), (0, .84, .41)), box('gestell', (.85, .06, .045), (0, .84, .35))] + [box('gestell', (.055, .055, .35), (s * .34, .84, .175)) for s in (1, -1)] + [box('gestell', (.06, .42, .04), (s * .34, .84, .02)) for s in (1, -1)]
    return h, b + sum([kurzhantel(sp(q, s), Y) for s in (1, -1)], [])
@uebung('hip_thrust', az=70, hoch=10, bild=1)
def _(sk, u):
    z = L(.27, .505, u); an = L(28, 0, u); th = np.radians(an); b0 = v([0, .53, .505]); d = v([0, np.cos(th), np.sin(th)]); bc = b0 - d * .44 + v([0, 0, .0]); h = Haltung(sk, bc, -(90 - an), rund=L(6, 0, u), kopf=L(18, 26, u))
    fuesse(h, .16, -.36, 12, (.18, -.8, 1)); m = bc + dreh(X, -(90 - an)) @ v([0, -.165, .02]); arme(h, m + v([.36, 0, 0]), (-1, 0, 0), (1, .4, .15))
    p = [box('polster', (1.15, .32, .08), (0, .58, .36)), box('gestell', (1.0, .06, .05), (0, .58, .295))] + [box('gestell', (.055, .055, .30), (s * .42, .58, .15)) for s in (1, -1)] + [box('gestell', (.06, .44, .04), (s * .42, .58, .02)) for s in (1, -1)]
    return h, p + langhantel(m) + [zyl('polster', .045, m - X * .19, m + X * .19)]
@uebung('wadenheben', az=140, hoch=6, bild=1)
def _(sk, u):
    st = .12; h = Haltung(sk, (0, L(.03, -.02, u), L(1.035, 1.165, u)), 1); 
    for se, s in S2: h.bein(se, (s * .11, L(.05, .01, u), st + L(.045, .165, u)), (0, -1, 0), 4, L(-14, 40, u))
    s = schulter(h); q = (.31, s[1], s[2] - .605); arme(h, q, (0, -1, 0), (.3, 1, 0))
    return h, [box('holz', (.62, .30, st), (0, -.21, st / 2))] + sum([kurzhantel(sp(q, s), Y) for s in (1, -1)], [])
@uebung('nordic_curls', az=70, hoch=10, bild=1)
def _(sk, u):
    w = L(4, 52, u); t = np.radians(w); kn = v([0, .10, .125]); hu = kn + v([0, -np.sin(t), np.cos(t)]) * .437
    h = Haltung(sk, hu, w, kopf=-10)
    for se, s in S2: h.bein(se, (s * .12, .56, .125), (0, -1, -.35), 0, 88)
    s = schulter(h); arme(h, s + h.brust @ v([.10, -.24, -.10]), h.brust @ v([-.3, 0, 1]), h.brust @ v([.7, .3, -1]), faust=.3)
    return h, [box('matte', (.6, .5, .05), (0, .10, .025)), zyl('polster', .055, (-.3, .555, .235), (.3, .555, .235)), box('gestell', (.05, .05, .24), (.32, .555, .12)), box('gestell', (.05, .05, .24), (-.32, .555, .12)), box('gestell', (.70, .30, .03), (0, .60, .015))]
@uebung('copenhagen', az=20, hoch=12, bild=1)
def _(sk, u):
    z = L(.30, .47, u); h = Haltung(sk, (0, 0, z), 0, kipp=L(94, 104, u) - 14 * 0, kopf=0)
    return h, []
del U['copenhagen']
@uebung('beinheben', az=52, hoch=4, bild=1)
def _(sk, u):
    zb = 2.28; h = Haltung(sk, (0, L(0, .03, u), 1.165), L(0, -16, u), rund=L(0, 22, u), kopf=L(0, 8, u)); w = np.radians(L(2, 96, u))
    for se, s in S2: o = h.p[sk.i['thigh_' + se]]; h.beinfrei(se, o + v([-s * .03, -np.sin(w) * .885, -np.cos(w) * .885]), (0, -.3, 1), 20)
    arme(h, (.29, 0, zb), (-1, 0, 0), (1, .2, -.6), hoch=26); return h, stange(zb, 0, 1.4)

# ───────────── Explosiv
@uebung('box_jumps', az=66, hoch=8, bild=1, dauer=1.5)
def _(sk, u):
    b = [box('holz', (.62, .56, .55), (0, -.72, .275))]
    y = L(.16, -.66, u); z = L(.60, 1.135, u) + .30 * np.sin(np.pi * u) ** 1.2 * (1 - .35 * u); beuge = 1 - np.sin(np.pi * min(1, u)) * .75
    fz = .074 + (.55 * u) + .34 * np.sin(np.pi * u); fy = L(0, -.74, u); h = Haltung(sk, (0, y + .10 * beuge * 0, z), L(46, 40, u) * (.35 + .65 * beuge), kopf=-20 * beuge); fuesse(h, .14, fy, 8, (.15, -1, .1), fz, 25 * np.sin(np.pi * u)); s = schulter(h)
    a = L(-58, 74, u); w = np.radians(a); arme(h, s + v([.24, -np.sin(w) * .50, -np.cos(w) * .50]), (0, -np.cos(w), np.sin(w)), (.4, 1, -.2), faust=.7); return h, b
@uebung('sprung_kniebeugen', az=42, hoch=6, bild=1, dauer=1.5)
def _(sk, u):
    h = Haltung(sk, (0, L(.24, .0, u), L(.56, 1.22, u)), L(42, 2, u), kopf=L(-22, -4, u)); s = schulter(h)
    for se, q in S2: h.bein(se, (q * .16, L(0, .02, u), L(.074, .39, u)), (q * .3, -1, 0), 10, L(0, 48, u))
    w = np.radians(L(-52, 158, u)); arme(h, s + v([.25, -np.sin(w) * .54, -np.cos(w) * .54]), (0, -np.cos(w), np.sin(w)), (.4, 1, -.2) if u < .5 else (1, .2, 0), faust=.45); return h, []
@uebung('kettlebell_swing', az=66, hoch=8, bild=1, dauer=1.6)
def _(sk, u):
    h = Haltung(sk, (0, L(.28, .0, u), L(.80, .953, u)), L(62, -2, u), rund=-6, kopf=L(-26, 0, u)); fuesse(h, .20, .02, 16, (.3, -1, 0)); s = schulter(h); w = np.radians(L(-22, 88, u)); q = L((.035, .17, .62), (.035, s[1] - .56, s[2] + .02), u); q = v([.035, L(.17, s[1] - .565, u) - .12 * np.sin(np.pi * u), L(.60, s[2] + .0, u) - .10 * np.sin(np.pi * u)]); arme(h, q, (-1, 0, 0), (1, .3, -.4)); r = ein(L((0, .55, -.75), (0, -1, -.05), u))
    return h, kettlebell((0, q[1], q[2]), r)
@uebung('medball_rotation', az=28, hoch=8, bild=1, dauer=1.4)
def _(sk, u):
    h = Haltung(sk, (L(-.05, .05, u), .03, L(.86, .90, u)), 12, drehung=L(-24, 26, u), twist=L(-34, 30, u), kopf=-6, kopfdreh=L(40, 6, u)); h.bein('l', (.24, 0, .074), (.3, -1, 0), 24); h.bein('r', (-.24, .04, L(.074, .12, u)), (-.1, -1, 0), L(12, -30, u), L(0, 34, u)); s = schulter(h); m = s + h.brust @ L((-.10, -.34, -.36), (.04, -.50, -.10), u)
    for se, q in S2: h.arm(se, m + h.brust @ v([q * .125, .02, 0]), None, h.brust @ v([q, .5, -.4]), offen=(h.brust @ v([-q * .25, -1, .1]), h.brust @ v([-q, 0, 0])))
    return h, [kugel('ball', .125, m)]
@uebung('seitspruenge', az=8, hoch=8, bild=1, dauer=1.5)
def _(sk, u):
    x = L(-.40, .40, u); lu = .22 * np.sin(np.pi * u); h = Haltung(sk, (x * .92, .10, L(.70, .70, u) + lu), 32, kipp=L(-8, 8, u), kopf=-18); a, b = ('r', 'l') if u < .5 else ('l', 'r'); 
    k = abs(2 * u - 1); q = 1 if u >= .5 else -1; qf = L(-1, 1, u)
    st = v([x + q * .06, 0, .074 + lu * 1.0]); fr = v([x - q * .16, .46, .34 + lu * .6])
    f = {('l' if q > 0 else 'r'): st, ('r' if q > 0 else 'l'): fr}; m = v([0, .25, .22 + lu])
    for se, s in S2: z = f[se] * k + v([x + s * .10, .22, .25 + lu]) * (1 - k); (h.bein(se, z, (s * .1, -1, 0), 4) if k > .9 and (s == q) else h.beinfrei(se, z, (0, -1, -.1), 12))
    s = schulter(h)
    for se, s1 in S2: w = np.radians(52 * -s1 * qf); h.arm(se, h.p[sk.i['upperarm_' + se]] + v([s1 * .08, -np.sin(w) * .42 - .06, -np.cos(w) * .38]), (0, -np.cos(w), np.sin(w)), (s1 * .5, 1, -.1), faust=.7)
    return h, []

# ───────────── Rumpf
@uebung('plank', az=62, hoch=12, bild=1, dauer=4)
def _(sk, u):
    h = Haltung(sk, (0, .10, L(.255, .262, u)), 90 - 6.2, kopf=-12)
    for se, s in S2: h.bein(se, (s * .09, .98, .125), (0, 0, -1), 0, 62)
    s = schulter(h)
    for se, q in S2: h.arm(se, (q * .13, s[1] - .30, .040), (0, 0, 1), (q * .25, .4, -1), faust=1)
    return h, matte(2.2, .8, .25)
@uebung('seitstuetz', az=0, hoch=10, bild=1, dauer=4)
def _(sk, u):
    # liegt auf seinem linken Unterarm (Kopf nach +x), Blick zur Kamera
    z = L(.20, .325, u); w = L(82, 72, u); h = Haltung(sk, (0, 0, z), 0, kipp=w, seit=L(-10, 0, u)); r = dreh(Y, w) @ v([0, 0, -1]); 
    for se, s in S2: h.beinfrei(se, (-.885, .02 if s > 0 else -.03, .062 if s > 0 else .150), (0, -1, 0), 0)
    s = h.p[sk.i['upperarm_l']]; h.arm('l', (s[0] + .02, s[1] - .30, .045), (.15, 0, 1), (.05, .5, -1)); t = h.p[sk.i['upperarm_r']]; h.arm('r', h.p[sk.i['pelvis']] + v([.10, -.10, .19]), (.6, -.8, 0), (.1, .3, 1), faust=.4); return h, matte(2.4, .8, 0)[:0] + [box('matte', (2.2, .8, .014), (-.1, -.05, -.007))]
@uebung('pallof_press', az=30, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .06, .915), 5); fuesse(h, .19, .02, 14, (.25, -1, 0)); s = schulter(h); q = L((0, s[1] - .20, s[2] - .16), (0, s[1] - .57, s[2] - .10), u); h.arm('l', q + v([.02, 0, .02]), (0, -.2, 1), (1, .5, -.5)); h.arm('r', q + v([-.02, -.012, -.03]), (0, -.2, 1), (-1, .5, -.5)); o = v([1.10, s[1] - .30, 1.28])
    return h, turm(o[1], 2.0, 1.22)[:2] + [box('scheibe', (.13, .24, .62), (1.345, o[1], .40))] + rolle(o, Y) + seil(o, q) + [zyl('griff', .014, q - Z * .08, q + Z * .08)]
@uebung('dead_bug', az=62, hoch=18, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, 0, .120), -90, kopf=6); t = {s: h.p[sk.i['thigh_' + s]] for s in 'lr'}; a = {s: h.p[sk.i['upperarm_' + s]] for s in 'lr'}
    h.beinfrei('r', t['r'] + v([0, -.45, .42]), (0, 0, 1), -5); h.beinfrei('l', t['l'] + L((0, -.45, .42), (0, -.86, .07), u), (0, 0, 1), L(-5, 10, u)); h.arm('l', a['l'] + v([-.02, .0, .60]), (0, 1, 0), (.6, -1, 0), faust=.12); h.arm('r', a['r'] + L((.02, .0, .60), (.0, .58, .10), u), L((0, 1, 0), (0, .1, -1), u) if 0 else ein(L((0, 1, .01), (.0, -.15, -1) if 0 else (0, .15, -1), u) + v([.25 * np.sin(np.pi * u), 0, 0])), (-1, -.3, 0), faust=.12); return h, matte(2.2, .8, 0)
@uebung('russian_twist', az=16, hoch=12, bild=1, dauer=2)
def _(sk, u):
    h = Haltung(sk, (0, .10, .135), -38, rund=16, twist=L(-42, 42, u), kopf=6)
    for se, s in S2: h.beinfrei(se, (s * .08, -.62, .22), (0, -.3, 1), 10)
    s = schulter(h); m = s + h.brust @ v([0, -.36, -.26]); 
    for se, q in S2: h.arm(se, m + h.brust @ v([q * .108, .0, 0]), None, h.brust @ v([q, .3, -.4]), offen=(h.brust @ v([-q * .2, -1, -.1]), h.brust @ v([-q, 0, 0])))
    return h, matte(1.9, .8, -.1) + [kugel('ball', .11, m)]
@uebung('holzhacker', az=22, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (L(.03, -.03, u), .04, L(.92, .85, u)), L(4, 18, u), drehung=L(14, -18, u), twist=L(34, -32, u), kopf=L(-4, 0, u), kopfdreh=L(0, 12, u)); h.bein('l', (.23, 0, .074), (.3, -1, 0), 14); h.bein('r', (-.23, 0, .074), (-.3, -1, 0), 14); s = schulter(h); q = s + h.brust @ L((.16, -.44, .20), (-.10, -.42, -.42), u); a = ein(h.brust @ L((0, .2, 1), (0, -.3, 1), u)); 
    h.arm('l', q + a * .035, a, h.brust @ v([1, .5, -.2])); h.arm('r', q - a * .035, a, h.brust @ v([-1, .5, -.4])); o = v([1.12, -.06, 1.86]); return h, turm(-.06, 2.05, 1.24)[:2] + [box('scheibe', (.13, .24, .62), (1.365, -.06, .40))] + rolle(o, Y) + seil(o, q) + [zyl('griff', .014, q - a * .10, q + a * .10)]

# ───────────── Aufwärmen und Ausdauer
@uebung('hampelmann', az=10, hoch=6, bild=1, dauer=1.1)
def _(sk, u):
    h = Haltung(sk, (0, .01, L(.95, .965, u) - .03 * u + .07 * np.sin(np.pi * u)), 2); fz = .09 + .07 * np.sin(np.pi * u); fuesse(h, L(.09, .36, u), 0, 8, (.2, -1, 0), fz, 12); s = schulter(h); w = np.radians(L(10, 160, u)); arme(h, s + v([.21 + .57 * np.sin(w), -.05, -.57 * np.cos(w)]), ein(v([-np.cos(w) * .5, -1, -np.sin(w) * .3])), (.4, .6, .1), faust=.15); return h, []
@uebung('armkreisen', az=24, hoch=6, bild=1, dauer=1.8)
def _(sk, u):
    h = Haltung(sk, (0, .01, .955), 1); fuesse(h, .13); s = schulter(h); w = np.radians(L(35, 125, u)); arme(h, s + v([.21 + .56 * np.sin(w), -.05 - .16 * np.sin(np.pi * u), -.57 * np.cos(w)]), ein((-np.cos(w) * .4, -1, -.2)), (.2, 1, .1), faust=.1); return h, []
@uebung('band_auseinander', az=22, hoch=8, bild=1)
def _(sk, u):
    h = Haltung(sk, (0, .01, .955), 0); fuesse(h, .13); s = schulter(h); w = np.radians(L(8, 88, u)); q = s + v([.16 + .50 * np.sin(w), -.60 * np.cos(w) - .02, -.02]); arme(h, q, (-.0, -.0, 1), (.7, .3, -.6), vor=L(10, -14, u)); return h, [zyl('band', .009, sp(q, 1) , sp(q, -1))]
@uebung('katze_kuh', az=64, hoch=12, bild=1, dauer=3)
def _(sk, u):
    h = Haltung(sk, (0, .20, .52), L(108, 74, u), rund=L(-44, 44, u), kopf=L(-34, 30, u))
    for se, s in S2: h.bein(se, (s * .12, .66, .125), (0, -1, -.6), 0, 88)
    s = schulter(h)
    for se, q in S2: h.arm(se, (q * .19, s[1] - .02, .0), None, (q * .5, 1, 0), offen=((0, -1, 0), (0, 0, -1)))
    return h, matte(1.8, .8, .2)
@uebung('weltbeste_dehnung', az=40, hoch=12, bild=1, dauer=3.4)
def _(sk, u):
    h = Haltung(sk, (0, .10, .40), 62, rund=4, twist=L(0, 52, u), kopf=-10, kopfdreh=L(0, 24, u)); h.bein('l', (.17, -.42, .074), (.35, -1, .2), 6); h.bein('r', (-.10, .90, .135), (0, 0, -1), 0, 56); h.arm('r', (-.16, -.44, 0), None, (-1, .5, .2), offen=((0, -1, 0), (0, 0, -1))); a = h.p[sk.i['upperarm_l']]; h.arm('l', L((.02, -.36, .16), a + v([.16, .02, .60]), u) + v([.22 * np.sin(np.pi * u), 0, 0]), (0, -1, .15), (1, .6, .2), faust=.12); return h, matte(2.2, .9, .25)
@uebung('beinpendel', az=64, hoch=6, bild=1, dauer=1.6)
def _(sk, u):
    h = Haltung(sk, (0, .0, .955), L(8, -5, u)); h.bein('r', (-.11, .0, .074), (0, -1, 0), 6); w = np.radians(L(-34, 62, u)); o = h.p[sk.i['thigh_l']]; h.beinfrei('l', o + v([.02, -np.sin(w) * .87, -np.cos(w) * .87]), (0, -1, .1), L(24, -6, u)); s = schulter(h); h.arm('r', (-.42, -.10, 1.08), (0, -1, 0), (-.3, 1, -.3)); h.arm('l', (.42, .06, 1.02), (0, -1, 0), (.6, 1, 0), faust=.3); return h, [zyl('stahl', .018, (-.42, -.42, 1.08), (-.42, .42, 1.08)), box('gestell', (.05, .05, 1.08), (-.42, -.42, .54)), box('gestell', (.05, .05, 1.08), (-.42, .42, .54)), box('gestell', (.3, .05, .04), (-.42, -.42, .02)), box('gestell', (.3, .05, .04), (-.42, .42, .02))]
@uebung('glute_bridge', az=66, hoch=10, bild=1)
def _(sk, u):
    an = L(0, 27, u); t = np.radians(an); sch = v([0, .47, .115]); d = v([0, np.cos(t), -np.sin(t)]); bc = sch - d * .455; h = Haltung(sk, bc, -(90 + an), kopf=L(4, 26, u)); fuesse(h, .14, -.40, 8, (.1, -.6, 1)); arme(h, (.33, .02, .035), (-.1, -1, 0) if 0 else (-1, -.2, 0), (1, .3, .1), faust=.1); return h, matte(2.0, .8, .1)
@uebung('laufen', az=66, hoch=6, bild=1, dauer=.75)
def _(sk, u):
    c = np.cos(np.pi * u); fl = np.sin(np.pi * u); h = Haltung(sk, (0, 0, .925 + .035 * abs(c)), 9, drehung=6 * c, twist=-14 * c, kopf=-4)
    def lauf(q):    # q: 1 = Bein vorn oben, -1 = Bein hinten
        hoch = (1 - c * c); vor = v([0, -.34, .30]); hin = v([0, .58, .32]); 
        return L(hin, vor, (q * -c + 1) / 2) + v([0, 0, (.10 if q > 0 else -.246) * hoch])
    for se, s in S2: f = lauf(s); h.beinfrei(se, f + v([s * .10, 0, 0]), (0, -1, .1), 14 if s * -c < 0 else -4)
    for se, s in S2: w = np.radians(46 * s * c + 4); o = h.p[sk.i['upperarm_' + se]]; e = o + v([s * .05, -np.sin(w) * .266, -np.cos(w) * .266]); w2 = w + np.radians(88); q = e + v([-s * .07, -np.sin(w2) * .33, -np.cos(w2) * .33]); h.arm(se, q, (0, -np.cos(w2 - np.pi / 2) if 0 else -np.sin(w2 - np.pi / 2) if 0 else -.15, 1), (s * .3, 1, -.5), faust=.75)
    return h, []
@uebung('rad', az=64, hoch=8, bild=1, dauer=1.)
def _(sk, u):
    m = v([0, -.10, .36]); h = Haltung(sk, (0, .22, .96), 36, rund=12, kopf=-26); w = np.pi * u + .6; ge = [];
    for se, s in S2:
        a = w + (np.pi if s < 0 else 0); p = m + v([s * .13, np.sin(a) * .17, np.cos(a) * .17]); h.bein(se, p + v([0, .11, .075]), (0, -1, .3), 2, 8); ge += [box('scheibe', (.09, .10, .025), p), zyl('stahl', .012, m + v([s * .07, 0, 0]), p + v([-s * .06, 0, 0]))]
    arme(h, (.20, -.40, 1.10), (-.15, -1, .35), (.5, 1, -.5)); f = v([0, -.52, .33])
    ge += [zyl('scheibe', .25, f - X * .02, f + X * .02), zyl('scheibenring', .20, f - X * .026, f + X * .026), zyl('gestell', .035, m, f), zyl('gestell', .035, m, (0, .24, .82)), zyl('gestell', .035, f, (0, -.36, .98)), zyl('stahl', .016, (0, -.36, .98), (0, -.36, 1.08)), zyl('griff', .016, (-.22, -.34, 1.08), (.22, -.34, 1.08)), zyl('griff', .016, (.20, -.33, 1.08), (.20, -.47, 1.13)), zyl('griff', .016, (-.20, -.33, 1.08), (-.20, -.47, 1.13)), box('polster', (.17, .27, .06), (0, .24, .85)), zyl('scheibenring', .08, m - X * .05, m + X * .05), box('gestell', (.46, .06, .05), (0, -.62, .025)), box('gestell', (.46, .06, .05), (0, .34, .025)), box('gestell', (.06, .95, .05), (0, -.14, .05)), zyl('gestell', .03, (0, -.52, .08), f), zyl('gestell', .03, m, (0, -.10, .06))]
    return h, ge

# ───────────── Ruhiger Stand für die Muskelkarte (keine Übung): atmet nur leicht
@uebung('stand', az=24, hoch=4, bild=0, dauer=4.2)
def _(sk, u):
    h = Haltung(sk, (0, .01, .962), 1 - .6 * u, rund=-1.2 * u); fuesse(h, .125, 0, 12); haengt(h, x=.335, y=-.005, faust=.16); return h, []
