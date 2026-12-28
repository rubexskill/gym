// Werte aus Athlytic einordnen: Erholung, Schlaf, Belastung, Trend. Reine Funktionen, dieselben Regeln wie im Dashboard.
// Die Zahlen bleiben auf dem Gerät und liegen in der Zentrale nur verschlüsselt.
import { tag, plusTage, tageBis, istTag } from './zeit.js';
import { klemme } from './hilfe.js';
import { istHart, istAusdauer } from './uebungen.js';
import { erholungsTrend } from './werte.js';

const n = x => (typeof x === 'number' && Number.isFinite(x) ? x : null);
const schnitt = l => (l.length ? l.reduce((a, b) => a + b) / l.length : null);
const FELDER = ['stand', 'erholung', 'schlaf', 'schlafQualitaet', 'schlafMin', 'belastung', 'ziel', 'trainings', 'trainingsMin', 'energie', 'energieAktiv', 'hrv', 'ruhepuls'];

/** Nur das Nötige und nur die letzten 90 Tage in die Kopie für die Gym-App übernehmen. */
export function auszug(tage, heute = tag()) {
  const aus = {};
  for (const [t, x] of Object.entries(tage ?? {})) if (istTag(t) && x && typeof x === 'object' && tageBis(heute, t) <= 90) aus[t] = Object.fromEntries(FELDER.filter(k => x[k] != null).map(k => [k, x[k]]));
  return aus;
}
export const schlafProzent = x => n(x?.schlaf) ?? n(x?.schlafQualitaet) ?? (n(x?.schlafMin) == null ? null : Math.round(klemme(x.schlafMin / 480 * 100, 0, 100)));
/** Belastung 0–10, sonst geschätzt aus Trainingsminuten oder aktiver Energie. */
export function belastungVon(x) {
  if (!x) return null;
  if (n(x.belastung) != null) return x.belastung;
  const min = n(x.trainingsMin) ?? (x.trainings?.length ? x.trainings.reduce((s, t) => s + (n(t.min) ?? 0), 0) : null), kcal = n(x.energie) ?? n(x.energieAktiv);
  if (min == null && kcal == null) return null;
  return Math.round(klemme(10 * (1 - Math.exp(-Math.max(0, min ?? 0, kcal == null ? 0 : (kcal - 400) / 9) / 75)), 0, 10) * 10) / 10;
}
export function erholungVon(alle, d) {
  const x = alle[d];
  if (!x) return null;
  if (n(x.erholung)) return { wert: Math.round(x.erholung), geschaetzt: false };
  if (x.erholung === 0) return null;     // Athlytic hat noch nicht gerechnet
  const s = schlafProzent(x), davor = Array.from({ length: 14 }, (_, i) => alle[plusTage(d, -i - 1)]).filter(Boolean);
  const gegen = k => { const m = schnitt(davor.map(y => n(y[k])).filter(v => v != null)); return n(x[k]) == null || !m || davor.length < 4 ? null : x[k] / m - 1; };
  const hrv = gegen('hrv'), puls = gegen('ruhepuls');
  if (s == null && hrv == null) return null;
  const last = i => belastungVon(alle[plusTage(d, -i)]) ?? 4;
  return { wert: Math.round(klemme(65 + (s == null ? 0 : (s - 80) * .7) - (last(1) - 4) * 4 - (last(2) - 4) * 1.5 + (hrv ?? 0) * 60 - (puls ?? 0) * 120, 5, 99)), geschaetzt: true };
}

/** Alles für heute: { datum, erholung, geschaetzt, schlafMin, schlaf, gestern, ziel, reihe:[{t, wert}], verhaeltnis } oder null */
export function lage(tage, heute = tag()) {
  const alle = Object.fromEntries(Object.entries(tage ?? {}).filter(([t]) => istTag(t))), d = Object.keys(alle).filter(t => t <= heute && tageBis(heute, t) < 4).sort().at(-1);
  if (!d) return null;
  const e = erholungVon(alle, d), last = t => belastungVon(alle[t]), reihe = Array.from({ length: 28 }, (_, i) => plusTage(heute, i - 27)).map(t => ({ t, wert: last(t) }));
  const da = reihe.filter(x => x.wert != null && x.t < heute), kurz = schnitt(da.filter(x => x.t >= plusTage(heute, -7)).map(x => x.wert)), lang = schnitt(da.map(x => x.wert));
  return { datum: d, frisch: d === heute, erholung: e?.wert ?? null, geschaetzt: !!e?.geschaetzt, schlafMin: n(alle[d].schlafMin), schlaf: schlafProzent(alle[d]), gestern: last(plusTage(heute, -1)), ziel: Array.isArray(alle[d].ziel) ? alle[d].ziel : null, reihe, verhaeltnis: kurz != null && lang && da.length >= 14 ? Math.round(kurz / lang * 100) / 100 : null, werte: erholungsTrend(alle, heute) };
}
export const stunden = m => `${Math.floor(m / 60)}:${String(Math.round(m % 60)).padStart(2, '0')}`;

/** Der Tipp für heute. stufe: 'gut' | 'mittel' | 'niedrig' | null (keine Werte) */
export function tipp(l, { einheit = null, sportHeute = [], sportMorgen = [], entlastung = false } = {}) {
  const spiel = sportHeute.find(s => s.spiel), morgenSpiel = sportMorgen.some(s => s.spiel);
  if (spiel) return { stufe: 'gut', titel: 'Spieltag', text: 'Kein Krafttraining. Locker aufwärmen, genug trinken, Kohlenhydrate vorher.' };
  const wenigSchlaf = l?.schlafMin != null && l.schlafMin < 390, viel = l?.verhaeltnis != null && l.verhaeltnis >= 1.3;
  if (!l || l.erholung == null) {
    if (entlastung) return { stufe: 'mittel', titel: 'Leichte Woche', text: 'Weniger Sätze, weniger Gewicht. Danach geht es wieder hoch.' };
    if (sportHeute.length) return { stufe: null, titel: `Heute ${sportHeute[0].art}`, text: 'Das zählt als Training. Kraft macht heute Pause.' };
    return einheit ? { stufe: null, titel: 'Bereit?', text: morgenSpiel ? 'Morgen ist Spiel: Hör auf, bevor es schwer wird.' : 'Hör beim Aufwärmen auf deinen Körper und starte mit sauberen Sätzen.' } : { stufe: null, titel: 'Ruhetag', text: 'Heute wächst, was du trainiert hast. Spazieren oder dehnen reicht.' };
  }
  const stufe = l.erholung >= 67 ? 'gut' : l.erholung >= 34 ? 'mittel' : 'niedrig';
  if (!einheit) return { stufe, titel: sportHeute.length ? `Heute ${sportHeute[0].art}` : 'Ruhetag', text: sportHeute.length ? (stufe === 'niedrig' ? 'Du bist noch nicht erholt. Lauf dich gründlich warm und übertreib es nicht.' : 'Das zählt als Training. Kraft macht heute Pause.') : stufe === 'niedrig' ? 'Dein Körper braucht die Pause heute wirklich.' : 'Pause gehört zum Plan. Lockere Bewegung ist gut.' };
  const hart = istAusdauer(einheit) && istHart(einheit);
  if (hart && (stufe === 'niedrig' || viel)) return { stufe: stufe === 'niedrig' ? stufe : 'mittel', titel: 'Lieber locker laufen', text: `${stufe === 'niedrig' ? 'Du bist wenig erholt' : 'Diese Woche ist deutlich mehr als sonst'}. Lauf heute locker statt Intervalle, die holst du nach.`, locker: true };
  // Mehrere Tage zählen mehr als eine Nacht: harte Läufe nur, wenn die HRV im normalen Bereich liegt (Vesterinen 2016)
  const w = l.werte, grund = w?.zeichen.join(' und ');
  if (hart && (w?.muede || w?.hrv?.stufe === 'tief')) return { stufe: 'mittel', titel: 'Lieber locker laufen', text: `Seit Tagen ${grund}. Lauf heute in Zone 2, die Intervalle holst du nach.`, locker: true };
  if (stufe === 'niedrig') return { stufe, titel: 'Heute locker', text: wenigSchlaf ? 'Kurze Nacht und wenig erholt: kürzere Einheit, ein Satz weniger, nichts bis zum Limit.' : 'Wenig erholt: kürzere Einheit, ein Satz weniger, nichts bis zum Limit.', kuerzer: true };
  if (viel) return { stufe: 'mittel', titel: 'Last im Blick', text: 'Diese Woche ist deutlich mehr als sonst. Bleib bei den Gewichten vom letzten Mal.' };
  if (w?.muede) return { stufe: 'mittel', titel: 'Heute nicht steigern', text: `Seit Tagen ${grund}. ${istAusdauer(einheit) ? 'Lauf ganz ruhig, gern zehn Minuten kürzer.' : 'Nimm die Gewichte vom letzten Mal und hör zwei Wiederholungen vor Schluss auf.'}` };
  if (stufe === 'mittel') return { stufe, titel: 'Ganz normal', text: wenigSchlaf ? 'Kurze Nacht: Plane die Pausen etwas länger ein.' : istAusdauer(einheit) ? 'Lauf nach Plan und fang die erste Runde ruhig an.' : 'Trainier nach Plan und lass 1–2 Wiederholungen übrig.' };
  return { stufe, titel: 'Gut erholt', text: (l.gestern ?? 0) >= 7 ? 'Trotz viel Last gestern bist du bereit. Steigern ist drin.' : morgenSpiel ? 'Bereit, aber morgen ist Spiel: sauber statt schwer.' : istAusdauer(einheit) ? 'Guter Tag zum Laufen. Halte das Tempo in allen Runden.' : 'Guter Tag, um Gewicht oder Wiederholungen zu steigern.' };
}
