// Bildschirmhöhe und sichere Ränder.
// iOS-Fehler (18 bis 27, WebKit 301994): Die App vom Home-Bildschirm liegt unter der Statusleiste, ihr Fenster ist aber genau um diese
// Leiste zu kurz. Unten bleibt ein Streifen, auf den die Seite nichts malen kann; iOS füllt ihn mit der Hintergrundfarbe von <html>.
// Darum in drei Stufen:
// 1. <html> ist in der App so hoch wie der Bildschirm (css, hier genau nachgestellt). Dann vergrößert iOS das Fenster meist von selbst.
// 2. Alles Sichtbare hängt an #app mit echter Fensterhöhe. Die Leiste liegt also nie im Streifen und springt nach unten, sobald er weg ist.
// 3. Bleibt der Streifen, bekommt er die Farbe der Leiste, und die Leiste spart ihren Abstand zum Home-Strich: Er liegt ja schon im Streifen.

const IPAD_LEISTE = 32;   // höchste Statusleiste auf dem iPad (24 oder 32)

/** Reine Rechnung (siehe Tests): { ganz: Bildschirmhöhe in dieser Lage, luecke: so viel fehlt unten, oben: eigener Rand oder 0 } */
export function masse({ breite, hoehe, schirm, oben, app, tablet, tippt = false }) {
  if (!app) return { ganz: 0, luecke: 0, oben: 0 };
  // iOS gibt den Bildschirm immer im Hochformat an.
  const [kurz, lang] = [Math.min(...schirm), Math.max(...schirm)], quer = breite > hoehe, ganz = quer ? kurz : lang;
  if (Math.abs(breite - (quer ? lang : kurz)) > 2) return { ganz: 0, luecke: 0, oben: 0 };     // iPad neben einer anderen App
  const fehlt = ganz - hoehe;
  // Nur mit gemeldetem Rand oben liegt die App unter der Statusleiste. Ohne ihn beginnt sie darunter, und unten fehlt nichts.
  const luecke = !tippt && oben > 0 && fehlt >= 16 && fehlt <= 100 ? fehlt : 0;
  return { ganz: oben > 0 ? ganz : 0, luecke, oben: tablet && !oben && Math.abs(fehlt) <= 1 ? IPAD_LEISTE : 0 };
}

const wurzel = document.documentElement;
const fuehler = Object.assign(document.createElement('div'), { ariaHidden: 'true' });
fuehler.style.cssText = 'position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)';
document.body.append(fuehler);
export const raender = () => { const c = getComputedStyle(fuehler); return { oben: parseFloat(c.paddingTop) || 0, unten: parseFloat(c.paddingBottom) || 0 }; };
const istApp = navigator.standalone === true || matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches;
const tippt = () => !!document.activeElement?.matches('input,textarea,select');

let letzte = '', stups = 0;
function miss() {
  const m = masse({ breite: innerWidth, hoehe: innerHeight, schirm: [screen.width, screen.height], oben: raender().oben, app: istApp, tablet: Math.min(screen.width, screen.height) >= 700, tippt: tippt() });
  // Manche iOS-Versionen vergrößern das Fenster erst nach der ersten Bewegung: einmal unsichtbar anstoßen
  if (m.luecke && stups < 3) { stups++; scrollTo(0, m.luecke); requestAnimationFrame(() => { if (!tippt()) scrollTo(0, 0); }); }
  const neu = JSON.stringify(m);
  if (neu === letzte) return;
  letzte = neu;
  const setze = (n, w) => (w ? wurzel.style.setProperty(n, w + 'px') : wurzel.style.removeProperty(n));
  setze('--ganz', m.ganz); setze('--oben', m.oben); setze('--luecke', m.luecke);
  wurzel.classList.toggle('luecke', m.luecke > 0);
  dispatchEvent(new Event('masse'));
}
wurzel.classList.toggle('alsapp', istApp);
miss();
for (const n of ['resize', 'orientationchange', 'pageshow', 'focusout']) addEventListener(n, () => { miss(); setTimeout(miss, 350); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { stups = 0; miss(); setTimeout(miss, 400); } });
for (const ms of [120, 500, 1000, 1800, 3500]) setTimeout(miss, ms);

/** Für die Einstellungen: hilft beim Nachsehen, wenn auf einem Gerät etwas nicht passt. */
export const masseText = () => { const r = raender(), l = parseFloat(wurzel.style.getPropertyValue('--luecke')) || 0; return `Bildschirm ${screen.width}×${screen.height} · Fenster ${innerWidth}×${innerHeight} · App ${document.querySelector('#app').offsetHeight} · Rand ${r.oben}/${r.unten} · Streifen ${l}${istApp ? '' : ' · im Browser'}`; };
