// iPhone in WebKit als App vom Home-Bildschirm (braucht WebKitWebDriver und Xvfb, sonst übersprungen).
import test from 'node:test';
import assert from 'node:assert/strict';
import { starte, VERFUEGBAR } from './webkit.mjs';
import { alles, sechsZiele, TAG, plus, dash } from './platzhalter.mjs';

const daten = () => { const a = alles(); a.daten.ziele = { ziele: sechsZiele(), prioritaeten: [] }; a.daten.koerper = { werte: [], profil: [{ id: 'reichhoehe', wert: 230 }] }; return { daten: a.daten, geraet: { dash, kein3d: true } }; };
const bild = process.env.BILDER;

test('WebKit: die sechs Ziele stehen unter Fortschritt und öffnen Details', { skip: !VERFUEGBAR, timeout: 90e3 }, async () => {
  const t = await starte();
  try {
    await t.fahre(daten()); await t.tipp('#leiste [data-wert=fortschritt]');
    for (const n of ['Beep-Test', 'Dunken', 'Ausdauer', 'Sprungkraft', 'Muskeln', 'Schnelligkeit']) assert.match(await t.sichtbar('.zielkarte b.eine'), new RegExp(n));
    if (bild) await t.bild(bild + '/wk_ziele.png');
    await t.tipp('.zielkarte[data-id=ziel-dunk]'); assert.match(await t.sichtbar('.blatt'), /Korb[^]*Reichhöhe/); if (bild) await t.bild(bild + '/wk_dunk.png');
    await t.tipp('.blatt [data-zu]'); await t.tipp('.zielkarte[data-id=ziel-muskeln]'); assert.match(await t.sichtbar('.blatt'), /Sätze pro Woche/); if (bild) await t.bild(bild + '/wk_muskeln.png');
    assert.deepEqual(await t.fehler(), []);
  } finally { await t.zu(); }
});

test('WebKit: „Live reden“ erklärt sich, kopiert mit echtem Tipp in die Zwischenablage und öffnet den Chat', { skip: !VERFUEGBAR, timeout: 90e3 }, async () => {
  const t = await starte(), stumm = 'window.__auf = []; HTMLAnchorElement.prototype.click = function () { window.__auf.push(this.href); };';
  try {
    await t.fahre(daten()); await t.tipp('#leiste [data-wert=trainer]'); await t.tipp('[data-akt=liveReden]');
    assert.match(await t.sichtbar('.blatt'), /claude\.ai\/chat/); if (bild) await t.bild(bild + '/wk_live_ohne.png');
    const d = daten(); d.geraet.chatLink = 'https://claude.ai/chat/abc-123';
    await t.fahre(d); await t.js(stumm); await t.tipp('#leiste [data-wert=trainer]'); await t.tipp('[data-akt=liveReden]');
    await t.warte(400);
    assert.deepEqual(await t.js('return window.__auf'), ['https://claude.ai/chat/abc-123']);
    assert.match(await t.sichtbar('#meldung'), /Zusammenfassung kopiert – im Chat einfügen/); if (bild) await t.bild(bild + '/wk_live.png');
    assert.deepEqual(await t.fehler(), []);
  } finally { await t.zu(); }
});
