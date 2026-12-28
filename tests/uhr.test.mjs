// Trainings von der Uhr: lesen, zuordnen, nichts doppelt. Nur erfundene Daten und Zeiten.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setzeUebungen } from '../js/uebungen.js';
import { sammle, abgleich, hockeyZeit, artVon, uhrText } from '../js/uhr.js';
import * as K from '../js/krypto.js';
import '../js/kurzbefehl.js';
setzeUebungen(JSON.parse(fs.readFileSync(new URL('../daten/uebungen.json', import.meta.url))).uebungen);
const { lies, fuege, verschluessle, entschluessle } = globalThis.GymKurzbefehl;
const H = '2027-03-09', hockey = [{ art: 'Hockey', zeit: '18:00', min: 90 }], lauf = { id: 'dl', name: 'Dauerlauf', uebungen: [{ uebung: 'laufen', saetze: 1, wdh: [1800, 1800] }] }, hart = { id: 'iv', name: '4×4', uebungen: [{ uebung: 'intervalle_4x4', saetze: 4, wdh: [240, 240] }] }, push = { id: 'push', name: 'Push', uebungen: [] };
const los = (w, { training = { einheiten: [], sport: [] }, sport = [], plan = {}, weg } = {}) => abgleich({ heute: H, liste: { [H]: w }, training, sport: () => sport, geplant: (t, a) => plan[a] ?? null, weg });

test('Kurzbefehl: liest deutsche und englische Angaben in jeder Reihenfolge', () => {
  assert.deepEqual(lies('Laufen Outdoor | 9. März 2027 um 16:02 | 0:42:10 | 6,21 km | 410 kcal | 148 Schläge/min')[0], { datum: H, start: '16:02', art: 'Laufen Outdoor', min: 42, km: 6.21, kcal: 410, puls: 148 });
  assert.deepEqual(lies('09.03.2027, 18:05 | Traditionelles Krafttraining | 1 Std. 5 Min.\n\nMüll')[0], { datum: H, start: '18:05', art: 'Traditionelles Krafttraining', min: 65 });
  assert.deepEqual(lies('Run | Mar 9, 2027 at 4:02 PM | Mar 9, 2027 at 4:40 PM | 5210 m | 1.700 kJ | 151 count/min')[0], { datum: H, start: '16:02', art: 'Run', min: 38, km: 5.21, kcal: 406, puls: 151 });
  for (const t of ['', 'Laufen', 'Laufen | |', 'Laufen | 9. März 2027 um 16:02', '| | |']) assert.deepEqual(lies(t), []);
  const a = lies('Run | 2027-03-09T16:02:00 | 38 min'), b = fuege(fuege(null, a), a); assert.equal(b.trainings.length, 1);
});
test('Kurzbefehl und App verstehen dieselbe Verschlüsselung', async () => {
  const t = await K.leiteGym('nur-ein-test-passwort', 'a/b'), d = { trainings: [{ datum: H, start: '16:02', art: 'Lauf', min: 40 }] };
  assert.deepEqual(await K.entschluessle('uhr', verschluessle(t, d), t), d); assert.deepEqual(entschluessle(t, await K.verschluessle('uhr', d, {}, t)), d);
  await assert.rejects(async () => entschluessle(await K.leiteGym('ein-anderes-passwort', 'a/b'), verschluessle(t, d)), /passwort/);
});
test('Art erkennen und Quellen ohne Doppelte zusammenführen', () => {
  assert.deepEqual(['Laufen Indoor', 'Outdoor Run', 'Funktionales Krafttraining', 'Traditional Strength Training', 'Radfahren', 'Hockey', 'Yoga', 'Gehen', null].map(artVon), ['lauf', 'lauf', 'kraft', 'kraft', 'rad', 'hockey', null, null, null]);
  const l = sammle({ [H]: { trainings: [{ art: 'Running', min: 42, start: '16:03', last: 5.2 }, { art: 'Yoga', min: 30 }] }, kaputt: null, [`${H}x`]: { trainings: 1 } }, [{ datum: H, art: 'Laufen Outdoor', start: '16:02', min: 42, km: 6.2, puls: 148 }]);
  assert.deepEqual(l[H], [{ start: '16:02', min: 42, art: 'lauf', km: 6.2, puls: 148, last: 5.2 }]);
});
test('Lauf zur Hockey-Zeit ist Hockey, sonst Lauf', () => {
  const w = (start, min = 85) => ({ art: 'lauf', start, min });
  assert.ok(hockeyZeit(w('18:03'), hockey)); assert.ok(hockeyZeit(w('17:30'), hockey)); assert.equal(hockeyZeit(w('16:00', 40), hockey), null); assert.equal(hockeyZeit(w('08:00'), hockey), null); assert.equal(hockeyZeit(w('18:03'), []), null);
  assert.ok(hockeyZeit({ art: 'lauf', min: 80 }, hockey)); assert.equal(hockeyZeit({ art: 'lauf', min: 80 }, hockey, true), null); assert.equal(hockeyZeit({ art: 'kraft', start: '18:00', min: 60 }, hockey), null);
  const a = los([w('16:00', 35), w('18:02', 45), w('18:55', 40)], { sport: hockey, plan: { lauf } });
  assert.deepEqual([a.sport.length, a.sport[0].min, a.sport[0].uhr.length, a.einheiten.length, a.einheiten[0].einheit], [1, 85, 2, 1, 'dl']);
});
test('Geplanter Lauf wird erledigt, zweimal eintragen ändert nichts, Gelöschtes bleibt weg', () => {
  const w = [{ art: 'lauf', start: '16:02', min: 42, km: 6.2 }], a = los(w, { plan: { lauf } }), e = a.einheiten[0];
  assert.deepEqual([e.id, e.name, e.min, e.uebungen[0].saetze[0].wdh], [`uhr-${H}-1602`, 'Dauerlauf', 42, 2520]); assert.deepEqual(a.neu, ['Dauerlauf, 42 Min']);
  const b = los(w, { training: { einheiten: [e], sport: [] }, plan: { lauf } }); assert.deepEqual([b.einheiten, b.sport, b.weg, b.neu], [[], [], [], []]);
  assert.equal(los(w, { weg: () => true }).einheiten.length, 0);
  assert.equal(los(w, { plan: { lauf: hart } }).einheiten[0].uebungen[0].uebung, 'intervalle_4x4'); assert.equal(los([{ ...w[0], min: 10 }], { plan: { lauf: hart } }).einheiten[0].uebungen[0].uebung, 'laufen');
  // Selbst eingetragener Lauf bekommt nur die Uhrdaten dazu
  const selbst = { id: 'x', datum: H, name: 'Dauerlauf', uebungen: [{ uebung: 'laufen', saetze: [{ wdh: 2400 }] }] }, c = los(w, { training: { einheiten: [selbst], sport: [] } }); assert.deepEqual([c.einheiten.length, c.einheiten[0].id, c.neu.length], [1, 'x', 0]);
});
test('Krafttraining: erst ohne Sätze erledigt, später gehören die Uhrdaten zu den echten Sätzen', () => {
  const w = [{ art: 'kraft', start: '16:00', min: 58, puls: 121 }], a = los(w, { plan: { kraft: push } }), n = a.einheiten[0]; assert.deepEqual([n.nurUhr, n.einheit, n.min, n.uebungen], [true, 'push', 58, []]);
  const echt = { id: 'e', datum: H, einheit: 'push', name: 'Push', min: 3, uebungen: [{ uebung: 'bankdruecken', saetze: [{ kg: 40, wdh: 8 }] }] }, b = los(w, { training: { einheiten: [n, echt], sport: [] }, plan: { kraft: push } });
  assert.deepEqual([b.weg, b.einheiten[0].id, b.einheiten[0].min, b.einheiten[0].uebungen.length], [[n.id], 'e', 58, 1]);
  // Ein Gerät mit weniger Angaben nimmt nichts weg
  assert.equal(los([{ art: 'kraft', start: '16:04', min: 58 }], { training: { einheiten: [b.einheiten[0]], sport: [] } }).einheiten.length, 0);
  assert.equal(uhrText(b.einheiten[0].uhr), '16:00 Uhr · 58 Min · Puls 121');
});
