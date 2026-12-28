import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { setzeUebungen } from '../js/uebungen.js';
import * as L from '../js/laeufe.js';
import { abgleich } from '../js/uhr.js';
import { plusTage } from '../js/zeit.js';
setzeUebungen(JSON.parse(fs.readFileSync(new URL('../daten/uebungen.json', import.meta.url))).uebungen);

const H = '2027-03-08', Z = { max: 200, ruhe: 60, grenzen: [144, 158, 172, 186] };
const lauf = (datum, mehr = {}) => ({ id: 'l' + datum, datum, name: 'Dauerlauf', uebungen: [{ uebung: 'laufen', saetze: [{ wdh: 1800 }] }], uhr: [{ art: 'lauf', start: '16:00', min: 30, km: 5, puls: 150, ...mehr }] });
// 6 Min ruhig, dann dreimal 3 Min schnell mit 2 Min Pause
const M = [...Array(6).fill(140), ...[1, 2, 3].flatMap(() => [230, 240, 230, 130, 130])];

test('Liste: Trainingsläufe, Hockey und Spiele getrennt, neueste zuerst; Radfahren zählt nicht', () => {
  const l = L.alleLaeufe({ zonen: Z, einheiten: [lauf('2027-03-01'), { id: 'r', datum: H, uebungen: [{ uebung: 'rad', saetze: [{ wdh: 600 }] }] }, { id: 'o', datum: '2027-03-05', name: 'Lauf', uebungen: [{ uebung: 'laufen', saetze: [{ wdh: 1200 }] }] }],
    sport: [{ id: 's', datum: '2027-03-06', spiel: true, art: 'Hockey', uhr: [{ art: 'lauf', min: 60, km: 5.4, hf: Array(60).fill(175) }] }, { id: 't', datum: '2027-03-07', art: 'Hockey', min: 90 }] });
  assert.deepEqual(l.map(x => [x.datum, x.art, x.min]), [['2027-03-06', 'spiel', 60], ['2027-03-05', 'lauf', 20], ['2027-03-01', 'lauf', 30]]);
  assert.equal(l[0].hochMin, 60); assert.equal(l[2].tempo, 360); assert.equal(l[1].km, null);
});
test('Intervalle aus Strecke je Minute, schnellster Kilometer, Bestwerte mit Hinweis', () => {
  const l = L.alleLaeufe({ zonen: Z, einheiten: [lauf('2027-02-20', { km: 4 }), lauf(H, { min: M.length, km: 3.5, m: M })] }), neu = l[0];
  assert.deepEqual(neu.intervalle.map(i => [i.ab, i.min, i.m]), [[7, 3, 700], [12, 3, 700], [17, 3, 700]]);
  assert.equal(neu.km1, 309);
  const b = Object.fromEntries(L.bestwerte(l, H).map(x => [x.name, x]));
  assert.deepEqual([b.km.datum, b.lang.datum, b.lang.neu, b.runde.datum], [H, '2027-02-20', false, H]);
  // Ein einziger Lauf ist noch kein „neuer Bestwert“
  assert.equal(L.bestwerte([neu], H).find(x => x.name === 'lang').neu, false);
  // Ohne Strecke: Intervalle nach dem Puls, erst ab zwei
  const hf = [...Array(5).fill(130), 175, 180, 182, 140, 140, 176, 181, 184, 140];
  assert.equal(L.intervalle({ hf }, Z).length, 2); assert.equal(L.intervalle({ hf: hf.slice(0, 9) }, Z).length, 0);
});
test('Belastung: Sprung gegen die 4 Wochen davor, ohne Vorwochen keine Warnung', () => {
  const ruhig = [1, 2, 3, 4].map(w => lauf(plusTage(H, -7 * w))), viel = [lauf(H), lauf(plusTage(H, -2)), lauf(plusTage(H, -3), { min: 60 })];
  const b = L.belastung(L.alleLaeufe({ zonen: Z, einheiten: [...ruhig, ...viel] }), [], H);
  assert.deepEqual([b.jetzt.min, b.schnitt.min, b.sprung], [120, 30, 'umfang']);
  assert.equal(L.belastung(L.alleLaeufe({ zonen: Z, einheiten: viel }), [], H).sprung, null);
  assert.equal(L.belastung(L.alleLaeufe({ zonen: Z, einheiten: [...ruhig, lauf(H)] }), [], H).sprung, null);
});
test('Beep-Level aus lockeren Läufen, an echtem Test ausgerichtet; Tempo bei gleichem Puls', () => {
  const l = L.alleLaeufe({ zonen: Z, einheiten: [lauf('2027-02-01'), lauf('2027-02-15', { km: 5.2 }), lauf(H, { km: 5.4 })] });
  const r = L.beepReihe(l, [], Z); assert.equal(r.punkte.length, 3); assert.ok(r.punkte[0].wert > 5 && r.punkte[2].wert < 15 && r.punkte[2].wert > r.punkte[0].wert); assert.equal(r.geeicht, false);
  const g = L.beepReihe(l, [{ datum: '2027-02-01', wert: 8 }], Z); assert.equal(g.geeicht, true); assert.ok(Math.abs(g.punkte[0].wert - 8) < 1);
  const t = L.tempoBeiPuls(l); assert.equal(t.puls, 150); assert.ok(t.punkte[2].wert < t.punkte[0].wert);
});
test('Ältere Läufe werden nachgetragen, ältere Krafttrainings nicht', () => {
  const liste = { [plusTage(H, -40)]: [{ art: 'lauf', start: '10:00', min: 30, km: 5 }, { art: 'kraft', start: '12:00', min: 40 }], [plusTage(H, -500)]: [{ art: 'lauf', start: '10:00', min: 30 }] };
  const x = abgleich({ heute: H, liste, training: { einheiten: [], sport: [] }, sport: () => [], geplant: () => assert.fail('kein Plan für alte Tage') });
  assert.deepEqual([x.einheiten.length, x.einheiten[0].datum, x.einheiten[0].uebungen[0].uebung], [1, plusTage(H, -40), 'laufen']);
});
