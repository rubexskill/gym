// Trainings von der Uhr: lesen, zuordnen, nichts doppelt. Nur erfundene Daten und Zeiten.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setzeUebungen } from '../js/uebungen.js';
import { sammle, abgleich, hockeyZeit, artVon, uhrText } from '../js/uhr.js';
import { zonen, zoneText, zielZone, laufAuswertung, mitPuls, zeitInZonen, letzterLauf } from '../js/puls.js';
import { erholungsTrend, gewichtTrend, dunk, wertKarten, guterTesttag, gewichtFaellig } from '../js/werte.js';
import { lage as athLage, tipp } from '../js/athlytic.js';
import { entlastungFaellig } from '../js/ratgeber.js';
import { plusTage } from '../js/zeit.js';
import { naechstes } from '../js/logik.js';
import * as K from '../js/krypto.js';
import '../js/kurzbefehl.js';
setzeUebungen(JSON.parse(fs.readFileSync(new URL('../daten/uebungen.json', import.meta.url))).uebungen);
const { messungen, bloecke, zusammen, lies, fuege, verschluessle, entschluessle } = globalThis.GymKurzbefehl;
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
const min = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, Z = zonen({ koerper: { profil: [{ id: 'geburtsjahr', wert: 1987 }], werte: [] }, tage: Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`2027-03-0${Math.max(1, 9 - i)}`, { ruhepuls: 60 }])), heute: H });
test('Kurzbefehl: Puls und Strecke je Minute, nur Trainingszeiten bleiben, Gewicht und VO2max je Tag', () => {
  const l = Array.from({ length: 30 }, (_, i) => [`${H}T${min(16, 2 + i)}:00+01:00`.replace('+01:00', ''), 140 + (i % 5)]), ruhig = Array.from({ length: 20 }, (_, i) => [`${H}T${min(8, 0)}:00`.replace('08:00', min(8 + Math.floor(i / 4), i % 4 * 15)), 62]), alle = [...ruhig, ...l];
  const t = ['Laufen | 9. März 2027 um 16:02 | 30 Min', 'Puls', ...alle.map(x => x[0]), ...alle.map(x => x[1] + ',4'), 'Strecke', ...l.map(x => x[0]), ...l.map(() => '0,17 km'), 'VO2max', `${H}T09:00:00`, '48,3 ml/kg/min', 'Gewicht', '9. März 2027 um 07:01', '9. März 2027 um 07:40', '70,4 kg', '70,1 kg'].join('\n');
  const m = messungen(t), z = zusammen(null, { trainings: [], m }); assert.equal(z.bloecke.length, 1); assert.deepEqual([z.bloecke[0].start, z.bloecke[0].hf.length, z.bloecke[0].hf[1], z.bloecke[0].m[0]], ['16:02', 30, 141, 170]);
  assert.deepEqual(z.werte, [{ art: 'gewicht', datum: H, wert: 70.1 }, { art: 'vo2max', datum: H, wert: 48.3 }]); assert.deepEqual(zusammen(z, { trainings: [], m }), z, 'zweimal ändert nichts');
  // Später fehlende Minuten kommen dazu, Vorhandenes bleibt
  const halb = messungen(['Puls', ...l.slice(0, 15).map(x => x.join(' | '))].join('\n')), h = zusammen(null, { trainings: [], m: halb }); assert.equal(h.bloecke[0].hf.length, 15); assert.equal(zusammen(h, { trainings: [], m }).bloecke[0].hf.length, 30); assert.deepEqual(zusammen(z, { trainings: [], m: halb }).bloecke, z.bloecke);
  assert.deepEqual(messungen('Puls\n2027-03-09T16:00:00\n2027-03-09T16:01:00\n140'), {}, 'ungleich viele: lieber nichts');
});
test('Pulszonen: gerechnet, eigene Werte gehen vor', () => {
  assert.deepEqual([Z.max, Z.ruhe, Z.grenzen], [180, 60, [132, 144, 156, 168]]); assert.equal(zoneText(Z, zielZone({ uebung: 'laufen' })), 'Zone 2: 132–143'); assert.equal(zoneText(Z, zielZone({ uebung: 'intervalle_4x4' })), 'Zone 4–5: ab 156'); assert.equal(zielZone({ uebung: 'sprints' }), null); assert.equal(zielZone({ uebung: 'bankdruecken' }), null);
  const e = zonen({ koerper: { profil: [{ id: 'zonen', wert: [130, 150, 165, 180] }], werte: [] }, heute: H }); assert.equal(zoneText(e, { nr: 2, bis: 2 }), 'Zone 2: 130–149');
  assert.equal(zonen({ koerper: { profil: [{ id: 'maxpuls', wert: 200 }] }, heute: H }).grenzen[0], 144); assert.equal(zonen({ heute: H, einheiten: [{ datum: H, uhr: [{ hoch: 204 }] }] }).max, 204);
});
test('Lauf auswerten: Soll und Ist mit Tipp', () => {
  const lauf = (hf, mehr) => ({ datum: H, uebungen: [{ uebung: 'laufen', saetze: [{ wdh: hf.length * 60 }] }], uhr: [{ min: hf.length, art: 'lauf', km: 5, hf, puls: 140, hoch: Math.max(...hf) }], ...mehr });
  const gut = laufAuswertung(lauf(Array(30).fill(138)), Z); assert.deepEqual([gut.stufe, gut.prozent, gut.kurz, gut.tempo], ['gut', 100, '100 % in Zone 2', 360]);
  const frueh = laufAuswertung(lauf([...Array(12).fill(150), ...Array(21).fill(138)]), Z); assert.deepEqual([frueh.stufe, frueh.drueber], ['schnell', 9]); assert.match(frueh.kurz, /70 % in Zone 2, 9 Min zu schnell/); assert.match(frueh.tipp, /Fang langsamer an/);
  assert.match(laufAuswertung(lauf([...Array(22).fill(138), ...Array(11).fill(150)]), Z).tipp, /Ab Minute 23.*eine Minute/); assert.match(laufAuswertung(lauf(Array(30).fill(160)), Z).tipp, /deutlich langsamer, etwa 6:45 pro km/); assert.equal(laufAuswertung(lauf(Array(30).fill(120)), Z).stufe, 'langsam');
  assert.equal(laufAuswertung(lauf(Array(30).fill(150), { soll: { uebung: 'laufen', zone: 3 } }), Z).stufe, 'gut'); assert.equal(laufAuswertung({ datum: H, uebungen: [{ uebung: 'bankdruecken', saetze: [] }] }, Z), null);
  const hart = laufAuswertung({ uebungen: [{ uebung: 'intervalle_4x4', saetze: Array(4).fill({ wdh: 240 }) }], uhr: [{ min: 30, hf: [...Array(20).fill(130), ...Array(10).fill(165)], puls: 142 }] }, Z); assert.deepEqual([hart.stufe, hart.kurz], ['gut', '10 Min in Zone 4–5, 16 Min waren schnell geplant']);
  assert.match(laufAuswertung({ uebungen: [{ uebung: 'laufen', saetze: [{ wdh: 1800 }] }], uhr: [{ min: 30, puls: 155 }] }, Z).kurz, /Im Schnitt 155/); assert.deepEqual(zeitInZonen([100, 0, 135, 170], Z), [1, 1, 0, 0, 1]); assert.equal(letzterLauf([lauf(Array(30).fill(160))], Z, H).stufe, 'schnell');
});
test('Pulsblöcke gehören zum richtigen Training, auch ohne Uhrzeit', () => {
  const b = [{ datum: H, start: '16:00', hf: Array(40).fill(150), m: Array(40).fill(160) }], a = mitPuls({ [H]: [{ start: '16:02', min: 35, art: 'lauf' }] }, b)[H][0]; assert.deepEqual([a.hf.length, a.puls, a.km], [35, 150, 5.6]);
  assert.equal(mitPuls({ [H]: [{ min: 41, art: 'lauf' }] }, b)[H][0].start, '16:00'); assert.equal(mitPuls({ [H]: [{ min: 90, art: 'lauf' }] }, b)[H][0].hf, undefined); assert.equal(mitPuls({ [H]: [{ start: '09:00', min: 40, art: 'lauf' }] }, b)[H][0].hf, undefined);
  const w = mitPuls({ [H]: [{ start: '16:02', min: 35, art: 'lauf' }] }, b)[H], e = los(w, { plan: { lauf: { ...lauf, uebungen: [{ ...lauf.uebungen[0], zone: 2, km: 5 }] } } }).einheiten[0]; assert.deepEqual(e.soll, { uebung: 'laufen', zone: 2, km: 5 }); assert.equal(los(w, { training: { einheiten: [e], sport: [] } }).einheiten.length, 0);
});
const tageMit = f => Object.fromEntries(Array.from({ length: 50 }, (_, i) => [plusTage(H, -i), { erholung: 70, schlafMin: 480, belastung: 4, hrv: 60 + (i % 5) * 2, ruhepuls: 55 + (i % 3), ...f(i) }]));
test('Körperwerte über Tage: HRV tief macht harte Läufe locker, zwei Zeichen bremsen auch Kraft', () => {
  const gut = tageMit(() => ({})), tief = tageMit(i => (i < 7 ? { hrv: 48 } : {})), beide = tageMit(i => (i < 7 ? { hrv: 48, ruhepuls: 63 } : {}));
  assert.deepEqual([erholungsTrend(gut, H).hrv.stufe, erholungsTrend(gut, H).muede, erholungsTrend(tief, H).hrv.stufe, erholungsTrend(tief, H).muede, erholungsTrend(beide, H).muede], ['normal', false, 'tief', false, true]); assert.equal(erholungsTrend({ [H]: { hrv: 50 } }, H), null, 'zu wenige Tage');
  const hart = { uebungen: [{ uebung: 'intervalle_4x4' }] }, kraft = { uebungen: [{ uebung: 'bankdruecken' }] }, t = (x, einheit) => tipp(athLage(x, H), { einheit });
  assert.ok(!t(gut, hart).locker); assert.ok(t(tief, hart).locker); assert.equal(t(tief, kraft).titel, 'Gut erholt'); assert.equal(t(beide, kraft).titel, 'Heute nicht steigern'); assert.match(t(beide, kraft).text, /HRV niedriger als sonst und Ruhepuls höher/);
  const e = Array.from({ length: 12 }, (_, i) => ({ id: 'x' + i, datum: plusTage(H, -7 - Math.floor(i / 3) * 7 + i % 3), uebungen: [{ uebung: 'bankdruecken', saetze: [{ kg: 40, wdh: 8 }] }] })), en = x => entlastungFaellig({ einheiten: e, lage: athLage(x, H), heute: H });
  const v = [{ datum: H, saetze: [{ kg: 40, wdh: 8 }], best: { kg: 40, wdh: 8 }, wert: 50 }]; assert.deepEqual([naechstes('bankdruecken', [6, 8], v).art, naechstes('bankdruecken', [6, 8], v, { muede: true }).art, naechstes('bankdruecken', [6, 8], v, { muede: true }).kg], ['steigern', 'halten', 40]);
  assert.equal(en(gut), null); assert.deepEqual(en(beide), { grund: 'Gerade ist alles etwas viel.' }); assert.ok(guterTesttag({ lage: athLage(gut, H) })); assert.ok(!guterTesttag({ lage: athLage(tief, H) })); assert.ok(!guterTesttag({ lage: athLage(gut, H), sportMorgen: [{ spiel: true }] }));
});
test('Gewicht, Dunk und Karten: jede Zeile sagt, was daraus folgt', () => {
  const g = f => ({ profil: [{ id: 'reichhoehe', wert: 230 }], werte: [0, 7, 14, 21, 28].map(i => ({ art: 'gewicht', datum: plusTage(H, -i), wert: f(i) })) }); assert.equal(gewichtTrend(g(() => 70), H).richtung, 'gleich'); assert.ok(gewichtTrend(g(i => 70 + i * .12), H).schnellAb); assert.ok(!gewichtTrend(g(i => 70 + i * .04), H).schnellAb);
  assert.deepEqual(dunk(g(() => 70), 50), { hoehe: 280, fehlt: 40 }); assert.equal(dunk({ profil: [] }, 50), null);
  const k = wertKarten({ koerper: { ...g(() => 70), werte: [...g(() => 70).werte, { art: 'vo2max', datum: plusTage(H, -40), wert: 48 }, { art: 'vo2max', datum: H, wert: 51 }] }, tage: tageMit(() => ({})), tests: [{ datum: plusTage(H, -30), name: 'Beep-Test', wert: 8, einheit: 'Level' }, { datum: H, name: 'Beep-Test', wert: 9.5, einheit: 'Level' }, { datum: H, name: 'Vertikalsprung', wert: 50, einheit: 'cm' }], kniebeuge: 84, heute: H });
  assert.deepEqual(k.map(x => x.id), ['beep', 'vo2max', 'hrv', 'ruhepuls', 'schlaf', 'gewicht', 'dunk']); const t = Object.fromEntries(k.map(x => [x.id, x.wert + ' ' + x.text])); assert.match(t.beep, /Level 9,5 1,5 Level mehr/); assert.match(t.vo2max, /Steigt/); assert.match(t.gewicht, /1,2-faches/); assert.match(t.dunk, /40 cm.*2,80 m/); assert.ok(k.every(x => x.text)); assert.deepEqual(wertKarten({ heute: H }), []);
  assert.ok(gewichtFaellig({ werte: [] }, H, '')); assert.ok(!gewichtFaellig(g(() => 70), H, '')); assert.ok(!gewichtFaellig({ werte: [] }, H, 'nie')); assert.ok(!gewichtFaellig({ werte: [] }, H, plusTage(H, 3)));
});
