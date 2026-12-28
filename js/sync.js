// Abgleich mit dem privaten Repo: zentrale/gym-daten/*.json. Aus dashboard-daten/ wird nur gelesen.
import { DATEIEN, LEER, hole, holeBasis, istOffen, uebernimm, kopie, pruefe, beiAenderung, geraet, setze } from './speicher.js';
import { mische, gleich } from './mischen.js';
import { frage, inBase64, schluessel, zentrale, zweig } from './github.js';
import { tresor, gesundheitsTresor, verschluessle, entschluessle, istHuelle, aussen } from './tresor.js';
import { auszug } from './athlytic.js';

/** art: 'aus' | 'laeuft' | 'gut' | 'fehler' | 'offline' */
export let zustand = { art: schluessel() ? 'laeuft' : 'aus', text: '', zeit: geraet.hole('syncZeit') };
const hoerer = new Set();
export const beiZustand = f => hoerer.add(f);
const melde = (art, text = '') => {
  zustand = { art, text, zeit: art === 'gut' ? new Date().toISOString() : zustand.zeit };
  if (art === 'gut') geraet.setze('syncZeit', zustand.zeit);
  hoerer.forEach(f => f(zustand));
};

const pfad = (ordner, name) => `/repos/${zentrale()}/contents/${ordner}${name ? `/${name}.json` : ''}`;
const ref = () => '?ref=' + encodeURIComponent(zweig());

/** Datei im Repo lesen. Kaputtes JSON wird gemeldet und nie überschrieben. */
async function lies(name, sha) {
  const text = await frage(`/repos/${zentrale()}/git/blobs/${sha}`, { art: 'application/vnd.github.raw+json' });
  try { return JSON.parse(text); }
  catch { throw new Error(`${name}.json ist kein gültiges JSON`); }
}

/** Diese Dateien gehen nur verschlüsselt in die Zentrale. Ohne Gym-Passwort bleiben sie auf dem Gerät. */
export const GEHEIM = new Set(['training', 'inbox', 'trainer', 'athlytic', 'koerper']);
async function gleicheAb(name, shaVonListe) {
  const geheim = GEHEIM.has(name);
  if (geheim && !tresor()) return;
  const merk = geraet.hole('sha', {});
  let sha = shaVonListe;
  for (let versuch = 0; ; versuch++) {
    if (sha && sha === merk[name] && !istOffen(name)) return;     // nichts Neues auf beiden Seiten
    const vorher = kopie(hole(name));
    let fern = !sha ? null : sha === merk[name] && holeBasis(name) ? holeBasis(name) : await lies(name, sha), offenDa = false;
    if (geheim && istHuelle(fern)) fern = await entschluessle(name, fern);
    else if (geheim && fern && sha !== merk[name]) offenDa = true;     // liegt unverschlüsselt da: jetzt verschlüsselt schreiben
    const ergebnis = fern ? mische(holeBasis(name), vorher, pruefe(name, fern)) : vorher;
    if (!fern && gleich(vorher, LEER[name])) return;
    if (!fern || offenDa || !gleich(ergebnis, fern)) {
      try { sha = await schreibe(name, geheim ? await verschluessle(name, ergebnis, aussen(name, ergebnis)) : ergebnis, sha); }
      catch (e) {
        if (versuch < 3 && (e.status === 409 || e.status === 422)) { sha = (await liste('gym-daten'))[name]; continue; }     // jemand war schneller
        throw e;
      }
    }
    uebernimm(name, vorher, ergebnis);
    geraet.setze('sha', { ...geraet.hole('sha', {}), [name]: sha });
    return;
  }
}
async function schreibe(name, inhalt, sha) {
  const a = await frage(pfad('gym-daten', name), { methode: 'PUT', daten: { message: `Gym-Sync: ${name}`, content: inBase64(JSON.stringify(inhalt, null, 2) + '\n'), branch: zweig(), ...(sha && { sha }) } });
  return a.content.sha;
}

async function liste(ordner) {
  try {
    const l = await frage(pfad(ordner) + ref());
    return Object.fromEntries(l.filter(d => d.type === 'file' && d.name.endsWith('.json')).map(d => [d.name.slice(0, -5), d.sha]));
  } catch (e) {
    if (e.status !== 404) throw e;
    await frage(`/repos/${zentrale()}`);     // Ordner fehlt noch – oder sieht der Schlüssel das Repo nicht?
    return {};
  }
}

/** Plan, Termine und Vorlagen des Dashboards, nur zum Lesen: { plan, termine, einstellungen } */
export const dash = () => geraet.hole('dash', {});
async function holeDashboard(da) {
  const merk = geraet.hole('dashSha', {}), neu = { ...dash() };
  let anders = false;
  for (const n of ['plan', 'termine', 'einstellungen']) {
    if (!da[n] || da[n] === merk[n]) continue;
    const d = await lies(n, da[n]);
    // Nur was die Gym-App braucht
    neu[n] = n === 'plan' ? { bloecke: (d.bloecke ?? []).map(({ id, datum, start, ende, titel }) => ({ id, datum, start, ende, titel })) } : n === 'termine' ? { termine: (d.termine ?? []).map(({ id, datum, zeit, ende, titel }) => ({ id, datum, zeit, ende, titel })) } : { ferien: d.ferien ?? [], vorlagen: d.vorlagen ?? {}, name: d.profil?.name };
    merk[n] = da[n]; anders = true;
  }
  if (anders) { geraet.setze('dash', neu); geraet.setze('dashSha', merk); hoerer.forEach(f => f(zustand, 'dash')); }
  // Athlytic: entschlüsseln und eine Kopie mit dem Gym-Passwort sichern (über den normalen Abgleich)
  if (gesundheitsTresor() && da.gesundheit && da.gesundheit !== merk.gesundheit) {
    const h = await lies('gesundheit', da.gesundheit);
    if (istHuelle(h)) {
      const d = await entschluessle('gesundheit', h, gesundheitsTresor(), 'gesundheit'), t = auszug(d.tage);
      const { geaendert, ...alt } = hole('athlytic').tage ?? {};
      if (!gleich(alt, t)) setze('athlytic', 'tage', t);
      geraet.setze('dashSha', { ...geraet.hole('dashSha', {}), gesundheit: da.gesundheit });
    }
  }
}

/** Trainings aus dem eigenen Kurzbefehl. Die Datei schreibt nur der Kurzbefehl, die App liest sie. */
async function holeUhr(sha) {
  if (!sha || !tresor() || sha === geraet.hole('uhrSha')) return;
  const h = await lies('uhr', sha); if (!istHuelle(h)) return;
  const d = await entschluessle('uhr', h); geraet.setze('uhr', (d.trainings ?? []).slice(-60)); geraet.setze('uhrPuls', d.bloecke ?? []); geraet.setze('uhrWerte', d.werte ?? []); geraet.setze('uhrSha', sha); hoerer.forEach(f => f(zustand, 'uhr'));
}

/** Kurze Zahlen ohne Gesundheitswerte für den Trainer im Claude-Projekt. app.js liefert sie. */
let standVon = null;
export const liefereStand = f => { standVon = f; };
async function schreibeStand(sha) {
  const s = standVon?.();
  if (!s) return;
  const neu = JSON.stringify(s);
  if (neu === geraet.hole('standText')) return;
  await schreibe('stand', s, sha);
  geraet.setze('standText', neu);
}

export const fehlerText = e =>
  e.status === 401 ? 'Zugangsschlüssel ungültig oder abgelaufen' :
  e.status === 403 ? 'Der Schlüssel darf hier nicht schreiben (Contents: Read and write)' :
  e.status === 404 ? 'Repo nicht gefunden – hat der Schlüssel Zugriff auf „zentrale“?' :
  e instanceof TypeError ? 'Keine Verbindung' : e.message;

let laeuft = null, nochmal = false;
export function gleicheAlles() {
  if (!schluessel()) { melde('aus'); return Promise.resolve(); }
  if (laeuft) { nochmal = true; return laeuft; }
  laeuft = (async () => {
    melde('laeuft');
    const fehler = [], versuche = async f => { try { await f(); } catch (e) { if (e instanceof TypeError || e.status === 401) throw e; fehler.push(e); } };
    try {
      const [da, dd] = await Promise.all([liste('gym-daten'), liste('dashboard-daten')]);
      await versuche(() => holeDashboard(dd));
      for (const n of DATEIEN) await versuche(() => gleicheAb(n, da[n]));
      await versuche(() => holeUhr(da.uhr));
      await versuche(() => schreibeStand(da.stand));
      if (fehler.length) melde('fehler', fehlerText(fehler[0])); else melde('gut');
    } catch (e) { melde(e instanceof TypeError ? 'offline' : 'fehler', fehlerText(e)); }
  })().finally(() => {
    laeuft = null;
    if (nochmal) { nochmal = false; setTimeout(gleicheAlles, 500); }
  });
  return laeuft;
}

/** Liegt schon etwas Verschlüsseltes da? null = nein, true/false = Schlüssel passt / passt nicht. */
export async function pruefeTresor(t) {
  const da = await liste('gym-daten');
  for (const n of [...GEHEIM, 'uhr']) {
    const h = da[n] && await lies(n, da[n]);
    if (istHuelle(h)) try { await entschluessle(n, h, t); return true; } catch { return false; }
  }
  return null;
}
export async function pruefeGesundheit(t) {
  const da = await liste('dashboard-daten'), h = da.gesundheit && await lies('gesundheit', da.gesundheit);
  if (!istHuelle(h)) return null;
  try { await entschluessle('gesundheit', h, t, 'gesundheit'); return true; } catch { return false; }
}
/** Schlüssel ausprobieren, bevor er gespeichert wird. */
export async function pruefeSchluessel(t, repo = zentrale()) {
  const r = await frage(`/repos/${repo}`, { mit: t });
  if (r.private === false) throw new Error('Dieses Repo ist öffentlich. Persönliche Daten gehören nur in ein privates.');
  if (r.permissions && !r.permissions.push) throw new Error('Der Schlüssel darf nur lesen. Er braucht „Contents: Read and write“.');
}

let uhr;
export function starteSync() {
  beiAenderung((_, quelle) => {
    if (quelle !== 'hier' || !schluessel()) return;
    clearTimeout(uhr);
    uhr = setTimeout(gleicheAlles, 4000);   // kurz sammeln, damit nicht jeder Satz ein Commit wird
  });
  setInterval(() => { if (!document.hidden) gleicheAlles(); }, 5 * 60e3);
  let zuletzt = Date.now();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { if (DATEIEN.some(istOffen)) gleicheAlles(); zuletzt = Date.now(); }
    else if (Date.now() - zuletzt > 20e3) gleicheAlles();
  });
  addEventListener('online', gleicheAlles);
  return gleicheAlles();
}
