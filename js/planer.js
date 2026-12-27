// Der Wochenplan: verteilt die Einheiten um Hockey, Spiele und Pausen herum. Reine Funktionen, ohne Anzeige.
import { uebung } from './uebungen.js';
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

/** Bewertet eine Verteilung. Höher ist besser, unter -90 ist sie nicht erlaubt. */
function punkte(woche, belegt, sport, reihenfolge) {
  let p = 0, amStueck = 0, laengste = 0, nr = 0, vorher = null;
  for (const t of woche) {
    const e = belegt.get(t), morgen = sport(plusTage(t, 1)), gestern = sport(plusTage(t, -1)), heute = sport(t);
    if (e || heute.length) laengste = Math.max(laengste, ++amStueck); else amStueck = 0;
    if (!e) { vorher = null; continue; }
    const beine = istBeine(e);
    if (beine && morgen.length) p -= morgen.some(s => s.spiel) ? 140 : 100;
    if (beine && heute.length) p -= 60;
    if (!beine && heute.length) p -= heute.some(s => s.spiel) ? 60 : 30;
    if (beine && gestern.length) p -= gestern.some(s => s.spiel) ? 14 : 7;
    if (beine && sport(plusTage(t, 2)).some(s => s.spiel)) p -= 9;
    if (!beine && morgen.some(s => s.spiel)) p -= 11;
    if (vorher) p -= 6;
    const soll = reihenfolge.indexOf(e.id);
    if (soll >= 0) { p -= Math.abs(soll - nr) * 1.5; nr++; }
    p -= woche.indexOf(t) * .35;
    vorher = e;
  }
  if (laengste >= 7) p -= 20;
  if (laengste >= 5) p -= 6;
  return p;
}

/**
 * Plan für eine Woche (Montag bis Sonntag): [{ datum, sport, einheit, erledigt:[], fest, vorbei }], dazu `ausgelassen`.
 * getan = Einheiten aus training.json, tage = eigene Festlegungen [{ id: datum, einheit: id | 'frei' }].
 */
export function wochenplan({ tag, heute, einheiten, tage = [], getan = [], sport, proWoche, letzte }) {
  const w = wochentage(tag), inWoche = getan.filter(e => e.datum >= w[0] && e.datum <= w[6]), fest = new Map(tage.filter(x => x.einheit).map(x => [x.id, x.einheit]));
  const n = Math.min(proWoche ?? einheiten.length, 6), nach = id => einheiten.find(e => e.id === id);
  // Reihenfolge: nach der zuletzt gemachten Einheit geht es weiter
  const zuletzt = letzte ?? [...getan].filter(e => nach(e.einheit) && e.datum < w[0]).sort((a, b) => a.datum.localeCompare(b.datum)).at(-1)?.einheit;
  const start = (einheiten.findIndex(e => e.id === zuletzt) + 1) % Math.max(1, einheiten.length), rund = einheiten.length ? Array.from({ length: n }, (_, i) => einheiten[(start + i) % einheiten.length]) : [];
  const offen = [...rund], nimm = id => { const i = offen.findIndex(e => e.id === id); if (i >= 0) offen.splice(i, 1); else offen.pop(); };
  for (const e of inWoche) nimm(e.einheit);
  const belegt = new Map();
  for (const t of w) { const f = fest.get(t); if (f && f !== 'frei' && nach(f) && t >= heute && !inWoche.some(e => e.datum === t)) { belegt.set(t, nach(f)); nimm(f); } }
  const erledigtAm = new Map(inWoche.map(e => [e.datum, nach(e.einheit) ?? { id: '?', uebungen: e.uebungen?.map(x => ({ uebung: x.uebung, saetze: x.saetze.length })) }]));
  const frei = w.filter(t => t >= heute && !belegt.has(t) && !erledigtAm.has(t) && !fest.has(t) && !(sport(t).length));
  const gemischt = new Map([...erledigtAm, ...belegt]), folge = offen.map(e => e.id);
  let beste = null;
  for (let k = Math.min(offen.length, frei.length); k >= 0 && !beste; k--) for (const wahl of auswahl(offen, k)) for (const f of folgen(wahl)) for (const d of auswahl(frei, k)) {
    const b = new Map(gemischt); d.forEach((t, i) => b.set(t, f[i]));
    const p = punkte(w, b, sport, folge) - offen.filter(e => !wahl.includes(e)).reduce((s, e) => s + (offen.length - offen.indexOf(e)), 0);
    if (d.some((t, i) => istBeine(f[i]) && sport(plusTage(t, 1)).length)) continue;
    if (!beste || p > beste.p + 1e-9) beste = { p, d, f };
  }
  beste?.d.forEach((t, i) => belegt.set(t, beste.f[i]));
  const drin = new Set(beste?.f);
  const plan = w.map(t => ({ datum: t, sport: sport(t), einheit: belegt.get(t) ?? null, erledigt: inWoche.filter(e => e.datum === t), fest: fest.has(t), frei: fest.get(t) === 'frei', vorbei: t < heute }));
  plan.ausgelassen = offen.filter(e => !drin.has(e));
  return plan;
}

/** Kurzer Grund, warum der Tag so aussieht. */
export function grund(x, sport) {
  const morgen = sport(plusTage(x.datum, 1)), gestern = sport(plusTage(x.datum, -1));
  if (x.einheit && istBeine(x.einheit)) return 'Morgen ist kein Sport, also Beine';
  if (x.einheit && morgen.length) return `Morgen ${morgen[0].spiel ? 'Spiel' : morgen[0].art}, die Beine bleiben frisch`;
  if (x.sport.length) return x.sport.some(s => s.spiel) ? 'Spieltag, sonst nichts' : 'Zählt als Training';
  if (!x.einheit && gestern.length) return 'Pause nach dem Sport gestern';
  if (!x.einheit && morgen.some(s => s.spiel)) return 'Morgen ist Spiel, also ausruhen';
  return '';
}
export const tagName = (t, heute) => (t === heute ? 'Heute' : t === plusTage(heute, 1) ? 'Morgen' : t === plusTage(heute, -1) ? 'Gestern' : TAGE_LANG[datumVon(t).getDay()]);
export const wocheVon = montag;

/** Beispielplan, bis der echte aus dem Trainer-Chat kommt. */
const x = (uebung, saetze, wdh, pause, extra) => ({ id: uebung, uebung, saetze, wdh, pause, ...extra });
export const BEISPIELPLAN = {
  einheiten: [
    { id: 'push', name: 'Push', hinweis: 'Brust, Schultern, Trizeps', bild: 'bankdruecken', uebungen: [x('bankdruecken', 3, [6, 8], 150), x('schulterdruecken', 3, [8, 10], 120), x('kabelfliegende', 3, [12, 15], 60, { super: 'a' }), x('seitheben', 3, [12, 15], 60, { super: 'a' }), x('trizepsdruecken', 3, [10, 12], 60), x('plank', 3, [30, 60], 45)] },
    { id: 'pull', name: 'Pull', hinweis: 'Rücken, Bizeps, hintere Schulter', bild: 'klimmzuege', uebungen: [x('klimmzuege', 3, [5, 8], 150), x('rudern', 3, [8, 10], 120), x('kabelrudern', 3, [10, 12], 90), x('face_pulls', 3, [12, 15], 60, { super: 'a' }), x('hammercurls', 3, [10, 12], 60, { super: 'a' }), x('seitstuetz', 3, [20, 40], 45)] },
    { id: 'beine', name: 'Beine', hinweis: 'Beine, Po, Sprungkraft', bild: 'kniebeugen', uebungen: [x('box_jumps', 4, [4, 5], 120), x('kniebeugen', 3, [6, 8], 180), x('rum_kreuzheben', 3, [8, 10], 120), x('bulgarisch', 3, [8, 10], 90), x('wadenheben', 3, [12, 15], 60), x('pallof_press', 3, [10, 12], 60)] },
  ],
  tage: [], spiele: [], entlastungen: [], regeln: { proWoche: 3 }, beispiel: true,
};
