// Alle Läufe: aus den Trainings und aus Hockey mit Uhrdaten. Intervalle, Bestwerte, Belastung, Weg zum Beep-Test.
// Reine Funktionen, alles bleibt auf dem Gerät.
import { uebung } from './uebungen.js';
import { zeitInZonen } from './puls.js';
import { plusTage, montag } from './zeit.js';

const summe = l => l.reduce((a, b) => a + b, 0);
const mitte = l => { const s = [...l].sort((a, b) => a - b); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
const rund = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n;
const ausdauer = e => (e.uebungen ?? []).filter(x => uebung(x.uebung).gruppe === 'Ausdauer' && x.uebung !== 'rad');

/** Uhr-Einträge eines Laufs zu einem: Summen, Puls gewichtet, Reihen hintereinander (mit einer Lücke dazwischen). */
function ausUhr(uhr) {
  const min = summe(uhr.map(w => w.min)), km = summe(uhr.map(w => w.km ?? 0)) || null, mp = uhr.filter(w => w.puls);
  const reihe = k => (uhr.some(w => w[k]?.length) ? uhr.flatMap((w, i) => [...(i ? [0] : []), ...(w[k] ?? Array(w.min).fill(0))]) : null);
  return { start: uhr[0].start ?? '', min, km, puls: mp.length ? Math.round(summe(mp.map(w => w.puls * w.min)) / summe(mp.map(w => w.min))) : null, hoch: Math.max(0, ...uhr.map(w => w.hoch ?? 0)) || null, hf: reihe('hf'), m: reihe('m') };
}

/** Alle Läufe, neueste zuerst. art: 'lauf' (Trainingslauf), 'hockey' (Hockey-Training), 'spiel' (Hockey-Spiel). */
export function alleLaeufe({ einheiten = [], sport = [], zonen }) {
  const aus = [];
  for (const e of einheiten) {
    const a = ausdauer(e), uhr = (e.uhr ?? []).filter(w => w.art === 'lauf');
    if (!a.length && !uhr.length) continue;
    const u = uhr.length ? ausUhr(uhr) : { start: e.beginn ?? '', min: Math.round(summe(a.flatMap(x => x.saetze.filter(s => s.art !== 'w').map(s => s.wdh ?? 0))) / 60) || e.min || 0, km: null, puls: null, hoch: null, hf: null, m: null };
    aus.push({ id: 'einheiten|' + e.id, liste: 'einheiten', eintrag: e.id, datum: e.datum, art: 'lauf', name: e.name || 'Lauf', locker: a.every(x => x.uebung === 'laufen'), ...u });
  }
  for (const s of sport) {
    const uhr = (s.uhr ?? []).filter(w => w.art === 'lauf' || w.art === 'hockey');
    if (s.faellt || !uhr.length) continue;
    aus.push({ id: 'sport|' + s.id, liste: 'sport', eintrag: s.id, datum: s.datum, art: s.spiel ? 'spiel' : 'hockey', name: s.spiel ? 'Hockey-Spiel' : 'Hockey', locker: false, ...ausUhr(uhr) });
  }
  for (const l of aus) {
    l.tempo = l.km && l.min ? l.min * 60 / l.km : null;
    l.zeit = l.hf?.some(Boolean) && zonen ? zeitInZonen(l.hf, zonen) : null;
    l.hochMin = l.zeit ? l.zeit[3] + l.zeit[4] : null;
    l.intervalle = intervalle(l, zonen);
    l.km1 = schnellsterKm(l.m);
  }
  return aus.sort((a, b) => (b.datum + b.start).localeCompare(a.datum + a.start));
}

/** Schnelle Abschnitte mit Pause dazwischen. Nach dem Tempo, ohne Strecke nach dem Puls (ab Zone 4). Auf die Minute genau. */
export function intervalle(l, zonen) {
  const m = l.m, mitStrecke = m && m.filter(x => x > 0).length >= m.length * .6;
  let schnell, kurz = 1;
  if (mitStrecke) { const med = mitte(m.filter(x => x > 0)); schnell = m.map(x => x > med * 1.15 && x >= med + 20 && x < 450); }
  else if (l.hf && zonen) { schnell = l.hf.map(p => p >= zonen.grenzen[2]); kurz = 2; }
  else return [];
  const aus = [];
  for (let i = 0; i < schnell.length; i++) {
    if (!schnell[i]) continue;
    let j = i; while (schnell[j + 1]) j++;
    const n = j - i + 1, p = (l.hf?.slice(i, j + 1) ?? []).filter(Boolean), weg = mitStrecke ? summe(m.slice(i, j + 1)) : null;
    if (n >= kurz && n <= 12) aus.push({ ab: i + 1, min: n, m: weg, tempo: weg ? n * 60 / (weg / 1000) : null, puls: p.length ? Math.round(summe(p) / p.length) : null, hoch: p.length ? Math.max(...p) : null });
    i = j;
  }
  return aus.length >= 2 ? aus : [];
}

/** Schnellster Kilometer in Sekunden aus den Metern je Minute, oder null. */
export function schnellsterKm(m) {
  if (!m) return null;
  let best = null;
  for (let i = 0; i < m.length; i++) {
    let weg = 0;
    for (let j = i; j < m.length && m[j] > 0 && m[j] < 450; j++) {
      if (weg + m[j] >= 1000) { const s = (j - i + (1000 - weg) / m[j]) * 60; if (s >= 150 && (best == null || s < best)) best = s; break; }
      weg += m[j];
    }
  }
  return best && Math.round(best);
}

/** Bestwerte der Trainingsläufe. neu: aus den letzten 7 Tagen und nicht der erste überhaupt. */
export function bestwerte(laeufe, heute) {
  const l = laeufe.filter(x => x.art === 'lauf'), neu = (treffer, n) => !!treffer && n >= 2 && treffer.datum > plusTage(heute, -7);
  const waehle = (kandidaten, besser) => kandidaten.reduce((a, x) => (!a || besser(x.wert, a.wert) ? x : a), null);
  const art = (name, kandidaten, besser) => { const b = waehle(kandidaten, besser); return b && { name, ...b, neu: neu(b, kandidaten.length) }; };
  return [
    art('km', l.filter(x => x.km1).map(x => ({ wert: x.km1, lauf: x.id, datum: x.datum })), (a, b) => a < b),
    art('lang', l.filter(x => x.km).map(x => ({ wert: x.km, lauf: x.id, datum: x.datum })), (a, b) => a > b),
    art('runde', l.flatMap(x => x.intervalle.filter(i => i.tempo && i.m >= 150).map(i => ({ wert: i.tempo, lauf: x.id, datum: x.datum }))), (a, b) => a < b),
  ].filter(Boolean);
}

/**
 * Die letzten 7 Tage gegen den Schnitt der 4 Wochen davor: Minuten und Minuten in Zone 4–5.
 * sprung: deutlich mehr als gewohnt, dann steigt die Verletzungsgefahr.
 */
export function belastung(laeufe, sport, heute) {
  const teile = [...laeufe.filter(x => x.liste === 'einheiten'), ...sport.filter(s => !s.faellt).map(s => ({ datum: s.datum, min: s.min ?? 0, hochMin: laeufe.find(x => x.id === 'sport|' + s.id)?.hochMin }))];
  const fenster = (von, bis) => { const l = teile.filter(x => x.datum >= von && x.datum <= bis); return { min: summe(l.map(x => x.min || 0)), hoch: summe(l.map(x => x.hochMin || 0)) }; };
  const jetzt = fenster(plusTage(heute, -6), heute), davor = [1, 2, 3, 4].map(w => fenster(plusTage(heute, -6 - 7 * w), plusTage(heute, -7 * w)));
  const wochen = davor.filter(x => x.min > 0).length, schnitt = { min: summe(davor.map(x => x.min)) / 4, hoch: summe(davor.map(x => x.hoch)) / 4 };
  const mehr = (a, b, mindestens) => a > b * 1.5 && a - b >= mindestens;
  const sprung = wochen >= 2 && (mehr(jetzt.hoch, schnitt.hoch, 10) ? 'hoch' : mehr(jetzt.min, schnitt.min, 45) ? 'umfang' : null);
  return { jetzt, schnitt, wochen, sprung: sprung || null };
}

/** Beep-Level, das ein lockerer oder gleichmäßiger Lauf vermuten lässt: Tempo auf vollen Puls hochgerechnet. Grob. */
export function beepAusLauf(l, zonen) {
  if (l.art !== 'lauf' || l.min < 12 || !l.km || !l.puls || l.intervalle.length) return null;
  const v = l.km / l.min * 60, anteil = (l.puls - zonen.ruhe) / (zonen.max - zonen.ruhe);
  if (v < 7 || v > 20 || anteil < .5 || anteil > .95) return null;
  // Der Pendellauf mit Wenden endet etwa 10 % unter dem Höchsttempo auf gerader Strecke
  return Math.max(1, Math.min(18, (v / anteil * .9 - 8) / .5));
}

/** Schätzung je Woche, an echten Tests ausgerichtet, falls es welche aus derselben Zeit gibt. */
export function beepReihe(laeufe, tests, zonen) {
  const s = laeufe.map(l => ({ datum: l.datum, wert: beepAusLauf(l, zonen) })).filter(x => x.wert != null);
  const ab = tests.flatMap(t => { const nah = s.filter(x => x.datum >= plusTage(t.datum, -28) && x.datum <= plusTage(t.datum, 28)); return nah.length ? [t.wert - mitte(nah.map(x => x.wert))] : []; });
  const eich = ab.length ? mitte(ab) : 0, wochen = new Map();
  for (const x of s) (wochen.get(montag(x.datum)) ?? wochen.set(montag(x.datum), []).get(montag(x.datum))).push(x);
  return { geeicht: !!ab.length, punkte: [...wochen.values()].map(l => ({ datum: l.map(x => x.datum).sort().at(-1), wert: rund(mitte(l.map(x => x.wert)) + eich) })).sort((a, b) => a.datum.localeCompare(b.datum)) };
}

/** Tempo bei gleichem Puls (Minuten pro km, kleiner ist besser), aus den lockeren Läufen. */
export function tempoBeiPuls(laeufe) {
  const l = laeufe.filter(x => x.art === 'lauf' && x.locker && x.km && x.puls && x.min >= 15);
  if (!l.length) return { puls: null, punkte: [] };
  const puls = Math.round(mitte(l.map(x => x.puls)));
  return { puls, punkte: l.map(x => ({ datum: x.datum, wert: rund(1000 / (x.km * 1000 / (x.puls * x.min) * puls), 3) })).sort((a, b) => a.datum.localeCompare(b.datum)) };
}

/** Spiele mit Uhr, neueste zuerst, dazu der Schnitt der bis zu fünf davor. */
export function spiele(laeufe) {
  const l = laeufe.filter(x => x.art === 'spiel'), davor = l.slice(1, 6), schnitt = k => { const w = davor.map(x => x[k]).filter(x => x != null); return w.length ? summe(w) / w.length : null; };
  return { l, vergleich: l.length > 1 ? { n: davor.length, km: schnitt('km'), hochMin: schnitt('hochMin') } : null };
}
