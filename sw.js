// Service Worker: Die App startet und läuft komplett offline. Version immer zusammen mit js/version.js hochzählen.
const VERSION = 11;
const CACHE = `gym-v${VERSION}`, BILDER = 'gym-bilder-v1';
const DATEIEN = [
  './', 'index.html', 'manifest.json', 'css/app.css', 'fonts/inter.woff2', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  'bilder/koerper.webp', 'daten/uebungen.json', 'daten/modell.bin', 'daten/bewegungen.json', 'daten/hockey.json', 'ton/stimme.json', 'ton/stimme.mp3',
  ...['akt', 'app', 'athlytic', 'bausteine', 'blatt', 'diagramm', 'einheit', 'eintraege', 'einstellungen', 'geste', 'github', 'hilfe', 'hockey', 'hoehe', 'intervall', 'koerper3d', 'koerperkarte', 'krypto', 'logik', 'mischen', 'monatscheck', 'planer', 'profil', 'puls', 'quellen', 'rand', 'ratgeber', 'sagseinfach', 'sortieren', 'speicher', 'stand', 'tastatur', 'sync', 'text', 'tresor', 'uebungen', 'uebungsblatt', 'uhr', 'version', 'werte', 'zeit', 'zielrechnung', 'zusammenfassung', 'ansage', 'spur', 'beeptest', 'details', 'laeufe', 'laufansicht', 'zonen', 'seiten/fortschritt', 'seiten/heute', 'seiten/plan', 'seiten/rat', 'seiten/trainer'].map(n => `js/${n}.js`),
];
const kopie = (c, l) => c.addAll(l.map(d => new Request(d, { cache: 'reload' })));

self.addEventListener('install', e => {
  e.waitUntil((async () => {
    await kopie(await caches.open(CACHE), DATEIEN);
    // Übungsbilder: eigener Cache, damit eine neue Version sie nicht noch einmal lädt. Fehlt eins, startet die App trotzdem.
    const c = await caches.open(BILDER), { uebungen } = await (await caches.match('daten/uebungen.json')).json();
    const fehlt = []; for (const u of uebungen) if (!u.wie) for (const i of [0, 1]) { const p = `bilder/uebungen/${u.id}-${i}.webp`; if (!await c.match(p)) fehlt.push(p); }
    for (let i = 0; i < fehlt.length; i += 12) await Promise.allSettled(fehlt.slice(i, i + 12).map(p => c.add(p)));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('gym-') && k !== CACHE && k !== BILDER).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  // Nur die eigenen Dateien. GitHub geht immer direkt ins Netz und wird hier nie gespeichert.
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (/kurzbefehl\.(html|js)$/.test(u.pathname)) return;     // Seite für den iPhone-Kurzbefehl, immer frisch aus dem Netz
  const schluessel = e.request.mode === 'navigate' ? './' : e.request;
  e.respondWith((async () => {
    const c = await caches.open(u.pathname.includes('/bilder/uebungen/') ? BILDER : CACHE), da = await c.match(schluessel, { ignoreSearch: true });
    if (da) return da;
    const a = await fetch(e.request);
    if (a.ok) c.put(schluessel, a.clone()).catch(() => {});
    return a;
  })());
});
