// Der Wochenplan: verteilt die Einheiten um Hockey, Spiele und Pausen herum. Reine Funktionen, ohne Anzeige.
import { uebung, istAusdauer, istHart } from './uebungen.js';
import { laufMinuten } from './logik.js';
import { plusTage, wochentage, montag, istTag, datumVon, inMinuten, TAGE, TAGE_LANG } from './zeit.js';

const SPIEL = /\b(punkt|heim|auswärts|freundschafts|pokal|hockey|fu(ß|ss)ball|basketball|handball|volleyball|tennis)?-?spiel(tag)?\b|\bturnier\b|\bmatch\b|\bwettkampf\b/i, KEIN = /spiele?abend|videospiel|schauspiel|brettspiel|kartenspiel|hörspiel|spielplatz/i;
const SPORT = /hockey|fu(ß|ss)ball|basketball|handball|volleyball|leichtathletik|schwimmtraining|tennis/i;
const HOCKEYART = t => /hockey/i.exec(t) ? 'Hockey' : /basketball/i.test(t) ? 'Basketball' : /fu(ß|ss)ball/i.test(t) ? 'Fußball' : /handball/i.test(t) ? 'Handball' : /volleyball/i.test(t) ? 'Volleyball' : /tennis/i.test(t) ? 'Tennis' : null;
const min = (a, e, sonst) => { const x = inMinuten(a), y = inMinuten(e); return x != null && y > x ? y - x : sonst; };

/** Vorlage im Dashboard: Ferien, Wochenende oder Schultag (gleiche Regeln wie dort). */
function vorlage(t, e) {
  const v = e?.vorlagen ?? {}, frei = (e?.ferien ?? []).some(x => istTag(x.von) && istTag(x.bis) && t >= x.von && t <= x.bis), we = [0, 6].includes(datumVon(t).getDay());
  const id = frei ? 'ferien' : we ? 'wochenende' : 'schultag', bl = v[id]?.bloecke ?? (id === 'wochenende' ? v.ferien?.bloecke : null) ?? [];
  const wt = TAGE[datumVon(t).getDay()];
  return bl.filter(b => b?.titel && (!Array.isArray(b.tage) || !b.tage.length || b.tage.includes(wt)));
}

/**
 * Sport an einem Tag: [{ art, titel, spiel, zeit, min, quelle, id }]. Aus dem Dashboard (Vorlage, Tagesplan, Termine) und den eigenen Spielen.
 * dash = { plan, termine, einstellungen }, sport = Vermerke aus training.json (z. B. „fiel aus“).
 */
export function sportAm(t, { spiele = [], dash = {}, sport = [] } = {}) {
  const l = [];
  const dazu = (titel, zeit, ende, quelle, id) => {
    if (typeof titel !== 'string' || KEIN.test(titel)) return;
    const spiel = SPIEL.test(titel);
    if (!spiel && !SPORT.test(titel)) return;
    const art = HOCKEYART(titel) ?? 'Spiel';
    if (l.some(x => x.spiel === spiel && (x.art === art || x.zeit === zeit))) return;
    l.push({ art, titel, spiel, zeit: zeit || '', min: min(zeit, ende, spiel ? 90 : 90), quelle, id });
  };
  for (const s of spiele) if (s.datum === t) l.push({ art: s.art || 'Spiel', titel: s.titel || (s.art ? `${s.art}-Spiel` : 'Spiel'), spiel: s.spiel !== false, zeit: s.zeit || '', min: s.min || 90, quelle: 'app', id: s.id });
  for (const s of dash.termine?.termine ?? []) if (s.datum === t) dazu(s.titel, s.zeit, s.ende, 'termin', s.id);
  for (const s of dash.plan?.bloecke ?? []) if (s.datum === t) dazu(s.titel, s.start, s.ende, 'plan', s.id);
  for (const s of vorlage(t, dash.einstellungen)) dazu(s.titel, s.start, s.ende, 'vorlage');
  // Spiel und Training derselben Sportart am selben Tag: Das Spiel steht für beides, wenn es zur gleichen Zeit ist
  return l.filter(x => !sport.some(s => s.datum === t && s.faellt && (s.art === x.art || !s.art))).sort((a, b) => a.zeit.localeCompare(b.zeit));
}

/** Anteil schwerer Beinarbeit einer Einheit (0…1). */
export function beinAnteil(e) {
  let b = 0, g = 0;
  for (const x of e?.uebungen ?? []) { const u = uebung(x.uebung); if (['Aufwärmen', 'Ausdauer'].includes(u.gruppe)) continue; g += x.saetze; if (['Beine', 'Explosiv'].includes(u.gruppe) && u.id !== 'wadenheben') b += x.saetze; }
  return g ? b / g : 0;
}
export const istBeine = e => beinAnteil(e) >= .34;

function* auswahl(l, k, ab = 0, hier = []) { if (hier.length === k) { yield hier; return; } for (let i = ab; i < l.length; i++) yield* auswahl(l, k, i + 1, [...hier, l[i]]); }
function* folgen(l) { if (l.length < 2) { yield l; return; } for (let i = 0; i < l.length; i++) for (const r of folgen([...l.slice(0, i), ...l.slice(i + 1)])) yield [l[i], ...r]; }

/**
 * Wie viele Ausdauer-Einheiten in eine Woche passen. Hockey ist selbst schon viel Laufen: Je mehr davon, desto weniger extra.
 * fest: eigene Einstellung (0–3), wichtig: steht Ausdauer in den Prioritäten?
 */
export function ausdauerSoll({ sportTage = 0, fest = null, wichtig = true, viel = false }) {
  if (fest != null) return Math.max(0, Math.min(3, fest));
  return Math.max(0, (sportTage >= 3 ? 1 : 2) - (wichtig ? 0 : 1) - (viel ? 1 : 0));
}

/** Bewertet eine Verteilung. Höher ist besser. info[i] = Sport an Wochentag i (mit Nachbartagen). */
function punkte(belegt, info, reihenfolge) {
  let p = 0, amStueck = 0, laengste = 0, nr = 0, vorher = null, trainingstage = 0;
  for (let i = 0; i < 7; i++) {
    const a = belegt[i], x = info[i];
    if (a || x.heute) { laengste = Math.max(laengste, ++amStueck); trainingstage++; } else amStueck = 0;
    if (!a) { vorher = null; continue; }
    if (a.lauf) {
      if (x.heute) p -= x.heuteSpiel ? 70 : 40;
      if (a.hart) { if (x.morgenSpiel) p -= 40; else if (x.morgen) p -= 6; if (x.gestern) p -= x.gesternSpiel ? 7 : 4; if (vorher?.beine) p -= 4; } else if (x.gesternSpiel) p += 2;
      if (vorher?.lauf) p -= 10;
    } else {
      if (a.beine && x.morgen) p -= x.morgenSpiel ? 140 : 100;
      if (x.heute) p -= a.beine ? 60 : x.heuteSpiel ? 60 : 30;
      if (a.beine && x.gestern) p -= x.gesternSpiel ? 14 : 7;
      if (a.beine && x.inZweiSpiel) p -= 9;
      if (!a.beine && x.morgenSpiel) p -= 11;
      if (a.beine && vorher?.hart) p -= 9;     // Sprünge brauchen frische Beine
      const soll = reihenfolge.indexOf(a.id);
      if (soll >= 0) { p -= Math.abs(soll - nr) * 1.5; nr++; }
    }
    if (vorher) p -= 6;
    p -= i * .35;
    vorher = a;
  }
  if (laengste >= 7) p -= 20;
  if (laengste >= 5) p -= 6;
  if (trainingstage >= 7) p -= 60;     // ein Tag in der Woche bleibt ganz frei
  return p;
}

/** Kurze Ausdauer hinter einer Krafteinheit, wenn für einen eigenen Tag kein Platz ist. Erst Kraft, dann Laufen. */
const anhang = lauf => (istHart(lauf) ? { id: 'intervalle_15_15', uebung: 'intervalle_15_15', saetze: 2, wdh: [360, 360], pause: 120 } : { id: 'rad', uebung: 'rad', saetze: 1, wdh: [900, 1200], pause: 0 });

/**
 * Plan für eine Woche (Montag bis Sonntag): [{ datum, sport, einheit, erledigt:[], fest, vorbei }], dazu `ausgelassen`.
 * getan = Einheiten aus training.json, tage = eigene Festlegungen [{ id: datum, einheit: id | 'frei' }].
 * proWoche zählt nur Krafteinheiten, ausdauer die Laufeinheiten.
 */
export function wochenplan({ tag, heute, einheiten, tage = [], getan = [], sport, proWoche, letzte, ausdauer = {} }) {
  const w = wochentage(tag), inWoche = getan.filter(e => e.datum >= w[0] && e.datum <= w[6]), fest = new Map(tage.filter(x => x.einheit).map(x => [x.id, x.einheit]));
  const nach = id => einheiten.find(e => e.id === id), kraft = einheiten.filter(e => !istAusdauer(e)), lauf = einheiten.filter(istAusdauer).sort((a, b) => istHart(b) - istHart(a));
  const n = kraft.length ? Math.min(proWoche ?? kraft.length, 6) : 0;
  // Reihenfolge: nach der zuletzt gemachten Einheit geht es weiter
  const zuletzt = letzte ?? [...getan].filter(e => kraft.some(k => k.id === e.einheit) && e.datum < w[0]).sort((a, b) => a.datum.localeCompare(b.datum)).at(-1)?.einheit;
  const start = (kraft.findIndex(e => e.id === zuletzt) + 1) % Math.max(1, kraft.length), offen = Array.from({ length: n }, (_, i) => kraft[(start + i) % kraft.length]);
  const spTage = w.map(t => sport(t)), soll = lauf.length ? ausdauerSoll({ sportTage: spTage.filter(l => l.length).length, ...ausdauer }) : 0, laeufe = Array.from({ length: soll }, (_, i) => lauf[i % lauf.length]);
  const nimm = id => { const l = lauf.some(e => e.id === id) ? laeufe : offen, i = l.findIndex(e => e.id === id); if (i >= 0) l.splice(i, 1); else l.pop(); };
  for (const e of inWoche) {
    const m = laufMinuten(e), gelaufen = m.hart + m.locker, nurLauf = istAusdauer(e);
    if (!nurLauf) nimm(e.einheit);
    if (gelaufen >= 8 && laeufe.length) { const i = laeufe.findIndex(x => istHart(x) === m.hart >= 5); laeufe.splice(i >= 0 ? i : laeufe.length - 1, 1); }
  }
  const belegt = new Map();
  for (const t of w) { const f = fest.get(t); if (f && f !== 'frei' && nach(f) && t >= heute && !inWoche.some(e => e.datum === t)) { belegt.set(t, nach(f)); nimm(f); } }
  const erledigtAm = new Map(inWoche.map(e => [e.datum, nach(e.einheit) ?? { id: '?', uebungen: (e.uebungen ?? []).map(x => ({ uebung: x.uebung, saetze: x.saetze.length })) }]));
  const frei = w.map((t, i) => i).filter(i => { const t = w[i]; return t >= heute && !belegt.has(t) && !erledigtAm.has(t) && !fest.has(t) && !spTage[i].length; });
  const art = e => ({ id: e.id, lauf: istAusdauer(e), hart: istAusdauer(e) && istHart(e), beine: istBeine(e) }), spiel = l => l.some(s => s.spiel), vor = sport(plusTage(w[0], -1)), nach1 = sport(plusTage(w[6], 1)), nach2 = sport(plusTage(w[6], 2)), bei = i => (i < 0 ? vor : i > 7 ? nach2 : i > 6 ? nach1 : spTage[i]);
  const info = w.map((_, i) => ({ heute: bei(i).length > 0, heuteSpiel: spiel(bei(i)), morgen: bei(i + 1).length > 0, morgenSpiel: spiel(bei(i + 1)), gestern: bei(i - 1).length > 0, gesternSpiel: spiel(bei(i - 1)), inZweiSpiel: spiel(bei(i + 2)) }));
  const steht = w.map(t => { const e = erledigtAm.get(t) ?? belegt.get(t); return e ? art(e) : null; }), alle = [...offen, ...laeufe], arten = new Map(alle.map(e => [e, art(e)])), folge = offen.map(e => e.id);
  // Was wegfällt, kostet: Kraft viel (Beine und Sprünge am meisten), Ausdauer wenig, weil sie hinten an eine Krafteinheit passt
  const fehlt = l => alle.reduce((s, e, i) => s + (l.includes(i) ? 0 : i < offen.length ? 30 + offen.length - i + (arten.get(e).beine ? 8 : 0) : arten.get(e).hart ? 18 : 14), 0);
  let beste = null;
  for (let k = Math.min(alle.length, frei.length); k >= 0; k--) for (const wahl of auswahl([...alle.keys()], k)) {
    const abzug = fehlt(wahl);
    for (const f of folgen(wahl)) for (const d of auswahl(frei, k)) {
      if (d.some((t, i) => arten.get(alle[f[i]]).beine && info[t].morgen)) continue;
      const b = [...steht]; d.forEach((t, i) => { b[t] = arten.get(alle[f[i]]); });
      const p = punkte(b, info, folge) - abzug;
      if (!beste || p > beste.p + 1e-9) beste = { p, d, f };
    }
  }
  beste?.d.forEach((t, i) => belegt.set(w[t], alle[beste.f[i]]));
  const drin = new Set(beste?.f), rest = alle.filter((_, i) => !drin.has(i)), ueber = [];
  for (const e of rest) {
    if (!istAusdauer(e)) { ueber.push(e); continue; }
    // Bester Platz hinten an einer Krafteinheit: Oberkörper, nicht vor einem Spiel, möglichst nicht vor Hockey oder schweren Beinen
    const platz = w.map((t, i) => i).filter(i => { const x = belegt.get(w[i]); return x && w[i] >= heute && !istAusdauer(x) && !istBeine(x) && !x.dazu && !info[i].morgenSpiel && !fest.has(w[i]); })
      .sort((a, b) => (info[a].morgen * 2 + (belegt.has(w[a + 1]) && istBeine(belegt.get(w[a + 1])) ? 1 : 0)) - (info[b].morgen * 2 + (belegt.has(w[b + 1]) && istBeine(belegt.get(w[b + 1])) ? 1 : 0)) || a - b)[0];
    const x = platz != null && belegt.get(w[platz]), y = anhang(e);
    if (x && !x.uebungen.some(z => z.uebung === y.uebung)) belegt.set(w[platz], { ...x, uebungen: [...x.uebungen, y], dazu: e.id });
  }
  const plan = w.map((t, i) => ({ datum: t, sport: spTage[i], einheit: belegt.get(t) ?? null, erledigt: inWoche.filter(e => e.datum === t), fest: fest.has(t), frei: fest.get(t) === 'frei', vorbei: t < heute }));
  plan.ausgelassen = ueber;
  return plan;
}

/** Kurzer Grund, warum der Tag so aussieht. */
export function grund(x, sport) {
  const morgen = sport(plusTage(x.datum, 1)), gestern = sport(plusTage(x.datum, -1));
  if (x.einheit && istAusdauer(x.einheit)) return istHart(x.einheit) ? (morgen.some(s => s.spiel) ? 'Morgen ist Spiel, lauf lieber locker' : [2, 3, 4, 5, 6].some(i => sport(plusTage(x.datum, i)).some(s => s.spiel)) ? 'Genug Abstand zum nächsten Spiel' : 'Kurz und hart, kein Hockey heute') : gestern.some(s => s.spiel) ? 'Locker laufen nach dem Spiel' : 'Lockere Grundlage, kein Hockey heute';
  if (x.einheit?.dazu) return 'Zum Schluss kurz Ausdauer, dafür bleibt ein Tag frei';
  if (x.einheit && istBeine(x.einheit)) return 'Morgen ist kein Sport, also Beine';
  if (x.einheit && morgen.length) return `Morgen ${morgen[0].spiel ? 'Spiel' : morgen[0].art}, die Beine bleiben frisch`;
  if (x.sport.length) return x.sport.some(s => s.spiel) ? 'Spieltag, sonst nichts' : 'Zählt als Training';
  if (!x.einheit && gestern.length) return 'Pause nach dem Sport gestern';
  if (!x.einheit && morgen.some(s => s.spiel)) return 'Morgen ist Spiel, also ausruhen';
  return '';
}
export const tagName = (t, heute) => (t === heute ? 'Heute' : t === plusTage(heute, 1) ? 'Morgen' : t === plusTage(heute, -1) ? 'Gestern' : TAGE_LANG[datumVon(t).getDay()]);
export const wocheVon = montag;

/**
 * Beispielplan, bis der echte aus dem Trainer-Chat kommt. Drei Krafteinheiten treffen jeden großen Muskel zweimal pro Woche,
 * Sprünge stehen am Anfang, Ausdauer hat eigene Tage. Warum, steht mit Quellen in js/quellen.js.
 */
const x = (uebung, saetze, wdh, pause, extra) => ({ id: uebung, uebung, saetze, wdh, pause, ...extra });
export const LAUFEINHEITEN = [
  { id: 'intervalle', name: 'Intervalle', hinweis: 'Ausdauer, 4×4 Minuten', bild: 'laufen', uebungen: [x('intervalle_4x4', 4, [240, 240], 180)] },
  { id: 'dauerlauf', name: 'Dauerlauf', hinweis: 'Lockere Grundlage', bild: 'laufen', uebungen: [x('laufen', 1, [1500, 2400], 0)] },
];
export const BEISPIELPLAN = {
  einheiten: [
    { id: 'push', name: 'Push', hinweis: 'Brust, Schultern, Arme', bild: 'bankdruecken', uebungen: [x('bankdruecken', 3, [6, 8], 150), x('schulterdruecken', 3, [8, 10], 120), x('kabelfliegende', 3, [12, 15], 60, { super: 'a' }), x('seitheben', 3, [12, 15], 60, { super: 'a' }), x('latzug', 3, [8, 12], 75, { super: 'b' }), x('trizepsdruecken', 3, [10, 12], 75, { super: 'b' })] },
    { id: 'beine', name: 'Beine', hinweis: 'Sprünge, Beine, Rumpf', bild: 'kniebeugen', uebungen: [x('box_jumps', 4, [4, 5], 120), x('seitspruenge', 3, [5, 6], 90), x('kniebeugen', 3, [6, 8], 180), x('rum_kreuzheben', 3, [8, 10], 120), x('nordic_curls', 2, [4, 6], 90), x('pallof_press', 3, [10, 12], 60)] },
    { id: 'pull', name: 'Pull', hinweis: 'Rücken, Bizeps, etwas Brust', bild: 'klimmzuege', uebungen: [x('klimmzuege', 3, [5, 8], 150), x('rudern', 3, [8, 10], 120), x('schraegbankdruecken', 3, [8, 10], 120), x('face_pulls', 3, [12, 15], 60, { super: 'a' }), x('hammercurls', 3, [10, 12], 60, { super: 'a' }), x('seitstuetz', 3, [20, 40], 45)] },
    ...LAUFEINHEITEN,
  ],
  tage: [], spiele: [], entlastungen: [], regeln: { proWoche: 3 }, beispiel: true,
};
