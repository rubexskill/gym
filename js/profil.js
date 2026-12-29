// „Auf dich abgestimmt“: Hockey-Position, Stärken und Schwächen aus dem eigenen Training. Reine Funktionen, ohne Gesundheitswerte.
import { uebung, MUSKELN, istLauf } from './uebungen.js';
import { arbeit, muskelSaetze, verlauf, trend, stillstand, laufMinuten } from './logik.js';
import { plusTage, tageBis } from './zeit.js';

/** Laufwerte pro Spiel: James 2021, 71 Länderspiele der Männer auf dem Feld. Für Torhüter gibt es dort keine. */
export const POSITIONEN = {
  abwehr: { name: 'Verteidiger', zahlen: { strecke: 5223, schnell: 998, sprint: 315 }, text: 'Du bist lange auf dem Feld und läufst am meisten. Wichtig sind Grundlage, tiefe Haltung und der weite Schritt zum Ball.', lauf: 'intervalle_4x4', kraft: 'ausfallschritte' },
  mitte: { name: 'Mittelfeld', zahlen: { strecke: 4945, schnell: 1299, sprint: 437 }, text: 'Du läufst am meisten schnell. Wichtig sind lange, harte Intervalle und schnelle Erholung dazwischen.', lauf: 'intervalle_4x4', kraft: 'bulgarisch' },
  sturm: { name: 'Sturm', zahlen: { strecke: 4453, schnell: 1266, sprint: 445 }, text: 'Kürzere Einsätze, dafür viel Tempo. Wichtig sind Sprints mit kurzer Pause und der Antritt.', lauf: 'sprints', kraft: 'bulgarisch' },
  tor: { name: 'Tor', zahlen: null, text: 'Du läufst wenig, musst aber schnell zur Seite und weit raus. Wichtig sind Seitsprünge und Ausfallschritte.', lauf: 'intervalle_15_15', kraft: 'ausfallschritte' },
};

/**
 * Abwehr genauer: Rolle in der Halle (zu zweit hinten) und auf dem Feld. Typische Bewegungen: Kennungen aus hockey.js.
 * Für die Halle gibt es keine Messwerte zu Verteidigern, das ist aus dem Spiel abgeleitet und steht auch so da.
 */
export const ROLLEN = {
  halle: {
    rechts: { name: 'Rechts', text: 'Zu zweit hinten deckst du viel Raum. Außen an der Bande hilft dir die Vorhand, nach innen brauchst du die Rückhand. Viele kurze Antritte, bremsen, seitlich mitgehen, flach blocken.', lauf: 'intervalle_15_15', kraft: 'seitspruenge', szenen: ['abwehr', 'seitwaerts', 'block', 'abfangen', 'drehen', 'antritt'] },
    links: { name: 'Links', text: 'Zu zweit hinten deckst du viel Raum. Zur Mitte hilft dir die Vorhand, an der Bande brauchst du die Rückhand. Viele kurze Antritte, bremsen, seitlich mitgehen, flach blocken.', lauf: 'intervalle_15_15', kraft: 'seitspruenge', szenen: ['abwehr', 'seitwaerts', 'block', 'abfangen', 'drehen', 'antritt'] },
  },
  feld: {
    aussen: { name: 'Außen', text: 'Lange Wege an der Linie: mit nach vorn und bei Ballverlust sofort zurück. Dazu rückwärts stellen und im richtigen Moment stechen.', lauf: 'intervalle_4x4', kraft: 'ausfallschritte', szenen: ['abwehr', 'rueckwaerts', 'drehen', 'stechen', 'lauf', 'stoppen', 'fuehren'] },
    innen: { name: 'Innen', text: 'Du sicherst die Mitte, stellst den Gegner und eröffnest mit Schlag und Schlenzer. Dazu kurze Antritte und hohe Bälle.', lauf: 'intervalle_4x4', kraft: 'ausfallschritte', szenen: ['abwehr', 'rueckwaerts', 'stoppen', 'pass', 'schlenzer', 'schlag', 'hoch'] },
    beides: { name: 'Beides', text: 'Außen lange Wege vor und zurück, innen stellen, absichern und lange Bälle spielen.', lauf: 'intervalle_4x4', kraft: 'ausfallschritte', szenen: ['abwehr', 'rueckwaerts', 'drehen', 'stoppen', 'pass', 'schlenzer', 'stechen', 'lauf'] },
  },
};
/** November bis Februar wird meist in der Halle gespielt, sonst auf dem Feld (Faustregel). */
export const saison = datum => ([11, 12, 1, 2].includes(Number(datum.slice(5, 7))) ? 'halle' : 'feld');
/** Position mit der Rolle, die gerade zählt: { …POSITIONEN[x], id, rolle, text, lauf, kraft } oder null */
export function position(regeln, datum) {
  const p = POSITIONEN[regeln?.position]; if (!p) return null;
  const wo = saison(datum), r = regeln.position === 'abwehr' ? ROLLEN[wo][regeln[wo + 'Rolle']] : null, ort = wo === 'halle' ? 'Halle' : 'Feld';
  return { ...p, id: regeln.position, wo, ...(r ? { rolle: `${ort} ${r.name === 'Beides' ? 'außen und innen' : r.name.toLowerCase()}`, text: r.text, lauf: r.lauf, kraft: r.kraft, szenen: r.szenen } : {}) };
}

/** Muskeln, die man sieht, und eine Übung, die sie trifft */
export const SICHTBAR = { brust: 'kabelfliegende', latissimus: 'latzug', schulterSeite: 'seitheben', schulterHinten: 'face_pulls', bizeps: 'hammercurls', trizeps: 'trizepsdruecken', bauch: 'beinheben', quadrizeps: 'beinpresse', beinbeuger: 'rum_kreuzheben', po: 'hip_thrust' };

/** Wie sich die Sätze angefühlt haben: { l, p, h, n } in Anteilen */
export function gefuehl(einheiten, von) {
  const z = { l: 0, p: 0, h: 0 };
  for (const e of einheiten) if (e.datum >= von && !e.entlastung) for (const x of e.uebungen ?? []) for (const s of arbeit(x)) if (s.g in z) z[s.g]++;
  const n = z.l + z.p + z.h; return { n, l: n ? z.l / n : 0, p: n ? z.p / n : 0, h: n ? z.h / n : 0 };
}

/**
 * Stärken und Schwächen: { genug, stark:[{ titel, text }], schwach:[…], gefuehl }.
 * Verglichen wird nur mit dir selbst, nicht mit anderen.
 */
export function bild(einheiten, heute) {
  const von = plusTage(heute, -56), neu = einheiten.filter(e => e.datum > von), stark = [], schwach = [];
  const l = [...new Set(neu.flatMap(e => e.uebungen.map(x => x.uebung)))].map(id => ({ id, u: uebung(id), v: verlauf(einheiten, id) })).filter(x => !istLauf(x.u) && x.u.gruppe !== 'Aufwärmen' && x.v.length >= 3).map(x => ({ ...x, t: trend(x.v, heute) ?? 0, s: stillstand(x.v) }));
  for (const x of [...l].sort((a, b) => b.t - a.t).filter(x => x.t >= 4).slice(0, 2)) stark.push({ titel: x.u.name, text: `+${Math.round(x.t)} % in acht Wochen` });
  for (const x of l.filter(x => x.s >= 4 && tageBis(heute, x.v.at(-1).datum) <= 21).sort((a, b) => b.s - a.s).slice(0, 2)) schwach.push({ titel: x.u.name, text: `seit ${x.s} Malen kein Bestwert` });
  if (neu.length >= 4) {
    const w = Math.min(4, Math.max(1, tageBis(heute, neu.map(e => e.datum).sort()[0]) / 7)), m = muskelSaetze(einheiten, plusTage(heute, -28), heute);
    const s = Object.keys(SICHTBAR).map(k => ({ k, n: (m[k]?.saetze ?? 0) / w })).sort((a, b) => a.n - b.n);
    if (s.at(-1).n >= 10) stark.push({ titel: MUSKELN[s.at(-1).k], text: `${Math.round(s.at(-1).n)} Sätze pro Woche` });
    if (s[0].n < 6) schwach.push({ titel: MUSKELN[s[0].k], text: Math.round(s[0].n) < 1 ? 'fast keine Sätze' : `nur ${Math.round(s[0].n)} ${Math.round(s[0].n) === 1 ? 'Satz' : 'Sätze'} pro Woche` });
    const min = neu.filter(e => e.datum > plusTage(heute, -28)).reduce((a, e) => { const x = laufMinuten(e); return a + x.hart + x.locker; }, 0) / w;
    if (min >= 40) stark.push({ titel: 'Ausdauer', text: `${Math.round(min)} Minuten Laufen pro Woche` }); else if (min < 15) schwach.push({ titel: 'Ausdauer', text: min < 1 ? 'noch kein Lauf in vier Wochen' : `nur ${Math.round(min)} Minuten Laufen pro Woche` });
  }
  return { genug: neu.length >= 4, stark: stark.slice(0, 3), schwach: schwach.slice(0, 3), gefuehl: gefuehl(einheiten, plusTage(heute, -28)) };
}
