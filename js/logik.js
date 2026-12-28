// Rechnen rund ums Training: nächste Gewichte, Aufwärmsätze, Scheiben, Bestwerte. Reine Funktionen, ohne Anzeige.
import { uebung, bereichVon } from './uebungen.js';
import { plusTage, tageBis, montag } from './zeit.js';

const n = x => (typeof x === 'number' && Number.isFinite(x) ? x : null);
export const kg = x => String(Math.round(x * 100) / 100).replace('.', ',');
export const dauerS = s => (s >= 60 ? (s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')} Min` : `${s / 60} Min`) : `${s} s`);
/** Ein Satz in Worten: „45 kg × 6“, „8 Wdh“, „45 s“. */
export function satzText(u, s) {
  if (u.art === 'zeit') return dauerS(s.wdh ?? 0);
  if (u.art === 'wdh') return n(s.kg) ? `${s.wdh} × mit ${kg(s.kg)} kg` : `${s.wdh} Wdh`;
  return `${kg(s.kg ?? 0)} kg × ${s.wdh}`;
}
export const zielText = (u, z) => (u.art === 'zeit' ? (z[0] === z[1] ? dauerS(z[0]) : z[1] < 90 ? `${z[0]}–${z[1]} s` : z[0] % 60 || z[1] % 60 ? `${dauerS(z[0])}–${dauerS(z[1])}` : `${z[0] / 60}–${z[1] / 60} Min`) : z[0] === z[1] ? `${z[0]} Wdh` : `${z[0]}–${z[1]} Wdh`);

/** Geschätzte Kraft für eine Wiederholung (Epley). Über 12 Wiederholungen wird das ungenau, deshalb gedeckelt. */
export const kraft = s => { const w = n(s.wdh) ?? 0, k = n(s.kg) ?? 0; return w < 1 ? 0 : w === 1 ? k : k * (1 + Math.min(w, 12) / 30); };
/** Vergleichswert eines Satzes, je nach Art der Übung. */
export const wertung = (u, s) => (u.art === 'gewicht' ? kraft(s) : (n(s.wdh) ?? 0) + (n(s.kg) ?? 0) * .5);
export const arbeit = e => (e?.saetze ?? []).filter(s => s.art !== 'w' && (n(s.wdh) ?? 0) > 0);
export const bester = (u, saetze) => saetze.reduce((b, s) => (!b || wertung(u, s) > wertung(u, b) ? s : b), null);

/** Alle Male einer Übung, ältestes zuerst: [{ datum, saetze, best, wert, einheit }] */
export function verlauf(einheiten, id) {
  const u = uebung(id), m = new Map();
  for (const e of [...einheiten].sort((a, b) => (a.datum + (a.beginn ?? '')).localeCompare(b.datum + (b.beginn ?? '')))) for (const x of e.uebungen ?? []) {
    if (x.uebung !== id) continue;
    const s = arbeit(x);
    if (!s.length) continue;
    const da = m.get(e.datum), alle = [...(da?.saetze ?? []), ...s], b = bester(u, alle);
    m.set(e.datum, { datum: e.datum, saetze: alle, best: b, wert: wertung(u, b), einheit: e.id, leicht: !!e.entlastung });
  }
  return [...m.values()];
}

const runde = (x, s) => Math.round(x / s) * s;
export function rundeGewicht(x, u, auf = 0) {
  const s = u.schritt || 2.5, min = u.stange ?? s;
  return Math.max(min, Math.round((auf > 0 ? Math.ceil(x / s - 1e-6) : auf < 0 ? Math.floor(x / s + 1e-6) : Math.round(x / s)) * s * 100) / 100);
}

/**
 * Was kommt als Nächstes? Doppelte Steigerung: erst mehr Wiederholungen bis zum oberen Ziel, dann mehr Gewicht.
 * Rückgabe: { art: 'steigern'|'halten'|'senken'|'neu'|'entlastung', kg, wdh, text, grund }
 */
export function naechstes(id, ziel, v, { entlastung = false, muede = false } = {}) {
  const u = uebung(id), [min, max] = ziel ?? u.wdh, gew = u.art === 'gewicht', schritt = u.schritt || 2.5, z = v.filter(x => !x.leicht), l = z.at(-1);
  if (!l) return { art: 'neu', kg: gew ? u.start ?? u.stange ?? 10 : null, wdh: min, text: 'Zum Einstieg', grund: gew ? 'Such dir ein Gewicht, bei dem noch 2–3 Wiederholungen gehen würden.' : 'Fang locker an und taste dich heran.' };
  if (u.gruppe === 'Ausdauer') return naechsterLauf(u, [min, max], l, entlastung);
  const s = l.saetze, k = gew ? Math.max(...s.map(x => n(x.kg) ?? 0)) : n(l.best?.kg), haupt = gew ? s.filter(x => (n(x.kg) ?? 0) >= k - .01) : s;
  const gefuehl = haupt.map(x => x.g).filter(Boolean), hart = gefuehl.filter(g => g === 'h').length, leicht = gefuehl.length > 0 && gefuehl.every(g => g === 'l');
  const alleOben = haupt.every(x => x.wdh >= max), untenRaus = haupt.filter(x => x.wdh < min).length, mitte = Math.max(min, Math.min(...haupt.map(x => x.wdh)));
  if (entlastung) return { art: 'entlastung', kg: gew ? rundeGewicht(k * .85, u, -1) : k, wdh: u.art === 'zeit' ? min : Math.max(min, Math.min(max, mitte)), text: 'Leichte Woche', grund: 'Weniger Gewicht, saubere Technik. Danach geht es wieder hoch.' };
  if (muede && !untenRaus) return { art: 'halten', kg: k, wdh: gew ? mitte : Math.min(...s.map(x => x.wdh)), text: 'Halten', grund: 'Du bist seit Tagen weniger erholt. Gleiches Gewicht, sauber.' };
  if (!gew) {
    const plus = u.art === 'zeit' ? 5 : 1, w = Math.min(...s.map(x => x.wdh));
    if (hart * 2 > gefuehl.length && untenRaus) return { art: 'halten', kg: k, wdh: Math.max(1, w), text: 'Halten', grund: 'Letztes Mal war es hart. Erst sauber wiederholen.' };
    const neu = u.art === 'zeit' ? runde(w + plus, 5) : w + plus;
    return { art: 'steigern', kg: k, wdh: neu, text: 'Steigern', grund: u.art === 'zeit' ? `${plus} Sekunden länger als letztes Mal.` : w >= max ? 'Ziel geschafft. Eine mehr, oder nimm Zusatzgewicht.' : 'Eine Wiederholung mehr als letztes Mal.' };
  }
  const zuletzt2 = z.slice(-3), schwach = x => arbeitHart(x, min);
  if (zuletzt2.length === 3 && zuletzt2.every(schwach)) return { art: 'senken', kg: rundeGewicht(k * .9, u, -1), wdh: max, text: 'Etwas runter', grund: 'Dreimal unter dem Ziel. Mit 10 % weniger kommst du schneller wieder voran.' };
  if (untenRaus * 2 >= haupt.length || (hart === haupt.length && hart > 0 && !alleOben)) return { art: 'halten', kg: k, wdh: Math.max(min, mitte), text: 'Halten', grund: untenRaus ? 'Letztes Mal fehlten Wiederholungen. Gleiches Gewicht, sauber.' : 'Letztes Mal war es hart. Gleiches Gewicht nochmal.' };
  if (alleOben && hart < haupt.length) return { art: 'steigern', kg: rundeGewicht(k + schritt, u), wdh: min, text: 'Steigern', grund: `Alle Sätze mit ${max} geschafft. Jetzt ${kg(schritt)} kg mehr.` };
  if (leicht && mitte >= min) return { art: 'steigern', kg: rundeGewicht(k + schritt, u), wdh: Math.max(min, mitte - 1), text: 'Steigern', grund: `War leicht. Probier ${kg(schritt)} kg mehr.` };
  const w = Math.min(max, mitte + 1);
  return { art: 'steigern', kg: k, wdh: w, text: 'Eine mehr', grund: `Gleiches Gewicht, ${w} statt ${mitte} Wiederholungen. Bei ${max} kommt Gewicht dazu.` };
}
/** Ausdauer: Intervalle bleiben gleich lang und werden schneller, lockere Läufe werden langsam länger. */
function naechsterLauf(u, [min, max], l, entlastung) {
  const w = l.best.wdh, g = l.saetze.map(x => x.g).filter(Boolean), leicht = g.length > 0 && g.every(x => x === 'l'), hart = g.filter(x => x === 'h').length * 2 > g.length;
  if (entlastung) return { art: 'entlastung', kg: null, wdh: min, text: 'Leichte Woche', grund: u.hart ? 'Eine Runde weniger, gleiches Tempo.' : 'Kürzer und ganz locker.' };
  if (u.hart) return leicht ? { art: 'steigern', kg: null, wdh: min, text: 'Etwas schneller', grund: 'Letztes Mal war es leicht. Lauf die schnellen Teile einen Tick schneller.' }
    : { art: 'halten', kg: null, wdh: min, text: 'Gleiches Tempo', grund: hart ? 'Letztes Mal war es hart. Fang die erste Runde ruhiger an.' : 'Alle Runden gleich schnell. Wenn es leicht wird, etwas schneller.' };
  if (hart) return { art: 'halten', kg: null, wdh: Math.max(300, runde(w, 60)), text: 'Gleich lang', grund: 'Letztes Mal war es hart. Lauf langsamer, nicht länger.' };
  const neu = Math.max(w, Math.min(max, Math.max(runde(w * 1.1, 60), runde(w, 60) + 60)));
  return neu > w ? { art: 'steigern', kg: null, wdh: neu, text: 'Etwas länger', grund: `${dauerS(neu)} statt ${dauerS(runde(w, 60))}. Steigere langsam, das Tempo bleibt locker.` } : { art: 'halten', kg: null, wdh: neu, text: 'Reicht so', grund: 'Lang genug. Bleib locker dabei.' };
}
const arbeitHart = (x, min) => { const k = Math.max(...x.saetze.map(s => n(s.kg) ?? 0)), h = x.saetze.filter(s => (n(s.kg) ?? 0) >= k - .01); return h.filter(s => s.wdh < min).length * 2 >= h.length; };

/** Nach einem Satz: soll das Gewicht für den nächsten Satz angepasst werden? */
export function anpassen(u, s, ziel) {
  if (u.art !== 'gewicht') return null;
  const [min, max] = ziel;
  if (s.g === 'l' && s.wdh >= max) return { kg: rundeGewicht(s.kg + (u.schritt || 2.5), u), text: 'War leicht: nächster Satz etwas schwerer.' };
  if (s.g === 'h' && s.wdh < min) return { kg: rundeGewicht(s.kg * .93, u, -1), text: 'War hart: nächster Satz etwas leichter.' };
  return null;
}

/** Aufwärmsätze vor schweren Übungen: wenige, damit keine Kraft verloren geht. */
export function aufwaermSaetze(u, k, erste = true) {
  if (u.art !== 'gewicht' || !u.muster || !(k > 0)) return [];
  const l = (erste ? [[.4, 10], [.6, 6], [.8, 3]] : [[.6, 6], [.8, 3]]).map(([f, w]) => ({ art: 'w', kg: rundeGewicht(Math.max(u.stange ?? 0, k * f), u), wdh: w })).filter(s => s.kg < k * .9);
  return l.filter((s, i) => !l.slice(i + 1).some(x => x.kg === s.kg));
}

export const SCHEIBEN = [25, 20, 15, 10, 5, 2.5, 1.25];
/** Scheiben je Seite. rest > 0: geht mit den Scheiben nicht genau auf. */
export function scheiben(k, stange = 20, vorrat = SCHEIBEN) {
  let r = Math.round((k - stange) / 2 * 1000) / 1000;
  const l = [];
  if (r < 0) return { je: [], rest: 0, unter: true };
  for (const s of [...vorrat].sort((a, b) => b - a)) while (r >= s - 1e-6) { l.push(s); r = Math.round((r - s) * 1000) / 1000; }
  return { je: l, rest: r };
}

/** Geschätzte Dauer in Minuten, mit Aufwärmen. */
export function dauer(uebungen, { auf = 6 } = {}) {
  let s = auf * 60;
  for (const x of uebungen) { const u = uebung(x.uebung), z = x.wdh ?? u.wdh; if (u.gruppe === 'Ausdauer') { s += x.saetze * (z[0] + z[1]) / 2 + (x.saetze - 1) * (x.pause ?? u.pause); continue; } const je = u.art === 'zeit' ? z[1] : z[1] * 3.2 + 8; s += x.saetze * (je * (u.einseitig ? 1.8 : 1) + (x.super ? (x.pause ?? u.pause) * .55 : x.pause ?? u.pause)) + 70; }
  return Math.round(s / 60 / 5) * 5;
}

/** Kürzere Fassung: die wichtigen Übungen bleiben, Kleines fällt weg, Pausen werden mit Supersätzen gefüllt. */
export function kuerze(uebungen, ziel = 30) {
  const wert = x => { const u = uebung(x.uebung); return (u.muster ? 3 : 0) + (u.gruppe === 'Explosiv' ? 2.5 : 0) + Object.values(u.muskeln).reduce((a, b) => a + b, 0) * .3; };
  let l = uebungen.map((x, i) => ({ ...x, i }));
  const zeit = () => dauer(l, { auf: 4 });
  const weg = () => { const k = [...l].sort((a, b) => wert(a) - wert(b) || b.i - a.i)[0]; l = l.filter(x => x !== k); };
  while (l.length > 4) weg();
  l = l.map(x => ({ ...x, saetze: Math.min(x.saetze, 3) }));
  if (zeit() > ziel) l = l.map(x => ({ ...x, pause: Math.min(x.pause ?? uebung(x.uebung).pause, 90) }));
  if (zeit() > ziel && l.length > 3) weg();
  if (zeit() > ziel) l = l.map((x, i) => ({ ...x, saetze: i ? Math.min(x.saetze, 2) : x.saetze }));
  while (zeit() > ziel + 5 && l.length > 2) weg();
  return l.map(({ i, ...x }) => x);
}

/** Aufwärmen passend zur Einheit, etwa fünf Minuten: [{ uebung, wdh }] */
export function aufwaermen(ids, kurz = false) {
  const us = ids.map(uebung), hat = f => us.filter(f).length, unten = hat(u => ['Beine', 'Explosiv'].includes(u.gruppe)), oben = hat(u => ['Drücken', 'Ziehen'].includes(u.gruppe));
  if (us.length && us.every(u => u.gruppe === 'Ausdauer')) return (us.some(u => u.hart) ? [['laufen', kurz ? 240 : 420], ['beinpendel', 12], ['hampelmann', 30]] : [['beinpendel', 12]]).map(([u, w]) => ({ uebung: u, wdh: w }));
  const l = kurz ? [['hampelmann', 45]] : [[unten ? 'rad' : 'laufen', 180]];
  if (unten) l.push(['beinpendel', 12], ['glute_bridge', 12], ['weltbeste_dehnung', 5]);
  if (oben) l.push(['armkreisen', 30], ['band_auseinander', 15]);
  if (oben && !unten) l.push(['katze_kuh', 8]);
  if (hat(u => u.gruppe === 'Explosiv') && !kurz) l.push(['hampelmann', 30]);
  if (!oben && !unten) l.push(['katze_kuh', 8], ['weltbeste_dehnung', 5]);
  return l.slice(0, kurz ? 3 : 5).map(([u, w]) => ({ uebung: u, wdh: w }));
}

// ── Auswertung ────────────────────────────────────────────
/** Sätze je Muskel in einem Zeitraum (Hilfsmuskeln zählen halb) und wann zuletzt. */
export function muskelSaetze(einheiten, von, bis) {
  const aus = {};
  for (const e of einheiten) {
    if (e.datum > bis) continue;
    for (const x of e.uebungen ?? []) {
      const u = uebung(x.uebung), a = arbeit(x);
      if (!a.length || u.gruppe === 'Aufwärmen') continue;
      for (const [m, w0] of Object.entries(u.muskeln)) {
        const w = u.gruppe === 'Ausdauer' ? w0 * .5 : w0, z = aus[m] ??= { saetze: 0, zuletzt: null, letzteSaetze: 0 };
        if (e.datum >= von) z.saetze += a.length * w;
        if (w0 === 1 || !z.zuletzt) { if (!z.zuletzt || e.datum > z.zuletzt) { z.zuletzt = e.datum; z.letzteSaetze = 0; } if (e.datum === z.zuletzt) z.letzteSaetze += a.length * w; }
      }
    }
  }
  return aus;
}
/** Sport ohne Gewichte belastet auch Muskeln. */
export const SPORTMUSKELN = { quadrizeps: 1, po: 1, waden: 1, beinbeuger: .7, adduktoren: .7, bauch: .4, seite: .4 };

/** Wie erholt ist ein Muskel (0…1)? Nach 72 Stunden voll, bei wenig Sätzen früher. */
export function erholt(z, heute) {
  if (!z?.zuletzt) return 1;
  const t = tageBis(heute, z.zuletzt), braucht = z.letzteSaetze >= 8 ? 3 : z.letzteSaetze >= 4 ? 2.5 : 1.6;
  return Math.max(0, Math.min(1, (t + .25) / braucht));
}

/** Satzverteilung Drücken, Ziehen, Beine, Rumpf seit einem Tag. */
export function balance(einheiten, von, bis = '9999') {
  const b = { Drücken: 0, Ziehen: 0, Beine: 0, Rumpf: 0 };
  for (const e of einheiten) if (e.datum >= von && e.datum <= bis) for (const x of e.uebungen ?? []) { const g = uebung(x.uebung).gruppe, k = g === 'Explosiv' ? 'Beine' : g; if (k in b) b[k] += arbeit(x).length; }
  return b;
}

/** Rekorde einer Einheit gegenüber allem davor: [{ uebung, art: 'kraft'|'gewicht'|'wdh', satz, vorher }] */
export function rekorde(einheiten, einheit) {
  const davor = einheiten.filter(e => e.id !== einheit.id && (e.datum + (e.beginn ?? '')) <= (einheit.datum + (einheit.beginn ?? '~')));
  const aus = [];
  for (const x of einheit.uebungen ?? []) {
    const u = uebung(x.uebung), s = bester(u, arbeit(x));
    if (!s || u.gruppe === 'Aufwärmen' || u.gruppe === 'Ausdauer') continue;
    const v = verlauf(davor, x.uebung);
    if (!v.length) continue;
    const alt = v.reduce((b, y) => (y.wert > b.wert ? y : b));
    if (wertung(u, s) > alt.wert + .01) aus.push({ uebung: x.uebung, satz: s, vorher: alt.best });
  }
  return aus;
}
export const volumen = e => (e.uebungen ?? []).reduce((s, x) => s + arbeit(x).reduce((a, y) => a + (n(y.kg) ?? 0) * y.wdh, 0), 0);
export const satzZahl = e => (e.uebungen ?? []).reduce((s, x) => s + (uebung(x.uebung).gruppe === 'Aufwärmen' ? 0 : arbeit(x).length), 0);

/** Ausdauer-Minuten einer Einheit: { hart, locker } */
export function laufMinuten(e) {
  const m = { hart: 0, locker: 0 };
  for (const x of e.uebungen ?? []) { const u = uebung(x.uebung); if (u.gruppe === 'Ausdauer') m[u.hart ? 'hart' : 'locker'] += arbeit(x).reduce((s, y) => s + y.wdh, 0) / 60; }
  return m;
}
/** Trend einer Übung in Prozent über die letzten Wochen (Vergleich der Mittel, damit ein schlechter Tag nicht zählt). */
export function trend(v, heute, tage = 56) {
  const l = v.filter(x => !x.leicht && x.datum >= plusTage(heute, -tage));
  if (l.length < 2) return null;
  const h = Math.max(1, Math.floor(l.length / 3)), m = a => a.reduce((s, x) => s + x.wert, 0) / a.length, a = m(l.slice(0, h)), e = m(l.slice(-h));
  return a > 0 ? Math.round((e / a - 1) * 1000) / 10 : null;
}
/** Seit wie vielen Malen kein neuer Bestwert? */
export function stillstand(v) { let b = -1, seit = 0; for (const x of v) { if (x.leicht) continue; if (x.wert > b + .01) { b = x.wert; seit = 0; } else seit++; } return seit; }

/** Wochen in Folge mit genug Einheiten. Die laufende Woche zählt erst mit, wenn das Ziel geschafft ist, bricht die Serie aber nicht. */
export function serie(tageMitTraining, heute, ziel = 3, anfang = '') {
  const w = {};
  for (const [t, z] of Object.entries(tageMitTraining)) w[montag(t)] = (w[montag(t)] ?? 0) + z;
  let m = montag(heute), wochen = 0;
  const jetzt = w[m] ?? 0;
  if (jetzt >= ziel) wochen++;
  for (m = plusTage(m, -7); (w[m] ?? 0) >= ziel && m >= montag(anfang || '2000-01-01'); m = plusTage(m, -7)) wochen++;
  return { wochen, dieseWoche: jetzt, ziel };
}
export const gruppenBereich = bereichVon;
