// iPhone in WebKit als App vom Home-Bildschirm (braucht WebKitWebDriver und Xvfb, sonst übersprungen).
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import assert from 'node:assert/strict';
import { starte, VERFUEGBAR } from './webkit.mjs';
import { alles, sechsZiele, uhrLaeufe, TAG, plus, dash } from './platzhalter.mjs';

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

test('WebKit: Karten und Werte öffnen mit dem Finger Details, auch bei Doppeltipp', { skip: !VERFUEGBAR, timeout: 90e3 }, async () => {
  const t = await starte(), zu = async () => { for (let i = 0; i < 4 && await t.js('return document.querySelectorAll(".schleier:not(.geht)").length'); i++) await t.tipp('.schleier:not(.geht) [data-zu]'); };
  const offen = () => t.js('return [...document.querySelectorAll(".schleier:not(.geht) .blatt")].map(b => b.querySelector("h2").textContent)');
  try {
    await t.fahre(daten());
    for (const [seite, sel, titel] of [['heute', '#h-held h2', /./], ['heute', '#h-rat button[data-id="Ziehen|7"]', /Ziehen/], ['fortschritt', '#f-oben .kpis button', /Serie/], ['fortschritt', '#f-rechts .balken button', /Drücken/], ['fortschritt', '#f-serie h2', /Serie/], ['fortschritt', '#f-serie button.kz', /Woche/], ['fortschritt', '#f-links .laufbalken button', /Woche/], ['plan', '#plan .karte h2', /./]]) {
      await t.tipp(`#leiste [data-wert=${seite}]`); await t.tipp(sel, 0);
      const l = await offen(); assert.equal(l.length, 1, sel + ' öffnet ' + l); assert.match(l[0], titel);
      if (bild && sel === '#f-serie button.kz') await t.bild(bild + '/wk_tag.png'); if (bild && sel === '#f-oben .kpis button') await t.bild(bild + '/wk_serie.png');
      await zu();
    }
    // Zweimal schnell hintereinander: genau ein Fenster, und es bleibt offen
    await t.tipp('#leiste [data-wert=fortschritt]'); await t.doppelt('#f-oben .kpis button'); assert.deepEqual(await offen(), ['Serie']); await zu();
    if (bild) await t.bild(bild + '/wk_fort.png');
    assert.deepEqual(await t.fehler(), []);
  } finally { await t.zu(); }
});

test('WebKit: Läufe mit Details, Diagrammen und Weg zum Beep-Ziel', { skip: !VERFUEGBAR, timeout: 90e3 }, async () => {
  const t = await starte(), d = daten(), u = uhrLaeufe(TAG, plus); d.daten.training.einheiten.push(...u.einheiten); d.daten.training.sport.push(...u.sport); d.daten.ziele.ziele[0].ziel = 11;
  const zu = async () => { for (let i = 0; i < 4 && await t.js('return document.querySelectorAll(".schleier:not(.geht)").length'); i++) await t.tipp('.schleier:not(.geht) [data-zu]'); };
  try {
    await t.fahre(d); await t.tipp('#leiste [data-wert=fortschritt]');
    assert.match(await t.sichtbar('#f-laeufe'), /Neuer Bestwert[^]*Weg zum Beep-Test[^]*Hockey-Spiele/);
    if (bild) { await t.js('document.querySelector("#f-laeufe").scrollIntoView()'); await t.bild(bild + '/wk_laeufe.png'); }
    await t.tipp('#f-laeufe [data-akt=lauf]', 0); assert.match(await t.sichtbar('.blatt'), /Intervalle[^]*|Strecke/); if (bild) await t.bild(bild + '/wk_lauf.png'); await zu();
    await t.tipp('#f-laeufe [data-was=beepweg]'); assert.match(await t.sichtbar('.blatt'), /Level 11/); if (bild) await t.bild(bild + '/wk_beep.png'); await zu();
    await t.tipp('#f-laeufe [data-was=spiele]'); assert.match(await t.sichtbar('.blatt'), /Alle Spiele/); if (bild) await t.bild(bild + '/wk_spiele.png'); await zu();
    assert.equal(await t.js('return document.documentElement.scrollWidth <= window.innerWidth'), true, 'nichts ragt seitlich raus');
    assert.deepEqual(await t.fehler(), []);
  } finally { await t.zu(); }
});

test('WebKit: „Fürs Hockey“ zeigt in 3D die neuen Bewegungen, sie laufen und der Satz passt', { skip: !VERFUEGBAR, timeout: 150e3 }, async () => {
  const t = await starte(), d = daten(); delete d.geraet.kein3d;
  try {
    await t.fahre(d);
    for (const [uebung, name] of [['bankdruecken', 'Block mit beiden Händen'], ['goblet_squat', 'Abwehrhaltung'], ['ausfallschritte', 'Schiebepass'], ['seitspruenge', 'Drehen und mitsprinten'], ['hammercurls', 'Pass stoppen']]) {
      await t.js('return import("./js/uebungsblatt.js").then(m => { window.__blatt = m.zeigeUebung(arguments[0]); return true; })', uebung);
      await t.warte(600); await t.tipp('.blatt [data-feld="1"]'); await t.warte(3500);
      assert.match(await t.sichtbar('.blatt .feldsatz'), new RegExp(name), uebung);
      assert.equal(await t.js('return !!document.querySelector(".blatt .vorfuehrung.drei canvas")'), true, uebung + ': 3D');
      // Zwei Bildschirmfotos nacheinander: die Figur muss sich bewegt haben (ein WebGL-Canvas lässt sich selbst nicht auslesen)
      const foto = async n => { const f = `${os.tmpdir()}/wk_${uebung}_${n}.png`; await t.bild(f); return fs.readFileSync(f).toString('base64'); }, eins = await foto(1); await t.warte(600); assert.notEqual(await foto(2), eins, uebung + ' bewegt sich');
      assert.equal(await t.js('const b = document.querySelector(".blatt"); return b.scrollWidth <= b.clientWidth'), true, uebung + ': nichts ragt seitlich raus');
      if (bild) await t.bild(bild + '/wk_hockey_' + uebung + '.png');
      await t.js('window.__blatt.zu(); return true'); await t.warte(500);
    }
    // Dasselbe mitten im Training, über den Knopf „Hockey“ (heute steht Ziehen an, erste Übung Klimmzüge)
    await t.tipp('[data-akt=los]'); await t.tipp('[data-akt=ehAufEnde]'); await t.tipp('[data-akt=ehFeld]'); await t.warte(3000);
    assert.match(await t.sichtbar('.hockeysatz'), /Schlenzer/); if (bild) await t.bild(bild + '/wk_hockey_training.png');
    assert.deepEqual(await t.fehler(), []);
  } finally { await t.zu(); }
});
