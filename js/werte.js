// Feste Angaben und Körperwerte (gym-daten/koerper.json, nur verschlüsselt). Reine Funktionen: laufen in der App und im Claude-Auftrag gleich.
import { POSITIONEN, ROLLEN } from './profil.js';
import { plusTage, tageBis } from './zeit.js';

/** Was fest gespeichert werden darf, mit den Grenzen, in denen ein Wert glaubhaft ist. „gewicht“ wird mit Datum gemerkt, der Rest einmal. */
export const ANGABEN = {
  groesse: { name: 'Körpergröße', einheit: 'cm', min: 120, max: 230 },
  reichhoehe: { name: 'Reichhöhe im Stand', einheit: 'cm', min: 140, max: 310 },
  gewicht: { name: 'Gewicht', einheit: 'kg', min: 30, max: 200 },
  geburtsjahr: { name: 'Geburtsjahr', einheit: '', min: 1930, max: 2020 },
  maxpuls: { name: 'Höchster Puls', einheit: 'Schläge/min', min: 150, max: 230 },
};
/** Angaben mit fester Auswahl. Sie stehen im Plan (regeln), weil sie nichts Gesundheitliches sind. */
export const WAHL = {
  position: { name: 'Position im Hockey', werte: Object.fromEntries(Object.entries(POSITIONEN).map(([k, p]) => [k, p.name])) },
  halleRolle: { name: 'Rolle in der Halle', werte: Object.fromEntries(Object.entries(ROLLEN.halle).map(([k, p]) => [k, p.name])) },
  feldRolle: { name: 'Rolle auf dem Feld', werte: Object.fromEntries(Object.entries(ROLLEN.feld).map(([k, p]) => [k, p.name])) },
};
/** Fehlertext oder null */
export function pruefeAngabe(feld, wert) {
  const a = ANGABEN[feld], w = WAHL[feld];
  if (w) return wert in w.werte ? null : `${w.name}: erlaubt sind ${Object.keys(w.werte).join(', ')}`;
  if (!a) return `Angabe „${feld}“ gibt es nicht. Erlaubt: ${[...Object.keys(ANGABEN), ...Object.keys(WAHL)].join(', ')}`;
  return typeof wert === 'number' && wert >= a.min && wert <= a.max ? null : `${a.name}: ${a.min} bis ${a.max}${a.einheit ? ' ' + a.einheit : ''}`;
}
/** Feste Angabe oder null */
export const angabe = (koerper, feld) => koerper?.profil?.find(x => x.id === feld)?.wert ?? null;
/** Alle Werte einer Art, ältester zuerst: [{ datum, wert }] */
export const reihe = (koerper, art) => (koerper?.werte ?? []).filter(x => x.art === art && typeof x.wert === 'number').sort((a, b) => a.datum.localeCompare(b.datum));

// ── Trends und was daraus folgt ───────────────────────────
const mittel = l => l.reduce((a, b) => a + b, 0) / l.length;
const streuung = l => { const m = mittel(l); return Math.sqrt(l.reduce((s, x) => s + (x - m) ** 2, 0) / (l.length - 1)); };
/**
 * Erholung über Tage statt über eine Nacht: { hrv, ruhepuls, schlaf, zeichen, muede } oder null.
 * HRV: Schnitt der letzten 7 Tage gegen den eigenen Normalbereich davor (Mittel ± halbe Streuung, wie bei Vesterinen 2016).
 * Ruhepuls: ab 5 Schlägen über normal. Schlaf: unter 7 Stunden im Schnitt. muede = zwei Zeichen zugleich.
 */
export function erholungsTrend(tage = {}, heute) {
  const hol = (k, a, b) => Object.entries(tage).filter(([t, x]) => t > plusTage(heute, -b) && t <= plusTage(heute, -a) && typeof x?.[k] === 'number' && x[k] > 0).map(([, x]) => x[k]);
  const gegen = k => { const jetzt = hol(k, 0, 7), davor = hol(k, 7, 67); return jetzt.length >= 3 && davor.length >= 14 ? { jetzt: mittel(jetzt), normal: mittel(davor), sd: streuung(davor) } : null; };
  const h = gegen('hrv'), p = gegen('ruhepuls'), s = hol('schlafMin', 0, 7);
  const hrv = h && { jetzt: Math.round(h.jetzt), von: Math.round(h.normal - h.sd / 2), bis: Math.round(h.normal + h.sd / 2), stufe: h.jetzt < h.normal - h.sd / 2 ? 'tief' : h.jetzt > h.normal + h.sd / 2 ? 'hoch' : 'normal' };
  const ruhepuls = p && { jetzt: Math.round(p.jetzt), normal: Math.round(p.normal), stufe: p.jetzt - p.normal >= 5 ? 'hoch' : p.normal - p.jetzt >= 3 ? 'tief' : 'normal' };
  const schlaf = s.length >= 4 ? { min: Math.round(mittel(s)), stufe: mittel(s) < 420 ? 'kurz' : 'gut' } : null;
  if (!hrv && !ruhepuls && !schlaf) return null;
  const zeichen = [hrv?.stufe === 'tief' && 'HRV niedriger als sonst', ruhepuls?.stufe === 'hoch' && 'Ruhepuls höher als sonst', schlaf?.stufe === 'kurz' && 'wenig Schlaf'].filter(Boolean);
  return { hrv, ruhepuls, schlaf, zeichen, muede: zeichen.length >= 2 };
}
/** Richtung einer Reihe über `tage`: { jetzt, davor, prozent, richtung: 'auf'|'ab'|'gleich' } oder null. `ab` = ab wie viel Prozent es zählt. */
export function richtung(l, heute, { tage = 56, ab = 2 } = {}) {
  const x = l.filter(y => y.datum > plusTage(heute, -tage) && y.datum <= heute); if (x.length < 2 || x.at(-1).datum < plusTage(x[0].datum, 14)) return null;
  const n = Math.max(1, Math.floor(x.length / 3)), davor = mittel(x.slice(0, n).map(y => y.wert)), jetzt = mittel(x.slice(-n).map(y => y.wert)), prozent = (jetzt / davor - 1) * 100;
  return { jetzt, davor, prozent, richtung: prozent >= ab ? 'auf' : prozent <= -ab ? 'ab' : 'gleich' };
}
/** Gewicht: { jetzt, datum, richtung, schnellAb } oder null. Einzelne Tage schwanken, darum Mittelwerte. */
export function gewichtTrend(koerper, heute) {
  const l = reihe(koerper, 'gewicht').filter(x => x.datum <= heute); if (!l.length) return null;
  const r = richtung(l, heute, { tage: 42, ab: 1 }), wochen = r ? Math.max(2, tageBis(l.at(-1).datum, l.filter(x => x.datum > plusTage(heute, -42))[0].datum) / 7) : 1;
  return { jetzt: l.at(-1).wert, datum: l.at(-1).datum, richtung: r?.richtung ?? null, schnellAb: !!r && r.prozent / wochen <= -.7 };
}
export const KORB = 305, DRUEBER = 15;
/** Zum Dunken: Korb 3,05 m und etwa 15 cm darüber, damit der Ball hineinpasst. { hoehe, fehlt } oder null */
export function dunk(koerper, sprung) { const r = angabe(koerper, 'reichhoehe'); return r && sprung ? { hoehe: Math.round(r + sprung), fehlt: Math.max(0, Math.round(KORB + DRUEBER - r - sprung)) } : null; }
export const istSprungtest = t => t.einheit === 'cm' && /vertikal|hochspr|strecksprung|jump and reach/i.test(t.name);
export const istBeep = t => /beep|piep|shuttle/i.test(t.name);

/** Ist heute gut für einen Test? Erholt, kein Hockey heute, kein Spiel morgen, gestern nicht voll belastet. */
export const guterTesttag = ({ lage, sportHeute = [], sportMorgen = [] }) => lage?.erholung >= 60 && lage.frisch && !lage.werte?.muede && lage.werte?.hrv?.stufe !== 'tief' && (lage.gestern ?? 0) < 7 && !sportHeute.length && !sportMorgen.some(s => s.spiel);

/**
 * Karten „Deine Werte“: [{ id, name, wert, reihe:[Zahl], text, stufe: 'gut'|'achtung'|null }]. Jede Zeile sagt, was daraus folgt.
 * lauf: [{datum, wert}] Meter pro Herzschlag · kniebeuge: geschätzte Bestleistung in kg
 */
export function wertKarten({ koerper, tage, tests = [], lauf = [], kniebeuge = null, heute }) {
  const aus = [], dazu = (id, name, wert, r, text, stufe = null) => aus.push({ id, name, wert, reihe: r, text, stufe }), z = x => (Math.round(x * 10) / 10).toLocaleString('de-DE'), e = erholungsTrend(tage, heute);
  const vo = reihe(koerper, 'vo2max'), rv = richtung(vo, heute), lr = richtung(lauf, heute, { ab: 3 }), beep = tests.filter(istBeep).sort((a, b) => a.datum.localeCompare(b.datum)), sprung = tests.filter(istSprungtest).sort((a, b) => a.datum.localeCompare(b.datum));
  if (beep.length) { const d = beep.at(-1).wert - beep[0].wert; dazu('beep', 'Beep-Test', `Level ${z(beep.at(-1).wert)}`, beep.map(x => x.wert), beep.length < 2 ? 'Dein Startwert. In vier Wochen wieder testen.' : d > 0 ? `${z(d)} Level mehr als am Anfang. Weiter so.` : 'Noch kein Plus. Ein harter Lauf pro Woche bringt hier am meisten.', d > 0 ? 'gut' : null); }
  if (vo.length) dazu('vo2max', 'VO₂max', z(vo.at(-1).wert), vo.slice(-20).map(x => x.wert), !rv ? 'Die Richtung zählt, nicht die Zahl: Die Uhr liegt oft gut 10 % daneben.' : rv.richtung === 'auf' ? 'Steigt. Dein Lauftraining wirkt, das hilft auch im Beep-Test.' : rv.richtung === 'ab' ? 'Sinkt etwas. Halte zwei Läufe pro Woche, einen davon hart.' : 'Hält sich. Für mehr brauchst du jede Woche einen harten Lauf.', rv?.richtung === 'auf' ? 'gut' : null);
  if (lr) dazu('lauf', 'Tempo bei gleichem Puls', `${lr.prozent >= 0 ? '+' : '−'}${z(Math.abs(lr.prozent))} %`, lauf.slice(-12).map(x => x.wert), lr.richtung === 'auf' ? 'Du kommst mit jedem Herzschlag weiter. Du darfst etwas schneller oder länger laufen.' : lr.richtung === 'ab' ? 'Gerade kostet dich das gleiche Tempo mehr Puls. Lauf locker, Hitze und Müdigkeit machen das auch.' : 'Gleich geblieben. Häng an einen lockeren Lauf fünf Minuten dran.', lr.richtung === 'auf' ? 'gut' : null);
  const roh = k => Object.entries(tage ?? {}).filter(([t, x]) => t > plusTage(heute, -28) && x?.[k] > 0).sort().map(([, x]) => x[k]);
  if (e?.hrv) dazu('hrv', 'HRV, 7 Tage', `${e.hrv.jetzt} ms`, roh('hrv'), `Normal für dich: ${e.hrv.von}–${e.hrv.bis}. ${e.hrv.stufe === 'tief' ? 'Lauf locker, bis sie wieder steigt.' : 'Harte Läufe sind in Ordnung.'}`, e.hrv.stufe === 'tief' ? 'achtung' : null);
  if (e?.ruhepuls) dazu('ruhepuls', 'Ruhepuls, 7 Tage', `${e.ruhepuls.jetzt}`, roh('ruhepuls'), e.ruhepuls.stufe === 'hoch' ? `Sonst ${e.ruhepuls.normal}. Mach es ein paar Tage lockerer.` : e.ruhepuls.stufe === 'tief' ? `Vorher ${e.ruhepuls.normal}. Das passt zu besserer Ausdauer.` : 'Wie sonst, alles normal.', e.ruhepuls.stufe === 'hoch' ? 'achtung' : e.ruhepuls.stufe === 'tief' ? 'gut' : null);
  if (e?.schlaf) dazu('schlaf', 'Schlaf, 7 Tage', `${Math.floor(e.schlaf.min / 60)}:${String(e.schlaf.min % 60).padStart(2, '0')} Std`, roh('schlafMin'), e.schlaf.stufe === 'kurz' ? 'Zu wenig zum Wachsen. Geh diese Woche eine halbe Stunde früher ins Bett.' : 'Gut so, im Schlaf wirst du stärker.', e.schlaf.stufe === 'kurz' ? 'achtung' : null);
  const g = gewichtTrend(koerper, heute);
  if (g) { const k = kniebeuge && kniebeuge / g.jetzt; dazu('gewicht', 'Gewicht', `${z(g.jetzt)} kg`, reihe(koerper, 'gewicht').slice(-20).map(x => x.wert), g.schnellAb ? 'Du nimmst schnell ab. Iss mehr, sonst fehlt dir Kraft.' : k ? `Kniebeuge: ${(Math.round(k * 100) / 100).toLocaleString('de-DE')}-faches Körpergewicht. Je mehr, desto höher springst du meistens.` : g.richtung === 'auf' ? 'Steigt. Beim Krafttraining ist das normal.' : 'Einzelne Tage schwanken, der Trend zählt.', g.schnellAb ? 'achtung' : null); }
  const best = Math.max(0, ...sprung.map(x => x.wert)), d = dunk(koerper, best);
  if (d) dazu('dunk', 'Bis zum Dunk', d.fehlt ? `${d.fehlt} cm` : 'Reicht!', sprung.map(x => x.wert), d.fehlt ? `Du kommst auf etwa ${(d.hoehe / 100).toFixed(2).replace('.', ',')} m. Der Korb hängt auf 3,05 m, dazu gut 15 cm für den Ball.` : 'Von der Höhe her klappt es. Jetzt üben: erst mit einem kleinen Ball.', d.fehlt ? null : 'gut');
  return aus;
}
/** Wann die App nach dem Gewicht fragt: höchstens einmal pro Woche und nur, wenn nichts von der Waage kommt. */
export const gewichtFaellig = (koerper, heute, pause) => pause !== 'nie' && !(pause > heute) && !(reihe(koerper, 'gewicht').at(-1)?.datum > plusTage(heute, -7));
