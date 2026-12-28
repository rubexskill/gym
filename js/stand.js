// Der gemeinsame Stand der App: Plan, heutiger Tag, Sport, Serie. Alles wird aus den gespeicherten Daten berechnet.
import { hole, ersetze, speichere, speichereAlle, entferne, geraet, beiAenderung } from './speicher.js';
import { dash } from './sync.js';
import { sportAm, wochenplan, BEISPIELPLAN } from './planer.js';
import { verlauf, naechstes, serie as rechneSerie, dauer, laufMinuten } from './logik.js';
import { bild as profilBild } from './profil.js';
import { uebung, setzeEigene, istAusdauer } from './uebungen.js';
import { lage as rechneLage } from './athlytic.js';
import { wendeAn, entlastungFaellig, arbeitenAn, kurzstand, PRIORITAETEN, rang } from './ratgeber.js';
import { sammle, abgleich } from './uhr.js';
import { laufWirkung, zonen as rechneZonen, mitPuls, laufAuswertung, letzterLauf as letzter } from './puls.js';
import { istGeloescht } from './mischen.js';
import { naechsterTest, messungen, ansicht, muskelStand } from './zielrechnung.js';
import { alleLaeufe } from './laeufe.js';
import { angabe, wertKarten, guterTesttag, gewichtFaellig } from './werte.js';
import { tag, plusTage, montag, inMinuten, jetztMinuten } from './zeit.js';

export const heute = () => tag();

// Zwischenspeicher: gilt, bis sich Daten oder der Tag ändern
let merk = new Map(), merkTag = '';
export const vergiss = () => { merk = new Map(); setzeEigene(hole('plan').eigene); };
beiAenderung(vergiss);
const einmal = (k, f) => { if (merkTag !== heute()) { merk = new Map(); merkTag = heute(); } if (!merk.has(k)) merk.set(k, f()); return merk.get(k); };

// ── Plan ──────────────────────────────────────────────────
export const istBeispiel = () => !hole('plan').einheiten.length || !!hole('plan').beispiel;
export const plan = () => einmal('plan', () => { const p = hole('plan'); return p.einheiten.length ? p : { ...p, einheiten: BEISPIELPLAN.einheiten, regeln: { ...BEISPIELPLAN.regeln, ...p.regeln }, beispiel: true }; });
/** Teile des Plans ändern. Aus dem Beispiel wird dabei der eigene Plan. */
export function setzePlan(teile, eigen = !!teile.einheiten) {
  const p = plan();
  ersetze('plan', { ...(!hole('plan').einheiten.length && { einheiten: p.einheiten, regeln: p.regeln }), ...(eigen ? { beispiel: false } : !hole('plan').einheiten.length ? { beispiel: true } : {}), ...teile });
}
export const einheit = id => plan().einheiten.find(e => e.id === id);
export function aenderePlan(aenderung) {
  const p = plan(), neu = wendeAn(p, aenderung);
  if (!neu) return null;
  const teile = {};
  for (const k of ['einheiten', 'entlastungen', 'tage', 'regeln']) if (neu[k] !== p[k]) teile[k] = neu[k];
  const alt = Object.fromEntries(Object.keys(teile).map(k => [k, p[k] ?? []]));
  setzePlan(teile);
  return () => setzePlan(alt);
}
export const legeTag = (t, e) => { const l = (plan().tage ?? []).filter(x => x.id !== t && x.id >= plusTage(heute(), -30)); setzePlan({ tage: e ? [...l, { id: t, einheit: e }] : l }, false); };
export const istEntlastung = (t = heute()) => (plan().entlastungen ?? []).some(x => x.id === montag(t));

// ── Sport und Woche ───────────────────────────────────────
export const training = () => hole('training');
export const einheiten = () => training().einheiten;
export const sport = t => einmal('sport' + t, () => sportAm(t, { spiele: plan().spiele, dash: dash(), sport: training().sport }));
export const woche = (t = heute()) => einmal('woche' + montag(t), () => {
  const w = montag(t), jetzt = montag(heute()), letzte = w > jetzt ? woche(plusTage(w, -7)).filter(x => x.einheit && !istAusdauer(x.einheit)).at(-1)?.einheit.id : undefined;
  return wochenplan({ tag: t, heute: heute(), einheiten: plan().einheiten, tage: plan().tage, getan: einheiten(), sport, proWoche: plan().regeln?.proWoche, letzte, ausdauer: { fest: plan().regeln?.ausdauer ?? null, wichtig: rang(prioritaeten(), 'ausdauer') < 9, viel: w === jetzt && (lage()?.verhaeltnis ?? 0) >= 1.4 } });
});
export const tagPlan = (t = heute()) => woche(t).find(x => x.datum === t);
/** Übungen einer Einheit, in leichten Wochen mit einem Satz weniger. */
export const uebungenVon = (e, t = heute()) => (istEntlastung(t) ? e.uebungen.map(x => ({ ...x, saetze: Math.max(1, x.saetze - 1) })) : e.uebungen);
export const minutenVon = (e, t) => dauer(uebungenVon(e, t));
export const naechstesMal = (id, wdh) => einmal(`next${id}${wdh}`, () => naechstes(id, wdh, verlaufVon(id), { entlastung: istEntlastung(), muede: !!lage()?.werte?.muede }));
export const verlaufVon = id => einmal('v' + id, () => verlauf(einheiten(), id));

/** Seit wann benutzt Ruben die App? Vorher zählt geplanter Sport nicht. */
const seit = () => einmal('seit', () => [...einheiten(), ...training().sport].map(x => x.datum).sort()[0] ?? heute());
/** Was an einem Tag gemacht wurde: { kraft:[…], sport:[…] } */
export const getanAm = t => einmal('getan' + t, () => {
  const kraft = einheiten().filter(e => e.datum === t), von = training().sport.filter(s => s.datum === t && !s.faellt);
  const vorbei = t < heute() || (t === heute() && sport(t).some(s => (inMinuten(s.zeit) ?? 1440) + s.min <= jetztMinuten()));
  const geplant = t >= seit() && vorbei ? sport(t).filter(s => !von.some(v => v.art === s.art)) : [];
  return { kraft, sport: [...von.map(s => ({ ...s, titel: s.art })), ...geplant] };
});
/** Laufen und Hockey in Minuten je Woche, älteste zuerst: [{ w, lauf, hart, sport }] */
export const laufWochen = (n = 8) => einmal('lauf' + n, () => Array.from({ length: n }, (_, i) => plusTage(montag(heute()), (i - n + 1) * 7)).map(w => {
  const m = { w, lauf: 0, hart: 0, sport: 0 };
  for (const e of einheiten()) if (e.datum >= w && e.datum < plusTage(w, 7)) { const x = laufMinuten(e); m.lauf += x.hart + x.locker; m.hart += x.hart; }
  for (let i = 0; i < 7; i++) for (const s of getanAm(plusTage(w, i)).sport) m.sport += s.min ?? 90;
  return m;
}));
export const profil = () => einmal('profil', () => profilBild(einheiten(), heute()));
export const wochenZiel = () => plan().regeln?.streakZiel ?? 3;
export const serie = () => einmal('serie', () => { const m = {}; for (let t = seit(); t <= heute(); t = plusTage(t, 1)) { const g = getanAm(t), n = (g.kraft.length ? 1 : 0) + g.sport.length; if (n) m[t] = n; } return rechneSerie(m, heute(), wochenZiel(), seit()); });

// ── Athlytic, Rat ─────────────────────────────────────────
export const lage = () => einmal('lage', () => rechneLage(hole('athlytic').tage, heute()));
/** Eigene Reihenfolge oder die Vorgabe: Ausdauer, Sprungkraft, Aussehen. */
export const prioritaeten = () => (hole('ziele').prioritaeten.length ? hole('ziele').prioritaeten : PRIORITAETEN);
/** Vor dem Ändern die Vorgabe zur eigenen Liste machen. */
export const festePrioritaeten = () => { if (!hole('ziele').prioritaeten.length) ersetze('ziele', { prioritaeten: PRIORITAETEN.map(p => ({ ...p })) }); };
export const ziele = () => hole('ziele').ziele;
/** Ziel mit dem, was die App dazu ausrechnet (Dunk-Höhe, Muskelzahl). Nur zum Anzeigen, nie speichern. */
export const zielAnsicht = z => ansicht(z, { koerper: hole('koerper'), einheiten: einheiten(), tests: training().tests });
export const muskeln = () => muskelStand(einheiten(), heute());
export const entlastung = () => einmal('entl', () => entlastungFaellig({ einheiten: einheiten(), entlastungen: plan().entlastungen, lage: lage(), heute: heute() }));
export const arbeiten = () => einmal('arbeiten', () => {
  let sportTage = 0; for (let i = 0; i < 28; i++) if (sport(plusTage(heute(), -i)).length) sportTage++;
  return arbeitenAn({ einheiten: einheiten(), plan: plan(), prioritaeten: prioritaeten(), ziele: ziele(), heute: heute(), sportTage });
});
/** Offene Vorschläge: von Claude zuerst, dann die der App. */
export const vorschlaege = () => einmal('vor', () => {
  const l = hole('vorschlaege').vorschlaege, erledigt = new Set(l.filter(v => v.status && v.status !== 'neu').map(v => v.id));
  const lokal = arbeiten().map(a => a.vorschlag).filter(Boolean), e = entlastung();
  if (e) lokal.unshift({ id: 'leicht-' + montag(heute()), art: 'entlastung', lokal: true, titel: 'Leichte Woche einlegen', text: `${e.grund} Eine Woche mit weniger Sätzen und Gewicht bringt dich danach weiter.`, aenderung: [{ op: 'entlastung', woche: heute() }] });
  return [...l.filter(v => !v.status || v.status === 'neu'), ...lokal.filter(v => !erledigt.has(v.id))];
});
export function entscheide(v, ja) {
  const zurueck = ja ? aenderePlan(v.aenderung) : null;
  speichere('vorschlaege', 'vorschlaege', { ...v, status: ja ? 'uebernommen' : 'abgelehnt', entschieden: new Date().toISOString() });
  return () => { zurueck?.(); if (v.lokal) entferneLeise(v.id); else speichere('vorschlaege', 'vorschlaege', { ...v, status: 'neu' }); };
}
const entferneLeise = id => { ersetze('vorschlaege', { vorschlaege: hole('vorschlaege').vorschlaege.filter(x => x.id !== id) }); };
/** Tipp von Claude für heute, falls es einen gibt. */
export const claudeTipp = () => { const t = hole('vorschlaege').tipp; return t?.datum === heute() && t.text ? t : null; };

/** Offener Kurzstand für Claude (stand.json): nur Trends, bewusst ohne Tagesform und Gewichte. */
export const standFuerClaude = () => (einheiten().length ? kurzstand({ einheiten: einheiten(), heute: heute(), serie: serie(), plan: plan() }) : null);

/** Eine fertige Einheit nachtragen oder ergänzen, z. B. aus „Sag's einfach“. */
export function trageEin(datum, id, saetze) {
  const da = einheiten().filter(e => e.datum === datum).at(-1), s = saetze.map(x => ({ ...x }));
  if (!da) return speichere('training', 'einheiten', { datum, beginn: new Date().toISOString(), name: 'Freies Training', uebungen: [{ uebung: id, saetze: s }] });
  const u = da.uebungen.some(x => x.uebung === id) ? da.uebungen.map(x => (x.uebung === id ? { ...x, saetze: [...x.saetze, ...s] } : x)) : [...da.uebungen, { uebung: id, saetze: s }];
  return speichere('training', 'einheiten', { ...da, uebungen: u });
}
/** Vorgeschlagenes Training vom Trainer. Jeder Satz trägt die Marke des Eintrags, damit „Rückgängig“ genau diese Sätze wieder herausnimmt. */
export function trageTraining(e) {
  const lauf = x => uebung(x.uebung).gruppe === 'Ausdauer', art = e.uebungen.every(lauf), da = einheiten().filter(x => x.datum === e.datum && (x.uebungen.length ? istAusdauer(x) === art : !art)).at(-1);
  const neu = e.uebungen.map(x => ({ uebung: x.uebung, saetze: x.saetze.map(s => ({ ...s, marke: e.id })) }));
  if (!da) return speichere('training', 'einheiten', { id: 'tr-' + e.id, datum: e.datum, beginn: e.datum + 'T12:00:00.000Z', name: e.name ?? (art ? 'Lauf' : 'Freies Training'), ...(e.min && { min: e.min }), uebungen: neu, marke: e.id, von: 'trainer' });
  const { nurUhr, ...rest } = da, l = da.uebungen.map(x => ({ ...x }));
  for (const x of neu) { const y = l.find(z => z.uebung === x.uebung); if (y) y.saetze = [...y.saetze, ...x.saetze]; else l.push(x); }
  return speichere('training', 'einheiten', { ...rest, uebungen: l });
}
export function nimmTraining(marke) {
  for (const e of einheiten().filter(x => x.uebungen.some(y => y.saetze.some(s => s.marke === marke)))) {
    const l = e.uebungen.map(x => ({ ...x, saetze: x.saetze.filter(s => s.marke !== marke) })).filter(x => x.saetze.length);
    if (l.length) speichere('training', 'einheiten', { ...e, uebungen: l }); else if (e.uhr && !istAusdauer(e)) speichere('training', 'einheiten', { ...e, uebungen: [], nurUhr: true }); else entferne('training', 'einheiten', e.id);
  }
}
/** Feste Angabe merken, Gewicht mit Datum. wert null = wieder leer. Gibt den alten Wert zurück. */
export function setzeAngabe(feld, wert, { von = 'ich', datum = heute() } = {}) {
  const k = hole('koerper');
  if (feld !== 'gewicht') { const alt = angabe(k, feld); speichere('koerper', 'profil', { id: feld, wert, von }); return alt; }
  const da = k.werte.find(x => x.art === 'gewicht' && x.datum === datum);
  if (wert == null) { if (da) entferne('koerper', 'werte', da.id); } else speichere('koerper', 'werte', { ...da, id: da?.id ?? 'gewicht-' + datum, art: 'gewicht', datum, wert, von });
  return da?.wert ?? null;
}
export const meineAngabe = feld => angabe(hole('koerper'), feld);
export { speichere, entferne, geraet, hole, uebung };
export const aendereZiel = (id, teil) => { const z = ziele().find(x => x.id === id); return z && speichere('ziele', 'ziele', { ...z, ...teil }); };

// ── Pulszonen ─────────────────────────────────────────────
export const zonen = () => einmal('zonen', () => rechneZonen({ koerper: hole('koerper'), tage: hole('athlytic').tage, einheiten: einheiten(), sport: training().sport, heute: heute() }));
export const auswertung = e => laufAuswertung(e, zonen());
export const werte = () => einmal('werte', () => wertKarten({ koerper: hole('koerper'), tage: hole('athlytic').tage, tests: training().tests, lauf: laufWirkung(einheiten()), kniebeuge: verlaufVon('kniebeugen').filter(x => x.datum > plusTage(heute(), -84)).reduce((m, x) => Math.max(m, x.wert), 0) || null, heute: heute() }));
/** Ziel mit fälligem Test, wenn heute ein guter Tag dafür ist. */
export const laeufe = () => einmal('laeufe', () => alleLaeufe({ einheiten: einheiten(), sport: training().sport, zonen: zonen() }));
export const testHeute = () => einmal('testHeute', () => { const h = heute(); if (!guterTesttag({ lage: lage(), sportHeute: sport(h), sportMorgen: sport(plusTage(h, 1)) })) return null; return ziele().find(z => { const t = naechsterTest(z, messungen(z, { tests: training().tests, einheiten: einheiten() }), h); return t && t <= h; }) ?? null; });
export const gewichtFrage = () => gewichtFaellig(hole('koerper'), heute(), geraet.hole('gewichtFrage', ''));
export const letzterLauf = () => einmal('letzterLauf', () => letzter(einheiten(), zonen(), heute()));

// ── Trainings von der Uhr ─────────────────────────────────
/** Geplante Einheit für einen Tag. War sie schon weitergerückt, zählt die nächste derselben Art in dieser Woche. */
const geplantAm = (t, art) => woche(t).find(x => x.datum >= t && x.einheit && istAusdauer(x.einheit) === (art === 'lauf') && (x.datum === t || art === 'kraft'))?.einheit ?? null;
/** Trägt ein, was die Uhr aufgezeichnet hat. Gibt kurze Texte zurück, was neu ist. Mehrmals aufrufen schadet nicht. */
export function uebernimmUhr() {
  const mess = geraet.hole('uhrWerte', []), k = hole('koerper');
  // Gewicht und Ausdauerwert aus Apple Health: je Tag einer, selbst Eingetragenes bleibt
  speichereAlle('koerper', 'werte', mess.filter(w => !k.werte.some(v => v.art === w.art && v.datum === w.datum) && !istGeloescht(k.geloescht, 'werte', `${w.art}-${w.datum}`)).map(w => ({ id: `${w.art}-${w.datum}`, ...w, von: 'uhr' })));
  const d = training(), x = abgleich({ heute: heute(), liste: mitPuls(sammle(hole('athlytic').tage, geraet.hole('uhr', [])), geraet.hole('uhrPuls', [])), training: d, sport, geplant: geplantAm, weg: (liste, id) => istGeloescht(d.geloescht, liste, id) });
  speichereAlle('training', 'sport', x.sport); speichereAlle('training', 'einheiten', x.einheiten);
  for (const id of x.weg) entferne('training', 'einheiten', id);
  return x.neu;
}
