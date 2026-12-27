// Gemeinsames für die Browser-Tests: kleiner Webserver, nachgebautes GitHub, feste Uhrzeit.
// Es geht nie eine echte Anfrage raus und es sind nie echte Daten im Spiel.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const lade = () => { try { return require('playwright'); } catch { return require(path.join(execSync('npm root -g').toString().trim(), 'playwright')); } };
export const { chromium, webkit } = lade();
export const WURZEL = path.resolve(import.meta.dirname, '..');
const ART = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json', png: 'image/png', webp: 'image/webp', woff2: 'font/woff2' };

/** ersatz(pfad, text) kann Dateien verändern, z. B. um eine neue Version vorzutäuschen */
export function server(ersatz) {
  return new Promise(ok => {
    const s = http.createServer((q, a) => {
      const p = path.join(WURZEL, decodeURIComponent(new URL(q.url, 'http://x').pathname).replace(/\/$/, '/index.html'));
      if (!p.startsWith(WURZEL) || !fs.existsSync(p)) return a.writeHead(404).end();
      a.writeHead(200, { 'Content-Type': (ART[path.extname(p).slice(1)] ?? 'text/plain') + ';charset=utf-8' }).end(ersatz?.(path.relative(WURZEL, p), p) ?? fs.readFileSync(p));
    }).listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${s.address().port}/`, zu: () => s.close() }));
  });
}

/** GitHub im Speicher: dateien = { 'pfad': 'inhalt' } */
export class FalschesGitHub {
  constructor(dateien = {}, { token = 'github_pat_test', commits = [] } = {}) { this.dateien = { ...dateien }; this.token = token; this.commits = commits; this.schreiben = []; this.vorSchreiben = null; this.repos = {}; }
  sha(t) { return createHash('sha1').update(t).digest('hex'); }
  antwort(status, daten) { return { status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: typeof daten === 'string' ? daten : JSON.stringify(daten) }; }
  async route(r) {
    const q = r.request(), u = new URL(q.url()), kopf = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: kopf });
    return r.fulfill(this.bearbeite(q.method(), decodeURIComponent(u.pathname), q.postDataJSON?.(), (await q.allHeaders()).authorization));
  }
  bearbeite(m, p, daten, auth) {
    const fremd = /^\/repos\/([^/]+\/[^/]+)$/.exec(p)?.[1];
    if (fremd && this.repos[fremd]) return this.antwort(200, { private: false, pushed_at: this.repos[fremd] });
    if (auth !== 'Bearer ' + this.token) return this.antwort(401, { message: 'Bad credentials' });
    const rest = p.replace(/^\/repos\/[^/]+\/[^/]+/, '');
    if (rest === '') return this.antwort(200, { private: true, permissions: { push: true }, pushed_at: '2027-03-10T08:00:00Z' });
    if (rest === '/commits') return this.antwort(200, this.commits.map(([t, d], i) => ({ sha: 'c' + i, commit: { message: t, committer: { date: d } } })));
    if (rest.startsWith('/commits/')) return this.antwort(200, { files: (this.commits[+rest.slice(10)]?.[2] ?? []).map(filename => ({ filename, status: 'modified' })) });
    if (rest.startsWith('/git/trees/')) return this.antwort(200, { tree: Object.entries(this.dateien).map(([path, t]) => ({ path, type: 'blob', sha: this.sha(t) })) });
    if (rest.startsWith('/git/blobs/')) { const t = Object.values(this.dateien).find(x => this.sha(x) === rest.split('/').pop()); return t == null ? this.antwort(404, {}) : { ...this.antwort(200, t), contentType: 'text/plain;charset=utf-8' }; }
    const datei = rest.replace('/contents/', '');
    if (m === 'GET') {
      if (this.dateien[datei] != null) return this.antwort(200, { sha: this.sha(this.dateien[datei]), content: Buffer.from(this.dateien[datei]).toString('base64').replace(/.{60}/g, '$&\n') });
      const l = Object.entries(this.dateien).filter(([k]) => k.startsWith(datei + '/')).map(([k, t]) => ({ type: 'file', name: k.slice(datei.length + 1), sha: this.sha(t) }));
      return l.length ? this.antwort(200, l) : this.antwort(404, { message: 'Not Found' });
    }
    this.vorSchreiben?.(datei);
    const da = this.dateien[datei];
    if (da != null && daten.sha !== this.sha(da)) return this.antwort(409, { message: 'sha passt nicht' });
    if (da == null && daten.sha) return this.antwort(409, { message: 'gibt es nicht' });
    const text = Buffer.from(daten.content, 'base64').toString('utf8');
    this.dateien[datei] = text;
    this.schreiben.push([datei, daten.message]);
    return this.antwort(200, { content: { sha: this.sha(text) } });
  }
  json(name) { return JSON.parse(this.dateien[`gym-daten/${name}.json`]); }
}

/**
 * Seite mit fester Uhrzeit und vorbereiteten Daten.
 * daten = { plan: {...}, … }, github = FalschesGitHub
 */
export async function seite(browser, url, { groesse = [1366, 1024], dichte = 1, zeit, daten = {}, geraet = {}, github, touch = false, token, sw = false, vorher, blur = true, rand, schirm, alsApp = false } = {}) {
  const k = await browser.newContext({ viewport: { width: groesse[0], height: groesse[1] }, ...(schirm && { screen: { width: schirm[0], height: schirm[1] } }), deviceScaleFactor: dichte, hasTouch: touch, isMobile: touch, locale: 'de-DE', timezoneId: 'Europe/Berlin', serviceWorkers: sw ? 'allow' : 'block' });
  const s = await k.newPage();
  s.fehler = []; s.setDefaultTimeout(8000);
  s.on('pageerror', e => s.fehler.push(String(e)));
  s.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) s.fehler.push(m.text()); });
  await k.route(/^https?:\/\/(?!127\.0\.0\.1)/, r => {
    const u = r.request().url();
    if (u.startsWith('https://api.github.com')) return github && !github.aus ? github.route(r) : r.abort();
    return r.abort();
  });
  if (zeit) await s.clock.install({ time: new Date(zeit) });
  await s.addInitScript(({ daten, geraet, token }) => {
    if (localStorage.getItem('gym.test')) return;
    localStorage.setItem('gym.test', '1');
    for (const [n, d] of Object.entries(daten)) localStorage.setItem('gym.daten.' + n, JSON.stringify(d));
    for (const [n, d] of Object.entries(geraet)) localStorage.setItem('gym.geraet.' + n, JSON.stringify(d));
    if (token) localStorage.setItem('gym.geraet.token', JSON.stringify(token));
  }, { daten, geraet, token });
  if (alsApp) await s.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value: true }));
  if (vorher) await vorher(s);
  // Notch und Home-Balken wie in der App vom Home-Bildschirm
  if (rand) await (await k.newCDPSession(s)).send('Emulation.setSafeAreaInsetsOverride', { insets: rand });
  await s.goto(url);
  // Ohne Grafikchip kostet Weichzeichnen bis zu 1 s pro Bild und verfälscht alle Gesten
  if (!blur) await s.addStyleTag({ content: '*{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}' });
  await s.evaluate(() => document.fonts.ready);
  if (zeit) await s.clock.runFor(600);
  await s.waitForTimeout(250);
  return s;
}

/** Chromium mit Software-Grafik, damit WebGL auch ohne Grafikchip läuft. */
export const starteBrowser = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
