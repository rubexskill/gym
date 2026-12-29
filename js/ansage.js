// Spielt die Tonspur des Sprach-Trainers über ein <audio>-Element.
//
// Was auf dem iPhone geht (WebKit, Stand 2026):
// - „Mit Musik“ (audioSession „ambient“): Die Ansagen mischen sich über Spotify. Leiser drehen kann eine Web-App
//   die Musik nicht. Sperren oder App wechseln macht die Ansagen stumm, ebenso der Stumm-Schalter.
// - „Bildschirm aus“ (audioSession „playback“): läuft gesperrt weiter, mit Knöpfen auf dem Sperrbildschirm.
//   Dafür pausiert die Musik.
import { geraet } from './speicher.js';
import { mische, wav, RATE } from './spur.js';

export const einst = () => ({ an: geraet.hole('ansagen') !== false, mehr: geraet.hole('ansagenMehr') === true, laut: geraet.hole('ansagenLaut') ?? 'laut', schloss: geraet.hole('ansagenSchloss') === true });

// ── Schnipsel ─────────────────────────────────────────────
let schnipsel = null, laedt = null;
export function ladeSchnipsel() {
  if (schnipsel) return Promise.resolve(schnipsel);
  return laedt ??= (async () => {
    const [lage, ton] = await Promise.all(['stimme.json', 'stimme.mp3'].map(async f => { const a = await fetch(new URL('../ton/' + f, import.meta.url)); if (!a.ok) throw new Error('Stimme fehlt'); return f.endsWith('json') ? a.json() : a.arrayBuffer(); }));
    const Ktx = globalThis.OfflineAudioContext ?? globalThis.webkitOfflineAudioContext;
    const puffer = await new Promise((ok, nein) => { const p = new Ktx(1, 1, RATE).decodeAudioData(ton, ok, nein); p?.catch?.(nein); });
    const x = puffer.getChannelData(0), r = puffer.sampleRate;
    return (schnipsel = new Map(Object.entries(lage.teile).map(([k, [ab, lang]]) => {
      // MP3 verschiebt je nach Decoder ein paar Millisekunden: etwas weiter greifen und die Stille abschneiden
      let a = Math.max(0, Math.round((ab - .04) * r)), e = Math.min(x.length, Math.round((ab + lang + .12) * r));
      while (a < e && Math.abs(x[a]) < .01) a++; while (e > a && Math.abs(x[e - 1]) < .01) e--;
      return [k, x.slice(Math.max(0, a - 80), e + 240)];
    })));
  })().catch(e => { laedt = null; throw e; });
}

// ── Abspielen ─────────────────────────────────────────────
let spieler = null, lauf = null;
const STUMM = () => URL.createObjectURL(new Blob(wav(new Int16Array(800)), { type: 'audio/wav' }));
function art(schloss) { try { if (navigator.audioSession) navigator.audioSession.type = schloss ? 'playback' : 'ambient'; } catch { /* ältere iOS-Version */ } }
function element() {
  if (spieler) return spieler;
  spieler = new Audio(); spieler.preload = 'auto'; spieler.setAttribute('playsinline', '');
  spieler.addEventListener('ended', () => { const l = lauf; if (l && spieler.src === l.url) { raeume(); l.beiEnde?.(); } });
  spieler.addEventListener('pause', () => { const l = lauf; if (l && !l.selbst && !spieler.ended && spieler.src === l.url) l.beiPause?.(); });
  return spieler;
}
/** Muss einmal direkt aus einem Tipp heraus laufen: Danach erlaubt iOS das Abspielen auch ohne Tipp. */
export function freischalten() {
  if (!einst().an) return;
  ladeSchnipsel().catch(() => {});
  if (spieler) return;
  art(false);
  const a = element(); a.src = STUMM(); a.play().catch(() => {});
}
function raeume() {
  if (!lauf) return;
  const l = lauf; lauf = null;
  if (l.url) setTimeout(() => URL.revokeObjectURL(l.url), 1000);
  if (l.media) for (const n of ['play', 'pause', 'stop']) try { navigator.mediaSession.setActionHandler(n, null); } catch { /* egal */ }
  if (l.media) navigator.mediaSession.metadata = null;
}
export function stoppe() {
  if (!lauf) return;
  lauf.selbst = true; spieler?.pause(); raeume();
}

/**
 * Spielt einen Ablauf ab Sekunde `von`. Die Spur läuft danach von allein, auch ohne weiteres JavaScript.
 * opt: { von, titel, schloss, beiEnde, beiPause (von außen angehalten), fern: { play, pause, stop } für den Sperrbildschirm,
 *        nurToene: Pieptöne auch bei abgeschalteten Ansagen (Beep-Test) }
 */
export async function spiele(plan, { von = 0, titel = 'Gym', schloss = einst().schloss, beiEnde, beiPause, fern, nurToene = false } = {}) {
  const e = einst();
  stoppe();
  if (!e.an && !nurToene) return null;
  const l = lauf = { von, titel, selbst: false, beiEnde, beiPause, url: '', seit: performance.now(), schloss };
  art(schloss);
  const a = element();
  if (!a.src) { a.src = STUMM(); a.play().catch(() => {}); }
  const s = e.an ? await ladeSchnipsel().catch(() => new Map()) : new Map();
  if (lauf !== l) return null;
  const { pcm, gesagt } = mische(plan, s, { laut: e.laut, stimme: e.an });
  l.gesagt = gesagt; l.dauer = plan.dauer;
  l.url = URL.createObjectURL(new Blob(wav(pcm), { type: 'audio/wav' }));
  a.src = l.url;
  // Was das Laden gedauert hat, überspringen, damit die Zeiten zur Uhr passen
  const jetzt = () => von + (von > 0 ? (performance.now() - l.seit) / 1000 : 0);
  if (von > 0) a.addEventListener('loadedmetadata', () => { if (lauf === l) a.currentTime = jetzt(); }, { once: true });
  if (fern && navigator.mediaSession) try {
    l.media = true;
    navigator.mediaSession.metadata = new MediaMetadata({ title: titel, artist: 'Gym', artwork: [{ src: new URL('../icons/icon-512.png', import.meta.url).href, sizes: '512x512', type: 'image/png' }] });
    for (const n of ['play', 'pause', 'stop']) if (fern[n]) navigator.mediaSession.setActionHandler(n, fern[n]);
  } catch { /* kein Sperrbildschirm */ }
  l.fehlt = false;
  await a.play().catch(() => { if (lauf === l) l.fehlt = true; });
  return l;
}
/** Läuft gerade wirklich Ton? */
export const laeuft = () => !!lauf && !!spieler && !spieler.paused && spieler.src === lauf.url;
/** Ist eine Spur geladen (auch angehalten)? */
export const geladen = () => !!lauf?.url;
export const mitSchloss = () => !!lauf?.schloss;
export const stelle = () => (lauf?.url && spieler ? spieler.currentTime : 0);
export function halte() { if (!lauf) return; lauf.selbst = true; spieler?.pause(); }
export function weiter(ab = null) {
  if (!lauf?.url) return Promise.resolve(false);
  if (ab != null && Math.abs(spieler.currentTime - ab) > .25) spieler.currentTime = ab;
  lauf.selbst = false;
  return spieler.play().then(() => true, () => false);
}
/** Kurze Ansage einmal sofort (Zusammenfassung, Ton testen). */
export const sage = (teile, opt = {}) => spiele({ e: [{ t: .25, sag: teile, wichtig: true }], dauer: .25 + 1.3 * teile.length + .5 }, { schloss: false, ...opt });
/** Für Tests: was die aktuelle Spur sagt und wo sie steht. */
export const spion = () => (lauf ? { titel: lauf.titel, schloss: lauf.schloss, gesagt: lauf.gesagt, dauer: lauf.dauer, stelle: stelle(), laeuft: laeuft(), url: lauf.url, fehlt: lauf.fehlt } : null);
