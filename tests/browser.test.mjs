// Die App im echten Browser: iPhone und iPad, ohne Netz, mit nachgebautem GitHub, gebremst. Nur erfundene Daten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { server, seite, starteBrowser, FalschesGitHub } from './hilfen.mjs';
import { alles, training, trainer, dash, ZEIT, TAG, plus, sechsZiele, uhrLaeufe } from './platzhalter.mjs';
import { leiteGym, leiteGesundheit, verschluessle, entschluessle } from '../js/krypto.js';

const IPHONE = { groesse: [393, 852], touch: true, rand: { top: 59, bottom: 34, left: 0, right: 0 } }, KLEIN = { ...IPHONE, groesse: [375, 667], rand: { top: 20, bottom: 0, left: 0, right: 0 } }, IPAD = { groesse: [1180, 820], touch: true, rand: { top: 24, bottom: 20, left: 0, right: 0 } }, HOCH = { ...IPAD, groesse: [820, 1180] }, PRO = { ...IPAD, groesse: [1366, 1024] };
const PW = 'nur-ein-test-passwort', GPW = 'anderes-test-passwort', REPO = 'rubexskill/zentrale';
let web, b;
test.before(async () => { [web, b] = await Promise.all([server(), starteBrowser()]); });
test.after(async () => { await b.close(); web.zu(); });

const w = async (s, ms = 500, echt = 60) => { await s.clock.runFor(ms); await s.waitForTimeout(echt); };
const k = async (s, sel, ms = 500) => { assert.ok(await s.evaluate(x => { const e = [...document.querySelectorAll(x)].filter(y => y.getClientRects().length).at(-1); e?.click(); return !!e; }, sel), 'nicht da: ' + sel); await w(s, ms); };
const text = (s, sel) => s.evaluate(x => [...document.querySelectorAll(x)].filter(y => y.getClientRects().length).map(y => y.textContent).join(' | '), sel);
const setze = (s, sel, v) => s.evaluate(([q, v]) => { const e = [...document.querySelectorAll(q)].at(-1); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); }, [sel, v]);
const daten = (s, n) => s.evaluate(n => JSON.parse(localStorage.getItem('gym.daten.' + n)), n);
const auf = async (g = IPHONE, mehr = {}) => { const a = alles(), s = await seite(b, web.url, { ...g, zeit: ZEIT, blur: false, ...a, ...mehr, geraet: { ...a.geraet, kein3d: true, ...mehr.geraet } }); await w(s, 400); return s; };
/** Heute steht Push fest im Plan, egal welcher Tag es ist. */
const push = (t = TAG) => { const a = alles(); a.daten.plan.tage = [{ id: t, einheit: 'push' }]; return { daten: a.daten }; };
const zu = async s => { assert.deepEqual(s.fehler, []); await s.context().close(); };
const bis = async (s, f, was) => { for (let i = 0; i < 60; i++) { if (await f()) return; await w(s, 700, 80); } assert.fail('kam nicht: ' + was); };
const par = { concurrency: 3 };
/** Untertests nebeneinander laufen lassen und alle abwarten. */
const gruppe = (name, f) => test(name, par, async t => { const l = []; await f({ test: (n, g) => l.push(t.test(n, { timeout: 60e3 }, g)) }); await Promise.all(l); });

gruppe('Oberfläche', async t => {
  for (const [name, g] of Object.entries({ iPhone: IPHONE, 'iPhone SE': KLEIN, iPad: IPAD, 'iPad hoch': HOCH, 'iPad Pro': PRO })) for (const voll of [true, false])
    t.test(`${name}${voll ? '' : ', ganz leer'}: alle Seiten ohne Fehler, nichts ragt heraus, Knöpfe groß genug`, async () => {
      const s = voll ? await auf(g) : await seite(b, web.url, { ...g, zeit: ZEIT, blur: false });
      for (const x of ['heute', 'plan', 'fortschritt', 'trainer']) {
        await k(s, `#leiste [data-wert=${x}]`);
        const p = await s.evaluate(id => {
          const el = document.getElementById(id), aus = [];
          if (el.scrollWidth > el.clientWidth + 1) aus.push(`${id} ist zu breit: ${el.scrollWidth} > ${el.clientWidth}`);
          for (const e of document.querySelectorAll(`#${id} *, #leiste *`)) {
            const r = e.getBoundingClientRect(); if (!r.width || e.closest('svg,canvas,.held,.filter,.fig')) continue;
            if (r.right > innerWidth + 1 || r.left < -1) aus.push(`ragt heraus: ${e.className || e.tagName} ${Math.round(r.left)}–${Math.round(r.right)}`);
            if (e.matches('button,a') && !e.closest('.reiter') && (r.height < 43.5)) aus.push(`zu klein: ${e.textContent.trim().slice(0, 20)} ${Math.round(r.height)}`);
          }
          return [...new Set(aus)];
        }, x);
        assert.deepEqual(p, [], `${name} ${x}`);
      }
      await zu(s);
    });
});

/** Mit dem Finger ziehen */
const ziehe = async (s, x, y, dy) => { const c = await s.context().newCDPSession(s), p = (type, yy) => c.send('Input.dispatchTouchEvent', { type, touchPoints: yy == null ? [] : [{ x, y: yy }] }); await p('touchStart', y); for (let i = 1; i <= 8; i++) await p('touchMove', y + dy * i / 8); const o = await s.evaluate(() => [scrollY, document.querySelector('#app').getBoundingClientRect().top]); await p('touchEnd'); return o; };

gruppe('Feinschliff', async t => {
  for (const [name, voll, kurz] of [['iPhone', IPHONE, 59], ['iPad quer', IPAD, 24], ['iPad hoch', HOCH, 32]]) t.test(`${name}: iOS-Streifen unten, Leiste sitzt ganz unten, nichts wackelt`, async () => {
    const [br, ho] = voll.groesse, s = await auf({ ...voll, groesse: [br, ho - kurz], schirm: [Math.min(br, ho), Math.max(br, ho)], alsApp: true });
    const lage = () => s.evaluate(() => { const l = document.querySelector('#leiste').getBoundingClientRect(); return { unten: Math.round(l.bottom), fenster: innerHeight, luecke: document.documentElement.classList.contains('luecke'), farbe: getComputedStyle(document.documentElement).backgroundColor, app: document.querySelector('#app').offsetHeight, html: document.documentElement.offsetHeight, y: scrollY }; });
    const a = await lage(); assert.equal(a.luecke, true); assert.equal(a.unten, ho - kurz); assert.equal(a.html, ho, 'so hoch wie der Bildschirm, damit iOS das Fenster vergrößert'); assert.equal(a.farbe, 'rgb(15, 16, 18)'); assert.equal(a.y, 0);
    for (const [y, d] of [[ho - 30, -300], [300, 400], [300, -400]]) for (const o of [await ziehe(s, br > 700 ? 40 : 60, y > ho - 100 ? ho - kurz - 25 : y, d)]) assert.deepEqual(o, [0, 0], 'die Seite selbst bleibt stehen');
    await s.setViewportSize({ width: br, height: ho }); await w(s, 600, 200); const z = await lage(); assert.equal(z.luecke, false); assert.equal(z.unten, ho); assert.equal(z.app, ho); await zu(s);
  });
  for (const [name, g] of Object.entries({ iPhone: IPHONE, 'iPhone SE': KLEIN, 'iPad hoch': HOCH, iPad: IPAD })) t.test(`${name}: Mikro mittig, Figur in der Kachel, gerade Linien, volle Namen, Platz über der Leiste`, async () => {
    const s = await auf(g), r = await s.evaluate(() => {
      const q = x => document.querySelector(x).getBoundingClientRect(), k = q('.sagkreis'), m = q('.sagkreis svg'), h = q('.held'), f = q('.heldbild'), e = document.querySelector('#heute'); e.scrollTop = 1e6;
      const letzte = [...e.children].filter(x => !x.hidden && x.getClientRects().length).map(x => x.getBoundingClientRect().bottom).reduce((a, b) => Math.max(a, b)), z = [...document.querySelectorAll('.uezeile')];
      return { mikro: [k.x + k.width / 2 - m.x - m.width / 2, k.y + k.height / 2 - m.y - m.height / 2], figur: [f.left - h.left, h.right - f.right, f.top - h.top, h.bottom - f.bottom], unten: e.getBoundingClientRect().bottom - letzte, rund: z.map(x => getComputedStyle(x).borderRadius + getComputedStyle(x).boxShadow), linie: z.slice(1).map(x => getComputedStyle(x, '::before').height), namen: [...document.querySelectorAll('.name')].filter(x => x.scrollHeight > x.clientHeight + 1 || x.scrollWidth > x.clientWidth + 1).map(x => x.textContent) };
    });
    assert.ok(r.mikro.every(x => Math.abs(x) < .6), `Mikro ${r.mikro}`); assert.ok(r.figur.every(x => x >= 0), `Figur ${r.figur}`); assert.ok(r.unten >= 27, `unten ${r.unten}`); assert.ok(r.rund.length && r.rund.every(x => x === '0pxnone')); assert.ok(r.linie.every(x => x === '1px')); assert.deepEqual(r.namen, []); await zu(s);
  });
});

gruppe('Training', async t => {
  t.test('ganzer Ablauf: Aufwärmen, Sätze, leicht/hart, Timer, Neuladen, Abschluss', async () => {
    const s = await auf(IPHONE, push()); await k(s, '[data-akt=los]'); await k(s, '.aufzl .auftext', 100); await k(s, '[data-akt=ehAufEnde]');
    while (/Aufwärmsatz/.test(await text(s, '.eh-fuss'))) { await k(s, '[data-akt=ehSatzFertig]', 50); await k(s, '[data-akt=ehPauseWeg]', 50); }
    await k(s, '[data-feld=kg][data-akt=ehPlus]', 50); await k(s, '[data-feld=wdh][data-akt=ehMinus]', 50);
    const l0 = JSON.parse(await s.evaluate(() => localStorage.getItem('gym.geraet.laeuft'))), n0 = l0.uebungen[0].saetze.filter(x => !x.art);
    assert.ok(n0.every(x => x.kg === n0[0].kg), 'folgende Sätze ziehen mit');
    await k(s, '[data-akt=ehSatzFertig]', 100);
    assert.match(await text(s, '.pausenzahl'), /2:(30|29)/); await k(s, '[data-akt=ehPlus30]', 100); assert.match(await text(s, '.pausenzahl'), /[23]:(00|59)/);
    await k(s, '.wie [data-g=h]', 100); assert.equal(await s.getAttribute('.wie [data-g=h]', 'aria-pressed'), 'true');
    // App weg und wieder da: genau hier geht es weiter
    await s.reload(); await w(s, 600, 200); assert.ok(await s.isVisible('.eh .pausenzahl')); assert.match(await text(s, '.eh-name h2'), /Bankdrücken/);
    await w(s, 185e3); assert.match(await text(s, '.eh-fuss'), /Weiter mit Satz 2/);
    await k(s, '[data-akt=ehPauseWeg]'); await k(s, '[data-akt=ehSatzFertig]', 100);
    await k(s, '[data-akt=ehKlein]'); await bis(s, () => s.isVisible('.laeuft'), 'Training läuft'); await k(s, '[data-akt=weiter]');
    await k(s, '[data-akt=ehMenue]', 400); await s.evaluate(() => [...document.querySelectorAll('.menue button')].find(x => x.textContent === 'Training beenden').click()); await w(s, 400); await k(s, '.menue [data-i="0"]'); await w(s, 600);
    assert.match(await text(s, '.blatt.ergebnis'), /Nächstes Mal/);
    const e = (await daten(s, 'training')).einheiten.at(-1); assert.equal(e.datum, TAG); assert.equal(e.uebungen[0].saetze.filter(x => !x.art).length, 2); assert.equal(e.uebungen[0].saetze.find(x => !x.art).g, 'h');
    await k(s, '.blatt [data-zu]'); assert.match(await text(s, '#h-held'), /geschafft/i); await zu(s);
  });
  t.test('Supersatz wechselt ab, Pause erst nach der Runde', async () => {
    const s = await auf(IPHONE, push()); await k(s, '[data-akt=los]'); await k(s, '.eh-balken [data-i="2"]'); assert.match(await text(s, '.eh-super'), /Seitheben/);
    await k(s, '[data-akt=ehSatzFertig]', 100); assert.match(await text(s, '.eh-name h2'), /Seitheben/); assert.equal(await s.locator('.pausenzahl').count(), 0);
    await k(s, '[data-akt=ehSatzFertig]', 100); assert.match(await text(s, '.eh-name h2'), /Fliegende/); assert.ok(await s.isVisible('.pausenzahl')); await zu(s);
  });
  t.test('Tauschen, Scheiben, Kürzer, Verwerfen mit Rückgängig', async () => {
    const s = await auf(IPHONE, push()); await k(s, '[data-akt=los]'); await k(s, '[data-akt=ehAufEnde]'); await k(s, '[data-akt=ehScheiben]'); assert.ok(await s.isVisible('.hantelbild')); await k(s, '.blatt [data-zu]');
    await k(s, '[data-akt=ehTausch]'); await s.evaluate(() => document.querySelector('.treffer [data-id]').click()); await w(s, 500); assert.ok(!/^Bankdrücken$/.test(await text(s, '.eh-name h2')));
    const menue = async t => { await k(s, '[data-akt=ehMenue]', 400); await s.evaluate(t => [...document.querySelectorAll('.menue button')].find(x => x.textContent === t).click(), t); await w(s, 500); };
    await menue('Kürzer (30 Min)'); const l = JSON.parse(await s.evaluate(() => localStorage.getItem('gym.geraet.laeuft'))); assert.ok(l.uebungen.length < 6);
    await menue('Verwerfen'); assert.equal(await s.evaluate(() => localStorage.getItem('gym.geraet.laeuft')), null); await k(s, '#meldung button'); assert.ok(await s.isVisible('.eh')); await zu(s);
  });
});

gruppe('Ausdauer', async t => {
  const lauf = (einheit = 'intervalle') => { const a = push(); a.daten.plan.tage[0].einheit = einheit; return a; }, start = async (g, e) => { const s = await auf(g, lauf(e)); await k(s, '[data-akt=los]'); await k(s, '[data-akt=ehAufEnde]'); return s; };
  t.test('Intervall-Uhr: läuft durch, übersteht Neuladen und Hintergrund, hakt ab', async () => {
    const s = await start(IPHONE); assert.match(await text(s, '.eh-fuss'), /Intervall-Uhr starten/); await k(s, '[data-akt=ehUhr]', 100); assert.match(await text(s, '.uhrtext'), /Gleich los.*Danach schnell/);
    await k(s, '[data-akt=ehUhrVor]', 300); assert.match(await text(s, '.uhrtext'), /Schnell/); await w(s, 60e3); assert.match(await text(s, '.uhrzahl'), /^(2:59|3:00)$/);
    await k(s, '[data-akt=ehUhrHalt]', 100); const z = await text(s, '.uhrzahl'); await w(s, 30e3); assert.equal(await text(s, '.uhrzahl'), z, 'angehalten bleibt angehalten'); await k(s, '[data-akt=ehUhrHalt]', 100);
    await s.reload(); await w(s, 600, 200); assert.match(await text(s, '.uhrtext'), /Runde 1 von 4/); await w(s, 185e3); assert.match(await text(s, '.uhrtext'), /Pause/);
    // Lange im Hintergrund: beim Zurückkommen stimmt alles
    await s.clock.fastForward(300e3); await w(s, 600); assert.match(await text(s, '.uhrtext'), /Runde [23] von 4/); await s.clock.fastForward(1500e3); await w(s, 700); assert.match(await text(s, '.eh-fuss'), /Wie war der Lauf/);
    await k(s, '.wie [data-g=p]', 100); await k(s, '[data-akt=ehFertig]', 700); assert.match(await text(s, '.blatt.ergebnis'), /Min gelaufen/);
    const e = (await daten(s, 'training')).einheiten.at(-1); assert.deepEqual(e.uebungen[0].saetze.map(x => [x.wdh, x.g]), Array(4).fill([240, 'p'])); await zu(s);
  });
  t.test('Dauerlauf beenden zählt die gelaufene Zeit, Karte im Fortschritt', async () => {
    const s = await start(IPHONE, 'dauerlauf'); await k(s, '[data-akt=ehUhr]', 100); await k(s, '[data-akt=ehUhrVor]', 100); await w(s, 600e3); await k(s, '[data-akt=ehUhrEnde]', 300); await k(s, '[data-akt=ehFertig]', 700);
    assert.ok(Math.abs((await daten(s, 'training')).einheiten.at(-1).uebungen[0].saetze[0].wdh - 600) < 5); await k(s, '.blatt [data-zu]'); await k(s, '#leiste [data-wert=fortschritt]'); assert.match(await text(s, '#fortschritt'), /Diese Woche: 10 Min gelaufen/); await zu(s);
  });
  t.test('Quellen und Position', async () => {
    const s = await auf(); await k(s, '#leiste [data-wert=plan]'); await k(s, '.belege [data-id=engel18]'); assert.match(await text(s, '.blatt'), /577 Sportler/); assert.match(await s.getAttribute('.blatt a.knopf', 'href'), /^https:\/\/pmc/); await k(s, '.blatt [data-zu]');
    await k(s, '[data-akt=position]'); await k(s, '[data-pos=sturm]'); assert.equal((await daten(s, 'plan')).regeln.position, 'sturm'); await k(s, '.blatt [data-zu]'); assert.match(await text(s, '.posknopf'), /Sturm/); await zu(s);
  });
});

gruppe('Eintragen und Planen', async t => {
  t.test('Sag’s einfach: Satz, Spiel, Rest an Claude, Rückgängig', async () => {
    const s = await auf(), vor = (await daten(s, 'training')).einheiten.length; await k(s, '[data-akt=sagsEinfach]');
    assert.ok(await s.evaluate(() => document.activeElement.matches('.sagfeld')), 'Tastatur geht direkt auf');
    await setze(s, '.sagfeld', 'Bankdrücken 45 kg × 6, Sonntag Spiel um 11 Uhr und die Schulter zwickt etwas'); await w(s, 100); assert.match(await text(s, '.sagvorschau'), /45 kg × 6.*Spiel.*Geht an Claude/s);
    await k(s, '[data-los]'); assert.equal((await daten(s, 'training')).einheiten.length, vor + 1); assert.ok((await daten(s, 'plan')).spiele.some(x => x.datum === plus(TAG, 6) && x.zeit === '11:00')); assert.equal((await daten(s, 'inbox')).eintraege[0].text, 'die Schulter zwickt etwas');
    await k(s, '#meldung button'); assert.equal((await daten(s, 'training')).einheiten.length, vor); assert.equal((await daten(s, 'plan')).spiele.length, 1); assert.equal((await daten(s, 'inbox')).eintraege.length, 0); await zu(s);
  });
  t.test('Plan: Spiel verschiebt Beine, Einheit bearbeiten, Prioritäten ziehen', async () => {
    const s = await auf(); await k(s, '#leiste [data-wert=plan]'); const beine = () => s.evaluate(() => [...document.querySelectorAll('.tagliste')][0].innerText);
    assert.match(await beine(), /Mi\s+10\.\s+Beine/); await k(s, '[data-akt=spielNeu]'); await setze(s, '.blatt [name=datum]', plus(TAG, 3)); await k(s, '[data-fertig]');
    assert.ok(!/Mi\s+10\.\s+Beine/.test(await beine()), 'keine schweren Beine am Tag vor dem Spiel');
    await k(s, '[data-akt=einheitBearbeiten][data-id=beine]'); await k(s, '.bauf'); await k(s, '[data-k=saetze][data-r="1"]'); const p = await daten(s, 'plan'); assert.equal(p.beispiel, false); assert.equal(p.einheiten[1].uebungen.at(-1).saetze, 4);
    await k(s, '.bmehr [data-weg]'); assert.equal((await daten(s, 'plan')).einheiten[1].uebungen.length, 5); await k(s, '#meldung button'); assert.equal((await daten(s, 'plan')).einheiten[1].uebungen.length, 6); await k(s, '.blatt [data-zu]');
    await s.locator('.prios').scrollIntoViewIfNeeded(); const g = await s.locator('.priozl .griff').first().boundingBox(); await s.mouse.move(g.x + 20, g.y + 20); await s.mouse.down(); await s.mouse.move(g.x + 20, g.y + 60, { steps: 3 }); await s.mouse.move(g.x + 20, g.y + 90, { steps: 3 }); await s.mouse.up(); await w(s, 400);
    assert.deepEqual((await daten(s, 'ziele')).prioritaeten.map(x => x.id), ['p2', 'p1', 'p3']); await zu(s);
  });
  t.test('Ziel mit Prognose, Test eintragen', async () => {
    const s = await auf(IPAD); await k(s, '#leiste [data-wert=fortschritt]'); await k(s, '[data-akt=zielNeu]'); await k(s, '[data-art=sprung]'); await setze(s, '[name=ziel]', '50'); await k(s, '[data-fertig]');
    assert.match(await text(s, '.zielkarte'), /Wenn du dranbleibst/); await k(s, '[data-akt=zielZeigen]'); assert.match(await text(s, '.blatt'), /Grundlage.*Quellen/s); await k(s, '[data-test]'); await setze(s, '[name=wert]', '45,5'); await k(s, '[data-fertig]');
    assert.equal((await daten(s, 'training')).tests.at(-1).wert, 45.5); await zu(s);
  });
  t.test('Fremder Text wird nie zu HTML', async () => {
    const boese = '<img src=x onerror="document.title=1">', s = await auf(IPHONE, { daten: { ...alles().daten, plan: { einheiten: [{ id: 'x', name: boese, uebungen: [{ id: 'plank', uebung: 'plank', saetze: 1, wdh: [30, 60] }, { id: 'weg', uebung: boese, saetze: 1, wdh: [1, 2] }] }] }, trainer: { nachrichten: [{ id: 'a', von: 'trainer', text: boese + '\n- **' + boese + '**', zeit: TAG + 'T10:00:00Z' }] }, vorschlaege: { vorschlaege: [{ id: 'v', titel: boese, text: boese }], tipp: { datum: TAG, text: boese } } } });
    for (const x of ['plan', 'fortschritt', 'trainer', 'heute']) await k(s, `#leiste [data-wert=${x}]`); assert.equal(await s.locator('img[src=x]').count(), 0); assert.notEqual(await s.title(), '1'); await zu(s);
  });
  t.test('Monats-Check: Foto bleibt auf dem Gerät', async () => {
    const s = await auf(); await k(s, '#leiste [data-wert=fortschritt]'); await k(s, '[data-akt=checkNeu]');
    await s.setInputFiles('.foto input', new URL('../icons/icon-192.png', import.meta.url).pathname); await bis(s, () => s.evaluate(() => !!document.querySelector('.foto.voll')), 'Foto'); await setze(s, '[name=arm]', '34,5'); await k(s, '[data-los]'); await w(s, 500, 300);
    assert.match(await text(s, '#fortschritt'), /Vergleichen/); assert.ok(!(await s.evaluate(() => Object.entries(localStorage).filter(([n]) => n.startsWith('gym.daten.')).map(x => x[1]).join())).includes('34.5')); await zu(s);
  });
});

gruppe('Abgleich', async t => {
  const tresor = await leiteGym(PW, REPO), gym = async (n, d) => JSON.stringify(await verschluessle(n, d, {}, tresor)), klar = async (g, n) => entschluessle(n, g.json(n), tresor);
  t.test('einrichten: ohne Passwort nichts Persönliches, danach alles verschlüsselt', async () => {
    const g = new FalschesGitHub({ 'dashboard-daten/plan.json': '{"bloecke":[]}' }), s = await auf(IPHONE, { github: g });
    await k(s, '[data-akt=einstellungen]'); await setze(s, '[name=token]', 'github_pat_test'); await k(s, '[data-token] .blau'); await bis(s, () => g.dateien['gym-daten/ziele.json'], 'Ziele in der Zentrale');
    await w(s, 1500, 200); assert.ok(!g.dateien['gym-daten/training.json'] && !g.dateien['gym-daten/trainer.json']);
    await setze(s, '[data-gym] [name=pw]', 'kurz'); await k(s, '[data-gym] .blau'); assert.match(await text(s, '[data-gym] [data-fehler]'), /12 Zeichen/);
    await setze(s, '[data-gym] [name=pw]', PW); await k(s, '[data-gym] .blau'); await bis(s, () => g.dateien['gym-daten/training.json'] && g.dateien['gym-daten/trainer.json'] && g.dateien['gym-daten/stand.json'], 'Training verschlüsselt');
    const roh = Object.entries(g.dateien).filter(([n]) => /training|trainer|inbox|athlytic/.test(n)).map(x => x[1]).join(); assert.ok(!/bankdr|Beine|erholung/i.test(roh)); assert.equal((await klar(g, 'training')).einheiten.length, training().einheiten.length); assert.equal(g.json('trainer').offen, 1);
    assert.ok(!/\bkg\b|"erholung":\s*\d|schlafMin/.test(g.dateien['gym-daten/stand.json'])); await zu(s);
  });
  t.test('zweites Gerät, falsches Passwort, beide ändern gleichzeitig', async () => {
    const g = new FalschesGitHub({ 'gym-daten/training.json': await gym('training', training()), 'gym-daten/ziele.json': JSON.stringify(alles().daten.ziele) });
    const leer = { daten: {}, geraet: { dash: undefined }, github: g, token: 'github_pat_test' }, s = await auf(IPAD, leer);
    await k(s, '[data-akt=einstellungen]'); await setze(s, '[data-gym] [name=pw]', 'ganz-falsches-passwort'); await k(s, '[data-gym] .blau'); await bis(s, async () => /anderen Gym-Passwort/.test(await text(s, '[data-gym] [data-fehler]')), 'Fehler');
    await setze(s, '[data-gym] [name=pw]', PW); await k(s, '[data-gym] .blau'); await bis(s, async () => (await daten(s, 'training'))?.einheiten.length === training().einheiten.length, 'Daten auf dem zweiten Gerät'); await k(s, '.blatt [data-zu]');
    // Während hier etwas eingetragen wird, schreibt ein anderes Gerät
    let einmal = true; const extra = training(); extra.einheiten.push({ id: 'fremd', datum: TAG, name: 'Fremd', uebungen: [{ uebung: 'plank', saetze: [{ wdh: 60 }] }] }); const neu = await gym('training', extra); g.vorSchreiben = d => { if (d.endsWith('training.json') && einmal) { einmal = false; g.dateien[d] = neu; } };
    await k(s, '[data-akt=sagsEinfach]'); await setze(s, '.sagfeld', 'Dips 8 8 7'); await k(s, '[data-los]');
    await bis(s, async () => { const x = JSON.stringify(await klar(g, 'training')); return x.includes('fremd') && x.includes('"dips"'); }, 'beides zusammengeführt'); await zu(s);
  });
  t.test('Athlytic aus dem Dashboard, Dashboard-Dateien bleiben unberührt', async () => {
    const ges = await leiteGesundheit(GPW, REPO), iv = crypto.getRandomValues(new Uint8Array(12)), key = await crypto.subtle.importKey('raw', Buffer.from(ges, 'base64'), 'AES-GCM', false, ['encrypt']), d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: new TextEncoder().encode('gesundheit') }, key, new TextEncoder().encode(JSON.stringify(alles().daten.athlytic)));
    const g = new FalschesGitHub({ 'dashboard-daten/gesundheit.json': JSON.stringify({ iv: Buffer.from(iv).toString('base64'), daten: Buffer.from(d).toString('base64') }), 'dashboard-daten/einstellungen.json': JSON.stringify(dash.einstellungen) }), s = await auf(IPHONE, { daten: {}, geraet: { dash: undefined, tresor }, github: g, token: 'github_pat_test' });
    await bis(s, async () => /Hockey/.test(await text(s, '#h-woche')), 'Hockey aus dem Dashboard'); await k(s, '[data-akt=einstellungen]'); await setze(s, '[data-ges] [name=pw]', GPW); await k(s, '[data-ges] .blau'); await bis(s, async () => /Erholung/.test(await text(s, '#h-form')), 'Tagesform');
    await bis(s, () => g.dateien['gym-daten/athlytic.json'], 'Kopie'); assert.ok(!/erholung/.test(g.dateien['gym-daten/athlytic.json'])); assert.ok(g.schreiben.every(([n]) => n.startsWith('gym-daten/')), 'schreibt nur in gym-daten'); await zu(s);
  });
  t.test('Trainer: Frage geht raus, Antwort kommt an und wird als neu gezeigt', async () => {
    const g = new FalschesGitHub({ 'dashboard-daten/plan.json': '{}' }), s = await auf(IPHONE, { github: g, token: 'github_pat_test', geraet: { dash, tresor }, daten: { ...alles().daten, trainer: { nachrichten: [] } } });
    await k(s, '#leiste [data-wert=trainer]'); await setze(s, '.schreiben textarea', 'Wie springe ich höher?'); await k(s, '.schreiben .gruen'); assert.match(await text(s, '.wartet'), /spätestens einer Stunde/); await bis(s, () => g.dateien['gym-daten/trainer.json'] && g.json('trainer').offen === 1, 'Frage in der Zentrale');
    await k(s, '#leiste [data-wert=heute]'); const d = await klar(g, 'trainer'); d.nachrichten = [{ ...d.nachrichten[0], beantwortet: true, geaendert: '2027-03-08T15:40:00Z' }, { id: 'antw', von: 'trainer', text: 'Mit Kraft und Sprüngen.', zeit: '2027-03-08T15:40:00Z', geaendert: '2027-03-08T15:40:00Z' }]; g.dateien['gym-daten/trainer.json'] = await gym('trainer', d);
    await s.evaluate(() => dispatchEvent(new Event('online'))); await bis(s, () => s.isVisible('#leiste em'), 'Zahl am Reiter'); await k(s, '#leiste [data-wert=trainer]'); assert.match(await text(s, '.chat'), /Mit Kraft und Sprüngen/); await w(s, 300); assert.equal(await s.locator('#leiste em').count(), 0); await zu(s);
  });
});

gruppe('Gerät', async t => {
  t.test('ohne Netz: startet, trainiert, Bilder da', async () => {
    const eigen = await server(), a = alles(), s = await seite(b, eigen.url, { ...IPHONE, blur: false, ...a, geraet: { ...a.geraet, kein3d: true }, sw: true });
    await s.evaluate(async () => { const n = async () => (await (await caches.open('gym-bilder-v1')).keys()).length; for (let i = 0; i < 300 && !(navigator.serviceWorker.controller && await n() >= 108); i++) await new Promise(r => setTimeout(r, 100)); if (!navigator.serviceWorker.controller) throw Error('Service Worker steuert nicht'); });
    eigen.zu(); await s.context().setOffline(true); await s.reload(); await s.waitForSelector('body.bereit');
    await s.click('#leiste [data-wert=plan]'); assert.ok(await s.evaluate(async () => { const i = document.querySelector('.einheitkarte img'); await i.decode(); return i.naturalWidth > 100; }));
    await s.evaluate(() => document.querySelector('.einheitkarte').click()); await s.waitForSelector('.blatt'); assert.deepEqual(s.fehler, []); await s.context().close();
  });
  t.test('Tastatur verdeckt nichts', async () => {
    const s = await auf(IPHONE, { vorher: s => s.addInitScript(() => { const v = Object.assign(new EventTarget(), { height: innerHeight, offsetTop: 0, scale: 1, width: innerWidth }); Object.defineProperty(globalThis, 'visualViewport', { value: v }); globalThis.tastatur = h => { v.height = innerHeight - h; v.dispatchEvent(new Event('resize')); }; }) }), H = 336, grenze = 852 - H;
    await k(s, '#leiste [data-wert=trainer]'); await s.focus('.schreiben textarea'); await s.evaluate(h => tastatur(h), H); await w(s, 500, 400);
    const u = await s.evaluate(() => { const r = document.querySelector('.schreiben').getBoundingClientRect(); return [r.top, r.bottom]; }); assert.ok(u[1] <= grenze + 1 && u[1] > grenze - 30, `Eingabe endet bei ${u[1]}, Tastatur ab ${grenze}`);
    await s.evaluate(() => { document.activeElement.blur(); tastatur(0); }); await w(s, 400);
    await k(s, '[data-akt=sagsEinfach]'); await s.evaluate(h => tastatur(h), H); await w(s, 600, 100); const r = await s.evaluate(async () => { const e = document.querySelector('.blatt'); await Promise.all(e.getAnimations().map(a => a.finished.catch(() => {}))); const x = e.getBoundingClientRect(); return [x.top, x.bottom]; }); assert.ok(r[1] <= grenze + 1 && r[0] >= 0, `Fenster ${r}`); await zu(s);
  });
  t.test('3D: Figur bewegt sich, gebremst bleibt das Tippen flott', async () => {
    const a = { ...alles(), ...push(new Date().toLocaleDateString('sv', { timeZone: 'Europe/Berlin' })) }; a.daten.training.einheiten = []; const s = await seite(b, web.url, { ...IPHONE, blur: false, ...a, geraet: { ...a.geraet } }); await s.waitForTimeout(1200);
    await s.evaluate(() => document.querySelector('[data-akt=los]').click()); await s.waitForTimeout(500); await s.evaluate(() => document.querySelector('[data-akt=ehAufEnde]').click()); await s.waitForSelector('.eh-buehne.drei', { timeout: 20e3 });
    await s.evaluate(() => { document.querySelector('.eh-3d').click(); }); const cdp = await s.context().newCDPSession(s); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const ms = await s.evaluate(async () => { const l = []; for (let i = 0; i < 8; i++) { const b = document.querySelector('[data-akt=ehSatzFertig],[data-akt=ehPauseWeg]'), t = performance.now(); b.click(); document.body.offsetHeight; l.push(performance.now() - t); await new Promise(r => setTimeout(r, 60)); } return l.sort((x, y) => x - y)[4]; });
    assert.ok(ms < 50, `Tippen kostet ${Math.round(ms)} ms`); assert.deepEqual(s.fehler, []); await s.context().close();
  });
  t.test('Links von außen', async () => { const a = alles(), s = await seite(b, web.url + '?von=dashboard#plan', { ...IPHONE, zeit: ZEIT, ...a, blur: false }); assert.ok(await s.isVisible('#plan h1')); await k(s, '#leiste [data-wert=heute]'); assert.match(await text(s, '.zurueck'), /Dashboard/); await zu(s); });
});

/** Tastatur nachstellen wie auf iOS: Das sichtbare Fenster wird kleiner, die Meldung kommt erst nach der Bewegung. */
const mitTastatur = s => s.addInitScript(() => { const v = Object.assign(new EventTarget(), { height: innerHeight, offsetTop: 0, scale: 1, width: innerWidth }); Object.defineProperty(globalThis, 'visualViewport', { value: v }); globalThis.tastatur = h => { v.height = innerHeight - h; v.dispatchEvent(new Event('resize')); }; });
/** Lage eines Elements Bild für Bild mitschreiben, während `tu` läuft (echte Uhr) */
const film = (s, sel, tu, ms = 700) => s.evaluate(async ([sel, tu, ms]) => { const l = [], t0 = performance.now(); let an = true; const f = () => { const e = [...document.querySelectorAll(sel)].at(-1); if (e) { const r = e.getBoundingClientRect(); l.push([Math.round(performance.now() - t0), Math.round(r.top), Math.round(r.bottom)]); } an && requestAnimationFrame(f); }; f(); if (tu.startsWith('tastatur')) globalThis.tastatur(Number(tu.split(' ')[1])); else { const e = [...document.querySelectorAll(tu.replace(/^focus /, ''))].at(-1); tu.startsWith('focus') ? e.focus() : e.click(); } await new Promise(r => setTimeout(r, ms)); an = false; return l; }, [sel, tu, ms]);
const echt = async (g, mehr = {}) => { const a = alles(), s = await seite(b, web.url, { ...g, blur: false, ...a, ...mehr, geraet: { ...a.geraet, kein3d: true, ...mehr.geraet } }); await s.waitForTimeout(300); return s; };
/** Nur in eine Richtung, ohne Zurückspringen */
const glatt = (l, i, was) => { const w = l.map(x => x[i]), r = Math.sign(w.at(-1) - w[0]); for (let n = 1; n < w.length; n++) assert.ok((w[n] - w[n - 1]) * r >= -1, `${was} springt zurück: ${w.join(' ')}`); };

gruppe('Politur', async t => {
  for (const [n, g, H] of [['iPhone', IPHONE, 336], ['iPhone SE', KLEIN, 260], ['iPad hoch', HOCH, 400]]) t.test(`${n}: Fenster gleitet mit der Tastatur, Feld nie verdeckt`, async () => {
    const s = await echt(g, { vorher: mitTastatur }), grenze = g.groesse[1] - H;
    await s.evaluate(() => document.querySelector('[data-akt=sagsEinfach]').click()); await s.waitForTimeout(700);
    glatt(await film(s, '.blatt', 'tastatur ' + H), 2, 'erstes Mal'); let r = await s.evaluate(async () => { await Promise.all(document.querySelector('.blatt').getAnimations().map(a => a.finished.catch(() => {}))); const x = document.querySelector('.sagfeld').getBoundingClientRect(); return [x.top, x.bottom]; }); assert.ok(r[0] > 0 && r[1] <= grenze, `Feld ${r}`);
    const zu = await film(s, '.blatt', '.blatt [data-zu]', 240); glatt(zu, 1, 'zu'); await s.evaluate(() => tastatur(0)); await s.waitForTimeout(400);
    // Ab jetzt kennt die App die Höhe und rückt sofort mit, noch bevor iOS die Tastatur meldet
    const l = await film(s, '.blatt', '[data-akt=sagsEinfach]', 800); glatt(l, 2, 'zweites Mal'); assert.ok(l.at(-1)[2] <= grenze + 1, `endet bei ${l.at(-1)[2]}, Tastatur ab ${grenze}`);
    glatt(await film(s, '.blatt', 'tastatur ' + H, 300), 2, 'Meldung'); assert.deepEqual(s.fehler, []); await s.context().close();
  });
  t.test('Tastaturhülle: Fenster kommt zurück, wenn keine Tastatur kommt', async () => {
    const s = await echt(IPAD, { vorher: mitTastatur, geraet: { tasten: { quer: 420 } } }); await s.evaluate(() => document.querySelector('[data-akt=sagsEinfach]').click()); await s.waitForTimeout(1700);
    assert.equal(await s.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--tasten')), '0px'); assert.equal(await s.evaluate(() => localStorage.getItem('gym.geraet.tasten')), null); await s.context().close();
  });
  t.test('Formular: jedes Feld bleibt über der Tastatur', async () => {
    const s = await echt(KLEIN, { vorher: mitTastatur }), grenze = 667 - 260; await s.evaluate(() => { document.querySelector('#leiste [data-wert=plan]').click(); document.querySelector('[data-akt=spielNeu]').click(); }); await s.waitForTimeout(600);
    const n = await s.locator('.blatt input:not([type=date]):not([type=time]),.blatt textarea').count(); assert.ok(n >= 1);
    for (let i = 0; i < n; i++) { await s.evaluate(i => { [...document.querySelectorAll('.blatt input:not([type=date]):not([type=time]),.blatt textarea')][i].focus(); tastatur(260); }, i); await s.waitForTimeout(500); const r = await s.evaluate(() => { const x = document.activeElement.getBoundingClientRect(), k = document.querySelector('.blattkopf').getBoundingClientRect(); return [x.top - k.bottom, x.bottom]; }); assert.ok(r[0] >= -1 && r[1] <= grenze, `Feld ${i}: ${r}`); }
    await s.context().close();
  });
  for (const [n, g] of [['iPhone', IPHONE], ['iPhone SE', KLEIN], ['iPad hoch', HOCH]]) t.test(`${n}: kein Wort bricht mitten durch, nichts ragt aus seiner Kachel`, async () => {
    const s = await auf(g, push()), pruefe = async wo => { const l = await s.evaluate(() => { const aus = [], lauf = document.createTreeWalker(document.body, 4), r = document.createRange(); for (let k; (k = lauf.nextNode());) { const e = k.parentElement; if (!e.getClientRects().length || e.closest('script,style,svg')) continue; for (const m of k.data.matchAll(/[\p{L}\d]{3,}/gu)) { r.setStart(k, m.index); r.setEnd(k, m.index + m[0].length); if (new Set([...r.getClientRects()].map(x => Math.round(x.top))).size > 1) aus.push('zerrissen: ' + m[0]); } r.selectNodeContents(k); const t = r.getBoundingClientRect(), x = e.closest('.einheitkarte,.karte,.gruppe,.rat,.blatt'), y = x?.getBoundingClientRect(); if (y && t.width && !e.closest('.eine,.name') && (t.right > y.right + 1 || t.left < y.left - 1)) aus.push('ragt heraus: ' + k.data); } return aus; }); assert.deepEqual(l, [], `${n}, ${wo}`); };
    for (const x of ['heute', 'plan', 'fortschritt', 'trainer']) { await k(s, `#leiste [data-wert=${x}]`); await pruefe(x); }
    await k(s, '#leiste [data-wert=plan]'); for (const e of ['dauerlauf', 'beine', 'push']) { await k(s, `[data-akt=einheitBearbeiten][data-id=${e}]`); await k(s, '.bauf'); await pruefe('bearbeiten ' + e); await k(s, '.blatt [data-zu]'); }
    await k(s, '[data-akt=position]'); await k(s, '[data-pos=abwehr]'); await pruefe('Position'); await k(s, '.blatt [data-zu]'); await k(s, '#leiste [data-wert=heute]'); await k(s, '[data-akt=einstellungen]'); await pruefe('Einstellungen'); await k(s, '.blatt [data-zu]'); await k(s, '[data-akt=los]'); await pruefe('Aufwärmen'); await k(s, '[data-akt=ehAufEnde]'); await pruefe('Training'); await zu(s);
  });
  for (const [n, g] of [['iPhone', IPHONE], ['iPhone SE', KLEIN], ['iPad', IPAD], ['iPad hoch', HOCH]]) t.test(`${n}: sehr lange Namen bleiben in ihrer Kachel`, async () => {
    const W = 'Donaudampfschifffahrtsgesellschaftskapitän', L = 'Ganzkörper mit besonders vielen Übungen für Brust und Rücken', { BEISPIELPLAN } = await import('../js/planer.js'), a = push(), e = structuredClone(BEISPIELPLAN.einheiten); e[0].name = L; e[1].name = W; a.daten.plan.einheiten = e; a.daten.plan.spiele = [{ ...a.daten.plan.spiele[0], titel: `Spiel gegen ${W} Nord` }]; a.daten.ziele = { prioritaeten: [{ id: 'p1', name: L }, { id: 'p2', name: W }], ziele: [{ id: 'z', titel: W + W, art: 'frei', einheit: 'cm', start: 1, ziel: 9, test: W }] };
    const s = await auf(g, a); for (const x of ['heute', 'plan', 'fortschritt']) { await k(s, `#leiste [data-wert=${x}]`); assert.deepEqual(await s.evaluate(x => { const aus = []; for (const e of document.querySelectorAll(`#${x} b,#${x} h2,#${x} small,#${x} .eine`)) { if (!e.getClientRects().length) continue; const r = e.getBoundingClientRect(), k = e.closest('.einheitkarte,.karte,.held,.wtag'), y = k?.getBoundingClientRect(); if (y && (r.right > y.right + 1 || r.top < y.top - 1 || r.bottom > y.bottom + 1 || (getComputedStyle(e).overflow === 'visible' && e.scrollWidth > e.clientWidth + 1 && e.clientWidth))) aus.push(e.textContent.slice(0, 40)); } return aus; }, x), [], `${n}, ${x}`); }
    await zu(s);
  });
  for (const [n, g] of [['iPhone', IPHONE], ['iPhone SE', KLEIN], ['iPad hoch', HOCH]]) t.test(`${n}: leere App ohne Netz, alles ruhig und ohne Fehler`, async () => {
    const s = await auf(g, { daten: {}, geraet: { kein3d: true } }); await s.context().setOffline(true);
    for (const x of ['plan', 'fortschritt', 'trainer', 'heute']) { await k(s, `#leiste [data-wert=${x}]`); assert.equal(await s.evaluate(x => { const e = document.getElementById(x); return !e.hidden && e.textContent.trim().length > 40 && !/undefined|NaN|null|Infinity/.test(e.textContent) && document.documentElement.scrollWidth <= innerWidth; }, x), true, x); }
    assert.equal(await s.evaluate(() => document.querySelectorAll('.laufbalken,.kpizahl svg').length), 0, 'kein leeres Diagramm, keine Flamme bei null Wochen');
    await k(s, '[data-akt=los]'); await k(s, '[data-akt=ehAufEnde]'); assert.ok(await s.evaluate(() => document.querySelector('.eh-name h2')?.textContent)); await zu(s);
  });
  t.test('iPad drehen: Layout sofort richtig, auch mit offenem Fenster und im Training', async () => {
    const p = push(new Date().toLocaleDateString('sv', { timeZone: 'Europe/Berlin' })); p.daten.training.einheiten = []; const s = await echt(IPAD, p), pruefe = async (b, h, wo) => { await s.setViewportSize({ width: b, height: h }); await s.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))); const r = await s.evaluate(() => { const q = x => { const e = document.querySelector(x); if (!e || !e.getClientRects().length) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }; return { app: q('#app'), leiste: q('#leiste'), blatt: q('.blatt'), eh: q('.eh'), quer: document.documentElement.scrollWidth - innerWidth, y: scrollY }; }); assert.deepEqual(r.app, [0, 0, b, h], wo); assert.ok(r.quer <= 0 && r.y === 0, wo); if (r.blatt) assert.ok(r.blatt[0] >= 0 && r.blatt[1] >= 0 && r.blatt[2] <= b && r.blatt[3] <= h, `${wo}: Fenster ${r.blatt}`); if (r.eh) assert.deepEqual(r.eh, [0, 0, b, h], wo); };
    for (const x of ['heute', 'plan', 'fortschritt', 'trainer']) { await s.evaluate(x => document.querySelector(`#leiste [data-wert=${x}]`).click(), x); await pruefe(820, 1180, x + ' hoch'); await pruefe(1180, 820, x + ' quer'); }
    await s.evaluate(() => { document.querySelector('#leiste [data-wert=plan]').click(); document.querySelector('[data-akt=einheitBearbeiten]').click(); }); await s.waitForTimeout(700); await pruefe(820, 1180, 'Fenster hoch'); await pruefe(1180, 820, 'Fenster quer');
    await s.evaluate(() => { document.querySelector('.blatt [data-zu]').click(); document.querySelector('#leiste [data-wert=heute]').click(); }); await s.waitForTimeout(400);
    await s.evaluate(() => (document.querySelector('[data-akt=los]') ?? document.querySelector('[data-akt=sportWarm]')).click()); await s.waitForTimeout(600); await pruefe(820, 1180, 'Training hoch'); await pruefe(1180, 820, 'Training quer'); assert.deepEqual(s.fehler, []); await s.context().close();
  });
  t.test('Zurück aus dem Hintergrund: nichts bewegt sich, Pause läuft richtig weiter', async () => {
    const s = await auf(IPHONE, push()); await k(s, '[data-akt=los]'); await k(s, '[data-akt=ehAufEnde]'); await k(s, '[data-akt=ehSatzFertig]', 100); await s.waitForTimeout(600); const bild = () => s.evaluate(() => [...document.querySelectorAll('.eh-kopf,.eh-buehne,.eh-name,.eh-fuss')].map(e => { const r = e.getBoundingClientRect(); return [r.top, r.height].map(Math.round); })), vor = await bild();
    const sicht = v => s.evaluate(v => { Object.defineProperty(document, 'hidden', { value: v, configurable: true }); Object.defineProperty(document, 'visibilityState', { value: v ? 'hidden' : 'visible', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); if (!v) dispatchEvent(new Event('pageshow')); }, v);
    await sicht(true); const z = await text(s, '.pausenzahl'); await s.clock.fastForward(20e3); await sicht(false); assert.notEqual(await text(s, '.pausenzahl'), z, 'sofort die richtige Zeit'); assert.deepEqual(await bild(), vor); await w(s, 600); assert.deepEqual(await bild(), vor); await zu(s);
  });
});

gruppe('Hockey', async t => {
  for (const [name, g] of Object.entries({ iPhone: IPHONE, 'iPhone SE': KLEIN, iPad: IPAD, 'iPad hoch': HOCH }))
    t.test(`${name}: „Fürs Hockey“ mit Legende, Satz ganz lesbar, nichts seitlich verschoben`, async () => {
      const s = await auf(g, push()), raus = () => s.evaluate(() => [...document.querySelectorAll('.hockeysatz,.legende,.feldsatz')].filter(e => e.getClientRects().length).filter(e => { const r = document.createRange(); r.selectNodeContents(e); const a = r.getBoundingClientRect(), p = e.closest('.eh-inhalt,.blatt').getBoundingClientRect(); return a.left < p.left + 8 || a.right > p.right - 8; }).map(e => e.textContent));
      await k(s, '[data-akt=los]'); await k(s, '[data-akt=ehAufEnde]'); await k(s, '[data-akt=ehFeld]'); assert.match(await text(s, '.hockeysatz'), /Block mit beiden Händen/); assert.match(await text(s, '.legende'), /hier trainiert und im Hockey gebraucht/); assert.deepEqual(await raus(), []);
      assert.equal(await s.evaluate(() => { const e = document.querySelector('.eh-inhalt'), d = document.createElement('div'); d.style.cssText = 'width:3000px;height:1px;flex:none'; e.append(d); e.scrollLeft = 200; return new Promise(f => setTimeout(() => { d.remove(); f(e.scrollLeft); }, 80)); }).catch(() => 0), 0, 'bleibt gerade');
      await k(s, '[data-akt=ehSo]'); await k(s, '[data-feld="1"]'); assert.match(await text(s, '.feldsatz'), /Block/); assert.deepEqual(await raus(), []); await zu(s);
    });
  t.test('Verteidiger: Rolle wählen, Bewegung ansehen, steht im Plan', async () => {
    const s = await auf(IPHONE); await k(s, '#leiste [data-wert=plan]'); await k(s, '[data-akt=position]'); if (!(await text(s, '[data-rolle]'))) await k(s, '[data-pos=abwehr]'); await k(s, '[data-wo=halle][data-rolle=rechts]'); await k(s, '[data-wo=feld][data-rolle=aussen]');
    const r = (await daten(s, 'plan')).regeln; assert.deepEqual([r.position, r.halleRolle, r.feldRolle], ['abwehr', 'rechts', 'aussen']); await k(s, '[data-szene=rueckwaerts]'); assert.match(await text(s, '.blatt'), /Rückwärts stellen/); assert.match(await text(s, '.blatt'), /Beinstrecker/); await k(s, '.blatt [data-zu]'); await k(s, '.blatt [data-zu]'); assert.match(await text(s, '.posknopf'), /Verteidiger, Feld außen/); await zu(s);
  });
  t.test('kein Reiter, wo nichts passt; jede Übung zeigt ihre eigene Bewegung', async () => {
    const s = await auf(); const l = await s.evaluate(async () => { const m = await import('/js/uebungsblatt.js'), aus = {}; for (const id of ['kabelfliegende', 'bankdruecken', 'schulterdruecken', 'rudern', 'seitheben', 'ausfallschritte']) { const b = m.zeigeUebung(id); aus[id] = !!b.el.querySelector('[data-feld="1"]'); b.el.querySelector('[data-feld="1"]')?.click(); aus[id + '!'] = b.el.querySelector('.feldsatz b')?.textContent ?? ''; b.zu(); } return aus; });
    assert.equal(l.kabelfliegende, false); assert.equal(new Set(['bankdruecken', 'schulterdruecken', 'rudern', 'seitheben', 'ausfallschritte'].map(x => l[x + '!'])).size, 5); await zu(s);
  });
  t.test('3D: Hockey-Bewegung lädt erst beim Umschalten und läuft', async () => {
    const a = alles(), s = await seite(b, web.url, { ...IPHONE, blur: false, ...a }), da = () => s.evaluate(() => performance.getEntriesByType('resource').some(r => r.name.endsWith('daten/hockey.json')));
    await s.waitForTimeout(800); await s.evaluate(async () => { (await import('/js/uebungsblatt.js')).zeigeUebung('bankdruecken'); }); await s.waitForSelector('.vorfuehrung.drei', { timeout: 20e3 }); assert.equal(await da(), false, 'erst bei Bedarf');
    await s.evaluate(() => document.querySelector('[data-feld="1"]').click()); await s.waitForTimeout(1500); assert.ok(await da());
    const c = await s.evaluate(() => { const r = document.querySelector('.vorfuehrung canvas').getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; }), bild = async () => (await s.screenshot({ clip: c })).toString('base64'), eins = await bild(); await s.waitForTimeout(700); assert.notEqual(await bild(), eins, 'bewegt sich'); assert.deepEqual(s.fehler, []); await s.context().close();
  });
});

gruppe('Uhr', async t => {
  const tresor = await leiteGym(PW, REPO);
  t.test('Kurzbefehl legt Trainings verschlüsselt ab, Lauf und Hockey tragen sich ein, Sätze später dazu', async () => {
    const g = new FalschesGitHub({ 'dashboard-daten/plan.json': '{}' }), a = alles(); a.daten.plan.tage = [{ id: TAG, einheit: 'push' }];
    const s = await auf(IPHONE, { daten: a.daten, github: g, token: 'github_pat_test', geraet: { dash, tresor } }), fr = plus(TAG, -3), so = plus(TAG, -1);
    const adresse = await s.evaluate(async () => (await import('/js/einstellungen.js')).kurzbefehlAdresse()); assert.match(adresse, /kurzbefehl\.html#[\w-]+~$/);
    const text1 = [`Laufen Indoor | ${fr}T17:32:00 | 1:24:00 | 5,1 km | 640 kcal | 151 Schläge/min`, `Laufen Outdoor | ${so}T11:02:00 | 0:42:10 | 6,21 km | 410 kcal | 148 Schläge/min`, `Traditionelles Krafttraining | ${TAG}T14:00:00 | 0:51:00`].join('\n');
    const p = await s.context().newPage(); await p.goto(adresse + encodeURIComponent(text1)); assert.match(await p.textContent('#aus'), /✓ Verschlüsselt angekommen: 3 Trainings/); assert.ok(!p.url().includes('#'), 'Schlüssel nicht im Verlauf');
    await p.goto('about:blank'); await p.goto(adresse + encodeURIComponent(text1)); assert.match(await p.textContent('#aus'), /Schon da/); await p.goto('about:blank'); await p.goto(adresse); assert.match(await p.textContent('#aus'), /^✗ Nichts erkannt/); await p.close();
    assert.equal(g.schreiben.filter(([n]) => n.endsWith('uhr.json')).length, 1); assert.ok(!/Lauf|6.21|148/.test(g.dateien['gym-daten/uhr.json']));
    await s.evaluate(() => dispatchEvent(new Event('online'))); await bis(s, async () => (await daten(s, 'training')).sport.some(x => x.uhr), 'eingetragen');
    const d = await daten(s, 'training'); assert.deepEqual(d.sport.map(x => [x.datum, x.art, x.min]), [[fr, 'Hockey', 84]]); assert.equal(d.einheiten.find(e => e.id === `uhr-${so}-1102`).min, 42); assert.ok(d.einheiten.find(e => e.nurUhr && e.datum === TAG));
    assert.match(await text(s, '#h-held'), /geschafft.*Push.*51 Min/); await k(s, '[data-akt=uhrSaetze]'); await k(s, '[data-akt=ehAufEnde]'); for (let i = 0; i < 4; i++) { await k(s, '[data-akt=ehSatzFertig]'); if (i < 3) await k(s, '[data-akt=ehPauseWeg]'); }     // erst Aufwärmsätze
    await s.evaluate(async () => { (await import('/js/akt.js')).aktionen.ehFertig(); }); await w(s, 1500, 200); await s.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.getClientRects().length && /^(Trotzdem )?[Bb]eenden/.test(b.textContent.trim())).at(-1)?.click()); await w(s, 1500, 200);
    const h = (await daten(s, 'training')).einheiten.filter(e => e.datum === TAG); assert.deepEqual([h.length, h[0].min, h[0].uhr?.length, h[0].uebungen.length > 0, h[0].nurUhr], [1, 51, 1, true, undefined]);
    await zu(s);
  });
  t.test('Athlytic reicht allein, Gelöschtes kommt nicht wieder, Anleitung öffnet', async () => {
    const a = alles(), d = plus(TAG, -1); a.daten.athlytic.tage[d].trainings = [{ art: 'Running', min: 35, start: '10:00', last: 5.5 }]; const s = await auf(IPHONE, { daten: a.daten, github: new FalschesGitHub({}), token: 'github_pat_test', geraet: { dash, tresor } });
    await bis(s, async () => (await daten(s, 'training')).einheiten.some(e => e.uhr), 'aus Athlytic'); await s.evaluate(async id => { (await import('/js/stand.js')).entferne('training', 'einheiten', id); }, `uhr-${d}-1000`); await w(s, 1500, 200); assert.ok(!(await daten(s, 'training')).einheiten.some(e => e.uhr));
    await k(s, '[data-akt=einstellungen]'); assert.match(await text(s, '.blatt'), /Trainings von der Uhr/); await k(s, '[data-akt=uhrAnleitung]'); assert.match(await text(s, '.blatt'), /Apple Watch-Training/); await zu(s);
  });
});

gruppe('Hängt nie', async t => {
  t.test('GitHub antwortet nicht: Prüfen und Abgleich enden mit klarer Meldung, neuer Versuch geht', async () => {
    const g = new FalschesGitHub({ 'dashboard-daten/plan.json': '{}' }), echt = g.route.bind(g); let stumm = true; g.route = r => (stumm ? new Promise(() => {}) : echt(r));
    const s = await auf(IPHONE, { daten: {}, geraet: { dash: undefined }, github: g }); await k(s, '[data-akt=einstellungen]'); await setze(s, '[data-token] [name=token]', 'github_pat_test'); await k(s, '[data-token] .blau'); assert.match(await text(s, '[data-token] .blau'), /Prüfe/);
    await w(s, 26e3, 300); assert.match(await text(s, '[data-token]'), /Keine Verbindung/); assert.equal(await text(s, '[data-token] .blau'), 'Verbinden'); assert.equal(await s.evaluate(() => document.querySelector('[data-token] .blau').disabled), false);
    stumm = false; await k(s, '[data-token] .blau'); await bis(s, async () => /Verbunden/.test(await text(s, '.blatt')), 'verbunden'); await bis(s, async () => /Abgeglichen/.test(await text(s, '#h-fuss')), 'abgeglichen');
    stumm = true; await s.evaluate(() => dispatchEvent(new Event('online'))); await w(s, 200); assert.match(await text(s, '#h-fuss'), /Gleicht ab/); await w(s, 26e3, 300); assert.match(await text(s, '#h-fuss'), /Offline/); await zu(s);
  });
  t.test('Kein Mikrofon auf der Tastatur: Hilfe steht da, App fragt selbst nie nach Mikrofon oder Kamera', async () => {
    const s = await auf(); await k(s, '[data-akt=sagsEinfach]'); await k(s, '.sagvorschau summary'); assert.match(await text(s, '.sagvorschau'), /Diktierfunktion aktivieren/); assert.equal(await s.evaluate(() => { const r = document.querySelector('.sagvorschau details').getBoundingClientRect(); return r.right <= innerWidth && r.height > 60; }), true); await zu(s);
  });
});

gruppe('Trainer trägt ein', async t => {
  t.test('Vorschlag bestätigen, ablehnen, rückgängig: Test, Training, Angaben', async () => {
    const a = alles(); a.daten.trainer = { nachrichten: [...trainer.nachrichten, { id: 'n9', von: 'trainer', text: 'Stark! Tipp unten auf Eintragen.', zeit: TAG + 'T15:20:00Z', eintraege: [{ id: 'e1', art: 'test', datum: TAG, name: 'Vertikalsprung', wert: 52, einheit: 'cm' }, { id: 'e2', art: 'training', datum: TAG, name: 'Push', min: 50, uebungen: [{ uebung: 'bankdruecken', saetze: [{ kg: 45, wdh: 8 }, { kg: 45, wdh: 7 }] }] }, { id: 'e3', art: 'profil', feld: 'groesse', wert: 181 }, { id: 'e4', art: 'profil', feld: 'position', wert: 'abwehr' }] }] };
    const s = await auf(IPHONE, { daten: a.daten }), n0 = (await daten(s, 'training')).einheiten.length; await k(s, '#leiste [data-wert=trainer]'); assert.match(await text(s, '.eintrag'), /52 cm[^]*45.kg.×.8[^]*181 cm[^]*Verteidiger/);
    assert.ok(!(await daten(s, 'training')).tests.some(x => x.wert === 52), 'erst nach dem Tipp');
    await k(s, '[data-akt=eintragJa][data-id=e1]'); let d = await daten(s, 'training'); assert.deepEqual(d.tests.filter(x => x.wert === 52).map(x => [x.name, x.von]), [['Vertikalsprung', 'trainer']]); assert.match(await text(s, '.eintrag.ja'), /Eingetragen · vom Trainer/);
    await k(s, '[data-akt=eintragNein][data-id=e3]'); assert.equal((await daten(s, 'koerper'))?.profil.length ?? 0, 0); await k(s, '[data-akt=eintragAlle]'); d = await daten(s, 'training'); assert.equal(d.einheiten.length, n0 + 1); assert.equal((await daten(s, 'plan')).regeln.position, 'abwehr');
    await k(s, '[data-akt=eintragJa][data-id=e3]'); assert.equal((await daten(s, 'koerper')).profil[0].wert, 181);
    for (const e of ['e1', 'e2', 'e3', 'e4']) await k(s, `[data-akt=eintragWeg][data-id=${e}]`);
    d = await daten(s, 'training'); assert.deepEqual([d.einheiten.length, d.tests.some(x => x.wert === 52), (await daten(s, 'koerper')).profil[0].wert, (await daten(s, 'plan')).regeln.position], [n0, false, null, null]);
    await k(s, '[data-akt=eintragJa][data-id=e1]'); assert.equal((await daten(s, 'training')).tests.filter(x => x.wert === 52).length, 1); await zu(s);
  });
});

gruppe('Pulszonen', async t => {
  const tresor = await leiteGym(PW, REPO), zz = n => String(n).padStart(2, '0');
  t.test('Kurzbefehl bringt Puls, Strecke, Gewicht: Lauf wird gegen die Zielzone ausgewertet', async () => {
    const a = alles(), d = plus(TAG, -1); a.daten.athlytic.tage[d].trainings = [{ art: 'Running', min: 40, start: '10:00' }]; a.daten.koerper = { werte: [], profil: [{ id: 'zonen', wert: [135, 151, 166, 181] }] };
    const s = await auf(IPHONE, { daten: a.daten, github: new FalschesGitHub({ 'dashboard-daten/plan.json': '{}' }), token: 'github_pat_test', geraet: { dash, tresor } }), adresse = await s.evaluate(async () => (await import('/js/einstellungen.js')).kurzbefehlAdresse());
    const z = Array.from({ length: 40 }, (_, i) => `${d}T10:${zz(i)}:00`), t1 = ['Puls', ...z, ...z.map((_, i) => (i < 12 ? 158 : 142)), 'Strecke', ...z, ...z.map(() => '0,15'), 'VO2max', `${d}T10:41:00`, '49,2', 'Gewicht', `${d}T08:00:00`, '70,4'].join('\n');
    const p = await s.context().newPage(); await p.goto(adresse + encodeURIComponent(t1)); assert.match(await p.textContent('#aus'), /✓ Verschlüsselt angekommen: Puls \(1 Training erkannt\), Strecke, VO₂max, Gewicht/); await p.goto('about:blank'); await p.goto(adresse + encodeURIComponent(t1)); assert.match(await p.textContent('#aus'), /Schon da/); await p.close();
    await s.evaluate(() => dispatchEvent(new Event('online'))); await bis(s, async () => (await daten(s, 'training')).einheiten.some(e => e.uhr?.[0].hf), 'Puls da'); const e = (await daten(s, 'training')).einheiten.find(x => x.datum === d && x.uhr); assert.deepEqual([e.uhr[0].km, e.uhr[0].hoch, e.uhr[0].hf.length], [6, 158, 40]);
    assert.deepEqual((await daten(s, 'koerper')).werte.map(x => [x.art, x.wert, x.von]), [['gewicht', 70.4, 'uhr'], ['vo2max', 49.2, 'uhr']]);
    await s.evaluate(async id => { (await import('/js/akt.js')).aktionen.einheitZeigen({ dataset: { id } }); }, e.id); await w(s, 600); assert.match(await text(s, '.laufaus'), /76 % in Zone 2, 9 Min zu schnell[^]*Fang langsamer an[^]*6:40[^]*Zone 2: 135–150/); await k(s, '.laufaus [data-akt=zonen]'); assert.match(await text(s, '.blatt'), /135–150/); await zu(s);
  });
  t.test('Vor dem Lauf steht die Zielzone, Angaben und Grenzen lassen sich ändern', async () => {
    const a = alles(); a.daten.plan.tage = [{ id: TAG, einheit: 'dauerlauf' }]; const s = await auf(IPHONE, { daten: a.daten }); assert.match(await text(s, '#h-held .laufziel'), /^Zone 2: \d+–\d+$/);
    await k(s, '#h-held .laufziel'); await k(s, '.blatt [data-akt=angaben]'); await setze(s, '[name=geburtsjahr]', '1987'); await setze(s, '[name=groesse]', '1,8'); await k(s, '[data-fertig]'); assert.match(await text(s, '.blatt'), /120 bis 230 cm/); await setze(s, '[name=groesse]', '180'); await k(s, '[data-fertig]', 900); assert.match(await text(s, '.blatt'), /geschätzt aus dem Alter/);
    await k(s, '[data-grenzen]'); for (const [i, v] of [140, 155, 170, 185].entries()) await setze(s, `[name=g${i}]`, String(v)); await k(s, '[data-fertig]', 900); await k(s, '.blatt [data-zu]', 900); assert.equal(await text(s, '#h-held .laufziel'), 'Zone 2: 140–154');
    await k(s, '[data-akt=los]'); await k(s, '[data-akt=ehAufEnde]'); assert.match(await text(s, '.eh-fuss'), /Zone 2: 140–154/); await zu(s);
  });
});

gruppe('Werte', async t => {
  t.test('Wöchentliche Gewichtsfrage, Karte mit Folgen, Sag’s einfach kennt den Beep-Test', async () => {
    const tresor = await leiteGym(PW, REPO), s = await auf(IPHONE, { daten: alles().daten, geraet: { dash, tresor } }); await k(s, '#leiste [data-wert=trainer]'); assert.match(await text(s, '.frage'), /Wie viel wiegst du/);
    await k(s, '[data-akt=gewichtJa]'); await setze(s, '[name=wert]', '7'); await k(s, '[data-fertig]'); assert.match(await text(s, '.blatt'), /30 bis 200 kg/); await setze(s, '[name=wert]', '70,5'); await k(s, '[data-fertig]', 900); assert.equal(await s.locator('.frage').count(), 0); assert.deepEqual((await daten(s, 'koerper')).werte.map(x => [x.id, x.wert]), [['gewicht-' + TAG, 70.5]]);
    await k(s, '#leiste [data-wert=fortschritt]'); assert.match(await text(s, '#f-werte'), /70,5 kg/); await k(s, '#f-werte [data-akt=angaben]'); assert.equal(await s.inputValue('[name=gewicht]'), '70,5'); await zu(s);
    const o = await auf(IPHONE, { daten: alles().daten, geraet: { dash, tresor } }); await k(o, '#leiste [data-wert=trainer]'); await k(o, '[data-akt=gewichtNein]'); await o.getByText('Nicht mehr fragen').click(); await w(o, 400); assert.equal(await o.locator('.frage').count(), 0);
    assert.deepEqual(await o.evaluate(async h => (await import('/js/text.js')).lies('Beep-Test Level 8,5 geschafft', { heute: h, einheiten: [], plan: { einheiten: [] } }).taten?.map(x => [x.name, x.wert, x.einheit]), TAG), [['Beep-Test', 8.5, 'Level']]); await zu(o);
  });
});

gruppe('Ziele', async t => {
  t.test('sechs Ziele aus der Zentrale stehen unter Fortschritt, jedes öffnet Details, Dunk rechnet aus der Reichhöhe', async () => {
    const tresor = await leiteGym(PW, REPO), a = alles();
    a.daten.ziele = { prioritaeten: [], ziele: [] }; a.daten.koerper = { werte: [], profil: [{ id: 'reichhoehe', wert: 230 }] };
    const gh = new FalschesGitHub({ 'gym-daten/ziele.json': JSON.stringify({ ziele: sechsZiele(), prioritaeten: [] }), 'dashboard-daten/plan.json': '{}' });
    const s = await auf(IPHONE, { daten: a.daten, github: gh, token: 'github_pat_test', geraet: { dash, tresor } });
    await bis(s, async () => (await daten(s, 'ziele'))?.ziele.length === 6, 'Ziele geholt'); await k(s, '#leiste [data-wert=fortschritt]');
    const namen = await s.evaluate(() => [...document.querySelectorAll('.zielkarte b.eine')].map(x => x.textContent)); assert.deepEqual(namen, ['Beep-Test', 'Dunken', 'Ausdauer', 'Sprungkraft', 'Muskeln', 'Schnelligkeit']);
    assert.match(await text(s, '.zielkarte[data-id=ziel-dunk]'), /noch 46 cm Sprunghöhe/); assert.match(await text(s, '.zielkarte[data-id=ziel-muskeln]'), /von|Gruppen/);
    for (const id of ['beep', 'dunk', 'ausdauer', 'sprung', 'muskeln', 'schnell']) { await k(s, `.zielkarte[data-id=ziel-${id}]`, 900); assert.ok((await text(s, '.blatt .blattinhalt')).length > 60, id + ' leer'); await k(s, '.blatt [data-zu]', 900); }
    await k(s, '.zielkarte[data-id=ziel-dunk]', 900); assert.match(await text(s, '.blatt'), /3,20 m[^]*2,30 m/); await k(s, '.blatt [data-zu]', 900);
    // Ziel setzen: bei Sprints muss es schneller sein
    await k(s, '.zielkarte[data-id=ziel-schnell]', 900); await k(s, '.blatt [data-aendern]', 900); await setze(s, '[name=ziel]', '4,5'); await k(s, '[data-fertig]', 900); assert.equal((await daten(s, 'ziele')).ziele.find(z => z.id === 'ziel-schnell').ziel, 4.5);
    assert.ok(!JSON.stringify(await daten(s, 'ziele')).includes('230'), 'keine Körperwerte in ziele.json'); await zu(s);
  });
  t.test('gute Erholung mit Zielen: „Heute“ zeigt den Testhinweis und stürzt nicht ab', async () => {
    const a = alles(); a.daten.ziele = { prioritaeten: [], ziele: sechsZiele() };
    for (let i = 0; i < 60; i++) Object.assign(a.daten.athlytic.tage[plus(TAG, -i)], { erholung: 80, belastung: 3, schlafMin: 480 }); a.daten.training.sport = []; a.daten.plan.spiele = [];
    const s = await auf(IPHONE, { daten: a.daten, geraet: { dash: { ...dash, einstellungen: { vorlagen: {}, ferien: [] } } } });
    assert.match(await text(s, '#h-form'), /Guter Tag für deinen Test: Beep-Test/); assert.ok((await text(s, '#h-rat')).length > 0, 'Seite bis unten gezeichnet'); await zu(s);
  });
});

gruppe('Live reden', async t => {
  const merke = s => s.evaluate(() => { window.__kopie = []; window.__auf = []; Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: x => { window.__kopie.push(x); return window.__verboten ? Promise.reject(new Error('nein')) : Promise.resolve(); } } }); HTMLAnchorElement.prototype.click = function () { window.__auf.push(this.href); }; });
  t.test('ohne Link erklärt die App den Weg, mit Link: kopieren, öffnen, Hinweis; keine Gesundheitswerte', async () => {
    const a = alles(); a.daten.ziele = { prioritaeten: [], ziele: sechsZiele() }; a.daten.koerper = { werte: [], profil: [{ id: 'reichhoehe', wert: 231 }] };
    a.daten.trainer.nachrichten.push({ id: 'h1', von: 'trainer', zeit: a.daten.trainer.nachrichten.at(-1)?.zeit ?? '2027-03-08T09:00:00Z', text: 'Deine HRV ist heute 31 ms. Mach den Lauf locker.' });
    const s = await auf(IPHONE, { daten: a.daten, geraet: { dash, projekt: 'https://claude.ai/project/alt' } }); await merke(s);
    await k(s, '#leiste [data-wert=trainer]'); await k(s, '[data-akt=liveReden]', 900);
    assert.match(await text(s, '.blatt'), /claude\.ai\/chat/); assert.deepEqual(await s.evaluate(() => window.__auf), [], 'nichts Altes geöffnet');
    await k(s, '.blatt [data-einst]', 1200); const feld = '.blatt [name=chatLink]';
    await setze(s, feld, 'https://claude.ai/share/abc'); await s.evaluate(f => document.querySelector(f).dispatchEvent(new Event('change', { bubbles: true })), feld);
    assert.match(await text(s, '#meldung'), /geteilter Link/);
    await setze(s, feld, 'claude.ai/chat/1234-abcd'); await s.evaluate(f => document.querySelector(f).dispatchEvent(new Event('change', { bubbles: true })), feld);
    await k(s, '.blatt [data-zu]', 900); await k(s, '[data-akt=liveReden]', 400);
    assert.deepEqual(await s.evaluate(() => window.__auf), ['https://claude.ai/chat/1234-abcd']); assert.match(await text(s, '#meldung'), /Zusammenfassung kopiert – im Chat einfügen/);
    const kopie = await s.evaluate(() => window.__kopie.at(-1));
    for (const x of [/Ziele:/, /Beep-Test: noch nicht gemessen/, /Dunken: jetzt 44 cm/, /Plan der nächsten Tage:\n- Heute/, /Letzte Trainings:\n- /, /Mach den Lauf locker/]) assert.match(kopie, x);
    assert.doesNotMatch(kopie, /HRV|Reichhöhe|231|90 cm/);
    // Kopieren verboten: Text steht zum Selbstkopieren da
    await s.evaluate(() => { window.__verboten = 1; }); await k(s, '[data-akt=liveReden]', 900); assert.match(await s.evaluate(() => document.querySelector('.kopierfeld')?.value ?? ''), /Ziele:/); await zu(s);
  });
});

// Jede Karte und jeder Wert öffnet etwas: je Art die ersten zwei und das letzte
gruppe('Läufe', async t => {
  t.test('Alle Läufe mit Werten, Zonen, Intervallen, Bestwerten, Spielen, Belastung und Weg zum Beep-Ziel', async () => {
    const a = alles(), u = uhrLaeufe(TAG, plus); a.daten.training.einheiten.push(...u.einheiten); a.daten.training.sport.push(...u.sport); a.daten.ziele = { prioritaeten: [], ziele: sechsZiele() }; a.daten.ziele.ziele[0].ziel = 11;
    const s = await auf(IPHONE, { daten: a.daten }); await k(s, '#leiste [data-wert=fortschritt]', 600);
    const karte = await text(s, '#f-laeufe'); for (const r of [/Weg zum Beep-Test.*\/ 11/s, /Belastung, 7 Tage/, /Bestwerte/, /Tempo bei gleichem Puls.*Puls 148/s, /Hockey-Spiele/, /Umfang je Woche/, /Neuer Bestwert/]) assert.match(karte, r);
    await k(s, '#f-laeufe [data-akt=mehr][data-was=laeufe].textknopf', 700); assert.equal(await s.evaluate(() => document.querySelectorAll('.blatt [data-akt=lauf]').length), 6);
    await k(s, `.blatt [data-akt=lauf][data-id="einheiten|${u.einheiten[3].id}"]`, 900);
    const lauf = await text(s, '.blatt:last-of-type, .schleier:last-of-type .blatt'); for (const r of [/Strecke/, /3,9 km/, /Tempo pro km/, /Zeit in den Pulszonen/, /Zone 4/, /Intervalle/, /Runde 3/, /700 m/, /Neuer Bestwert/]) assert.match(lauf, r);
    await zuBlaetter(s);
    await k(s, '#f-laeufe [data-was=beepweg]', 700); assert.match(await text(s, '.blatt'), /Level \d.*Ziel.*Level 11.*Geschätzt|Level \d[^]*Level 11/i); assert.ok(await s.locator('.blatt .diagramm svg').count()); await zuBlaetter(s);
    await k(s, '#f-laeufe [data-was=tempo]', 700); assert.ok(await s.locator('.blatt .diagramm svg').count()); assert.match(await text(s, '.blatt .diagramm figcaption'), /\d:\d\d \/km/); await zuBlaetter(s);
    await k(s, '#f-laeufe [data-was=spiele]', 700); assert.match(await text(s, '.blatt'), /gegen das davor[^]*5,6 km \(\+10 %\)[^]*18 Min/); await zuBlaetter(s);
    await k(s, '#f-laeufe [data-was=belastung]', 700); assert.match(await text(s, '.blatt'), /Umfang, letzte 7 Tage[^]*Zone 4–5/); await zuBlaetter(s);
    await k(s, '#f-laeufe [data-was=bestlauf].gzl', 700); assert.match(await text(s, '.blatt'), /Schnellster Kilometer[^]*Längster Lauf[^]*Beste Intervall-Runde/); await zu(s);
  });
  t.test('Ohne Läufe: erklärt, wie sie reinkommen', async () => {
    const s = await auf(IPHONE, { daten: {} }); await k(s, '#leiste [data-wert=fortschritt]', 600);
    assert.match(await text(s, '#f-laeufe'), /Kurzbefehl „Gym“[^]*Hockey[^]*Anleitung für den Kurzbefehl/); await k(s, '#f-laeufe [data-akt=uhrAnleitung]', 700); assert.match(await text(s, '.blatt'), /Apple Watch-Training/); await zu(s);
  });
});

const ZIELE_TIPPEN = ['.karte:not(.koerperkarte)', '.koerperkarte h2', '.kpis>*', '.werte>*', '.balken>*', '.rekorde>*', '.arbeit>*', '.kalender button.kz', '.laufbalken>*', '#f-laeufe .gzl', '#f-laeufe .warnung', '#f-laeufe .bestneu', '.profil li button', '.gefuehl', '.rat', '.kk-text', '.einladung.schmal', '.lastreihe'];
async function zuBlaetter(s) { for (let i = 0; i < 4 && await s.evaluate(() => { const z = [...document.querySelectorAll('.blatt [data-zu]')].at(-1); z?.click(); return !!z; }); i++) await w(s, 450); }
async function alleAntippen(s, seite) {
  const stumm = [];
  for (const sel of ZIELE_TIPPEN) {
    const n = await s.evaluate(([q, p]) => [...document.querySelectorAll(p + ' ' + q)].filter(e => e.getClientRects().length).length, [sel, seite]);
    for (const i of new Set([0, 1, n - 1].filter(i => i >= 0 && i < n))) {
      const was = await s.evaluate(([q, p, i]) => {
        const e = [...document.querySelectorAll(p + ' ' + q)].filter(x => x.getClientRects().length)[i], ziel = e.matches('.karte') ? e.querySelector('h2, .titel') ?? e : e;
        ziel.click(); return (e.querySelector('h2, .titel, b, small')?.textContent ?? e.textContent).slice(0, 30);
      }, [sel, seite, i]);
      await w(s, 250);
      const auf = await s.evaluate(() => !!document.querySelector('.blatt, .menue'));
      if (!auf) stumm.push(`${seite} ${sel} #${i} „${was}“`);
      const inhalt = await s.evaluate(() => { const b = [...document.querySelectorAll('.blatt')].at(-1); if (!b || b.parentElement.classList.contains('geht')) return null; const t = b.querySelector('.blattinhalt').textContent.trim().length; b.querySelector('.blattinhalt [data-akt=mehr], .blattinhalt [data-akt=uebungVerlauf], .blattinhalt [data-akt=einheitZeigen], .blattinhalt [data-akt=uebungZeigen], .blattinhalt [data-akt=zielZeigen]')?.click(); return t; });
      if (inhalt != null && inhalt < 20) stumm.push(`${seite} ${sel} #${i} „${was}“: Fenster leer`);
      await w(s, 250);
      for (let j = 0; j < 4 && await s.evaluate(() => { const m = document.querySelector('.menuefang, .fang:not(svg *)'); if (m) { m.click(); return true; } const z = [...document.querySelectorAll('.blatt [data-zu]')].at(-1); z?.click(); return !!z; }); j++) await w(s, 450);
    }
  }
  return stumm;
}
gruppe('Antippen', async t => {
  t.test('jede Karte und jeder Wert öffnet Details, mit Daten', async () => {
    const a = alles(); a.daten.ziele = { prioritaeten: [], ziele: sechsZiele() };
    const s = await auf(IPHONE, { daten: a.daten, geraet: { dash } });
    let stumm = await alleAntippen(s, '#heute');
    await k(s, '#leiste [data-wert=fortschritt]'); stumm.push(...await alleAntippen(s, '#fortschritt'));
    await k(s, '#leiste [data-wert=plan]'); stumm.push(...await alleAntippen(s, '#plan'));
    assert.deepEqual(stumm, []); await zu(s);
  });
  t.test('auch ganz ohne Daten geht kein Tipp ins Leere', async () => {
    const s = await auf(IPHONE, { daten: {} });
    let stumm = await alleAntippen(s, '#heute');
    await k(s, '#leiste [data-wert=fortschritt]'); stumm.push(...await alleAntippen(s, '#fortschritt'));
    await k(s, '#leiste [data-wert=plan]'); stumm.push(...await alleAntippen(s, '#plan'));
    assert.deepEqual(stumm, []); await zu(s);
  });
});

// ── Sprach-Trainer ────────────────────────────────────────
const spur = s => s.evaluate(async () => { const x = (await import('./js/ansage.js')).spion(); return x && { ...x, gesagt: (x.gesagt ?? []).map(g => ({ t: g.t, sag: g.sag.join(' ') })) }; });
const ton = (s, was, warte = 500) => s.evaluate(async q => { const m = await import('./js/ansage.js'); return m[q[0]](...q.slice(1)); }, was).then(() => w(s, 100, warte));
const bisSpur = async (s, f) => { let x; for (let i = 0; i < 40; i++) { x = await spur(s); if (x && f(x)) return x; await w(s, 100, 150); } assert.fail('Spur kam nicht: ' + JSON.stringify(x && { titel: x.titel, laeuft: x.laeuft, fehlt: x.fehlt, stelle: x.stelle })); };
const zumLauf = async geraet => { const a = push(); a.daten.plan.tage[0].einheit = 'intervalle'; const s = await auf(IPHONE, { ...a, geraet }); await k(s, '[data-akt=los]'); await k(s, '[data-akt=ehAufEnde]'); return s; };
const zumKraft = async geraet => { const s = await auf(IPHONE, { ...push(), geraet }); await k(s, '[data-akt=los]'); await k(s, '[data-akt=ehAufEnde]'); return s; };

test.describe('Sprach-Trainer', () => {
  test('Intervalle: Spur über die Musik, Uhr und Ton laufen zusammen, Überspringen und Anhalten', async () => {
    const s = await zumLauf();
    assert.match(await text(s, '.eh-fuss'), /Die Stimme sagt jeden Wechsel an/);
    await k(s, '[data-akt=ehUhr]', 100);
    let x = await bisSpur(s, x => x.laeuft && x.stelle > .3);
    assert.equal(x.schloss, false); assert.equal(x.fehlt, false);
    assert.deepEqual(x.gesagt.slice(0, 2).map(g => g.sag), ['start_in_10', 'schnell_fuer z4 minuten']);
    await k(s, '[data-akt=ehUhrVor]', 100);
    await bisSpur(s, x => x.stelle >= 9.9 && x.laeuft);
    await k(s, '[data-akt=ehUhrHalt]', 100); assert.equal((await spur(s)).laeuft, false);
    await k(s, '[data-akt=ehUhrHalt]', 100); await bisSpur(s, x => x.laeuft);
    await k(s, '[data-akt=ehUhrEnde]', 300); assert.equal(await spur(s), null, 'Beenden stoppt den Ton');
    await zu(s);
  });
  test('Krafttraining: nach dem Satz läuft die Pausen-Spur, +30 s baut sie neu, Überspringen beendet sie', async () => {
    const s = await zumKraft({ ansagenSchloss: true });
    await k(s, '[data-akt=ehSatzFertig]', 300);
    let x = await bisSpur(s, x => x.laeuft);
    assert.equal(x.schloss, false, 'im Krafttraining pausiert die Musik nie');
    assert.equal(x.gesagt[0].sag, 'noch10'); assert.match(x.gesagt[1].sag, /^naechster_satz u_bankdruecken z\d+ kilo z\d+ wdh$/);
    const vorher = x.gesagt[1].t;
    await k(s, '[data-akt=ehPlus30]', 300);
    x = await bisSpur(s, x => x.laeuft && x.gesagt[1]?.t === vorher + 30);
    await k(s, '[data-akt=ehPauseWeg]', 300); assert.equal(await spur(s), null);
    await zu(s);
  });
  test('Ansagen aus: es bleibt still, die Uhr läuft wie vorher', async () => {
    const s = await zumLauf({ ansagen: false });
    assert.match(await text(s, '.eh-fuss'), /Piept bei jedem Wechsel/);
    await k(s, '[data-akt=ehUhr]', 100); await w(s, 2000, 500); assert.equal(await spur(s), null);
    await zu(s);
  });
  test('Beep-Test: erklären, laufen, stoppen, bestätigen, als Test eintragen', async () => {
    const s = await auf();
    await s.evaluate(async () => (await import('./js/beeptest.js')).beepTest()); await w(s, 500);
    assert.match(await text(s, '.beepblatt'), /20 Meter abmessen.*Handballfeld/);
    await k(s, '.beepblatt [data-los]', 100);
    const x = await bisSpur(s, x => x.laeuft && x.stelle > .3);
    assert.equal(x.gesagt[0].sag, 'test_in_10');
    await ton(s, ['weiter', 150]);
    assert.match(await text(s, '.beeplauf'), /Stufe\s*3.*Bahn 3 von 8.*9,5 km\/h/s);
    await k(s, '.beepblatt [data-raus]', 300); assert.match(await text(s, '.menue'), /noch nicht eingetragen/);
    await s.evaluate(() => [...document.querySelectorAll('.menue button')].find(b => /Zurück/.test(b.textContent)).click()); await w(s, 500);
    await k(s, '.beepblatt [data-stopp]', 400);
    assert.match(await text(s, '.gross-zahl'), /Stufe 3, Bahn 1/, 'vorgeschlagen ist eine Bahn weniger als die letzte fertige');
    assert.equal((await daten(s, 'training')).tests.length, 3, 'ohne Bestätigung nichts eingetragen');
    await k(s, '.beepblatt [data-r="1"]', 300); await k(s, '.beepblatt [data-ein]', 500);
    const t = (await daten(s, 'training')).tests.at(-1);
    assert.deepEqual([t.name, t.wert, t.einheit, t.notiz, t.datum], ['Beep-Test', 3.3, 'Level', 'Stufe 3, Bahn 2', TAG]);
    await zu(s);
  });
  test('Einstellungen: aus, wenig oder mehr, Lautstärke, Modus; Ton testen', async () => {
    const s = await auf();
    await s.evaluate(async () => (await import('./js/akt.js')).aktionen.einstellungen()); await w(s, 600);
    await k(s, '[data-ans="ansagenMehr:ja"]'); await k(s, '[data-ans="ansagenLaut:leise"]'); await k(s, '[data-ans="ansagenSchloss:ja"]');
    const g = n => s.evaluate(n => JSON.parse(localStorage.getItem('gym.geraet.' + n)), n);
    assert.deepEqual([await g('ansagenMehr'), await g('ansagenLaut'), await g('ansagenSchloss')], [true, 'leise', true]);
    await k(s, '[data-anstest]', 100); const x = await bisSpur(s, x => x.gesagt[0]?.sag === 'test_ton'); assert.equal(x.schloss, true);
    await s.evaluate(() => [...document.querySelectorAll('input[name=ansagen]')].at(-1).click()); await w(s, 400);
    assert.equal(await g('ansagen'), false); assert.equal(await s.evaluate(() => document.querySelectorAll('[data-anstest]').length), 0);
    await zu(s);
  });
});
