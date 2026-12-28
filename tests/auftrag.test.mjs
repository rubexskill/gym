// Werkzeug für den Claude-Auftrag: lesen, prüfen, verschlüsselt zurückschreiben, auf main pushen. Nur erfundene Daten.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { leiteGym, verschluessle, entschluessle, aussen } from '../js/krypto.js';
import { training, athlytic, trainer, ziele, dash, TAG } from './platzhalter.mjs';

const PW = 'nur-ein-test-passwort', REPO = 'muster/zentrale', WZ = path.resolve(import.meta.dirname, '../werkzeuge/auftrag/werkzeug.mjs');
const key = await leiteGym(PW, REPO), oben = fs.mkdtempSync(path.join(os.tmpdir(), 'gym-'));
test.after(() => fs.rmSync(oben, { recursive: true, force: true }));
const git = (d, ...x) => execFileSync('git', ['-C', d, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...x], { encoding: 'utf8' });
async function zentrale(name) {
  const fern = path.join(oben, name + '.git'), z = path.join(oben, name), g = path.join(z, 'gym-daten');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', fern]); execFileSync('git', ['clone', '-q', fern, z], { stdio: 'ignore' });
  for (const [k, v] of [['user.name', 't'], ['user.email', 't@example.com'], ['commit.gpgsign', 'false']]) git(z, 'config', k, v);
  git(z, 'checkout', '-q', '-B', 'main');
  fs.mkdirSync(g, { recursive: true }); fs.mkdirSync(path.join(z, 'dashboard-daten'));
  for (const [n, d] of Object.entries(dash)) fs.writeFileSync(path.join(z, 'dashboard-daten', n + '.json'), JSON.stringify(d));
  const inbox = { eintraege: [{ id: 'i1', text: 'Knie zwickt beim Laufen', status: 'neu' }] }, zz = { ...ziele, ziele: [{ id: 'z1', art: 'sprung', titel: 'Sprungkraft', test: 'Vertikalsprung', start: 41, ziel: 50, einheit: 'cm', bis: '2027-05-31' }] };
  for (const [n, d] of Object.entries({ training: training(), athlytic: athlytic(), trainer, inbox })) fs.writeFileSync(path.join(g, n + '.json'), JSON.stringify(await verschluessle(n, d, aussen(n, d), key)));
  fs.writeFileSync(path.join(g, 'ziele.json'), JSON.stringify(zz)); fs.writeFileSync(path.join(g, 'stand.json'), '{}');
  git(z, 'add', '-A'); git(z, 'commit', '-qm', 'Start'); git(z, 'push', '-q', 'origin', 'main');
  return z;
}
const lauf = (z, befehl, eingabe, env = {}) => { const d = path.join(oben, 'antwort' + Math.random() + '.json'); if (eingabe) fs.writeFileSync(d, JSON.stringify(eingabe)); const r = spawnSync('node', [WZ, befehl, ...(eingabe ? [d] : [])], { encoding: 'utf8', env: { ...process.env, ZENTRALE: z, ZENTRALE_REPO: REPO, GYM_PASSWORT: PW, GYM_JETZT: TAG + 'T07:30:00Z', ...env } }); return { code: r.status, text: r.stdout + r.stderr }; };
const auf = async (z, n) => entschluessle(n, JSON.parse(git(z, 'show', `main:gym-daten/${n}.json`)), key);

test('prüfen: sagt schnell, ob etwas zu tun ist', async () => {
  const z = await zentrale('a');
  assert.match(lauf(z, 'pruefe').text, /"arbeit":true,"nachrichten":1,"inbox":1,"morgenAuswertung":true/);
  fs.writeFileSync(path.join(z, 'gym-daten/vorschlaege.json'), JSON.stringify({ vorschlaege: [], tipp: { datum: TAG, text: 'x' } }));
  for (const n of ['trainer', 'inbox']) { const p = path.join(z, 'gym-daten', n + '.json'); fs.writeFileSync(p, JSON.stringify({ ...JSON.parse(fs.readFileSync(p)), offen: 0 })); }
  assert.match(lauf(z, 'pruefe').text, /NICHTS ZU TUN/);
  assert.match(lauf(z, 'pruefe', null, { GYM_JETZT: TAG + 'T05:10:00Z' }).text, /"morgenAuswertung":false/);
});
test('lesen: alles Nötige drin, Athlytic nur eingeordnet, Passwort nie ausgegeben', async () => {
  const z = await zentrale('b'), { text, code } = lauf(z, 'lies');
  assert.equal(code, 0, text);
  for (const s of ['Okay, und danach?', 'Knie zwickt', 'Sprungkraft', 'Bankdrücken 50 kg', 'Hockey', 'Erholung mittel', 'Balance']) assert.ok(text.includes(s), s + ' fehlt\n' + text);
  assert.ok(!text.includes(PW) && !text.includes(key));
  assert.ok(!/erholung"?:? ?\d|schlafMin/i.test(text), 'keine Rohwerte');
  const ohne = lauf(z, 'lies', null, { GYM_PASSWORT: '' });
  assert.equal(ohne.code, 0, ohne.text); assert.ok(!ohne.text.includes('Knie zwickt') && /nicht lesbar/.test(ohne.text));
  const falsch = lauf(z, 'lies', null, { GYM_PASSWORT: 'falsch' }); assert.equal(falsch.code, 1); assert.match(falsch.text, /passt nicht/);
});
test('schreiben: Antwort verschlüsselt auf main, Plan geändert, zweimal schadet nicht', async () => {
  const z = await zentrale('c'), a = { antworten: [{ auf: 'n3', text: 'Danach machen wir Beine.' }], inbox: [{ id: 'i1', ergebnis: 'Zwei Wochen keine Sprünge.' }], vorschlaege: [{ titel: 'Mehr Rücken', text: 'Ein Satz mehr.', aenderung: [{ op: 'saetze', einheit: 'pull', uebung: 'rudern', saetze: 4 }] }], tipp: { text: 'Heute normal trainieren.' }, plan: [{ op: 'tausch', einheit: 'beine', von: 'box_jumps', zu: 'glute_bridge' }] };
  const r = lauf(z, 'schreibe', a); assert.equal(r.code, 0, r.text);
  git(z, 'fetch', '-q'); git(z, 'branch', '-f', 'main', 'origin/main');
  const t = await auf(z, 'trainer'), i = await auf(z, 'inbox'), p = JSON.parse(git(z, 'show', 'main:gym-daten/plan.json'));
  assert.ok(t.nachrichten.find(n => n.id === 'n3').beantwortet); assert.equal(t.nachrichten.at(-2).text, 'Danach machen wir Beine.'); assert.equal(i.eintraege[0].status, 'erledigt');
  assert.ok(!git(z, 'show', 'main:gym-daten/trainer.json').includes('Beine'), 'Chat steht nicht offen da');
  assert.equal(p.beispiel, false); assert.equal(p.einheiten.find(e => e.id === 'beine').uebungen[0].uebung, 'glute_bridge');
  assert.match(lauf(z, 'schreibe', a).text, /gepusht|nichts zu ändern/);
  git(z, 'fetch', '-q'); git(z, 'branch', '-f', 'main', 'origin/main');
  assert.equal((await auf(z, 'trainer')).nachrichten.length, t.nachrichten.length); assert.equal(JSON.parse(git(z, 'show', 'main:gym-daten/vorschlaege.json')).vorschlaege.length, 1);
});
test('schreiben: Falsches und Gesundheitsangaben werden abgelehnt', async () => {
  const z = await zentrale('d'), nein = (a, muster) => { const r = lauf(z, 'probe', a); assert.equal(r.code, 2, r.text); assert.match(r.text, muster); };
  nein({ vorschlaege: [{ titel: 'x', text: 'Ruhepuls 48, also Pause' }] }, /Gesundheitsangabe/);
  nein({ tipp: { text: 'Dein Knie zwickt, also locker' } }, /Gesundheitsangabe/);
  nein({ plan: [{ op: 'dazu', einheit: 'push', uebung: 'gibtsnicht' }] }, /gibt es nicht/);
  nein({ training: {} }, /kenne ich nicht/);
  nein({ antworten: [{ auf: 'n99', text: 'hm' }] }, /n99/);
  assert.match(lauf(z, 'probe', { antworten: [{ auf: 'n3', text: 'Wenn dein Knie zwickt, mach Pause.' }] }).text, /in Ordnung/);
});
test('prüfen: neue Einheit, Ausdauer und Quellen', async () => {
  const { pruefeAntwort } = await import('../werkzeuge/auftrag/werkzeug.mjs'), { LAUFEINHEITEN } = await import('../js/planer.js'), d = { plan: { einheiten: [{ id: 'beine', uebungen: [] }] }, ziele: { ziele: [] } }, v = (aenderung, mehr) => pruefeAntwort({ vorschlaege: [{ titel: 'T', text: 'Text', aenderung, ...mehr }] }, d);
  assert.deepEqual(v([{ op: 'einheit', neu: LAUFEINHEITEN[0] }, { op: 'ausdauer', wert: 2 }], { quellen: [{ titel: 'Engel 2018', link: 'https://example.org' }] }), []);
  assert.equal(v([{ op: 'ausdauer', wert: 9 }]).length, 1); assert.equal(v([{ op: 'einheit', neu: { id: 'beine', name: 'x', uebungen: [{ uebung: 'laufen', saetze: 1, wdh: [1, 2] }] } }]).length, 1); assert.equal(v([], { quellen: [{ titel: 'x', link: 'javascript:1' }] }).length, 1);
});
test('Trainer schlägt Einträge vor: an der richtigen Antwort, verschlüsselt, Unklares wird abgelehnt', async () => {
  const z = await zentrale('e'), A = { antworten: [{ auf: 'n3', text: 'Stark! Tipp unten auf Eintragen.' }], inbox: [{ id: 'i1', ergebnis: 'Schon dich.' }], tests: [{ auf: 'n3', datum: TAG, name: 'Vertikalsprung', wert: 52, einheit: 'cm' }], profil: [{ auf: 'n3', feld: 'groesse', wert: 211 }, { auf: 'i1', feld: 'position', wert: 'abwehr' }], trainings: [{ auf: 'n3', datum: TAG, uebungen: [{ uebung: 'bankdruecken', saetze: [{ kg: 45, wdh: 8 }] }] }] };
  const r = lauf(z, 'schreibe', A); assert.equal(r.code, 0, r.text); git(z, 'fetch', '-q'); git(z, 'branch', '-f', 'main', 'origin/main');
  const l = (await auf(z, 'trainer')).nachrichten.slice(-2); assert.deepEqual(l.map(n => n.eintraege.map(e => e.art + (e.feld ?? ''))), [['test', 'training', 'profilgroesse'], ['profilposition']]); assert.ok(l[0].eintraege.every(e => e.id && !e.status && !e.auf)); assert.ok(!git(z, 'show', 'main:gym-daten/trainer.json').includes('Vertikalsprung'));
  const t = lauf(z, 'lies').text; assert.match(t, /Vorschlag: Test Vertikalsprung 52 cm.*noch offen/); assert.match(t, /Angabe Körpergröße/); assert.ok(!t.includes('211'));
  for (const [teil, muster] of [[{ profil: [{ feld: 'groesse', wert: 1.8 }] }, /120 bis 230/], [{ profil: [{ feld: 'schuhe', wert: 43 }] }, /gibt es nicht/], [{ tests: [{ datum: '2027-04-01', name: 'x', wert: 1, einheit: 'm' }] }, /Zukunft/], [{ trainings: [{ datum: TAG, uebungen: [{ uebung: 'bankdruecken', saetze: [{ wdh: 8 }] }] }] }, /braucht kg/], [{ tests: [{ auf: 'n1', datum: TAG, name: 'x', wert: 1, einheit: 'm' }] }, /keine Antwort/]]) { const x = lauf(z, 'probe', { antworten: [{ auf: 'n3', text: 'hm' }], ...teil }); assert.equal(x.code, 2, x.text); assert.match(x.text, muster); }
  assert.match(lauf(z, 'probe', { tests: A.tests.map(({ auf, ...x }) => x) }).text, /braucht eine Antwort/);
});
test('Läufe: Zeit in den Zonen steht in der Ausgabe, Vorgaben für Läufe werden geprüft', async () => {
  const z = await zentrale('f'), t = training(); t.einheiten.push({ id: 'l1', datum: TAG, name: 'Dauerlauf', uebungen: [{ uebung: 'laufen', saetze: [{ wdh: 1800 }] }], uhr: [{ min: 30, km: 5, puls: 150, hoch: 171, hf: Array(30).fill(150), art: 'lauf' }] });
  fs.writeFileSync(path.join(z, 'gym-daten/training.json'), JSON.stringify(await verschluessle('training', t, {}, key))); assert.match(lauf(z, 'lies').text, /Dauerlauf: 30 Min, 5 km, 6:00 \/km, Puls 150, höchster 171, Soll Zone 2.*Minuten in Zone 1–5/);
  assert.match(lauf(z, 'probe', { plan: [{ op: 'saetze', einheit: 'dauerlauf', uebung: 'laufen', zone: 7, tempo: '6,30' }] }).text, /zone ist 1 bis 5[^]*tempo als/); assert.match(lauf(z, 'probe', { plan: [{ op: 'saetze', einheit: 'dauerlauf', uebung: 'laufen', zone: 2, tempo: '6:30', km: 5 }] }).text, /in Ordnung/);
});
