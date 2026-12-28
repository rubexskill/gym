#!/usr/bin/env node
// Werkzeug für den geplanten Claude-Auftrag. Liest gym-daten/ in der privaten Zentrale, entschlüsselt nur im Arbeitsspeicher
// und schreibt Antworten wieder verschlüsselt zurück. Keine Abhängigkeiten, Node 20 oder neuer.
//
//   node werkzeuge/auftrag/werkzeug.mjs pruefe              gibt es etwas zu tun? (schnell, ohne Entschlüsseln)
//   node werkzeuge/auftrag/werkzeug.mjs lies                alles, was für Antwort und Auswertung nötig ist
//   node werkzeuge/auftrag/werkzeug.mjs schreibe datei.json Antwort prüfen, eintragen, auf main pushen
//   node werkzeuge/auftrag/werkzeug.mjs probe datei.json    nur prüfen, nichts schreiben
//
// Das Gym-Passwort steht in der Umgebungsvariable GYM_PASSWORT. Es wird nie ausgegeben.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { leiteGym, istHuelle, verschluessle, entschluessle, aussen } from '../../js/krypto.js';
import { setzeUebungen, setzeEigene, uebung, gibtEs, istAusdauer, MUSKELN } from '../../js/uebungen.js';
import { BEISPIELPLAN, sportAm, wochenplan, tagName } from '../../js/planer.js';
import { wendeAn, arbeitenAn, entlastungFaellig, PRIORITAETEN, rang } from '../../js/ratgeber.js';
import { balance, verlauf, trend, stillstand, satzText, zielText } from '../../js/logik.js';
import { lage } from '../../js/athlytic.js';
import { messungen, prognose } from '../../js/zielrechnung.js';
import { plusTage, istTag } from '../../js/zeit.js';
import { laufWirkung, zonen, zoneText, laufAuswertung, tempoText } from '../../js/puls.js';
import { pruefeAngabe, ANGABEN, WAHL, reihe, richtung, gewichtTrend, dunk, istSprungtest, guterTesttag, angabe } from '../../js/werte.js';

const HIER = path.resolve(import.meta.dirname, '../..');
const REPO = process.env.ZENTRALE_REPO ?? 'rubexskill/zentrale', ZWEIG = process.env.ZENTRALE_ZWEIG ?? 'main';
const ZENTRALE = [process.env.ZENTRALE, path.join(HIER, '../zentrale'), process.cwd(), path.join(process.cwd(), 'zentrale')].filter(Boolean).find(p => fs.existsSync(path.join(p, 'dashboard-daten')));
const ende = (text, code = 1) => { console.error(text); process.exit(code); };
if (!ZENTRALE) ende('Die Zentrale liegt nicht neben dem Gym-Repo. Beide Repos müssen im Auftrag ausgewählt sein.');

// Deutsche Zeit, egal wo der Auftrag läuft
const berlin = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Europe/Berlin', dateStyle: 'short', timeStyle: 'short' }).format(new Date(process.env.GYM_JETZT ?? Date.now()));
const HEUTE = berlin.slice(0, 10), STUNDE = Number(berlin.slice(11, 13)), JETZT = new Date(process.env.GYM_JETZT ?? Date.now()).toISOString();

const LEER = { plan: { einheiten: [], tage: [], spiele: [], entlastungen: [], eigene: [], regeln: {} }, training: { einheiten: [], sport: [], tests: [] }, ziele: { ziele: [], prioritaeten: [] }, inbox: { eintraege: [] }, trainer: { nachrichten: [] }, vorschlaege: { vorschlaege: [], tipp: {} }, athlytic: { tage: {} }, koerper: { werte: [], profil: [] } };
const ort = (n, ordner = 'gym-daten') => path.join(ZENTRALE, ordner, n + '.json');
const roh = (n, ordner) => { try { return JSON.parse(fs.readFileSync(ort(n, ordner), 'utf8')); } catch (e) { if (e.code === 'ENOENT') return null; throw new Error(`${n}.json ist kein gültiges JSON`); } };
let key = null;
const schluessel = async () => (key ??= process.env.GYM_PASSWORT ? await leiteGym(process.env.GYM_PASSWORT.trim(), REPO) : null);
/** Datei lesen, bei Bedarf entschlüsseln. null = ohne Passwort nicht lesbar. */
async function hole(n) {
  const d = roh(n);
  if (!d) return structuredClone(LEER[n]);
  if (!istHuelle(d)) return { ...structuredClone(LEER[n]), ...d };
  const t = await schluessel();
  return t ? { ...structuredClone(LEER[n]), ...await entschluessle(n, d, t) } : null;
}
const lege = async (n, d) => { fs.mkdirSync(path.join(ZENTRALE, 'gym-daten'), { recursive: true }); fs.writeFileSync(ort(n), JSON.stringify(['inbox', 'trainer'].includes(n) ? await verschluessle(n, d, aussen(n, d), await schluessel()) : d, null, 2) + '\n'); };

setzeUebungen(JSON.parse(fs.readFileSync(path.join(HIER, 'daten/uebungen.json'), 'utf8')).uebungen);

function pruefe() {
  const n = roh('trainer')?.offen ?? 0, i = roh('inbox')?.offen ?? 0, morgen = STUNDE >= 7 && fs.existsSync(ort('stand')) && roh('vorschlaege')?.tipp?.datum !== HEUTE, pw = !!process.env.GYM_PASSWORT;
  const wartet = pw && n + i > 0;
  console.log(JSON.stringify({ arbeit: wartet || morgen, nachrichten: n, inbox: i, morgenAuswertung: morgen, passwortDa: pw, zeit: berlin }));
  if (!pw && n + i > 0) console.log('Es warten Nachrichten, aber GYM_PASSWORT fehlt in der Umgebung. Nicht beantwortbar.');
  if (!wartet && !morgen) console.log('NICHTS ZU TUN. Jetzt sofort aufhören.');
}

const wort = (x, g, m) => (x == null ? 'unbekannt' : x >= g ? 'gut' : x >= m ? 'mittel' : 'niedrig');
async function lies() {
  const [plan0, training, ziele, inbox, trainer, vor, ath, koerper] = await Promise.all(['plan', 'training', 'ziele', 'inbox', 'trainer', 'vorschlaege', 'athlytic', 'koerper'].map(hole));
  const plan = plan0.einheiten.length ? plan0 : { ...BEISPIELPLAN, ...plan0, einheiten: BEISPIELPLAN.einheiten, beispiel: true }, l = [], z = (...x) => l.push(x.join(''));
  setzeEigene(plan.eigene);
  const dash = { plan: roh('plan', 'dashboard-daten'), termine: roh('termine', 'dashboard-daten'), einstellungen: roh('einstellungen', 'dashboard-daten') };
  const e = training?.einheiten ?? [], sport = t => sportAm(t, { spiele: plan.spiele, dash, sport: training?.sport ?? [] });
  z('# Stand ', berlin, ' (', tagName(HEUTE, ''), ')', training ? '' : '\nOhne GYM_PASSWORT: Training, Chat und Tagesform sind nicht lesbar. Nur Plan, Ziele und stand.json benutzen.');
  if (trainer) {
    const offen = trainer.nachrichten.filter(n => n.von === 'ich' && !n.beantwortet), alt = trainer.nachrichten.filter(n => !offen.includes(n)).slice(-12);
    z('\n## Chat, zuletzt'); alt.forEach(n => { z(n.von === 'ich' ? 'Ruben' : 'Trainer', ' (', (n.zeit ?? '').slice(0, 16), '): ', n.text); for (const x of n.eintraege ?? []) z('  [Vorschlag: ', eintragText(x), ' → ', { ja: 'eingetragen', nein: 'abgelehnt' }[x.status] ?? 'noch offen', ']'); });
    z('\n## Neue Nachrichten (beantworten, „auf“ = id)'); offen.forEach(n => z('- id ', n.id, ' (', (n.zeit ?? '').slice(0, 16), '): ', n.text)); if (!offen.length) z('keine');
  }
  if (inbox) { const neu = inbox.eintraege.filter(x => x.status === 'neu'); z('\n## Neu in der Inbox (aus „Sag’s einfach“)'); neu.forEach(x => z('- id ', x.id, x.ziel ? ` (gehört zu Ziel ${x.ziel})` : '', ' (', (x.erstellt ?? '').slice(0, 16), '): ', x.text)); if (!neu.length) z('nichts'); }
  const prio = ziele.prioritaeten.length ? ziele.prioritaeten : PRIORITAETEN;
  z('\n## Prioritäten: ', prio.map((p, i) => `${i + 1}. ${p.name}`).join(', '), ziele.prioritaeten.length ? '' : ' (Vorgabe)');
  z('\n## Ziele');
  for (const x of ziele.ziele) { const m = messungen(x, { tests: training?.tests ?? [], einheiten: e }), p = training && prognose(x, m, HEUTE); z('- id ', x.id, ': ', x.titel, ', Start ', x.start ?? '?', ', Ziel ', x.ziel ?? '?', ' ', x.einheit ?? '', ' bis ', x.bis ?? '?', p ? `, jetzt ${p.jetzt}, Prognose ${p.amEnde}` : '', ', Plan von ', x.plan?.von ?? (x.plan ? 'claude' : 'niemand'), x.plan?.phasen ? ': ' + x.plan.phasen.map(f => `${f.name} (${f.wochen} Wo)`).join(' → ') : ''); }
  if (!ziele.ziele.length) z('keine');
  if (training?.tests.length) z('\n## Tests, zuletzt: ', [...training.tests].sort((a, b) => a.datum.localeCompare(b.datum)).slice(-8).map(x => `${x.name} ${x.wert} ${x.einheit ?? ''} (${x.datum})`).join(', '));
  z('\n## Plan', plan.beispiel ? ' (noch der Beispielplan)' : '', ', ', plan.regeln?.proWoche ?? plan.einheiten.filter(x => !istAusdauer(x)).length, '× Kraft pro Woche, Läufe: ', plan.regeln?.ausdauer ?? 'automatisch', ', Position im Hockey: ', [plan.regeln?.position ?? 'nicht gesetzt', plan.regeln?.halleRolle && 'Halle ' + plan.regeln.halleRolle, plan.regeln?.feldRolle && 'Feld ' + plan.regeln.feldRolle].filter(Boolean).join(', '));
  for (const x of plan.einheiten) z('- ', x.id, ' „', x.name, '“: ', x.uebungen.map(y => `${y.uebung} ${y.saetze}×${zielText(uebung(y.uebung), y.wdh)}${[y.zone && ` Zone ${y.zone}`, y.km && ` ${y.km} km`, y.tempo && ` ${y.tempo}/km`].filter(Boolean).join('')}${y.super ? ' (Supersatz)' : ''}`).join(', '));
  if (plan.entlastungen?.length) z('Leichte Wochen ab: ', plan.entlastungen.map(x => x.id).slice(-4).join(', '));
  z('\n## Nächste 10 Tage');
  const w = Object.fromEntries([0, 7].flatMap(i => wochenplan({ tag: plusTage(HEUTE, i), heute: HEUTE, einheiten: plan.einheiten, tage: plan.tage, getan: e, sport, proWoche: plan.regeln?.proWoche, ausdauer: { fest: plan.regeln?.ausdauer ?? null, wichtig: rang(prio, 'ausdauer') < 9 } })).map(x => [x.datum, x]));
  for (let i = 0; i < 10; i++) { const t = plusTage(HEUTE, i), x = w[t], s = sport(t); z(t, ' ', tagName(t, '').slice(0, 2), ': ', [...s.map(y => (y.spiel ? 'SPIEL ' : '') + y.art), x?.einheit?.name].filter(Boolean).join(' + ') || 'frei'); }
  if (training) {
    z('\n## Training, letzte 4 Wochen');
    for (const x of [...e].filter(y => y.datum > plusTage(HEUTE, -28)).sort((a, b) => a.datum.localeCompare(b.datum))) z(x.datum, ' ', x.name, x.min ? ` (${x.min} Min)` : '', ': ', x.uebungen.map(y => `${uebung(y.uebung).name} ${y.saetze.filter(s => s.art !== 'w').map(s => satzText(uebung(y.uebung), s) + (s.g === 'h' ? '!' : s.g === 'l' ? '~' : '')).join(', ')}${y.notiz ? ` [${y.notiz}]` : ''}`).join(' | '));
    z('(! = hart, ~ = leicht)');
    const Z = zonen({ koerper, tage: ath?.tage, einheiten: e, sport: training.sport, heute: HEUTE }), la = e.filter(x => x.datum > plusTage(HEUTE, -28)).sort((a, b) => a.datum.localeCompare(b.datum)).map(x => [x, laufAuswertung(x, Z)]).filter(([, a]) => a && (a.puls || a.km));
    z('\n## Läufe mit Uhrdaten, 4 Wochen (Pulszonen ', Z.eigen ? 'selbst eingestellt' : Z.quelle, ': ', [1, 2, 3, 4, 5].map(n => zoneText(Z, { nr: n, bis: n })).join(', '), ')');
    for (const [x, a] of la) z(x.datum, ' ', x.name, ': ', [`${a.min} Min`, a.km && `${a.km} km`, a.tempo && `${tempoText(a.tempo)} /km`, a.puls && `Puls ${a.puls}, höchster ${a.hoch ?? '?'}`, a.ziel && `Soll ${zoneText(Z, a.ziel)}`, a.zeit && `Minuten in Zone 1–5: ${a.zeit.join('/')}`, a.kurz && `Ergebnis: ${a.kurz}`].filter(Boolean).join(', ')); if (!la.length) z('noch keine');
    z('\n## Trends über 8 Wochen'); for (const id of new Set(e.filter(x => x.datum > plusTage(HEUTE, -56)).flatMap(x => x.uebungen.map(y => y.uebung)))) { const v = verlauf(e, id), t = trend(v, HEUTE); if (t != null) z(uebung(id).name, ': ', t > 0 ? '+' : '', Math.round(t), ' %', stillstand(v) >= 4 ? `, steht seit ${stillstand(v)} Malen` : ''); }
    z('\n## Balance (Sätze in 4 Wochen): ', Object.entries(balance(e, plusTage(HEUTE, -28))).map(([k, n]) => `${k} ${n}`).join(', '));
    const g = lage(ath?.tage, HEUTE), en = entlastungFaellig({ einheiten: e, entlastungen: plan.entlastungen, lage: g, heute: HEUTE });
    // Athlytic nur als Einordnung, nie als Zahl: Diese Ausgabe steht im Protokoll der Claude-Sitzung.
    z('\n## Tagesform (Athlytic, nur eingeordnet): Erholung ', wort(g?.erholung, 67, 34), ', Schlaf ', g?.schlafMin == null ? 'unbekannt' : g.schlafMin < 390 ? 'kurz' : 'ausreichend', ', Belastung ', g?.verhaeltnis == null ? 'unbekannt' : g.verhaeltnis >= 1.3 ? 'deutlich mehr als sonst' : g.verhaeltnis >= 1.1 ? 'etwas mehr als sonst' : g.verhaeltnis < .8 ? 'weniger als sonst' : 'wie sonst');
    const wt = g?.werte, wohin = r => ({ auf: 'steigt', ab: 'sinkt', gleich: 'gleich' }[r] ?? 'noch kein Trend'), gw = gewichtTrend(koerper, HEUTE), sp = Math.max(0, ...training.tests.filter(istSprungtest).map(x => x.wert)), dk = dunk(koerper, sp), sportAm = t => training.sport.filter(x => x.datum === t).concat((plan.spiele ?? []).filter(x => x.datum === t).map(() => ({ spiel: true })));
    z('Trend über Tage: HRV ', { tief: 'NIEDRIGER als sonst', hoch: 'höher als sonst', normal: 'normal' }[wt?.hrv?.stufe] ?? 'unbekannt', ', Ruhepuls ', { hoch: 'HÖHER als sonst', tief: 'niedriger als sonst', normal: 'normal' }[wt?.ruhepuls?.stufe] ?? 'unbekannt', ', Schlaf im Schnitt ', { kurz: 'zu kurz', gut: 'gut' }[wt?.schlaf?.stufe] ?? 'unbekannt', wt?.muede ? ' → nichts steigern, harte Läufe verschieben' : '');
    z('Ausdauer: VO2max ', wohin(richtung(reihe(koerper, 'vo2max'), HEUTE)?.richtung), ', Tempo bei gleichem Puls ', wohin(richtung(laufWirkung(e), HEUTE, { ab: 3 })?.richtung), ' · Gewicht ', gw ? wohin(gw.richtung) + (gw.schnellAb ? ', SINKT SCHNELL: mehr essen ansprechen' : '') : 'unbekannt', ' · Dunk: ', dk ? (dk.fehlt ? `etwa ${dk.fehlt} cm Sprunghöhe fehlen` : 'Höhe reicht') : angabe(koerper, 'reichhoehe') ? 'kein Sprungtest' : 'Reichhöhe fehlt, einmal danach fragen', ' · Test heute: ', guterTesttag({ lage: g, sportHeute: sportAm(HEUTE), sportMorgen: sportAm(plusTage(HEUTE, 1)) }) ? 'passt' : 'eher nicht');
    if (en) z('Leichte Woche fällig: ', en.grund);
    const a = arbeitenAn({ einheiten: e, plan, prioritaeten: ziele.prioritaeten, ziele: ziele.ziele, heute: HEUTE }); if (a.length) z('\n## Schlägt die App schon selbst vor (nicht wiederholen)\n', a.map(x => `- ${x.titel}: ${x.text}`).join('\n'));
  } else if (fs.existsSync(ort('stand'))) z('\n## stand.json\n', JSON.stringify(roh('stand')));
  const v = vor.vorschlaege.slice(-12); if (v.length) { z('\n## Frühere Vorschläge'); v.forEach(x => z('- ', x.id, ' „', x.titel, '“: ', x.status ?? 'neu')); }
  z('\n## Übungen (Kennung: Name)\n', [...JSON.parse(fs.readFileSync(path.join(HIER, 'daten/uebungen.json'), 'utf8')).uebungen, ...(plan.eigene ?? [])].map(u => `${u.id}: ${u.name}`).join(', '));
  z('\nMuskeln: ', Object.keys(MUSKELN).join(', '));
  console.log(l.join('\n'));
}

/** Vorgeschlagener Eintrag in Worten. Bei Angaben zum Körper nur der Name, nie der Wert (die Ausgabe steht im Protokoll). */
const eintragText = x => (x.art === 'test' ? `Test ${x.name} ${x.wert} ${x.einheit}, ${x.datum}` : x.art === 'sport' ? `${x.sport} ${x.min} Min, ${x.datum}` : x.art === 'training' ? `Training ${x.datum}: ${x.uebungen.map(y => `${y.uebung} ${y.saetze.length} Sätze`).join(', ')}` : `Angabe ${(ANGABEN[x.feld] ?? WAHL[x.feld])?.name}`);

// ── Schreiben ─────────────────────────────────────────────
/** Werte, die nie offen in die Zentrale dürfen. plan, ziele und vorschlaege sind nicht verschlüsselt. */
const GESUNDHEIT = /\b(hrv|ruhepuls|herzfrequenz|bpm|erholung\s*(?:von|bei|:)?\s*\d|recovery|schlaf\w*\s*(?:von|bei|:)?\s*\d|\d+(?:[.,]\d+)?\s*(?:h|std|stunden)\s*(?:schlaf|geschlafen)|körpergewicht|verletz\w*|schmerz\w*|zwick\w*|krank\w*|diagnose)\b/i;
export function pruefeAntwort(a, { plan, ziele, trainer, inbox }) {
  const f = [], text = (x, wo, max) => { if (typeof x !== 'string' || !x.trim()) f.push(`${wo}: Text fehlt`); else if (x.length > max) f.push(`${wo}: höchstens ${max} Zeichen (sind ${x.length})`); }, offen = (x, wo) => { const t = GESUNDHEIT.exec(JSON.stringify(x)); if (t) f.push(`${wo}: „${t[0]}“ ist eine Gesundheitsangabe. Diese Datei liegt unverschlüsselt. So etwas gehört nur in „antworten“.`); };
  const ERLAUBT = ['antworten', 'inbox', 'vorschlaege', 'tipp', 'ziele', 'plan', 'einheiten', 'spiele', 'tests', 'trainings', 'sport', 'profil'];
  for (const k of Object.keys(a)) if (!ERLAUBT.includes(k)) f.push(`„${k}“ kenne ich nicht. Erlaubt: ${ERLAUBT.join(', ')}`);
  for (const x of a.antworten ?? []) { text(x.text, 'antworten', 4000); for (const id of [x.auf].flat().filter(Boolean)) if (!trainer?.nachrichten.some(n => n.id === id)) f.push(`antworten: Nachricht ${id} gibt es nicht`); }
  for (const x of a.inbox ?? []) { if (!inbox?.eintraege.some(n => n.id === x.id)) f.push(`inbox: ${x.id} gibt es nicht`); text(x.ergebnis, 'inbox.ergebnis', 2000); }
  if ((a.antworten?.length || a.inbox?.length) && !process.env.GYM_PASSWORT) f.push('GYM_PASSWORT fehlt: Antworten können nicht verschlüsselt werden.');
  // Vorgeschlagene Einträge hängen an einer Antwort. Ruben bestätigt sie in der App.
  const auf = new Set([...(a.antworten ?? []).flatMap(x => [x.auf].flat()), ...(a.inbox ?? []).map(x => x.id)].filter(Boolean)), von = plusTage(HEUTE, -60);
  for (const k of ['tests', 'trainings', 'sport', 'profil']) for (const x of [a[k] ?? []].flat()) {
    if (!a.antworten?.length && !a.inbox?.length) f.push(`${k}: braucht eine Antwort, an der der Vorschlag hängt`); else if (x.auf && !auf.has(x.auf)) f.push(`${k}: zu ${x.auf} gibt es in dieser Datei keine Antwort`);
    if (k !== 'profil' && !(istTag(x.datum) && x.datum <= HEUTE && x.datum >= von)) f.push(`${k}: datum JJJJ-MM-TT, höchstens 60 Tage alt und nicht in der Zukunft`);
    if (k === 'tests') { text(x.name, 'tests.name', 40); if (!(typeof x.wert === 'number' && x.wert > 0 && x.wert < 1e5) || typeof x.einheit !== 'string' || x.einheit.length > 10) f.push('tests: wert als Zahl und einheit nötig'); }
    if (k === 'sport' && !(typeof x.art === 'string' && x.art && x.min >= 5 && x.min <= 600)) f.push('sport: art und min (5 bis 600) nötig');
    if (k === 'profil') { const t = pruefeAngabe(x.feld, x.wert); if (t) f.push('profil: ' + t); }
    if (k === 'trainings') { if (x.min != null && !(x.min >= 1 && x.min <= 600)) f.push('trainings.min: 1 bis 600'); if (!x.uebungen?.length) f.push('trainings: uebungen fehlt'); for (const u of x.uebungen ?? []) { if (!gibtEs(u.uebung)) f.push(`trainings: Übung „${u.uebung}“ gibt es nicht`); if (!u.saetze?.length || u.saetze.length > 12 || !u.saetze.every(s => Number.isInteger(s.wdh) && s.wdh >= 1 && s.wdh <= (gibtEs(u.uebung) && uebung(u.uebung).art === 'zeit' ? 10800 : 200) && (s.kg == null || (s.kg >= 0 && s.kg <= 500)))) f.push(`trainings: ${u.uebung} braucht saetze [{ kg?, wdh }]`); else if (gibtEs(u.uebung) && uebung(u.uebung).art === 'gewicht' && u.saetze.some(s => s.kg == null)) f.push(`trainings: ${u.uebung} braucht kg. Unklar? Dann nachfragen statt raten.`); } }
  }
  const einheiten = new Set((a.einheiten ?? plan.einheiten).map(e => e.id)), ue = (id, wo) => { if (!gibtEs(id)) f.push(`${wo}: Übung „${id}“ gibt es nicht`); };
  const vorgabe = (o, wo) => { if (o.zone != null && ![1, 2, 3, 4, 5].includes(o.zone)) f.push(`${wo}: zone ist 1 bis 5`); if (o.km != null && !(o.km > 0 && o.km <= 30)) f.push(`${wo}: km zwischen 0 und 30`); if (o.tempo != null && !/^\d{1,2}:[0-5]\d$/.test(o.tempo)) f.push(`${wo}: tempo als „6:30“ (Minuten pro km)`); };
  const ops = (l, wo) => { for (const o of [l].flat().filter(Boolean)) {
    if (!['dazu', 'weg', 'tausch', 'saetze', 'entlastung', 'proWoche', 'ausdauer', 'einheit', 'tag'].includes(o.op)) f.push(`${wo}: op „${o.op}“ gibt es nicht`);
    if (['dazu', 'weg', 'saetze'].includes(o.op)) { ue(o.uebung, wo); if (!einheiten.has(o.einheit)) f.push(`${wo}: Einheit „${o.einheit}“ gibt es nicht`); }
    if (o.op === 'tausch') { ue(o.von, wo); ue(o.zu, wo); }
    if (o.op === 'tag' && (!istTag(o.datum) || (o.einheit !== 'frei' && !einheiten.has(o.einheit)))) f.push(`${wo}: tag braucht datum und einheit`);
    if (o.op === 'ausdauer' && !(Number.isInteger(o.wert) && o.wert >= 0 && o.wert <= 3)) f.push(`${wo}: ausdauer braucht wert 0 bis 3`);
    if (o.op === 'einheit') { const n = o.neu; if (!n?.id || !n.name || !n.uebungen?.length) f.push(`${wo}: einheit braucht neu mit id, name und uebungen`); else { if (einheiten.has(n.id)) f.push(`${wo}: Einheit „${n.id}“ gibt es schon`); for (const u of n.uebungen) { ue(u.uebung, wo); vorgabe(u, wo); if (!(u.saetze >= 1 && u.saetze <= 8) || !(Array.isArray(u.wdh) && u.wdh.length === 2)) f.push(`${wo}: ${u.uebung} braucht saetze und wdh [min, max]`); } einheiten.add(n.id); } }
    if (o.op === 'entlastung' && !istTag(o.woche)) f.push(`${wo}: entlastung braucht woche (Datum)`);
    if (o.wdh && !(Array.isArray(o.wdh) && o.wdh.length === 2 && o.wdh[0] <= o.wdh[1])) f.push(`${wo}: wdh ist [min, max]`);
    vorgabe(o, wo);
    if (o.saetze && !(o.saetze >= 1 && o.saetze <= 8)) f.push(`${wo}: saetze zwischen 1 und 8`);
  } };
  if ((a.vorschlaege ?? []).length > 3) f.push('vorschlaege: höchstens 3 auf einmal');
  for (const v of a.vorschlaege ?? []) { text(v.titel, 'vorschlaege.titel', 50); text(v.text, 'vorschlaege.text', 220); ops(v.aenderung, 'vorschlaege'); if (v.quellen && !(Array.isArray(v.quellen) && v.quellen.length <= 3 && v.quellen.every(q => q.titel && /^https:\/\//.test(q.link ?? '')))) f.push('vorschlaege.quellen: höchstens 3, je titel und https-link'); offen(v, 'vorschlaege'); }
  if (a.tipp) { text(a.tipp.text, 'tipp.text', 220); offen(a.tipp, 'tipp'); }
  for (const z of a.ziele ?? []) { if (!ziele.ziele.some(x => x.id === z.id)) f.push(`ziele: ${z.id} gibt es nicht`); if (!z.plan?.phasen?.length) f.push('ziele: plan.phasen fehlt'); for (const p of z.plan?.phasen ?? []) { text(p.name, 'ziele.phasen.name', 30); text(p.text, 'ziele.phasen.text', 260); if (!(p.wochen >= 1 && p.wochen <= 16)) f.push('ziele.phasen.wochen: 1 bis 16'); (p.uebungen ?? []).forEach(u => ue(u, 'ziele.phasen')); } for (const q of z.plan?.quellen ?? []) if (!/^https:\/\//.test(q.link ?? '') || !q.titel) f.push('ziele.quellen: titel und link (https) nötig'); offen(z, 'ziele'); }
  ops(a.plan, 'plan');
  for (const e of a.einheiten ?? []) { if (!e.id || !e.name || !Array.isArray(e.uebungen) || !e.uebungen.length) f.push('einheiten: id, name und uebungen nötig'); for (const u of e.uebungen ?? []) { ue(u.uebung, 'einheiten'); vorgabe(u, 'einheiten'); if (!(u.saetze >= 1 && u.saetze <= 8) || !(Array.isArray(u.wdh) && u.wdh.length === 2)) f.push(`einheiten: ${u.uebung} braucht saetze und wdh [min, max]`); } if (new Set(e.uebungen?.map(u => u.uebung)).size !== e.uebungen?.length) f.push(`einheiten: in ${e.name} steht eine Übung doppelt`); }
  for (const s of a.spiele ?? []) if (!istTag(s.datum) || (s.zeit && !/^\d\d:\d\d$/.test(s.zeit))) f.push('spiele: datum JJJJ-MM-TT, zeit HH:MM');
  if (a.einheiten || a.plan) offen([a.einheiten, a.plan], 'plan');
  return [...new Set(f)];
}
const neueId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
/** Trägt eine geprüfte Antwort ein. Gibt die geänderten Dateien zurück. */
export function trageEin(a, d) {
  const neu = new Set(), g = { geaendert: JETZT };
  // Nichts doppelt schreiben, wenn der Auftrag nach einem Fehler noch einmal läuft
  const texte = [...(a.antworten ?? []).map(x => ({ auf: [x.auf].flat(), text: x.text })), ...(a.inbox ?? []).map(x => ({ auf: [x.id], text: x.ergebnis }))];
  const eintraege = text => { const i = texte.findIndex(x => x.text === text), l = []; for (const [k, art] of [['tests', 'test'], ['trainings', 'training'], ['sport', 'sport'], ['profil', 'profil']]) for (const { auf, ...x } of [a[k] ?? []].flat()) { const ziel = auf ? texte.findIndex(y => y.auf.includes(auf)) : texte.length - 1; if (ziel === i) l.push({ ...x, id: neueId(), art, ...(art === 'sport' && { sport: x.art }), ...(art === 'profil' && x.feld === 'gewicht' && { datum: x.datum ?? HEUTE }) }); } return l; };
  const antwort = text => { if (!d.trainer.nachrichten.some(n => n.von === 'trainer' && n.text === text)) { const l = eintraege(text); d.trainer.nachrichten.push({ id: neueId(), von: 'trainer', text, zeit: JETZT, ...(l.length && { eintraege: l }), ...g }); } neu.add('trainer'); };
  for (const x of a.antworten ?? []) { const auf = [x.auf].flat(); d.trainer.nachrichten = d.trainer.nachrichten.map(n => (auf.includes(n.id) ? { ...n, beantwortet: true, ...g } : n)); antwort(x.text); }
  for (const x of a.inbox ?? []) { d.inbox.eintraege = d.inbox.eintraege.map(n => (n.id === x.id ? { ...n, status: 'erledigt', ergebnis: x.ergebnis, ...g } : n)); neu.add('inbox'); antwort(x.ergebnis); }
  for (const v of a.vorschlaege ?? []) { if (d.vorschlaege.vorschlaege.some(x => (v.id && x.id === v.id) || (x.titel === v.titel && (x.status ?? 'neu') === 'neu'))) continue; d.vorschlaege.vorschlaege.push({ id: 'c-' + neueId(), art: 'plan', status: 'neu', von: 'claude', ...v, ...g }); neu.add('vorschlaege'); }
  // Alte, entschiedene Vorschläge räumen, damit die Datei klein bleibt
  if (neu.has('vorschlaege')) { const weg = d.vorschlaege.vorschlaege.filter(v => v.status && v.status !== 'neu').slice(0, -30); if (weg.length) { const ids = new Set(weg.map(v => v.id)); d.vorschlaege.vorschlaege = d.vorschlaege.vorschlaege.filter(v => !ids.has(v.id)); d.vorschlaege.geloescht = [...(d.vorschlaege.geloescht ?? []), ...weg.map(v => ({ id: v.id, liste: 'vorschlaege', ...g }))]; } }
  if (a.tipp) { d.vorschlaege.tipp = { datum: HEUTE, text: a.tipp.text, ...g }; neu.add('vorschlaege'); }
  for (const z of a.ziele ?? []) { d.ziele.ziele = d.ziele.ziele.map(x => (x.id === z.id ? { ...x, plan: { ...z.plan, von: 'claude' }, ...g } : x)); neu.add('ziele'); }
  if (a.einheiten || a.plan) {
    const war = d.plan.einheiten.length ? d.plan : { ...d.plan, einheiten: BEISPIELPLAN.einheiten, regeln: { ...BEISPIELPLAN.regeln, ...d.plan.regeln } };
    let p = war;
    if (a.einheiten) { const ids = new Set(a.einheiten.map(e => e.id)); p = { ...p, einheiten: a.einheiten.map(e => ({ ...e, uebungen: e.uebungen.map(u => ({ id: u.uebung, pause: uebung(u.uebung).pause, ...u })) })), geloescht: [...(p.geloescht ?? []), ...d.plan.einheiten.filter(e => !ids.has(e.id)).map(e => ({ id: e.id, liste: 'einheiten', ...g }))] }; }
    p = wendeAn(p, a.plan) ?? p;
    const alt = new Map(d.plan.einheiten.map(e => [e.id, JSON.stringify(e)]));
    d.plan = { ...p, beispiel: false, einheiten: p.einheiten.map(e => (alt.get(e.id) === JSON.stringify(e) ? e : { ...e, ...g })), entlastungen: (p.entlastungen ?? []).map(x => (x.geaendert ? x : { ...x, ...g })), tage: (p.tage ?? []).map(x => (x.geaendert ? x : { ...x, ...g })), regeln: { ...p.regeln, ...(p.regeln !== war.regeln && g) } }; neu.add('plan');
  }
  for (const s of a.spiele ?? []) { if (d.plan.spiele.some(x => x.datum === s.datum && x.zeit === (s.zeit ?? ''))) continue; d.plan.spiele = [...d.plan.spiele, { id: neueId(), datum: s.datum, zeit: s.zeit ?? '', art: s.art ?? '', titel: s.titel ?? 'Spiel', ...g }]; neu.add('plan'); }
  return neu;
}
async function schreibe(datei, probe) {
  let a; try { a = JSON.parse(fs.readFileSync(datei === '-' ? 0 : datei, 'utf8')); } catch (e) { ende('Die Antwort ist kein gültiges JSON: ' + e.message); }
  const git = (...x) => execFileSync('git', ['-C', ZENTRALE, ...x], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), ohneGit = !!process.env.GYM_OHNE_GIT;
  if (!probe && !ohneGit && git('status', '--porcelain')) ende('In der Zentrale liegen noch ungesicherte Änderungen. Das Werkzeug schreibt nur in einen sauberen Stand.');
  for (let versuch = 1; ; versuch++) {
    if (!probe && !ohneGit) { git('fetch', '-q', 'origin', ZWEIG); git('checkout', '-q', '--detach', 'FETCH_HEAD'); }
    const d = {}; for (const n of ['plan', 'ziele', 'vorschlaege', 'trainer', 'inbox']) d[n] = await hole(n);
    setzeEigene(d.plan.eigene);
    const fehler = pruefeAntwort(a, { ...d, plan: d.plan.einheiten.length ? d.plan : BEISPIELPLAN });
    if (fehler.length) ende('NICHT GESCHRIEBEN. Bitte verbessern:\n- ' + fehler.join('\n- '), 2);
    if (probe) return console.log('Alles in Ordnung.');
    const neu = trageEin(a, d);
    for (const n of neu) await lege(n, d[n]);
    if (ohneGit) return console.log('Geschrieben: ' + [...neu].join(', '));
    if (!git('status', '--porcelain')) return console.log('Es gab nichts zu ändern.');
    git('add', 'gym-daten'); git('commit', '-q', '-m', `Gym-Auftrag: ${[...neu].join(', ')}`);
    try { git('push', '-q', 'origin', `HEAD:${ZWEIG}`); return console.log(`Fertig, auf ${ZWEIG} gepusht: ${[...neu].join(', ')}`); }
    catch (e) { if (versuch >= 4) ende('Push ging nicht: ' + String(e.stderr ?? e.message).split('\n').slice(0, 4).join(' ')); }     // Die App war schneller: neuen Stand holen und noch einmal eintragen
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) {
  const [befehl, datei] = process.argv.slice(2);
  try {
    if (befehl === 'pruefe') pruefe(); else if (befehl === 'lies') await lies(); else if (['schreibe', 'probe'].includes(befehl) && datei) await schreibe(datei, befehl === 'probe');
    else ende('Befehle: pruefe | lies | probe datei.json | schreibe datei.json');
  } catch (e) { ende(e.message); }
}
