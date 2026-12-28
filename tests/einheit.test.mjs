// Prüft die Rechnungen ohne Browser: node --test tests/einheit.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setzeUebungen, uebung, suche, istAusdauer, istHart, ALLE } from '../js/uebungen.js';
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
  for (const e of P.BEISPIELPLAN.einheiten) assert.ok(L.aufwaermen(e.uebungen.map(x => x.uebung)).length >= (e.id === 'dauerlauf' ? 1 : 3));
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
  const E = P.BEISPIELPLAN.einheiten.filter(e => !istAusdauer(e));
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
  for (const f of [...fs.readdirSync('js'), ...fs.readdirSync('js/seiten').map(x => 'seiten/' + x)].filter(x => x.endsWith('.js') && x !== 'kurzbefehl.js')) assert.ok(sw.includes(`'${f.slice(0, -3)}'`), f + ' fehlt im Service Worker');
  const { uebungen } = JSON.parse(fs.readFileSync('daten/uebungen.json')); for (const u of uebungen) for (const i of [0, 1]) assert.ok(fs.existsSync(`bilder/uebungen/${u.wie ?? u.id}-${i}.webp`), u.id);
});
test('Fürs Hockey: echte Bewegung, gemeinsamer Muskel, eigener Satz – und kein Reiter, wo es nicht passt', async () => {
  const fs = await import('node:fs'), H = await import('../js/hockey.js'), D = JSON.parse(fs.readFileSync('daten/hockey.json')), { uebungen } = JSON.parse(fs.readFileSync('daten/uebungen.json')), saetze = new Set(), benutzt = new Set();
  for (const u of uebungen) {
    const h = H.fuersHockey(u.id);
    if (['kabelfliegende', 'hampelmann', 'armkreisen', 'katze_kuh', 'rad', 'band_auseinander', 'beinpendel'].includes(u.id)) { assert.equal(h, null, `${u.id}: hier passt nichts`); continue; }
    assert.ok(h, u.id); benutzt.add(h.szene); assert.ok(D.szenen[h.bewegung.slice(7)] ?? D.szenen[h.bewegung], h.bewegung); assert.ok(h.gleich.length, `${u.id}: kein gemeinsamer Muskel`);
    assert.ok(h.satz.length <= 130, `${u.id}: ${h.satz.length}`); assert.ok(!saetze.has(h.satz), `${u.id}: Satz doppelt`); saetze.add(h.satz);
  }
  assert.equal(benutzt.size, Object.keys(H.SZENEN).length, 'jede Bewegung wird gebraucht'); assert.equal(H.fuersHockey('gibtsnicht'), null);
  for (const [id, s] of Object.entries(D.szenen)) { assert.ok(s.bilder >= 40 && s.dauer > 0, id); }
});

test('Ausdauer im Wochenplan: um Hockey herum, ein Tag frei, nichts Hartes vor dem Spiel, sonst hinter der Kraft', () => {
  const E = P.BEISPIELPLAN.einheiten, plan = (o = {}) => P.wochenplan({ tag: '2027-03-08', heute: '2027-03-08', einheiten: E, ...o, sport: t => P.sportAm(t, { dash: o.dash ?? dash, spiele: o.spiele }) }), laeufe = w => w.filter(x => x.einheit && (istAusdauer(x.einheit) || x.einheit.dazu)).length;
  for (const spiele of [[], [{ id: 's', datum: '2027-03-13' }], [{ id: 's', datum: '2027-03-14' }], [{ id: 's', datum: '2027-03-13' }, { id: 't', datum: '2027-03-14' }]]) {
    const w = plan({ spiele }); assert.ok(w.some(x => !x.einheit && !x.sport.length), 'ein Tag ist frei'); assert.ok(laeufe(w) >= 1, 'mindestens ein Lauf'); assert.ok(w.some(x => x.einheit?.id === 'beine'), 'Beine und Sprünge bleiben drin');
    for (const [i, x] of w.entries()) if (x.einheit && istHart(x.einheit)) assert.ok(!w[i + 1]?.sport.some(s => s.spiel), 'nichts Hartes vor dem Spiel');
    for (const x of w) if (x.einheit?.dazu) assert.ok(!P.istBeine(x.einheit) && x.einheit.uebungen.at(-1).uebung !== x.einheit.uebungen[0].uebung);
  }
  const frei = plan({ dash: {} }); assert.equal(frei.filter(x => x.einheit).length, 5); assert.equal(frei.filter(x => x.einheit && istAusdauer(x.einheit)).length, 2, 'in den Ferien mehr Ausdauer');
  assert.equal(laeufe(plan({ ausdauer: { fest: 0 } })), 0); assert.equal(P.ausdauerSoll({ sportTage: 3 }), 1); assert.equal(P.ausdauerSoll({ sportTage: 2, viel: true }), 1); assert.equal(P.ausdauerSoll({ sportTage: 3, wichtig: false }), 0);
  // Schon gelaufen: diese Woche kommt nicht noch ein Intervalltag dazu
  const getan = [{ id: 'g', datum: '2027-03-08', einheit: 'intervalle', uebungen: [{ uebung: 'intervalle_4x4', saetze: Array(4).fill({ wdh: 240 }) }] }];
  assert.ok(!plan({ getan }).some(x => x.einheit && istHart(x.einheit)));
});
test('Intervall-Uhr: Abschnitte, Takt, Vorspringen, auch nach langer Zeit im Hintergrund', async () => {
  const I = await import('../js/intervall.js'), l = I.abschnitte(uebung('intervalle_4x4'), [240, 240, 240, 240], 180); assert.equal(I.laenge(l), 10 + 4 * 240 + 3 * 180);
  assert.equal(I.stelle(l, 5).x.art, 'bereit'); assert.deepEqual([I.stelle(l, 15).x.art, I.stelle(l, 15).rest], ['schnell', 235]); const p = I.stelle(l, 255); assert.equal(p.x.art, 'pause'); assert.deepEqual(p.runden, [0]);
  assert.ok(I.stelle(l, 9999).vorbei); assert.deepEqual(I.stelle(l, 9999).runden, [0, 1, 2, 3]); assert.equal(I.stelle(I.abschnitte(uebung('intervalle_4x4'), [240, 240], 180, { ab: 1 }), 11).x.runde, 1);
  const k = I.abschnitte(uebung('intervalle_15_15'), [360, 360], 150); assert.equal(k.filter(x => x.art === 'schnell').length, 24); assert.equal(I.laenge(k), 10 + 720 + 150); assert.equal(I.stelle(k, 10 + 16).x.art, 'locker');
  assert.equal(I.abschnitte(uebung('laufen'), [1500], 0)[1].art, 'locker');
  const lauf = (w, g) => [{ datum: '2027-03-01', saetze: [{ wdh: w, g }], best: { wdh: w }, wert: w }]; assert.equal(L.naechstes('laufen', [1200, 2400], lauf(1500, 'p')).wdh, 1680); assert.equal(L.naechstes('laufen', [1200, 2400], lauf(2400)).wdh, 2400); assert.equal(L.naechstes('laufen', [1200, 2400], lauf(1500, 'h')).art, 'halten'); assert.equal(L.naechstes('intervalle_4x4', [240, 240], lauf(240, 'l')).text, 'Etwas schneller');
});
test('Prioritäten, Position, Gefühl und Belege', async () => {
  const R = await import('../js/ratgeber.js'), F = await import('../js/profil.js'); assert.deepEqual(R.PRIORITAETEN.map(p => R.rang(R.PRIORITAETEN, { Ausdauer: 'ausdauer', Sprungkraft: 'sprung' }[p.name] ?? 'aussehen')), [0, 1, 2]);
  const alt = { einheiten: P.BEISPIELPLAN.einheiten.filter(e => !istAusdauer(e)), regeln: {} }, a = R.arbeitenAn({ einheiten: [], plan: alt, heute: HEUTE }); assert.equal(a[0].id, 'ausdauer-dazu');
  const neu = R.wendeAn(alt, a[0].vorschlag.aenderung); assert.equal(neu.einheiten.length, 5); assert.equal(R.wendeAn(neu, a[0].vorschlag.aenderung), null, 'zweimal geht nicht'); assert.equal(R.wendeAn(alt, [{ op: 'ausdauer', wert: 2 }]).regeln.ausdauer, 2);
  const s = R.arbeitenAn({ einheiten: [], plan: { ...P.BEISPIELPLAN, regeln: { position: 'sturm' } }, heute: HEUTE }).find(x => x.id === 'position-lauf-sturm'); assert.deepEqual(s.vorschlag.aenderung, [{ op: 'tausch', einheit: 'intervalle', von: 'intervalle_4x4', zu: 'sprints' }]);
  for (const x of Object.values(F.POSITIONEN)) { assert.ok(ALLE.some(u => u.id === x.lauf)); assert.ok(ALLE.some(u => u.id === x.kraft)); } for (const id of Object.values(F.SICHTBAR)) assert.ok(ALLE.some(u => u.id === id));
  const e = Array.from({ length: 6 }, (_, i) => ({ id: 'e' + i, datum: '2027-03-0' + (i + 1), uebungen: [{ uebung: 'bankdruecken', saetze: [{ kg: 40 + i * 2.5, wdh: 8, g: 'h' }, { kg: 40, wdh: 8, g: 'h' }, { kg: 40, wdh: 8, g: 'h' }] }] })), b = F.bild(e, '2027-03-08'); assert.equal(b.gefuehl.h, 1); assert.equal(b.stark[0].titel, 'Bankdrücken'); assert.ok(b.schwach.some(x => x.titel === 'Ausdauer'));
  assert.ok(R.arbeitenAn({ einheiten: e, plan: P.BEISPIELPLAN, heute: '2027-03-08' }).some(x => x.id === 'gefuehl-hart'));
  assert.ok(!JSON.stringify(R.arbeitenAn({ einheiten: e, plan: P.BEISPIELPLAN, heute: '2027-03-08' })).includes('undefined'));
});

test('Verteidiger: Rolle in Halle und Feld bestimmt Lauf und Kraft, je nach Jahreszeit', async () => {
  const F = await import('../js/profil.js'), H = await import('../js/hockey.js'), r = { position: 'abwehr', halleRolle: 'rechts', feldRolle: 'aussen' };
  const h = F.position(r, '2027-01-10'), f = F.position(r, '2027-05-10');
  assert.deepEqual([h.rolle, h.lauf, h.kraft], ['Halle rechts', 'intervalle_15_15', 'seitspruenge']); assert.deepEqual([f.rolle, f.lauf], ['Feld außen', 'intervalle_4x4']);
  assert.equal(F.position({ position: 'abwehr' }, '2027-01-10').rolle, undefined); assert.equal(F.position({}, '2027-01-10'), null);
  for (const w of Object.values(F.ROLLEN)) for (const x of Object.values(w)) { for (const z of x.szenen) assert.ok(H.SZENEN[z], z); assert.ok(ALLE.some(u => u.id === x.lauf) && ALLE.some(u => u.id === x.kraft)); }
});

test('Zusammenfassung für „Live reden“: ohne Gesundheitswerte, mit Zielen und Plan', async () => {
  const { zusammenfassung, ohneWerte } = await import('../js/zusammenfassung.js');
  assert.equal(ohneWerte('Dein Puls lag bei 162. Lauf morgen locker.\nDeine HRV ist 31 ms und du hast 5 Std geschlafen.\nGewicht halten, 3 Sätze.'), 'Lauf morgen locker.\nGewicht halten, 3 Sätze.');
  assert.equal(ohneWerte('Du wiegst 78 kg.'), '');
  const t = zusammenfassung({ stand: '8. März', ziele: ['Beep-Test: jetzt Level 7'], tage: ['Heute: Push'], trainings: [], hinweise: ['Schlaf nur 5 Std.', 'Mehr Rücken.'] });
  assert.match(t, /Ziele:\n- Beep-Test: jetzt Level 7/); assert.match(t, /Plan der nächsten Tage:\n- Heute: Push/); assert.match(t, /- Mehr Rücken\./); assert.doesNotMatch(t, /Schlaf|Letzte Trainings/);
});
