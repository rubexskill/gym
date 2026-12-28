// Solange ein Finger etwas zieht, zeichnet niemand sonst: keine Kachel, kein Netz. Nachgeholt wird beim Loslassen.
let an = false;
const nachher = new Set();
export const laeuft = () => an;
export const beginnt = () => { an = true; };
export function endet() { if (!an) return; an = false; const l = [...nachher]; nachher.clear(); l.forEach(f => f()); }
/** true = gemerkt und kommt nach der Geste, false = jetzt selbst tun */
export const spaeter = f => an && !!nachher.add(f);

/** Während einer Bewegung (Fenster auf/zu, Seitenwechsel) wartet alles Schwere: 3D-Bilder, 3D-Aufbau, Neuzeichnen von selbst. */
let still = 0;
export const stille = ms => { still = Math.max(still, performance.now() + ms); };
export const istStill = () => performance.now() < still;
/** Löst sich auf, wenn gerade nichts gleitet und der Browser Luft hat. */
export const nachRuhe = () => new Promise(r => { const f = () => { const w = still - performance.now(); if (w > 0) setTimeout(f, w + 20); else (globalThis.requestIdleCallback ?? (g => setTimeout(g, 30)))(r, { timeout: 300 }); }; f(); });

/** Auf echte Bildpunkte runden, sonst verschwimmen Buchstaben beim langsamen Ziehen. */
export const px = v => { const d = globalThis.devicePixelRatio || 1; return Math.round(v * d) / d; };
/** Höchstens einmal pro Bild ausführen, immer mit dem neuesten Stand. */
export function proBild(f) {
  let id = 0;
  return { soll() { id ||= requestAnimationFrame(() => { id = 0; f(); }); }, aus() { cancelAnimationFrame(id); id = 0; } };
}
