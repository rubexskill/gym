// iPhone in WebKit als App vom Home-Bildschirm: kleiner WebDriver-Treiber für WebKitGTK (Playwrights WebKit gibt es hier nicht).
// Braucht WebKitWebDriver und eine Anzeige (z. B. Xvfb). Fehlt eins davon, überspringen die Tests. Nur erfundene Daten.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn, execSync } from 'node:child_process';
import { WURZEL } from './hilfen.mjs';
import { ZEIT } from './platzhalter.mjs';

export const IPHONE = [393, 852], RAND = { top: 59, bottom: 34 };
const da = p => { try { execSync(`command -v ${p}`, { stdio: 'ignore' }); return true; } catch { return false; } };
export const VERFUEGBAR = da('WebKitWebDriver') && da('Xvfb');
const ART = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2' };
const warte = ms => new Promise(r => setTimeout(r, ms));

/** Läuft im Browser vor der App: feste Uhrzeit, Daten, „vom Home-Bildschirm“, Fehler sammeln. */
const probe = (start) => `(() => {
  window.__fehler = [];
  addEventListener('error', e => __fehler.push(String(e.message || e.error)));
  addEventListener('unhandledrejection', e => __fehler.push('Promise: ' + String(e.reason)));
  const alt = console.error; console.error = (...a) => { __fehler.push(a.join(' ')); alt(...a); };
  Object.defineProperty(navigator, 'standalone', { value: true });
if (navigator.serviceWorker) navigator.serviceWorker.register = () => new Promise(() => {});   // sonst fängt er beim nächsten Laden den Rahmen ab
  const D = Date, off = D.parse(${JSON.stringify(ZEIT)}) - D.now();
  class F extends D { constructor(...a) { a.length ? super(...a) : super(D.now() + off); } static now() { return D.now() + off; } }
  window.Date = F;
  const s = ${JSON.stringify(start)};
  if (s && !localStorage.getItem('gym.test')) { localStorage.setItem('gym.test', '1'); for (const [n, d] of Object.entries(s.daten ?? {})) localStorage.setItem('gym.daten.' + n, JSON.stringify(d)); for (const [n, d] of Object.entries(s.geraet ?? {})) localStorage.setItem('gym.geraet.' + n, JSON.stringify(d)); }
})();`;

async function webserver() {
  let start = null;
  const s = http.createServer((q, a) => {
    const rel = decodeURIComponent(new URL(q.url, 'http://x').pathname).slice(1) || 'index.html';
    if (rel === '_probe.js') return a.writeHead(200, { 'Content-Type': 'text/javascript' }).end(probe(start));
    // MiniBrowser lässt sich nicht schmal genug ziehen: ein Rahmen mit genau den Maßen des iPhones
    if (rel === '_rahmen.html') return a.writeHead(200, { 'Content-Type': 'text/html;charset=utf-8' }).end(`<!doctype html><body style="margin:0;background:#000"><iframe id="r" style="display:block;width:${IPHONE[0]}px;height:${IPHONE[1]}px;border:0"></iframe>`);
    const p = path.join(WURZEL, rel);
    if (!p.startsWith(WURZEL) || !fs.existsSync(p)) return a.writeHead(404).end();
    let inhalt = fs.readFileSync(p);
    // Schwarzer Balken oben und Home-Strich wie am iPhone: env() gibt es in WebKitGTK nicht
    if (rel.endsWith('.css')) inhalt = String(inhalt).replace(/env\(safe-area-inset-top,0px\)/g, RAND.top + 'px').replace(/env\(safe-area-inset-bottom,0px\)/g, RAND.bottom + 'px').replace(/env\(safe-area-inset-(left|right)\)/g, '0px');
    if (rel === 'index.html') inhalt = String(inhalt).replace('<meta charset="utf-8">', '<meta charset="utf-8"><script src="_probe.js"></script>');
    a.writeHead(200, { 'Content-Type': (ART[path.extname(p).slice(1)] ?? 'text/plain') + ';charset=utf-8', 'Cache-Control': 'no-store' }).end(inhalt);
  });
  await new Promise(ok => s.listen(0, '127.0.0.1', ok));
  return { url: `http://127.0.0.1:${s.address().port}/`, setze: x => { start = x; }, zu: () => s.close() };
}

export async function starte() {
  const web = await webserver(), port = 4400 + Math.floor(Math.random() * 500), anzeige = ':' + (90 + Math.floor(Math.random() * 500));
  const x = spawn('Xvfb', [anzeige, '-screen', '0', '1200x1100x24', '-nolisten', 'tcp'], { stdio: 'ignore' });
  await warte(600);
  const wd = spawn('WebKitWebDriver', [`--port=${port}`], { stdio: 'ignore', env: { ...process.env, DISPLAY: anzeige, TZ: 'Europe/Berlin', LANG: 'de_DE.UTF-8', WEBKIT_DISABLE_COMPOSITING_MODE: '1' } });
  const basis = `http://127.0.0.1:${port}`;
  const ruf = async (methode, pfad, daten) => {
    const r = await fetch(basis + pfad, { method: methode, headers: { 'content-type': 'application/json' }, body: daten ? JSON.stringify(daten) : undefined }), j = await r.json();
    if (!r.ok) throw new Error(`${methode} ${pfad}: ${j.value?.message ?? r.status}`);
    return j.value;
  };
  for (let i = 0; i < 100; i++) { try { await ruf('GET', '/status'); break; } catch { await warte(100); } }
  const { sessionId } = await ruf('POST', '/session', { capabilities: { alwaysMatch: { browserName: 'MiniBrowser', 'webkitgtk:browserOptions': { binary: execSync('ls /usr/lib/*/webkit2gtk-*/MiniBrowser | head -1').toString().trim(), args: ['--automation'] } } } });
  const S = `/session/${sessionId}`;
  const js = (code, ...args) => ruf('POST', S + '/execute/sync', { script: code, args });
  await ruf('POST', S + '/window/rect', { width: 600, height: 1000 });
  const fahre = async (start, ziel = '') => {
    web.setze(start); await ruf('POST', S + '/frame/parent', {}).catch(() => {});
    await ruf('POST', S + '/url', { url: web.url + '_rahmen.html' }); await js('localStorage.clear()');
    await js('document.getElementById("r").src = arguments[0]', web.url + 'index.html' + ziel); await warte(300);
    await ruf('POST', S + '/frame', { id: 0 });
    for (let i = 0; i < 50 && !(await js('return !!window.__fehler && !!document.querySelector("#leiste button")')); i++) await warte(150);
    await warte(700);
  };
  return {
    js, ruf, fahre, warte,
    sichtbar: sel => js('return [...document.querySelectorAll(arguments[0])].filter(e => e.getClientRects().length).map(e => e.textContent).join(" | ")', sel),
    /** Ein echter Tipp mit dem Finger: an die Stelle scrollen und dort berühren. Sagt, was wirklich oben liegt. */
    async tipp(sel, i = -1) {
      const [x, y] = await js(`const l = [...document.querySelectorAll(arguments[0])].filter(e => e.getClientRects().length), e = l.at(arguments[1]); if (!e) throw new Error('nicht da: ' + arguments[0]); e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; const o = document.elementFromPoint(x, y); if (!(e === o || e.contains(o) || o?.closest('[data-akt]') === e)) throw new Error('verdeckt: ' + arguments[0] + ' durch ' + o?.className); return [x, y]`, sel, i);
      await ruf('POST', S + '/actions', { actions: [{ type: 'pointer', id: 'finger', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x: Math.round(x), y: Math.round(y) }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 60 }, { type: 'pointerUp', button: 0 }] }] });
      await warte(700);
    },
    /** Zweimal tippen mit 80 ms Abstand. */
    async doppelt(sel) {
      const [x, y] = await js(`const e = [...document.querySelectorAll(arguments[0])].filter(e => e.getClientRects().length)[0]; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]`, sel);
      const tipp = [{ type: 'pointerDown', button: 0 }, { type: 'pause', duration: 50 }, { type: 'pointerUp', button: 0 }];
      await ruf('POST', S + '/actions', { actions: [{ type: 'pointer', id: 'finger', parameters: { pointerType: 'touch' }, actions: [{ type: 'pointerMove', duration: 0, x: Math.round(x), y: Math.round(y) }, ...tipp, { type: 'pause', duration: 80 }, ...tipp] }] });
      await warte(900);
    },
    bild: async datei => fs.writeFileSync(datei, Buffer.from(await ruf('GET', S + '/screenshot'), 'base64')),
    fehler: () => js('return window.__fehler'),
    async zu() { await ruf('DELETE', S).catch(() => {}); wd.kill(); x.kill(); web.zu(); },
  };
}
