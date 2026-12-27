// Ziele: Vorlagen mit Plan, Fortschritt und Prognose („Wenn du dranbleibst“). Reine Funktionen.
import { uebung } from './uebungen.js';
import { verlauf, kraft } from './logik.js';
import { plusTage, tageBis } from './zeit.js';

/**
 * proWoche: übliche Verbesserung in Prozent je Woche am Anfang, solange es noch keine eigenen Messungen gibt.
 * Sprung: Sprungtraining bringt im Schnitt 8,7 % beim Sprung mit Ausholen (Metaanalyse, Markovic 2007), meist über etwa 8–12 Wochen.
 */
export const ZIELARTEN = {
  sprung: {
    name: 'Sprungkraft', titel: 'Sprungkraft', einheit: 'cm', test: 'Vertikalsprung', bild: 'box_jumps', wochen: 12, proWoche: .8,
    testText: 'Mit Kreide an der Wand: Reichhöhe im Stand messen, dann aus dem Stand hochspringen und den Abstand nehmen. Drei Versuche, der beste zählt.',
    phasen: [
      { name: 'Grundlage', wochen: 4, text: 'Saubere Landungen und Grundkraft. 2× pro Woche, wenige Sprünge.', uebungen: ['kniebeugen', 'sprung_kniebeugen', 'wadenheben'] },
      { name: 'Kraft', wochen: 4, text: 'Schwerer in den Beinen, Sprünge kurz und mit voller Pause.', uebungen: ['kniebeugen', 'rum_kreuzheben', 'box_jumps'] },
      { name: 'Explosiv', wochen: 3, text: 'Weniger Gewicht, maximale Geschwindigkeit. Jeder Sprung zählt.', uebungen: ['box_jumps', 'kettlebell_swing', 'seitspruenge'] },
      { name: 'Ernten', wochen: 1, text: 'Leichte Woche, dann der Test. Frisch springst du am höchsten.', uebungen: ['glute_bridge', 'box_jumps'] },
    ],
    quellen: [{ titel: 'Markovic 2007: Does plyometric training improve vertical jump height?', link: 'https://pubmed.ncbi.nlm.nih.gov/17347316/' }],
  },
  kraft: { name: 'Mehr Gewicht', titel: '', einheit: 'kg', bild: 'bankdruecken', wochen: 12, proWoche: 1, testText: 'Zählt automatisch: Die App schätzt aus deinen Sätzen, was du einmal schaffen würdest. Kein Maximalversuch nötig.' },
  wdh: { name: 'Mehr Wiederholungen', titel: '', einheit: 'Wdh', bild: 'klimmzuege', wochen: 8, proWoche: 3, testText: 'Zählt automatisch: dein bester Satz.' },
  frei: { name: 'Etwas anderes', titel: '', einheit: '', bild: 'laufen', wochen: 8, proWoche: 1, testText: 'Trag ab und zu einen Wert ein. Claude recherchiert den Plan dazu.' },
};

/** Messwerte zu einem Ziel: [{ datum, wert }], ältester zuerst. */
export function messungen(z, { tests = [], einheiten = [] }) {
  if (z.uebung) { const u = uebung(z.uebung); return verlauf(einheiten, z.uebung).filter(x => !x.leicht).map(x => ({ datum: x.datum, wert: u.art === 'gewicht' ? Math.round(kraft(x.best) * 10) / 10 : x.best.wdh })); }
  return tests.filter(t => t.ziel === z.id || (z.test && t.name === z.test)).map(t => ({ datum: t.datum, wert: t.wert })).sort((a, b) => a.datum.localeCompare(b.datum));
}

const TAU = 14;   // nach so vielen Wochen wird es deutlich langsamer
const kurve = w => TAU * (1 - Math.exp(-w / TAU));
/**
 * Prognose: { jetzt, bis:[{ datum, wert }], ziel: Datum oder null, amEnde, tempo (je Woche), sicher }
 * Mit mindestens drei Messungen über zwei Wochen aus dem eigenen Trend, sonst aus Erfahrungswerten.
 */
export function prognose(z, werte, heute) {
  const art = ZIELARTEN[z.art] ?? ZIELARTEN.frei, l = werte.length ? werte : z.start != null ? [{ datum: z.seit ?? heute, wert: z.start }] : [];
  if (!l.length) return null;
  const kleiner = z.ziel != null && z.start != null && z.ziel < z.start;     // z. B. Sprintzeit
  const jung = l.filter(x => x.datum >= plusTage(heute, -84)), basis = jung.length ? jung : l.slice(-1);
  const best = basis.reduce((a, x) => ((kleiner ? x.wert < a : x.wert > a) ? x.wert : a), basis[0].wert);
  const spanne = tageBis(basis.at(-1).datum, basis[0].datum) / 7;
  let tempo = best * art.proWoche / 100 * (kleiner ? -1 : 1), sicher = false;
  if (basis.length >= 3 && spanne >= 2) {
    const xs = basis.map(x => tageBis(x.datum, basis[0].datum) / 7), ys = basis.map(x => x.wert), mx = xs.reduce((a, b) => a + b) / xs.length, my = ys.reduce((a, b) => a + b) / ys.length;
    const s = xs.reduce((a, x, i) => a + (x - mx) * (ys[i] - my), 0) / xs.reduce((a, x) => a + (x - mx) ** 2, 0), grenze = Math.abs(best) * .025;
    tempo = Math.max(-grenze, Math.min(grenze, s)); sicher = true;
  }
  const bei = w => Math.round((best + tempo * kurve(w)) * 10) / 10, wochen = z.bis ? Math.max(1, tageBis(z.bis, heute) / 7) : art.wochen;
  let ziel = null;
  if (z.ziel != null) for (let w = 0; w <= 104; w++) if (kleiner ? bei(w) <= z.ziel : bei(w) >= z.ziel) { ziel = plusTage(heute, w * 7); break; }
  return { jetzt: best, tempo: Math.round(tempo * 100) / 100, sicher, amEnde: bei(wochen), endeAm: plusTage(heute, Math.round(wochen * 7)), ziel, bis: Array.from({ length: 9 }, (_, i) => ({ datum: plusTage(heute, Math.round(wochen * 7 * i / 8)), wert: bei(wochen * i / 8) })) };
}
export function anteil(z, jetzt) { if (z.ziel == null || z.start == null || z.ziel === z.start || jetzt == null) return null; return Math.max(0, Math.min(1, (jetzt - z.start) / (z.ziel - z.start))); }
/** Aktuelle Phase im Plan: { nr, phase, woche, von } */
export function phaseJetzt(z, heute) {
  const ph = z.plan?.phasen ?? [];
  if (!ph.length || !z.seit) return null;
  let w = Math.max(0, Math.floor(tageBis(heute, z.seit) / 7));
  for (let i = 0; i < ph.length; i++) { if (w < ph[i].wochen) return { nr: i, phase: ph[i], woche: w + 1 }; w -= ph[i].wochen; }
  return { nr: ph.length - 1, phase: ph.at(-1), woche: ph.at(-1).wochen, fertig: true };
}
export const naechsterTest = (z, werte, heute) => { if (z.uebung) return null; const l = werte.at(-1)?.datum; return !l ? heute : plusTage(l, 28); };
