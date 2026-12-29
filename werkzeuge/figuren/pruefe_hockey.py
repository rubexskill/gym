"""Bild-für-Bild-Kontrolle der Hockey-Szenen: python pruefe_hockey.py <npz> [ids…]
Hände am Schläger, Glieder nicht durch Körper oder Schläger, Ball und Füße auf dem Boden, nichts rutscht, nichts zuckt."""
import sys, numpy as np
from bilder import lade
from spieler import *
import hockey
def strecke(a, b, c, d):
    """Kleinster Abstand zweier Strecken."""
    s = np.linspace(0, 1, 13)[:, None]; p = a + (b - a) * s; q = c + (d - c) * s; return np.linalg.norm(p[:, None] - q[None], axis=2).min()
DICK = dict(oberarm=.045, unterarm=.036, hand=.035, schenkel=.075, wade=.052, rumpf=.115, kopf=.085)
def teile(h, sk):
    P = lambda n: h.p[sk.i[n]]; aus = {}
    for se in 'lr': aus['oberarm_' + se] = (P('upperarm_' + se), P('lowerarm_' + se)); aus['unterarm_' + se] = (P('lowerarm_' + se), P('hand_' + se)); aus['schenkel_' + se] = (P('thigh_' + se), P('calf_' + se)); aus['wade_' + se] = (P('calf_' + se), P('foot_' + se))
    v0 = P('spine_01'); aus['rumpf'] = (v0 + h.brust @ v([0, -.02, .02]), P('spine_03') + h.brust @ v([0, -.02, .16])); aus['kopf'] = (h.ort('head', sk['head'] + v([0, -.02, .05])), h.ort('head', sk['head'] + v([0, -.02, .10]))); return aus
PAARE = [(a, b) for se, an in (('l', 'r'), ('r', 'l')) for a, b in [(f'unterarm_{se}', 'rumpf'), (f'unterarm_{se}', f'schenkel_{se}'), (f'unterarm_{se}', f'schenkel_{an}'), (f'oberarm_{se}', f'schenkel_{se}'), (f'unterarm_{se}', f'wade_{an}'), (f'unterarm_{se}', f'wade_{se}'), (f'unterarm_{se}', 'kopf'), (f'oberarm_{se}', 'kopf')]] + [('unterarm_l', 'unterarm_r'), ('schenkel_l', 'wade_r'), ('schenkel_r', 'wade_l'), ('wade_l', 'wade_r'), ('unterarm_l', 'oberarm_r'), ('unterarm_r', 'oberarm_l')]
def winkel(S, h, sk):
    """Was man an einer Vorlage abliest: Beugung in Knie und Hüfte, Rumpfneigung, Schläger zum Boden, Höhe der Hände."""
    P = lambda n: h.p[sk.i[n]]; beugung = lambda a, b, c: float(np.degrees(np.arccos(np.clip(ein(b - a) @ ein(c - b), -1, 1)))); rumpf = ein(P('spine_03') - P('spine_01')); k, d, w, n = h.S; m = {}
    for se in 'lr':
        m['knie_' + se] = beugung(P('thigh_' + se), P('calf_' + se), P('foot_' + se)); m['huefte_' + se] = float(np.degrees(np.arccos(np.clip(-rumpf @ ein(P('calf_' + se) - P('thigh_' + se)), -1, 1)))); m['hand_' + se] = 100 * float(h.mitte[se][2]); m['fuss_' + se] = P('foot_' + se)
    m['rumpf'] = float(np.degrees(np.arccos(np.clip(rumpf[2], -1, 1)))); m['schlaeger'] = float(np.degrees(np.arcsin(np.clip(-d[2], -1, 1)))); m['becken'] = 100 * float(P('pelvis')[2]); m['schritt'] = 100 * float(np.linalg.norm((P('foot_l') - P('foot_r'))[:2])); m['vorfuss'] = 100 * float(P('foot_r')[1] - P('foot_l')[1])
    return {a: b for a, b in m.items() if not a.startswith('fuss')}
def pruefe(S, sk):
    F = [S.bild(sk, i) for i in range(S.n)]; m = {}
    def merk(n, w, i, groesser=True):
        if n not in m or (w > m[n][0]) == groesser: m[n] = (round(float(w), 3), i)
    for i, h in enumerate(F):
        for x in {x for x in h.warn if x.startswith('thigh')}: merk('reicht nicht: ' + x.split(':')[0], float(x.split(':')[1].split()[0]), i)
        k, d, w, n = h.S; o = k - d * LANG; gl, gr = h.griff; merk('Hand links neben Schaft cm', 100 * np.linalg.norm(h.mitte['l'] - gl), i)
        if h.fr == 0: merk('Hand rechts neben Schaft cm', 100 * np.linalg.norm(h.mitte['r'] - gr), i)
        for se in 'lr':
            merk(f'Handgelenk {se} Grad', h.knick[se], i); e = [h.p[sk.i[f'{x}_{se}']] for x in ('upperarm', 'lowerarm', 'hand')]; merk(f'Ellbogen {se} am engsten Grad', np.degrees(np.arccos(ein(e[0] - e[1]) @ ein(e[2] - e[1]))), i, False)
        T = teile(h, sk)
        for a, b in PAARE: merk(f'Luft {a}–{b} cm', 100 * (strecke(*T[a], *T[b]) - DICK[a.split("_")[0]] - DICK[b.split("_")[0]]), i, False)
        for a in T:
            if 'arm' in a: continue
            merk(f'Luft Schläger–{a} cm', 100 * (strecke(o, k, *T[a]) - DICK[a.split('_')[0]] - .016), i, False)
        lo = rand_unten(k, d, w)[:, 2].min(); merk('Schläger unter dem Boden cm', -100 * lo, i)
        if h.ball is not None and h.ball[3] > .05: merk('Ball unter dem Boden cm', 100 * (BALL - h.ball[2]), i)
        for g in F[(i + 1) % S.n:(i + 1) % S.n + 1]:
            dv = v([*(S.weg((i + 1) / S.n) - S.weg(i / S.n)), 0])
            for se in 'lr':
                if h.steht[se] and g.steht[se]: merk(f'Fuß {se} rutscht cm', 100 * np.linalg.norm(g.stand[se] - h.stand[se] + dv), i)
            for b in ('upperarm_l', 'lowerarm_l', 'hand_l', 'upperarm_r', 'lowerarm_r', 'hand_r', 'thigh_l', 'calf_l', 'thigh_r', 'calf_r', 'pelvis', 'spine_03', 'head'):
                a = np.degrees(np.arccos(np.clip((np.trace(h.R[sk.i[b]].T @ g.R[sk.i[b]]) - 1) / 2, -1, 1))); merk(f'dreht je Bild {b} Grad', a, i)
            if h.ball is not None and h.ball[3] > .3 and g.ball[3] > .3: merk('Ball springt cm', 100 * np.linalg.norm(g.ball[:3] - h.ball[:3]), i)
    return m
GRENZEN = [('reicht nicht', 1.5, 1), ('neben Schaft', .8, 1), ('Handgelenk', 62, 1), ('Ellbogen', 42, 0), ('Luft Schläger', -1.0, 0), ('Luft', -2.2, 0), ('Schläger unter', .3, 1), ('Ball unter', .3, 1), ('rutscht', .4, 1), ('dreht je Bild', 34, 1)]
if __name__ == '__main__':
    d, sk = lade(sys.argv[1]); alles = '-a' in sys.argv; ids = [x for x in sys.argv[2:] if x != '-a'] or list(SZENEN); schlecht = 0
    for id in ids:
        S = SZENEN[id].loese(sk); m = pruefe(S, sk); x = np.abs(S.E).max(0); print(f'── {id}: {S.n} Bilder, nachgegeben Becken {100 * x[:3].max():.0f} cm, Rumpf {x[3:7].max():.0f}°, Schläger {x[7:9].max():.0f}°, Griff {100 * x[9]:.0f} cm')
        for n, (w, i) in m.items():
            g = next((g for g in GRENZEN if g[0] in n), None); f = g and (w > g[1] if g[2] else w < g[1]); schlecht += bool(f)
            if f or alles: print('  ', '✗' if f else ' ', n, w, f'(Bild {i})')
        # Vorlage: zu bestimmten Zeitpunkten müssen die abgelesenen Winkel stimmen
        for t, soll in S.soll:
            i = round(t * S.n) % S.n; m = winkel(S, S.bild(sk, i), sk); daneben = {a: (round(m[a]), b) for a, b in soll.items() if not b[0] <= m[a] <= b[1]}; schlecht += len(daneben)
            if daneben or alles: print(f"   {'✗' if daneben else ' '} Vorlage t={t}: " + ', '.join(f'{a} {round(m[a])} (soll {b[0]}…{b[1]})' for a, b in soll.items() if alles or a in daneben))
    print('alles gut' if not schlecht else f'{schlecht} Auffälligkeiten'); sys.exit(bool(schlecht))
