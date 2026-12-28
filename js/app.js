// Start: Seiten, Leiste, Deep Links, Service Worker.
import './hoehe.js';
import './rand.js';
import { $, $$, html, zeige, ICON } from './hilfe.js';
import { aktionen } from './akt.js';
import { ladeUebungen } from './uebungen.js';
import { beiAenderung } from './speicher.js';
import { meldung } from './blatt.js';
import { starteSync, beiZustand, liefereStand } from './sync.js';
import { spaeter, stille, istStill, nachRuhe } from './geste.js';
import * as S from './stand.js';
import * as heute from './seiten/heute.js';
import * as plan from './seiten/plan.js';
import * as fortschritt from './seiten/fortschritt.js';
import * as trainer from './seiten/trainer.js';
import { beiEinheit, laeuft, oeffne } from './einheit.js';
import './sagseinfach.js';
import './details.js';

const SEITEN = { heute, plan, fortschritt, trainer };
let jetzt = 'heute';
function leiste() {
  const neu = trainer.ungelesen();
  const k = (id, name, i, n) => html`<button data-akt="geheZu" data-wert="${id}" ${id === jetzt ? html`aria-current="page"` : ''}>${i}<span>${name}</span>${n ? html`<em aria-label="${n} neu">${n}</em>` : ''}</button>`;
  zeige($('#leiste'), html`${k('heute', 'Heute', ICON.heute)}${k('plan', 'Plan', ICON.plan)}<button class="sag" data-akt="sagsEinfach" aria-label="Sag’s einfach"><i class="sagkreis">${ICON.mikro}</i><span>Sag’s einfach</span></button>${k('fortschritt', 'Fortschritt', ICON.fortschritt)}${k('trainer', 'Trainer', ICON.trainer, neu)}`);
}
function zeichne() {
  if (spaeter(zeichne)) return;
  leiste();
  SEITEN[jetzt].zeichne($('#' + jetzt));
}
export function geheZu(s) {
  if (!SEITEN[s]) return;
  if (s === jetzt && s === 'heute') heute.zurueckAufHeute();
  const wechsel = s !== jetzt;
  if (wechsel) stille(120);
  jetzt = s;
  for (const e of $$('.seite')) e.hidden = e.id !== s;
  zeichne();
  const e = $('#' + s);
  if (!wechsel) e.scrollTo?.({ top: 0, behavior: 'smooth' });
  SEITEN[s].auf?.(e);
}
aktionen.geheZu = b => geheZu(b.dataset.wert);
aktionen.zuSerie = () => { geheZu('fortschritt'); setTimeout(() => $('#f-serie')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80); };

/** Links von außen: #heute, #plan, #fortschritt, #trainer, #training (gleich loslegen), #sagen */
function ziel() {
  const z = decodeURIComponent(location.hash.slice(1));
  if (!z) return;
  history.replaceState(null, '', location.pathname + location.search);
  if (SEITEN[z]) geheZu(z);
  if (z === 'sagen') aktionen.sagsEinfach();
  if (z === 'training') { geheZu('heute'); if (laeuft()) oeffne(); else $('[data-akt=los]')?.focus(); }
}

const start = async () => {
  try { await ladeUebungen(); } catch (e) { console.warn('Übungen fehlen', e); }
  S.vergiss();
  zeichne();
  document.body.classList.add('bereit');
  if (laeuft()) oeffne();
  ziel();
  addEventListener('hashchange', ziel);
  // Kommt etwas aus dem Netz, während ein Fenster gleitet, wartet das Neuzeichnen kurz
  const sanft = () => (istStill() ? nachRuhe().then(zeichne) : zeichne());
  beiAenderung(sanft);
  beiEinheit(() => zeichne());
  // Was die Uhr aufgezeichnet hat, trägt sich selbst ein: beim Start und sobald neue Daten da sind
  let uhrWeg; const uhr = () => { clearTimeout(uhrWeg); uhrWeg = setTimeout(() => { const neu = S.uebernimmUhr(); if (neu.length) meldung(neu.length > 2 ? `Von der Uhr: ${neu.length} Trainings eingetragen` : `Von der Uhr: ${neu.join(' und ')}`); }, 400); };
  beiZustand((_, was) => { if (was === 'dash') { S.vergiss(); sanft(); } if (was) uhr(); });
  beiAenderung(n => { if (n === 'athlytic' || n === 'training') uhr(); }); uhr();
  liefereStand(S.standFuerClaude);
  starteSync();
  // Neuer Tag, während die App offen blieb
  let t = S.heute();
  const tag = () => { if (S.heute() !== t) { t = S.heute(); S.vergiss(); heute.zurueckAufHeute(); zeichne(); } };
  setInterval(tag, 60e3); document.addEventListener('visibilitychange', () => { if (!document.hidden) tag(); });
  navigator.storage?.persist?.().catch(() => {});
};
start();

if ('serviceWorker' in navigator) {
  let war = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // Neue Version: sofort neu laden, außer mitten im Training oder beim Tippen
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!war) { war = true; return; } const los = () => { if (!document.body.classList.contains('training') && !$('.schleier')) location.reload(); else setTimeout(los, 5000); }; los(); });
}
