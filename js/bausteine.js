// Wiederkehrende Bausteine der Oberfläche: Übungsbilder, Ringe, Linien, Tages-Symbole.
import { html, roh, ICON, klemme } from './hilfe.js';
import { uebung, hatBild, bild, istAusdauer } from './uebungen.js';
import { plusTage } from './zeit.js';

/** Übungsbild. Ohne Bild (eigene Übung) steht dort eine Hantel. ende: 0 = Start, 1 = Ende, sonst das schönere. */
export const figur = (id, klasse = '', ende) => { const u = uebung(id); return hatBild(id) ? html`<img class="fig ${klasse}" src="${bild(id, ende ?? u.bild ?? 1)}" alt="" draggable="false" decoding="async">` : html`<span class="fig ohne ${klasse}">${ICON.hantel}</span>`; };
// Fehlt ein Bild (z. B. ganz neu und offline), bleibt der Platz leer statt kaputt auszusehen
document.addEventListener('error', e => { if (e.target.matches?.('img.fig')) e.target.style.visibility = 'hidden'; }, true);

/** Ring 0…1 mit Text in der Mitte. */
export function ring(wert, farbe, { r = 26, dick = 6, innen = '', klasse = '' } = {}) {
  const u = 2 * Math.PI * r, g = (r + dick) * 2;
  return html`<span class="ring ${klasse}"><svg viewBox="0 0 ${g} ${g}" aria-hidden="true"><circle cx="${g / 2}" cy="${g / 2}" r="${r}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="${dick}"/>${wert == null ? '' : html`<circle cx="${g / 2}" cy="${g / 2}" r="${r}" fill="none" stroke="${farbe}" stroke-width="${dick}" stroke-linecap="round" stroke-dasharray="${(u * klemme(wert, 0, 1)).toFixed(1)} ${u.toFixed(1)}" transform="rotate(-90 ${g / 2} ${g / 2})"/>`}</svg><span class="ringtext">${innen}</span></span>`;
}
export const AMPEL = { gut: 'var(--gruen)', mittel: 'var(--orange)', niedrig: 'var(--rot)' };

/** Kleine Verlaufslinie. */
export function linie(werte, { b = 88, h = 28, farbe = 'var(--gruen)' } = {}) {
  const l = werte.filter(v => v != null);
  if (l.length < 2) return html`<svg class="linie" viewBox="0 0 ${b} ${h}" aria-hidden="true"><line x1="3" x2="${b - 3}" y1="${h / 2}" y2="${h / 2}" stroke="rgba(255,255,255,.14)" stroke-width="2" stroke-linecap="round" stroke-dasharray="1 6"/></svg>`;
  const min = Math.min(...l), max = Math.max(...l), sp = max - min || 1, x = i => 4 + i / (l.length - 1) * (b - 8), y = v => h - 5 - (v - min) / sp * (h - 10);
  return html`<svg class="linie" viewBox="0 0 ${b} ${h}" aria-hidden="true"><path d="M${roh(l.map((v, i) => `${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('L'))}" fill="none" stroke="${farbe}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><circle cx="${x(l.length - 1).toFixed(1)}" cy="${y(l.at(-1)).toFixed(1)}" r="4" fill="${farbe}" stroke="#17181C" stroke-width="2"/></svg>`;
}

/** Symbol und Farbe für einen Tag im Wochenplan. */
export function tagArt(x, getan) {
  if (getan?.kraft.length) return { k: 'getan', i: ICON.haken, t: istAusdauer(getan.kraft[0]) ? 'Laufen' : getan.kraft[0].name, lang: getan.kraft[0].name };
  const s = x.sport.find(y => y.spiel) ?? x.sport[0];
  if (s) return { k: (s.spiel ? 'spiel' : 'sport') + (x.vorbei ? ' war' : ''), i: s.spiel ? ICON.spiel : s.art === 'Hockey' ? ICON.hockey : ICON.spiel, t: s.spiel ? 'Spiel' : s.art };
  if (x.einheit && istAusdauer(x.einheit)) return { k: 'kraft lauf', i: ICON.lauf, t: 'Laufen', lang: x.einheit.name };
  if (x.einheit) return { k: 'kraft', i: ICON.hantel, t: x.einheit.name };
  if (getan?.sport.length) return { k: 'getan', i: ICON.haken, t: getan.sport[0].art };
  return { k: 'frei', i: '', t: x.vorbei ? '' : 'Pause' };
}
export const reiter = (name, l, an) => html`<div class="reiter" role="group">${l.map(([k, t]) => html`<button data-akt="${name}" data-wert="${k}" aria-pressed="${k === an ? 'true' : 'false'}">${t}</button>`)}</div>`;
export const gestern = t => plusTage(t, -1);
