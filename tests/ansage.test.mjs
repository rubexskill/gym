// Sprach-Trainer: Zeiten des Beep-Tests, Ansagen bei Intervallen und in Pausen, Schnipsel vollständig.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { RATE, tempo, bahnen, bahnZeit, beepZeiten, beepStand, beepWert, beepSchritt, planBeep, planIntervalle, planPause, mische, wav, zahlTeile, satzTeile, dauerTeile, VORLAUF } from '../js/spur.js';
import { abschnitte } from '../js/intervall.js';

const lies = p => JSON.parse(fs.readFileSync(new URL('../' + p, import.meta.url)));
const lage = lies('ton/stimme.json').teile, uebungen = lies('daten/uebungen.json').uebungen;
/** Stumme Schnipsel in der echten Länge: so lässt sich prüfen, wann gesprochen wird. */
const echtLang = new Map(Object.entries(lage).map(([k, [, d]]) => [k, new Float32Array(Math.round(d * RATE))]));

/** Wo in der Spur setzt ein Ton ein? In Sekunden, auf 5 ms genau. */
function einsaetze(pcm, ruhe = .12) {
  const w = RATE / 200, aus = []; let still = 1e9;
  for (let i = 0; i + w <= pcm.length; i += w) {
    let m = 0; for (let k = i; k < i + w; k++) m = Math.max(m, Math.abs(pcm[k]));
    if (m > 2000) { if (still >= ruhe * 200) aus.push(i / RATE); still = 0; } else still++;
  }
  return aus;
}

test('Léger: Tempo, Bahnen je Stufe und Zeiten', () => {
  assert.equal(tempo(1), 8.5); assert.equal(tempo(2), 9); assert.equal(tempo(13), 14.5); assert.equal(tempo(21), 18.5);
  assert.deepEqual(Array.from({ length: 13 }, (_, i) => bahnen(i + 1)), [7, 8, 8, 8, 9, 9, 10, 10, 10, 11, 11, 12, 12]);
  for (let s = 1; s <= 21; s++) assert.ok(Math.abs(bahnen(s) * bahnZeit(s) - 60) <= bahnZeit(s) / 2 + 1e-9, `Stufe ${s} so nah wie möglich an 60 s`);
  assert.equal(bahnZeit(1).toFixed(3), '8.471'); assert.equal(bahnZeit(2), 8); assert.equal(bahnZeit(10).toFixed(3), '5.538');
  const z = beepZeiten(); assert.equal(z[0].t.toFixed(3), (VORLAUF + 72 / 8.5).toFixed(3)); assert.equal((z[6].t - VORLAUF).toFixed(2), '59.29', 'Ende Stufe 1'); assert.equal((z[14].t - VORLAUF).toFixed(2), '123.29', 'Ende Stufe 2');
});

test('Beep-Test: jeder Piep liegt in der fertigen Tonspur auf ±0,2 s richtig (hier auf 5 ms)', () => {
  // Unabhängig nachgerechnet: 20 m bei 8,5 + 0,5 km/h je Stufe
  const soll = [VORLAUF]; let t = VORLAUF;
  for (let s = 1; s <= 21; s++) { const d = 20 / ((8.5 + .5 * (s - 1)) / 3.6); for (let b = 0; b < Math.round(60 / d + 1e-9); b++) soll.push(t += d); }
  const { pcm } = mische(planBeep(), new Map(), { stimme: false });
  const ist = einsaetze(pcm).filter(x => x > VORLAUF - .1);
  assert.equal(ist.length, soll.length, 'genau so viele Pieptöne wie Bahnen, plus Start');
  const ab = ist.map((x, i) => Math.abs(x - soll[i]));
  assert.ok(Math.max(...ab) <= .006, `größte Abweichung ${Math.max(...ab)}`);
  assert.ok(Math.abs(ist.at(-1) - soll.at(-1)) <= .006, 'kein Weglaufen über 21 Minuten');
});

test('Beep-Test: Countdown, Stufenansage nach dem Piep, nie über den nächsten Piep', () => {
  const { gesagt } = mische(planBeep(), echtLang), z = beepZeiten();
  assert.deepEqual(gesagt.slice(0, 5).map(x => x.sag.join(' ')), ['test_in_10', 'z3', 'z2', 'z1', 'stufe z1']);
  assert.ok(gesagt[0].ende < VORLAUF - 3, 'Erklärung endet vor dem Herunterzählen');
  const stufen = gesagt.filter(x => x.sag[0] === 'stufe'); assert.equal(stufen.length, 21); assert.deepEqual(stufen[5].sag, ['stufe', 'z6']);
  for (const x of stufen.slice(1)) { const naechster = z.find(y => y.t > x.t); assert.ok(x.ende < naechster.t - 1.5, `„Stufe“ bei ${x.t.toFixed(1)} s ist lange vor dem nächsten Piep fertig`); }
});

test('Beep-Test: Stand, Schritte und der Wert für den Verlauf', () => {
  const z = beepZeiten();
  assert.equal(beepStand(5).vorlauf, 5); assert.equal(beepStand(12).fertig, null);
  const s = beepStand(z[20].t + .5); assert.deepEqual([s.fertig.stufe, s.fertig.bahn, s.jetzt.bahn], [3, 6, 7]);
  assert.equal(beepWert(9, 5), 9.5); assert.equal(beepWert(9, 10), 9.9, 'eine volle Stufe wird nicht zur nächsten'); assert.equal(beepWert(1, 0), 1);
  assert.deepEqual(beepSchritt(3, 1, -1), { stufe: 3, bahn: 0 }); assert.deepEqual(beepSchritt(3, 0, -1), { stufe: 2, bahn: 7 }); assert.deepEqual(beepSchritt(2, 8, 1), { stufe: 3, bahn: 1 });
});

const lauf = (u, runden, pause, opt) => planIntervalle(abschnitte(u, runden, pause), opt);
const worte = g => g.map(x => [Math.round(x.t * 10) / 10, x.sag.join(' ')]);

test('Intervalle 4×4: Start, „noch 3 Sekunden“, Wechsel, Halbzeit, Ende', () => {
  const plan = lauf({ hart: true }, [240, 240, 240, 240], 180), { gesagt, pcm } = mische(plan, echtLang), w = worte(gesagt);
  const bei = k => w.filter(x => x[1] === k).map(x => x[0]);
  assert.equal(w[0][1], 'start_in_10');
  assert.deepEqual(bei('schnell_fuer z4 minuten'), [10.5, 430.5, 850.5, 1270.5]);
  assert.deepEqual(bei('pause_traben'), [250.5, 670.5, 1090.5]);
  assert.deepEqual(bei('noch3'), [247, 427, 667, 847, 1087, 1267, 1507], '3 Sekunden vor jedem Wechsel');
  assert.equal(bei('halbzeit').length, 1); assert.ok(Math.abs(bei('halbzeit')[0] - 760) < 12, 'ungefähr in der Mitte, ohne in eine Ansage zu reden');
  assert.deepEqual(w.slice(-2).map(x => x[1]), ['auslaufen', 'z25 min z4 intervalle']);
  for (const t of [10, 250, 430, 1510]) assert.ok(einsaetze(pcm).some(x => Math.abs(x - t) <= .006), `Ton beim Wechsel ${t} s`);
  for (let i = 1; i < gesagt.length; i++) assert.ok(gesagt[i].t >= gesagt[i - 1].ende, 'nichts redet durcheinander');
});

test('15/15 und Sprints: kurze Wechsel mit Ticks statt Dauerreden; „mehr“ zählt mit', () => {
  const kurz = mische(lauf({ hart: true, takt: [15, 15] }, [360, 360, 360], 150), echtLang).gesagt.map(x => x.sag[0]);
  assert.ok(kurz.includes('kurz_schnell') && kurz.includes('kurz_locker') && kurz.includes('halbzeit'));
  assert.equal(kurz.filter(x => x === 'noch3').length, 2, 'nur in den langen Pausen');
  const sprint = mische(lauf({ hart: true, takt: [6, 24] }, [180], 0), echtLang).gesagt;
  assert.ok(sprint.every(x => x.sag[0] !== 'noch3'));
  const mehr = mische(lauf({ hart: true }, [240, 240, 240, 240], 180, { mehr: true }), echtLang).gesagt.map(x => x.sag.join(' '));
  assert.ok(mehr.includes('intervall z2 von z4') && mehr.includes('letztes') && mehr.includes('noch1min'));
  const locker = mische(lauf({}, [1800], 0), echtLang).gesagt.map(x => x.sag.join(' '));
  assert.deepEqual(locker, ['start_in_10', 'locker_los', 'halbzeit', 'noch3', 'auslaufen', 'z30 min']);
});

test('Pause im Krafttraining: noch 10 Sekunden, dann der nächste Satz, am Ende der Übung die nächste', () => {
  const satz = satzTeile({ id: 'kniebeugen', art: 'gewicht', kg: 80, wdh: 8 });
  assert.deepEqual(satz, ['u_kniebeugen', 'z80', 'kilo', 'z8', 'wdh']);
  const { gesagt, pcm } = mische(planPause({ dauer: 150, naechster: satz }), echtLang);
  assert.deepEqual(worte(gesagt), [[140, 'noch10'], [150.6, 'naechster_satz u_kniebeugen z80 kilo z8 wdh']]);
  assert.ok(einsaetze(pcm).some(x => Math.abs(x - 150) <= .006), 'Ton genau am Ende der Pause');
  const neu = mische(planPause({ dauer: 120, naechster: satz, neueUebung: 'u_kniebeugen' }), echtLang).gesagt;
  assert.deepEqual(neu[0].sag, ['naechste_uebung', 'u_kniebeugen']); assert.ok(neu[0].t < 1);
  assert.deepEqual(mische(planPause({ dauer: 0, naechster: satz }), echtLang).gesagt.map(x => x.sag[0]), ['naechster_satz']);
  assert.deepEqual(mische(planPause({ dauer: 90, naechster: satz, letzter: true, mehr: true }), echtLang).gesagt.map(x => x.sag[0]), ['noch30', 'noch10', 'letzter_satz']);
  assert.deepEqual(satzTeile({ id: 'plank', art: 'zeit', wdh: 45 }), ['u_plank', 'z45', 'sekunden']);
  assert.deepEqual(satzTeile({ id: 'klimmzuege', art: 'koerper', kg: 7.5, wdh: 1 }), ['u_klimmzuege', 'zusatz', 'z7', 'komma', 'z5', 'kilo', 'eine', 'wdh1']);
  assert.deepEqual(zahlTeile(82.5), ['z82', 'komma', 'z5']); assert.deepEqual(zahlTeile(11.25), ['z11', 'komma', 'z2', 'z5']); assert.deepEqual(zahlTeile(320), ['z300', 'z20']);
  assert.deepEqual(dauerTeile(240), ['z4', 'minuten']); assert.deepEqual(dauerTeile(60), ['eine', 'minute']); assert.deepEqual(dauerTeile(90), ['z90', 'sekunden']); assert.deepEqual(dauerTeile(150), ['z2', 'min', 'z30', 'sekunden']);
});

test('Für jede Übung und jede Ansage gibt es einen Schnipsel', () => {
  for (const u of uebungen) assert.ok(lage[`u_${u.id}`], `Stimme fehlt für „${u.name}“: werkzeuge/stimme/erzeugen.py neu laufen lassen`);
  const gebraucht = new Set();
  const nimm = p => p.e.forEach(x => x.sag?.forEach(k => gebraucht.add(k)));
  nimm(planBeep());
  for (const mehr of [false, true]) {
    for (const [u, r, p] of [[{ hart: true }, [240, 240], 180], [{ hart: true, takt: [15, 15] }, [360, 360], 150], [{}, [1800], 0], [{ hart: true, takt: [6, 24] }, [180], 0], [{ hart: true }, [45, 150, 60], 30]]) nimm(lauf(u, r, p, { mehr }));
    nimm(planPause({ dauer: 180, naechster: satzTeile({ id: 'plank', art: 'zeit', wdh: 75 }), neueUebung: 'u_plank', letzter: true, mehr }));
  }
  for (let v = 0; v <= 320; v += .25) zahlTeile(v).forEach(k => gebraucht.add(k));
  for (const k of ['minute', 'min', 'satz1', 'saetze', 'ein', 'eine', 'intervall', 'intervalle', 'bestwert', 'test_ton', 'je_seite', 'wdh1', 'zusatz']) gebraucht.add(k);
  assert.deepEqual([...gebraucht].filter(k => !lage[k]), []);
});

test('WAV-Kopf stimmt', () => {
  const [kopf, daten] = wav(new Int16Array(RATE)), v = new DataView(kopf);
  assert.equal(String.fromCharCode(...new Uint8Array(kopf, 0, 4)), 'RIFF'); assert.equal(v.getUint32(24, true), RATE); assert.equal(v.getUint32(40, true), daten.byteLength); assert.equal(v.getUint32(4, true), 36 + daten.byteLength);
});
