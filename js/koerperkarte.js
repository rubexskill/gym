// Die Körperkarte auf „Heute“ und „Fortschritt“: 3D-Körper, dessen Muskeln leuchten.
import { $, html, zeige, ICON } from './hilfe.js';
import { ansicht, kann3d, GLUT } from './koerper3d.js';
import { aktionen } from './akt.js';
import { reiter } from './bausteine.js';
import { MUSKELN } from './uebungen.js';
import { muskelSaetze, erholt, SPORTMUSKELN } from './logik.js';
import { einheiten, getanAm, heute } from './stand.js';
import { plusTage, montag, tageBis, kurzesDatum } from './zeit.js';

const art = { heute: 'woche', fortschritt: 'woche' }, wahl = {}, sichten = {};
const ganz = n => String(Math.round(n * 2) / 2).replace('.', ',');

/** Sätze der letzten 7 Tage, dazu Sport der letzten drei Tage als Ermüdung der Beine. */
function werte(wo) {
  const h = heute(), m = muskelSaetze(einheiten(), plusTage(h, -6), h), aus = {}, sport = {};
  for (let i = 0; i < 3; i++) for (const s of getanAm(plusTage(h, -i)).sport) for (const [k, w] of Object.entries(SPORTMUSKELN)) sport[k] = Math.max(sport[k] ?? 0, w * (1 - (i + .25) / 2.2) * (s.spiel ? 1 : .8));
  for (const k of Object.keys(MUSKELN)) {
    const z = m[k], müde = Math.max(1 - erholt(z, h), sport[k] ?? 0);
    if (art[wo] === 'woche') { if (z?.saetze) aus[k] = { farbe: GLUT.gruen, wert: Math.min(1, .28 + z.saetze / 12) }; }
    else if (müde > .08) aus[k] = { farbe: müde > .55 ? GLUT.orange : [.85, .55, .05], wert: Math.min(1, .25 + müde * .8) };
  }
  return { aus, m, sport };
}

const satz = (wo, { m, sport }) => {
  const k = wahl[wo];
  if (!k) return art[wo] === 'woche' ? 'Je heller, desto mehr Sätze in den letzten 7 Tagen. Tipp auf einen Muskel.' : 'Orange braucht noch Pause, alles andere ist frisch. Tipp auf einen Muskel.';
  const z = m[k], h = heute(), t = z?.zuletzt ? tageBis(h, z.zuletzt) : null, frisch = Math.min(erholt(z, h), 1 - (sport[k] ?? 0));
  return html`<b>${MUSKELN[k]}</b> ${z?.saetze ? `${ganz(z.saetze)} Sätze in 7 Tagen · ` : ''}${t == null ? 'noch nicht trainiert' : t === 0 ? 'zuletzt heute' : t === 1 ? 'zuletzt gestern' : t < 7 ? `zuletzt vor ${t} Tagen` : `zuletzt am ${kurzesDatum(z.zuletzt)}`}${art[wo] === 'erholung' ? ` · ${Math.round(frisch * 100)} % erholt` : ''}`;
};

export function zeichneKoerper(el, wo) {
  if (!el.firstChild) {
    el.innerHTML = String(html`<div class="kopfzeile"><h2 class="titel">Muskeln</h2><div class="kk-reiter"></div></div>
      <div class="buehne"><canvas class="koerper" aria-label="Körper zum Drehen"></canvas><button class="rund glas kk-um" data-akt="kkDrehen" data-wo="${wo}" aria-label="Umdrehen">${ICON.drehen}</button></div><p class="kk-text" aria-live="polite"></p>`);
  }
  const w = werte(wo);
  zeige($('.kk-reiter', el), reiter('kkArt', [['woche', 'Woche'], ['erholung', 'Erholung']], art[wo]));
  zeige($('.kk-text', el), html`${satz(wo, w)}`);
  el.dataset.wo = wo;
  if (sichten[wo]) { sichten[wo].muskeln(w.aus); return; }
  if (sichten[wo] === null) return;
  sichten[wo] = null;
  const los = async () => {
    if (!kann3d()) { $('.buehne', el).classList.add('kein3d'); return; }
    try {
      sichten[wo] = await ansicht($('canvas', el), { muskeln: werte(wo).aus, bewegt: false, az: 22, beiMuskel: m => { wahl[wo] = m === wahl[wo] ? null : m; sichten[wo].waehle(wahl[wo]); zeichneKoerper(el, wo); } });
      $('.buehne', el).classList.add('da');
    } catch (e) { console.warn('3D geht hier nicht', e); $('.buehne', el).classList.add('kein3d'); }
  };
  // Erst die Seite zeigen, dann das 3D-Modell laden
  (globalThis.requestIdleCallback ?? (f => setTimeout(f, 200)))(los, { timeout: 1200 });
}
aktionen.kkArt = b => { const el = b.closest('.koerperkarte'), wo = el.dataset.wo; art[wo] = b.dataset.wert; zeichneKoerper(el, wo); };
aktionen.kkDrehen = b => { const a = sichten[b.dataset.wo]; if (a) a.drehe(a.grad > 100 && a.grad < 280 ? 22 : 200); };
export const wochenStart = () => montag(heute());
