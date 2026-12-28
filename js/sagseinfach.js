// „Sag's einfach“: ein Textfeld für die Diktierfunktion der iOS-Tastatur. Was die App versteht, zeigt sie sofort als Vorschau.
import { $, html, ICON } from './hilfe.js';
import { aktionen } from './akt.js';
import { blatt, meldung } from './blatt.js';
import { lies } from './text.js';
import { uebung } from './uebungen.js';
import { satzText, kg } from './logik.js';
import { tagName } from './planer.js';
import { kurzZeit } from './zeit.js';
import { figur } from './bausteine.js';
import { tresor } from './tresor.js';
import { geraet } from './speicher.js';
import * as S from './stand.js';

const wann = d => tagName(d, S.heute());
const BEISPIELE = ['Bankdrücken 45 kg × 6', 'Samstag Spiel', 'Schulter zwickt beim Drücken'];
function zeile(t) {
  if (t.art === 'saetze') { const u = uebung(t.uebung); return [figur(u.id), u.name, `${t.saetze.map(s => satzText(u, s)).join(' · ')}${t.datum === S.heute() ? '' : ' · ' + wann(t.datum)}`]; }
  if (t.art === 'spiel') return [ICON.spiel, t.titel, `${wann(t.datum)}${t.zeit ? ` um ${kurzZeit(t.zeit)}` : ''} · der Plan rückt zurecht`];
  if (t.art === 'sport') return [ICON.hockey, `${t.sport}, ${t.min} Min`, wann(t.datum)];
  if (t.art === 'faellt') return [ICON.zu, `${t.sport ?? (t.spiel ? 'Spiel' : 'Sport')} fällt aus`, wann(t.datum)];
  if (t.art === 'test') return [ICON.ziel, t.name, `${kg(t.wert)} ${t.einheit} · ${wann(t.datum)}`];
  return [ICON.haken, '', ''];
}
/** Trägt ein und gibt eine Funktion zum Rückgängigmachen zurück. */
function tu(taten) {
  const zurueck = [];
  for (const t of taten) {
    if (t.art === 'saetze') { const alt = S.einheiten().filter(e => e.datum === t.datum).at(-1), n = S.trageEin(t.datum, t.uebung, t.saetze); zurueck.push(() => (alt ? S.speichere('training', 'einheiten', alt) : S.entferne('training', 'einheiten', n.id))); }
    if (t.art === 'spiel') { const n = S.speichere('plan', 'spiele', { datum: t.datum, zeit: t.zeit, art: t.sport ?? '', titel: t.titel }); zurueck.push(() => S.entferne('plan', 'spiele', n.id)); }
    if (t.art === 'sport') { const n = S.speichere('training', 'sport', { datum: t.datum, art: t.sport, min: t.min }); zurueck.push(() => S.entferne('training', 'sport', n.id)); }
    if (t.art === 'faellt') { const s = S.sport(t.datum).find(x => (!t.sport || x.art === t.sport) && (!t.spiel || x.spiel)); if (s?.quelle === 'app') zurueck.push(S.entferne('plan', 'spiele', s.id)); else { const n = S.speichere('training', 'sport', { datum: t.datum, art: s?.art ?? t.sport ?? '', faellt: true }); zurueck.push(() => S.entferne('training', 'sport', n.id)); } }
    if (t.art === 'test') { const n = S.speichere('training', 'tests', { datum: t.datum, name: t.name, wert: t.wert, einheit: t.einheit }); zurueck.push(() => S.entferne('training', 'tests', n.id)); }
  }
  return () => zurueck.reverse().forEach(f => f());
}
aktionen.sagsEinfach = () => {
  let e = { taten: [], rest: '' };
  const b = blatt({ titel: 'Sag’s einfach', abbruch: true, geaendert: () => !!feld.value.trim(), rechts: html`<button class="fertigknopf" data-los disabled>Eintragen</button>`,
    inhalt: html`<textarea class="eingabe sagfeld" rows="3" placeholder="Was hast du gemacht, was willst du?" aria-label="Text" autocapitalize="sentences"></textarea><div class="sagvorschau"></div>` });
  const feld = $('textarea', b.el), vor = $('.sagvorschau', b.el), knopf = $('[data-los]', b.el);
  feld.value = geraet.hole('entwurf', '');
  const zeichne = () => {
    const text = feld.value.trim(); e = text ? lies(text, S.heute()) : { taten: [], rest: '' };
    knopf.disabled = !text; geraet.setze('entwurf', text || null);
    vor.innerHTML = String(text ? html`${e.taten.length ? html`<div class="gruppe">${e.taten.map(t => { const [bild, titel, unter] = zeile(t); return html`<div class="gzl bildzl"><span class="uebild">${bild}</span><span class="links">${titel}<small>${unter}</small></span><span class="gruenhaken">${ICON.haken}</span></div>`; })}</div>` : ''}
        ${e.rest ? html`<div class="anclaude">${ICON.trainer}<span><b>Geht an Claude</b><small>${tresor() ? '„' + e.rest + '“ wird beim nächsten Lauf gelesen.' : 'Bleibt auf dem Gerät, bis du das Gym-Passwort einrichtest.'}</small></span></div>` : ''}`
      : html`<p class="hinweis mikrotipp">${ICON.mikro} Tipp unten auf der Tastatur auf das Mikrofon und sprich.</p><details class="hilfe"><summary>Kein Mikrofon zu sehen?</summary><p class="hinweis">Öffne die iOS-Einstellungen, dann „Allgemein“, „Tastatur“ und schalte „Diktierfunktion aktivieren“ ein. Fehlt der Schalter, sperrt ihn die Bildschirmzeit unter „Inhalte & Datenschutz“.</p></details><div class="beispiele">${BEISPIELE.map(x => html`<button data-bsp="${x}">${x}</button>`)}</div>`);
  };
  zeichne(); feld.focus({ preventScroll: true });
  feld.addEventListener('input', zeichne);
  b.el.addEventListener('click', ev => {
    const k = ev.target.closest('[data-bsp]'); if (k) { feld.value = k.dataset.bsp; zeichne(); feld.focus({ preventScroll: true }); }
    if (!ev.target.closest('[data-los]')) return;
    const zurueck = tu(e.taten); let n = null;
    if (e.rest) n = S.speichere('inbox', 'eintraege', { text: e.rest, status: 'neu', erstellt: new Date().toISOString() });
    feld.value = ''; geraet.setze('entwurf', null); b.zu();
    meldung(e.taten.length ? (e.rest ? 'Eingetragen, der Rest geht an Claude' : 'Eingetragen') : 'Geht an Claude', { text: 'Rückgängig', tu: () => { zurueck(); if (n) S.entferne('inbox', 'eintraege', n.id); } });
  });
};
