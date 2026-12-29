// iPhone in WebKit als App vom Home-Bildschirm (braucht WebKitWebDriver und Xvfb, sonst übersprungen).
import test from 'node:test';
import fs from 'node:fs';
import os from 'node:os';
import assert from 'node:assert/strict';
import { spawn, execSync } from 'node:child_process';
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

// ── Sprach-Trainer ────────────────────────────────────────
const da = p => { try { execSync(`command -v ${p}`, { stdio: 'ignore' }); return true; } catch { return false; } };
/** Stumme Tonausgabe, deren Klang man mitschneiden kann (PulseAudio mit „Null“-Lautsprecher). */
function lautsprecher() {
  if (!da('pulseaudio') || !da('parec')) return null;
  process.env.XDG_RUNTIME_DIR = fs.mkdtempSync(os.tmpdir() + '/gym-ton-');
  execSync('pulseaudio --start --exit-idle-time=-1 -n --load="module-null-sink sink_name=aus" --load=module-native-protocol-unix', { stdio: 'ignore' });
  return {
    aufnehmen(datei) { const p = spawn('parec', ['-d', 'aus.monitor', '--format=s16le', '--rate=16000', '--channels=1', '--latency-msec=20', datei], { stdio: 'ignore' }); return () => { p.kill(); const b = fs.readFileSync(datei); return new Int16Array(b.buffer, b.byteOffset, b.length >> 1); }; },
    zu() { try { execSync('pulseaudio --kill', { stdio: 'ignore' }); } catch { /* schon weg */ } },
  };
}
/** Wann setzt in der Aufnahme nach einer Stille etwas ein (Sekunden)? */
function einsaetze(pcm) {
  const aus = []; let still = 1e9;
  for (let i = 0; i + 80 <= pcm.length; i += 80) { let m = 0; for (let k = i; k < i + 80; k++) m = Math.max(m, Math.abs(pcm[k])); if (m > 500) { if (still >= 16) aus.push(i / 16000); still = 0; } else still++; }
  return aus;
}
const lade = t => t.js('import("./js/ansage.js").then(m => window.__ton = m)');
const spur = t => t.js('const x = window.__ton?.spion(); return x && { titel: x.titel, laeuft: x.laeuft, fehlt: x.fehlt, stelle: x.stelle, schloss: x.schloss }');
const bisTon = async t => { for (let i = 0; i < 60; i++) { const x = await spur(t); if (x?.laeuft && x.stelle > .2) return x; await t.warte(200); } assert.fail('kein Ton: ' + JSON.stringify(await spur(t))); };

test('WebKit: Beep-Test mit dem Finger starten, die hörbaren Pieptöne liegen auf ±0,2 s richtig', { skip: !VERFUEGBAR, timeout: 100e3 }, async () => {
  const box = lautsprecher(), t = await starte();
  try {
    await t.fahre(daten()); await lade(t);
    await t.tipp('#leiste [data-wert=fortschritt]'); await t.tipp('.zielkarte[data-id=ziel-beep]'); await t.tipp('.blatt [data-akt=beeptest]');
    if (bild) await t.bild(bild + '/wk_beep_vor.png');
    const stopp = box?.aufnehmen(process.env.XDG_RUNTIME_DIR + '/beep.raw');
    await t.tipp('.beepblatt [data-los]'); const a = await bisTon(t), uhrA = Date.now(); assert.equal(a.fehlt, false);
    await t.warte(29000); const b = await spur(t);
    assert.ok(Math.abs((b.stelle - a.stelle) - (Date.now() - uhrA) / 1000) < .3, 'die Spur läuft so schnell wie die Uhr');
    assert.match(await t.sichtbar('.beeplauf'), /Stufe\s*1.*Bahn 3 von 7.*8,5 km\/h/s); if (bild) await t.bild(bild + '/wk_beep_lauf.png');
    if (stopp) {
      // Ab dem langen Startton: nach 72/8,5 = 8,471 s und 16,941 s die ersten beiden Bahnen; davor zählt die Stimme im Sekundentakt
      const e = einsaetze(stopp()), bahn = 72 / 8.5, start = e.find(x => [1, 2].every(n => e.some(y => Math.abs(y - x - n * bahn) <= .2)));
      assert.ok(start != null, 'Startton, erste und zweite Bahn im Abstand von 8,47 s: ' + e.map(x => x.toFixed(2)));
      for (const n of [3, 2, 1]) assert.ok(e.some(y => Math.abs(y - start + n) <= .2), `„${n}“ vor dem Start`);
    }
    await t.tipp('.beepblatt [data-stopp]'); assert.match(await t.sichtbar('.gross-zahl'), /Stufe 1, Bahn 1/); if (bild) await t.bild(bild + '/wk_beep_ende.png');
    await t.tipp('.beepblatt [data-ein]'); assert.equal(await t.js('return JSON.parse(localStorage.getItem("gym.daten.training")).tests.at(-1).name'), 'Beep-Test');
    assert.deepEqual(await t.fehler(), []);
  } finally { await t.zu(); box?.zu(); }
});

test('WebKit: Ansagen beim Lauf und in der Pause, App-Wechsel, Modus „Bildschirm aus“', { skip: !VERFUEGBAR, timeout: 100e3 }, async () => {
  const box = lautsprecher(), t = await starte();
  // WebKitGTK kennt die Audio-Sitzung des iPhones nicht: mitschreiben, was die App dort einstellen würde
  const sitzung = 'window.__art = []; Object.defineProperty(navigator, "audioSession", { configurable: true, value: { set type(v) { __art.push(v); }, get type() { return __art.at(-1) ?? "auto"; } } })';
  const weg = v => t.js('window.__weg = arguments[0]; Object.defineProperty(document, "hidden", { configurable: true, get: () => window.__weg }); document.dispatchEvent(new Event("visibilitychange"))', v);
  const tag = e => { const d = daten(); d.daten.plan.tage = [{ id: TAG, einheit: e }]; return d; };
  try {
    for (const schloss of [false, true]) {
      const d = tag('intervalle'); d.geraet.ansagenSchloss = schloss;
      await t.fahre(d); await t.js(sitzung); await lade(t);
      await t.tipp('#leiste [data-wert=heute]'); await t.tipp('[data-akt=los]'); await t.tipp('[data-akt=ehAufEnde]');
      if (bild) await t.bild(bild + `/wk_lauf_vor${schloss ? '_schloss' : ''}.png`);
      await t.tipp('[data-akt=ehUhr]'); const x = await bisTon(t);
      assert.deepEqual([x.titel, x.schloss, x.fehlt], ['4×4-Intervalle', schloss, false]);
      assert.equal(await t.js('return __art.at(-1)'), schloss ? 'playback' : 'ambient');
      await t.tipp('[data-akt=ehUhrVor]'); const v = await bisTon(t); assert.ok(v.stelle >= 9.5 && v.stelle < 14, 'Uhr übersprungen, Ton auch: ' + v.stelle);
      // App-Wechsel: iOS hält den Ton an (nur „Mit Musik“), die Uhr läuft weiter
      await weg(true); if (!schloss) await t.js('__ton.halte()'); await t.warte(3000); await weg(false); await t.warte(600);
      const z = await bisTon(t), rest = await t.sichtbar('.uhrzahl');
      const m = /(\d+):(\d\d)/.exec(rest), sek = 250 - (Number(m[1]) * 60 + Number(m[2]));
      assert.ok(Math.abs(z.stelle - sek) <= 1.2, `nach der Rückkehr an der Stelle der Uhr: Ton ${z.stelle.toFixed(1)}, Uhr ${sek}`);
      if (bild && !schloss) await t.bild(bild + '/wk_lauf.png');
      await t.tipp('[data-akt=ehUhrEnde]'); assert.equal(await spur(t), null);
      assert.deepEqual(await t.fehler(), []);
    }
    const d = tag('push'); d.geraet.ansagenSchloss = true;
    await t.fahre(d); await t.js(sitzung); await lade(t);
    await t.tipp('#leiste [data-wert=heute]'); await t.tipp('[data-akt=los]'); await t.tipp('[data-akt=ehAufEnde]'); await t.tipp('[data-akt=ehSatzFertig]');
    const p = await bisTon(t); assert.deepEqual([p.titel, p.schloss], ['Pause', false]);
    assert.equal(await t.js('return __art.at(-1)'), 'ambient', 'im Krafttraining läuft die Musik weiter');
    if (bild) await t.bild(bild + '/wk_pause.png');
    await t.fahre(daten()); await t.tipp('#leiste [data-wert=heute]'); await t.tipp('[data-akt=einstellungen]'); if (bild) await t.bild(bild + '/wk_einstellungen.png');
    await t.tipp('[data-anstest]');
    assert.deepEqual(await t.fehler(), []);
  } finally { await t.zu(); box?.zu(); }
});
