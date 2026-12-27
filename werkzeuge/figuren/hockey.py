"""Hockey-Bewegungen für „Fürs Hockey“: Der Körper zeigt, wofür eine Übung gut ist. Gleiche Bauart wie bewegungen.py, Kennungen mit hockey_.
ablauf: 'pendel' läuft hin und zurück (Laufen), 'schwung' holt langsam aus, zieht schnell durch, bleibt kurz stehen und holt wieder aus."""
import numpy as np
from pose import Haltung, dreh, ein, X, Y, Z
from geraete import *
from bewegungen import U, uebung, L, S2, sp, schulter
v = np.array
LANG = .88
def hockey(id, ablauf='pendel', **k):
    def f(fn): uebung('hockey_' + id, **k)(fn); U['hockey_' + id]['ablauf'] = ablauf; return fn
    return f
def boden(o, k):
    """Keule liegt auf Höhe von k auf, auch wenn der Griff wandert: der Schläger behält seine Länge."""
    if k[2] > .2 or o[2] - k[2] > LANG - .02: return o + ein(k - o) * LANG
    q = (k - o) * [1, 1, 0]; return v([*(o + ein(q) * np.sqrt(LANG ** 2 - (o[2] - k[2]) ** 2))[:2], k[2]])
def halte(h, oben, kopf, links=.05, rechts=.30, el=(.8, .5, -.3), er=(-.8, .6, -.2), vorn=-Y):
    """Beide Hände am Schläger: links oben am Griff, rechts tiefer (immer so, Hockeyschläger gibt es nur für rechts)."""
    o, k = v(oben, float), v(kopf, float); sl, sr = (h.p[h.sk.i['upperarm_' + se]] for se in 'lr')
    for _ in range(80):    # beide Hände müssen hinkommen: rechte Hand höher fassen, sonst den Griff heranholen
        d = ein(boden(o, k) - o); wl, wr = o + d * links - sl, o + d * rechts - sr
        if np.linalg.norm(wr) > .585: rechts = max(.19, rechts - .012); o -= ein(wr) * .006
        elif np.linalg.norm(wl) > .585: o -= ein(wl) * .008
        else: break
    h.arm('l', o + d * links, d, el, ruhig=True); h.arm('r', o + d * rechts, d, er, ruhig=True); h.kopf = o + d * LANG; return schlaeger(o, h.kopf, vorn)
def bogen(a, m, b, u):
    """Durch drei Punkte: Mitte genau bei u = 0,5."""
    a, m, b = v(a, float), v(m, float), v(b, float); return L(a, m, u * 2) if u <= .5 else L(m, b, u * 2 - 1)
def weich(a, m, b, u):
    a, m, b = v(a, float), v(m, float), v(b, float); return a * (1 - u) * (1 - 2 * u) + m * 4 * u * (1 - u) + b * u * (2 * u - 1)

def _lauf(neigung, tiefe, weit, arme):
    def f(sk, u):
        c = np.cos(np.pi * u); hoch = 1 - c * c; h = Haltung(sk, (0, 0, .925 - tiefe + .03 * abs(c)), neigung, drehung=6 * c, twist=-12 * c, kopf=-neigung * .75)
        for se, s in S2:
            q = -s * c; f0 = L((0, .58 + weit, .32), (0, -.34 - weit * .3, .30 + weit * .5), (q + 1) / 2) + v([0, 0, (.10 if s > 0 else -.246 + tiefe * .5) * hoch]); h.beinfrei(se, f0 + v([s * .10, 0, 0]), (0, -1, .1), 14 if q < 0 else -4)
        g = []
        for se, s in S2:
            w = np.radians(arme * s * c * (1 if s > 0 else .5) + 4); o = h.p[sk.i['upperarm_' + se]]; e = o + v([s * .05, -np.sin(w) * .266, -np.cos(w) * .266]); w2 = w + np.radians(82); q = e + v([-s * .06, -np.sin(w2) * .33, -np.cos(w2) * .33])
            if se == 'r': d = ein((.10, -1, -.42 + .30 * c)); h.arm(se, q, d, (s * .3, 1, -.5), ruhig=True); g = schlaeger(q - d * .24, q + d * (LANG - .24), -Z + X * .2)
            else: h.arm(se, q, (0, -.15, 1), (s * .3, 1, -.5), faust=.75)
        return h, g
    return f
hockey('antritt', az=66, hoch=6, dauer=.62)(_lauf(30, .07, .10, 58))
hockey('lauf', az=62, hoch=6, dauer=.8)(_lauf(11, 0, 0, 40))

@hockey('tief', az=34, hoch=12, dauer=1.5)
def _(sk, u):
    x = L(-.34, .10, u); h = Haltung(sk, (.02 * (2 * u - 1), .20, .66), 50, drehung=L(-8, 4, u), twist=L(-10, 8, u), rund=-4, kopf=-34)
    h.bein('l', (.27, -.13, .074), (.35, -1, .1), 18); h.bein('r', (-.27, .12, .10), (-.4, -1, .1), 20, 16)
    k = v([x, -.66, .075]); o = v([L(.06, .16, u), -.40, .86]); g = halte(h, o, k, .05, .36, el=(1, -.1, .1), er=(-.9, .5, .3), vorn=ein((.15, -1, .0)))
    return h, g + hockeyball((x + L(.075, -.06, u), -.72, .038))

@hockey('schlag', 'schwung', az=6, hoch=8, dauer=2.6)
def _(sk, u):
    h = Haltung(sk, L((-.07, .06, .85), (.13, .02, .86), u), weich(14, 27, 10, u), drehung=weich(-28, 2, 40, u), twist=weich(-42, -2, 26, u), kopf=-4, kopfdreh=weich(52, 4, -14, u))
    h.bein('l', (.32, -.04, .074), (.35, -1, 0), 28); h.bein('r', (-.28, .06, L(.074, .13, u)), (-.15, -1, 0), L(14, -26, u), L(0, 36, u))
    w = np.radians(bogen(-150, 0, 128, u)); d = ein((np.sin(w), -.42 * max(0, np.cos(w)) - .10, -np.cos(w))); o = weich((-.24, -.36, 1.10), (.05, -.42, .87), (.36, -.34, 1.16), u)
    g = halte(h, o, o + d, .05, .17, el=weich((.6, -.3, -.6), (.8, .1, -.1), (.6, .4, -.7), u), er=weich((-.6, .5, -.8), (-.8, .5, -.3), (-.2, -.6, -.7), u), vorn=ein((0, -1, -.12)))
    t = ein((0, -.52, -1)); im = v([.05, -.42, .87]) + t * LANG; q = max(0, u - .5) * 2
    return h, g + hockeyball((im[0] + .055 + 1.0 * q, im[1] + .03, .038 + .10 * q))

@hockey('schlenzer', 'schwung', az=-14, hoch=10, dauer=2.6)
def _(sk, u):
    h = Haltung(sk, L((-.16, .10, .70), (.17, .04, .76), u), L(40, 24, u), drehung=L(-30, 30, u), twist=L(-30, 24, u), kopf=-14, kopfdreh=L(40, 0, u))
    h.bein('l', (.46, -.08, .074), (.5, -1, 0), 34); h.bein('r', (-.44, .14, L(.074, .13, u)), (-.4, -1, 0), L(24, -14, u), L(0, 34, u))
    k = weich((-.62, -.50, .09), (.02, -.74, .09), (.62, -.60, .42), u); o = weich((-.12, -.46, .84), (.06, -.46, .88), (.16, -.36, 1.02), u)
    g = halte(h, o, k, .05, .42, el=weich((.9, -.2, .2), (.9, 0, .1), (.8, .4, -.2), u), er=(-.8, .6, -.1), vorn=ein((0, -1, -.05)))
    kp = h.kopf; q = max(0, (u - .75) * 4); return h, g + hockeyball(kp + v([.05, -.055, -.045 if u < .6 else -.02]) + q * v([.42, -.02, .16]))

@hockey('wechsel', az=4, hoch=8, dauer=1.25)
def _(sk, u):
    s = 2 * u - 1; h = Haltung(sk, (.24 * s, .16, .70 + .05 * (1 - s * s)), 38, drehung=-10 * s, kipp=-6 * s, twist=-6 * s, kopf=-26)
    h.bein('l', (L(.40, .56, u), L(-.02, -.08, u), .074 + .05 * (1 - u)), (.35, -1, 0), 16, 10 * (1 - u)); h.bein('r', (L(-.56, -.40, u), L(-.08, -.02, u), .074 + .05 * u), (-.35, -1, 0), 16, 10 * u)
    m = schulter(h); k = v([.24 * s - .22 + .10 * s, -.80, .10]); o = v([m[0] + .12, m[1] - .16, m[2] - .42]); g = halte(h, o, k, .05, .36, el=(1, 0, 0), er=(-.9, .5, .2))
    return h, g + hockeyball(v([h.kopf[0] + .07, h.kopf[1] - .05, .038]))

@hockey('abwehr', 'schwung', az=52, hoch=10, dauer=2.4)
def _(sk, u):
    h = Haltung(sk, L((0, .16, .80), (.04, -.16, .56), u), L(30, 46, u), drehung=L(0, 12, u), twist=L(0, 14, u), kopf=L(-20, -34, u))
    h.bein('l', L((.16, .02, .074), (.20, -.62, .074), u) + v([0, 0, .10 * np.sin(np.pi * u)]), (.2, -1, .2), 10); h.bein('r', L((-.20, .20, .09), (-.20, .52, .13), u), (-.2, -1, -.1), 14, L(14, 48, u))
    m = schulter(h); o = L((m[0] + .16, m[1] - .20, m[2] - .40), (.22, m[1] - .43, .50), u); k = L((-.22, -.80, .10), (.10, -1.40, .06), u); d = ein(k - o)
    for _ in range(120):
        w = o + d * .05 - h.p[sk.i['upperarm_l']]; d = ein(boden(o, k) - o)
        if np.linalg.norm(w) < .515: break
        o = o - ein(w) * .006
    h.arm('l', o + d * .05, d, L((1, .1, 0), (.8, .6, .4), u), ruhig=True); sr = h.p[sk.i['upperarm_r']]; q = o + d * .22; w = q - sr; q = L(sr + w * min(1, .58 / np.linalg.norm(w)), sr + v([-.30, .10, -.42]), min(1, u * 1.6)); h.arm('r', q, L(d, (0, -1, .1), min(1, u * 1.6)), (-.8, .6, .1), faust=L(1, .6, u), ruhig=True)
    return h, schlaeger(o, o + d * LANG, ein((-.9, -.3, 0))) + hockeyball((-.02, -1.52, .038))

@hockey('abschirmen', az=-22, hoch=8, dauer=1.9)
def _(sk, u):
    h = Haltung(sk, L((.04, .14, .72), (-.05, .12, .68), u), 36, drehung=L(-14, -4, u), kipp=L(-5, 5, u), twist=L(-10, 2, u), kopf=-24, kopfdreh=L(26, 14, u))
    h.bein('l', (.34, .02, .074), (.4, -1, 0), 22); h.bein('r', (-.34, .06, .074), (-.4, -1, 0), 22)
    s = h.p[sk.i['upperarm_l']]; h.arm('l', s + L((.36, -.26, -.10), (.30, -.34, -.16), u), (-.2, -.5, 1), (.8, .4, .5), faust=.7)
    k = v([L(-.42, -.50, u), -.66, .09]); s = h.p[sk.i['upperarm_r']]; q = s + v([-.03, -.24, L(-.44, -.40, u)]); d = ein(k - q); d = ein(boden(q - d * .20, k) - q + d * .20); h.arm('r', q, d, (-.9, .6, .1), ruhig=True)
    o = q - d * .20; return h, schlaeger(o, o + d * LANG) + hockeyball(o + d * LANG + v([.06, -.05, -.03]))
