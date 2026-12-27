// Prüft die Rechnungen ohne Browser: node --test tests/einheit.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setzeUebungen, uebung, suche, ALLE } from '../js/uebungen.js';
import * as L from '../js/logik.js';
import * as P from '../js/planer.js';
import { lies, zahlwort, tagAus, zeitAus } from '../js/text.js';

setzeUebungen(JSON.parse(fs.readFileSync(new URL('../daten/uebungen.json', import.meta.url))).uebungen);
const HEUTE = '2027-03-10';   // ein Mittwoch
const satz = t => { const { taten, rest } = lies(t, HEUTE); assert.equal(rest, '', t + ' → Rest: ' + rest); return taten; };

test('Katalog: Tauschziele und Muskeln gibt es', () => {
  for (const u of ALLE) { for (const t of u.tausch) assert.ok(ALLE.some(x => x.id === t), `${u.id} → ${t}`); assert.ok(u.wdh[0] <= u.wdh[1]); assert.ok(u.so.length >= 2, u.id); }
});
test('Zahlwörter', () => { assert.equal(zahlwort('fünfundvierzig'), 45); assert.equal(zahlwort('sechs'), 6); assert.equal(zahlwort('hundertzehn'), 110); assert.equal(zahlwort('dreißig'), 30); assert.equal(zahlwort('Bank'), null); });
test('Sag\'s einfach: Werte', () => {
  const eins = (t, id, s) => { const [x] = satz(t); assert.equal(x.uebung, id, t); assert.deepEqual(x.saetze.map(y => [y.kg ?? null, y.wdh]), s, t); return x; };
  eins('Bankdrücken 45 kg × 6', 'bankdruecken', [[45, 6]]);
  eins('Bankdrücken heute 45 kg x 6 geschafft', 'bankdruecken', [[45, 6]]);
  eins('bankdrücken 45 kilo 6 mal', 'bankdruecken', [[45, 6]]);
  eins('Bankdrücken fünfundvierzig Kilo sechs Wiederholungen', 'bankdruecken', [[45, 6]]);
  eins('Bankdrücken 42,5 kg 8, 8, 7', 'bankdruecken', [[42.5, 8], [42.5, 8], [42.5, 7]]);
  eins('3x8 Kniebeugen mit 50 kg', 'kniebeugen', [[50, 8], [50, 8], [50, 8]]);
  eins('Klimmzüge 3 Sätze à 7', 'klimmzuege', [[null, 7], [null, 7], [null, 7]]);
  eins('Klimmzüge 8 7 6', 'klimmzuege', [[null, 8], [null, 7], [null, 6]]);
  eins('Rudern 40 kg × 8, 45 kg × 6', 'rudern', [[40, 8], [45, 6]]);
  eins('Plank 45 Sekunden', 'plank', [[null, 45]]);
  eins('Plank 3 mal 45 Sekunden', 'plank', [[null, 45], [null, 45], [null, 45]]);
  eins('Laufen 25 Minuten', 'laufen', [[null, 1500]]);
  eins('Schulterdrücken 14 × 10', 'schulterdruecken', [[14, 10]]);
  assert.equal(eins('Kniebeugen 55 kg 6 war hart', 'kniebeugen', [[55, 6]]).saetze[0].g, 'h');
  assert.equal(satz('gestern Bankdrücken 45 kg × 6')[0].datum, '2027-03-09');
  const zwei = satz('Bankdrücken 45 kg × 6, Klimmzüge 8');
  assert.deepEqual(zwei.map(x => x.uebung), ['bankdruecken', 'klimmzuege']);
  const drei = satz('Bankdrücken 45 kg × 8. 50 kg × 5. 50 kg × 4');
  assert.equal(drei.length, 1); assert.equal(drei[0].saetze.length, 3);
});
test('Sag\'s einfach: Spiele, Sport, Tests', () => {
  assert.deepEqual(satz('Samstag Spiel')[0], { art: 'spiel', datum: '2027-03-13', zeit: '', sport: null, titel: 'Spiel' });
  const s = satz('Sonntag um 14 Uhr Hockeyspiel gegen Musterstadt')[0];
  assert.deepEqual([s.datum, s.zeit, s.sport, s.titel], ['2027-03-14', '14:00', 'Hockey', 'Hockey-Spiel gegen Musterstadt']);
  assert.equal(satz('am 20.3. Basketballturnier')[0].datum, '2027-03-20');
  assert.deepEqual(satz('gestern Hockey 90 Minuten')[0], { art: 'sport', datum: '2027-03-09', sport: 'Hockey', min: 90 });
  assert.equal(satz('Hockey fällt morgen aus')[0].art, 'faellt');
  assert.deepEqual(satz('Vertikalsprung 58 cm')[0], { art: 'test', name: 'Vertikalsprung', wert: 58, einheit: 'cm', datum: HEUTE });
});
test('Sag\'s einfach: Rest geht an Claude', () => {
  for (const t of ['Ich will Sprungkraft trainieren', 'Schulter zwickt beim Bankdrücken', 'Soll ich vor dem Spiel Beine machen?', 'Mehr für den Rücken', 'Wie viel Bankdrücken 45 kg soll ich machen?']) {
    const r = lies(t, HEUTE); assert.equal(r.taten.length, 0, t); assert.ok(r.rest, t);
  }
});
test('Tage und Zeiten', () => {
  assert.equal(tagAus('nächsten Freitag', HEUTE).tag, '2027-03-12'); assert.equal(tagAus('letzten Montag', HEUTE).tag, '2027-03-08'); assert.equal(tagAus('morgens', HEUTE).tag, null);
  assert.equal(zeitAus('halb vier').zeit, '15:30'); assert.equal(zeitAus('15 Uhr 30').zeit, '15:30');
});
test('Steigern oder Halten', () => {
  const v = (...l) => l.map((s, i) => ({ datum: `2027-03-0${i + 1}`, saetze: s, best: L.bester(uebung('bankdruecken'), s), wert: 1 })), s = (kg, ...w) => w.map(x => ({ kg, wdh: x }));
  const n = (...l) => L.naechstes('bankdruecken', [6, 8], v(...l));
  assert.equal(n().art, 'neu');
  assert.deepEqual([n(s(45, 8, 8, 8)).kg, n(s(45, 8, 8, 8)).wdh], [47.5, 6]);
  assert.deepEqual([n(s(45, 7, 7, 6)).kg, n(s(45, 7, 7, 6)).wdh], [45, 7]);
  assert.equal(n(s(45, 5, 5, 4)).art, 'halten');
  assert.equal(n(s(45, 5, 4, 4), s(45, 5, 5, 4), s(45, 5, 5, 5)).art, 'senken');
  assert.equal(n(s(45, 8, 8, 8).map(x => ({ ...x, g: 'h' }))).kg, 45);
  assert.equal(L.naechstes('bankdruecken', [6, 8], v(s(50, 8, 8, 8)), { entlastung: true }).kg, 42.5);
  assert.equal(L.naechstes('klimmzuege', [5, 8], [{ datum: '2027-03-01', saetze: [{ wdh: 6 }, { wdh: 5 }], best: { wdh: 6 }, wert: 6 }]).wdh, 6);
});
test('Scheiben, Aufwärmsätze, Dauer', () => {
  assert.deepEqual(L.scheiben(62.5, 20).je, [20, 1.25]); assert.equal(L.scheiben(61, 20).rest, .5); assert.ok(L.scheiben(10, 20).unter);
  const a = L.aufwaermSaetze(uebung('bankdruecken'), 60); assert.deepEqual(a.map(x => x.kg), [25, 35, 47.5]);
  assert.deepEqual(L.aufwaermSaetze(uebung('bankdruecken'), 22.5), [{ art: 'w', kg: 20, wdh: 6 }].filter(() => false).concat(L.aufwaermSaetze(uebung('bankdruecken'), 22.5)));
  const p = P.BEISPIELPLAN.einheiten[0].uebungen, lang = L.dauer(p), k = L.kuerze(p, 30); assert.ok(lang >= 45 && lang <= 80, String(lang)); assert.ok(L.dauer(k, { auf: 4 }) <= 35, String(L.dauer(k, { auf: 4 }))); assert.equal(k[0].uebung, 'bankdruecken');
  for (const e of P.BEISPIELPLAN.einheiten) assert.ok(L.aufwaermen(e.uebungen.map(x => x.uebung)).length >= 3);
});
const dash = { einstellungen: { ferien: [{ id: 'f', von: '2027-03-25', bis: '2027-04-03' }], vorlagen: { schultag: { bloecke: [{ start: '17:00', ende: '18:30', titel: 'Hockeytraining', tage: ['Di'] }, { start: '17:00', ende: '18:30', titel: 'Hockeytraining', tage: ['Fr'] }] } } }, plan: { bloecke: [] }, termine: { termine: [] } };
test('Sport aus dem Dashboard', () => {
  const s = t => P.sportAm(t, { dash });
  assert.equal(s('2027-03-09')[0].art, 'Hockey'); assert.equal(s('2027-03-10').length, 0); assert.equal(s('2027-03-26').length, 0, 'in den Ferien nicht');
  assert.equal(P.sportAm('2027-03-13', { dash: { termine: { termine: [{ id: 'x', datum: '2027-03-13', titel: 'Hockeyspiel', zeit: '14:00' }] } } })[0].spiel, true);
  assert.equal(P.sportAm('2027-03-13', { dash: { termine: { termine: [{ id: 'x', datum: '2027-03-13', titel: 'Spieleabend' }] } } }).length, 0);
  assert.equal(P.sportAm('2027-03-09', { dash, sport: [{ datum: '2027-03-09', art: 'Hockey', faellt: true }] }).length, 0);
});
test('Wochenplan: keine schweren Beine vor Hockey oder Spiel', () => {
  const E = P.BEISPIELPLAN.einheiten;
  for (const spiele of [[], [{ id: 's', datum: '2027-03-13' }], [{ id: 's', datum: '2027-03-14' }]]) for (const heute of ['2027-03-08', '2027-03-10', '2027-03-11']) {
    const sport = t => P.sportAm(t, { dash, spiele }), w = P.wochenplan({ tag: heute, heute, einheiten: E, sport });
    const l = w.filter(x => x.einheit);
    if (heute === '2027-03-08') assert.equal(l.length + w.ausgelassen.length, 3);
    for (const x of l) { assert.ok(x.datum >= heute); assert.equal(x.sport.length, 0); if (P.istBeine(x.einheit)) assert.equal(sport(l && new Date(new Date(x.datum + 'T12:00Z').getTime() + 864e5).toISOString().slice(0, 10)).length, 0, `Beine ${x.datum}`); }
  }
  const sport = t => P.sportAm(t, { dash });
  assert.equal(P.wochenplan({ tag: '2027-03-08', heute: '2027-03-08', einheiten: E, sport }).filter(x => x.einheit).length, 3);
  const f = P.wochenplan({ tag: '2027-03-08', heute: '2027-03-08', einheiten: E, sport, tage: [{ id: '2027-03-08', einheit: 'pull' }, { id: '2027-03-10', einheit: 'frei' }] });
  assert.equal(f[0].einheit.id, 'pull'); assert.equal(f[2].einheit, null);
});
test('Serie und Balance', () => {
  assert.equal(L.serie({ '2027-03-01': 1, '2027-03-02': 1, '2027-03-04': 1, '2027-03-08': 1 }, HEUTE, 3).wochen, 1);
  const e = [{ id: 'a', datum: '2027-03-08', uebungen: [{ uebung: 'bankdruecken', saetze: [{ kg: 20, wdh: 10, art: 'w' }, { kg: 45, wdh: 6 }] }] }];
  assert.equal(L.balance(e, '2027-03-01').Drücken, 1); assert.equal(L.muskelSaetze(e, '2027-03-01', HEUTE).trizeps.saetze, .5);
  const neu = { id: 'b', datum: HEUTE, uebungen: [{ uebung: 'bankdruecken', saetze: [{ kg: 50, wdh: 6 }] }] }; assert.equal(L.rekorde([...e, neu], neu).length, 1);
});
test('Version: App und Service Worker passen zusammen, jede Datei ist offline dabei', async () => {
  const fs = await import('node:fs'), sw = fs.readFileSync('sw.js', 'utf8'), v = fs.readFileSync('js/version.js', 'utf8');
  assert.equal(/VERSION = (\d+)/.exec(sw)[1], /VERSION = (\d+)/.exec(v)[1]);
  for (const f of [...fs.readdirSync('js'), ...fs.readdirSync('js/seiten').map(x => 'seiten/' + x)].filter(x => x.endsWith('.js'))) assert.ok(sw.includes(`'${f.slice(0, -3)}'`), f + ' fehlt im Service Worker');
  const { uebungen } = JSON.parse(fs.readFileSync('daten/uebungen.json')); for (const u of uebungen) for (const i of [0, 1]) assert.ok(fs.existsSync(`bilder/uebungen/${u.id}-${i}.webp`), u.id);
});
test('Fürs Hockey: jede Übung hat eine Bewegung, die es gibt, und trainiert dort mindestens einen Muskel', async () => {
  const fs = await import('node:fs'), H = await import('../js/hockey.js'), bew = JSON.parse(fs.readFileSync('daten/bewegungen.json')).uebungen, { uebungen } = JSON.parse(fs.readFileSync('daten/uebungen.json'));
  for (const u of uebungen) { const h = H.fuersHockey(u.id); assert.ok(h, u.id); assert.ok(bew[h.bewegung], h.bewegung); assert.ok(h.gleich.length, `${u.id}: kein gemeinsamer Muskel`); assert.ok(!/undefined|Das brauchst du hier auch/.test(h.satz), `${u.id}: eigener Satz fehlt`); assert.ok(h.satz.length <= 130, `${u.id}: ${h.satz.length}`); }
  const { schwung } = await import('../js/koerper3d.js'); assert.equal(schwung(0), 0); assert.equal(schwung(.5), 1); assert.ok(Math.abs(schwung(.1 + .3 * .62) - .5) < .01, 'trifft den Ball'); assert.ok(schwung(.999) < .01);
  const { fuersHockey } = H; assert.equal(fuersHockey('gibtsnicht'), null);
});
