"""Geräte aus einfachen Formen. Jede Form: ('zyl', Farbe, Radius, a, b), ('box', Farbe, Größe, Mitte, Drehung) oder ('kugel', Farbe, Radius, Mitte).
Reihenfolge und Anzahl müssen in jedem Bild gleich sein, damit die App dazwischen rechnen kann."""
import numpy as np
from pose import dreh, ein, X, Y, Z
v = np.array
def zyl(f, r, a, b): return ('zyl', f, r, v(a, float), v(b, float))
def box(f, g, m, R=None): return ('box', f, tuple(g), v(m, float), np.eye(3) if R is None else R)
def kugel(f, r, m): return ('kugel', f, r, v(m, float))

def langhantel(m, achse=X, breite=2.0, scheiben=((.215, .038), (.17, .028))):
    m = v(m, float); a = ein(achse); h = breite / 2; aus = [zyl('stahl', .0135, m - a * h * .68, m + a * h * .68)]
    for s in (-1, 1):
        aus += [zyl('stahl', .024, m + s * a * h * .68, m + s * a * h), zyl('stahl', .034, m + s * a * (h * .68 - .01), m + s * a * (h * .68 + .012))]
        x = h * .68 + .014
        for r, d in scheiben:
            aus += [zyl('scheibe', r, m + s * a * x, m + s * a * (x + d)), zyl('scheibenring', r * .62, m + s * a * (x - .002), m + s * a * (x + d + .002)), zyl('stahl', .05, m + s * a * (x - .004), m + s * a * (x + d + .004))]; x += d + .004
    return aus
def kurzhantel(m, achse=X, gross=1.):
    m = v(m, float); a = ein(achse); aus = [zyl('stahl', .015, m - a * .07, m + a * .07)]
    for s in (-1, 1): aus += [zyl('scheibe', .056 * gross, m + s * a * .066, m + s * a * .135), zyl('scheibenring', .050 * gross, m + s * a * .062, m + s * a * .139)]
    return aus
def kettlebell(griff, runter=-Z, quer=X):
    g, r, q = v(griff, float), ein(runter), ein(quer)
    return [zyl('stahl', .015, g - q * .055, g + q * .055), zyl('stahl', .015, g - q * .055, g - q * .07 + r * .08), zyl('stahl', .015, g + q * .055, g + q * .07 + r * .08), kugel('scheibe', .098, g + r * .155)]
def bank(kopf, fuss, hoehe=.44, dick=.075, breite=.28):
    """Flachbank zwischen zwei Punkten (nur y zählt)."""
    y0, y1 = fuss, kopf; m = (y0 + y1) / 2; l = abs(y1 - y0)
    aus = [box('polster', (breite, l, dick), (0, m, hoehe - dick / 2)), box('gestell', (.06, l * .9, .045), (0, m, hoehe - dick - .022))]
    for y in (y0 + (.16 if y1 > y0 else -.16), y1 - (.16 if y1 > y0 else -.16)): aus += [box('gestell', (.055, .055, hoehe - dick - .03), (0, y, (hoehe - dick) / 2)), box('gestell', (.46, .06, .04), (0, y, .02))]
    return aus
def schraegbank(gelenk, winkel, sitz=.34, lehne=.86):
    """Sitz nach -y, Lehne vom Gelenk nach hinten oben. winkel = Neigung der Lehne über der Waagerechten."""
    g = v(gelenk, float); w = np.radians(winkel); d = v([0, np.cos(w), np.sin(w)]); n = v([0, -np.sin(w), np.cos(w)]); R = np.stack([X, d, n], 1)
    return [box('polster', (.29, lehne, .07), g + d * lehne / 2 - n * .035, R), box('polster', (.30, sitz, .07), g + v([0, -sitz / 2 - .02, -.035])), box('gestell', (.06, .055, g[2] - .07), g + v([0, -.12, -.035 - g[2] / 2])),
            box('gestell', (.05, .05, max(.2, g[2] + d[2] * lehne * .45 - .12)), g * [1, 1, 0] + v([0, d[1] * lehne * .5 + .05, (g[2] + d[2] * lehne * .45 - .10) / 2])), box('gestell', (.07, 1.0, .045), g * [1, 1, 0] + v([0, .12, .022])), box('gestell', (.48, .06, .045), g * [1, 1, 0] + v([0, .60, .022])), box('gestell', (.48, .06, .045), g * [1, 1, 0] + v([0, -.34, .022]))]
def turm(y, h=2.15, x=0): return [box('gestell', (.11, .11, h), (x, y, h / 2)), box('gestell', (.62, .42, .05), (x, y, .025)), box('scheibe', (.24, .13, .62), (x, y + np.sign(y or 1) * .125, .40))]
def seil(a, b, r=.0055): return [zyl('seil', r, a, b)]
def rolle(m, achse=X): m = v(m, float); return [zyl('scheibenring', .045, m - ein(achse) * .014, m + ein(achse) * .014), zyl('stahl', .014, m - ein(achse) * .03, m + ein(achse) * .03)]
def kiste(m, g): return [box('holz', g, m)]
def stange(z, y=0, breite=1.25, pfosten=True):
    aus = [zyl('stahl', .016, (-breite / 2, y, z), (breite / 2, y, z))]
    if pfosten: aus += [box('gestell', (.07, .07, z + .06), (s * breite / 2, y, (z + .06) / 2)) for s in (-1, 1)]
    return aus
def matte(l=1.9, b=.66, y=0): return [box('matte', (b, l, .014), (0, y, -.007))]
def schlaeger(oben, kopf, vorn=-Y):
    """Hockeyschläger: Griffende, unteres Schaftende, wohin die Keule zeigt. Der Haken ist ein Halbkreis aus kurzen Stücken."""
    o, k = v(oben, float), v(kopf, float); d = ein(k - o); w = v(vorn, float); w = ein(w - w @ d * d); r = .046; m = k + w * r
    p = [m - w * r * np.cos(t) + d * r * np.sin(t) for t in np.radians((0, 38, 76, 114, 152, 186))]; g = o + d * .34
    return [zyl('schlaegergriff', .0165, o, g), zyl('schlaeger', .0135, g, k), kugel('schlaegergriff', .0175, o)] + [zyl('schlaeger', .0155, a, b) for a, b in zip(p[:-1], p[1:])] + [kugel('schlaeger', .0155, q) for q in p]
def hockeyball(m): return [kugel('hockeyball', .038, m)]
