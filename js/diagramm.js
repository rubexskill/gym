// Verlaufsdiagramme als SVG: eine Linie, wenige Hilfslinien, Antippen zeigt den Wert.
import { html, roh } from './hilfe.js';
import { kurzesDatum, tageBis } from './zeit.js';

const z = x => String(Math.round(x * 10) / 10).replace('.', ',');
/** Runde Schrittweite für höchstens drei Hilfslinien. */
function schritte(min, max) {
  const sp = max - min || Math.abs(max) * .1 || 1, roh10 = 10 ** Math.floor(Math.log10(sp / 2)), s = [1, 2, 2.5, 5, 10].map(f => f * roh10).find(x => sp / x <= 3) ?? roh10 * 10, l = [];
  for (let v = Math.ceil(min / s - 1e-9) * s; v <= max + 1e-9; v += s) l.push(Math.round(v * 1000) / 1000);
  return l;
}
/**
 * punkte: [{ datum, wert, text? }], prognose: [{ datum, wert }] (gestrichelt), ziel: Zahl (Linie mit Beschriftung).
 */
export function verlaufDiagramm(punkte, { einheit = '', prognose = [], ziel = null, b = 340, h = 170, format = z } = {}) {
  const alle = [...punkte, ...prognose], w = [...alle.map(p => p.wert), ...(ziel != null ? [ziel] : [])], t0 = alle.map(p => p.datum).sort()[0], t1 = alle.map(p => p.datum).sort().at(-1), tage = Math.max(1, tageBis(t1, t0));
  let min = Math.min(...w), max = Math.max(...w); const luft = (max - min || Math.abs(max) * .1 || 1) * .14; min -= luft; max += luft;
  const L = 36, R = 14, O = 12, U = 24, x = d => L + tageBis(d, t0) / tage * (b - L - R), y = v => O + (max - v) / (max - min) * (h - O - U), weg = l => l.map(p => `${x(p.datum).toFixed(1)} ${y(p.wert).toFixed(1)}`).join('L');
  const e = punkte.at(-1);
  return html`<figure class="diagramm"><svg viewBox="0 0 ${b} ${h}" role="img" aria-label="Verlauf: ${punkte.map(p => `${kurzesDatum(p.datum)} ${format(p.wert)} ${einheit}`).join(', ')}">
    ${schritte(min, max).map(v => html`<line x1="${L}" x2="${b - R}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" class="raster"/><text x="${L - 7}" y="${(y(v) + 3.5).toFixed(1)}" text-anchor="end">${format(v)}</text>`)}
    ${ziel != null ? html`<line x1="${L}" x2="${b - R}" y1="${y(ziel).toFixed(1)}" y2="${y(ziel).toFixed(1)}" class="zielstrich"/><text x="${b - R}" y="${(y(ziel) - 6).toFixed(1)}" text-anchor="end" class="hell">Ziel ${format(ziel)}</text>` : ''}
    ${punkte.length > 1 ? html`<path d="M${roh(weg(punkte))}L${x(e.datum).toFixed(1)} ${h - U}L${x(punkte[0].datum).toFixed(1)} ${h - U}Z" class="flaeche"/><path d="M${roh(weg(punkte))}" class="kurve"/>` : ''}
    ${prognose.length ? html`<path d="M${roh(weg(prognose))}" class="kurve morgen"/>` : ''}
    ${punkte.length < 25 ? punkte.map(p => html`<circle cx="${x(p.datum).toFixed(1)}" cy="${y(p.wert).toFixed(1)}" r="${p === e ? 5 : 2.6}" class="pkt"/>`) : ''}
    ${punkte.map((p, i) => { const li = i ? (x(p.datum) + x(punkte[i - 1].datum)) / 2 : 0, re = i < punkte.length - 1 ? (x(p.datum) + x(punkte[i + 1].datum)) / 2 : b; return html`<rect x="${li.toFixed(1)}" y="0" width="${Math.max(1, re - li).toFixed(1)}" height="${h}" class="fang" data-px="${x(p.datum).toFixed(1)}" data-py="${y(p.wert).toFixed(1)}" data-text="${kurzesDatum(p.datum)}: ${format(p.wert)} ${einheit}" data-mehr="${p.text ?? ''}"/>`; })}
    <g class="zeiger" hidden><line y1="${O}" y2="${h - U}"/><circle r="6"/></g>
    <text x="${L}" y="${h - 6}">${kurzesDatum(t0)}</text><text x="${b - R}" y="${h - 6}" text-anchor="end">${kurzesDatum(t1)}</text></svg>
    <figcaption>${e ? html`<b class="ziffern">${format(e.wert)} ${einheit}</b> <span>${kurzesDatum(e.datum)}</span>` : ''}</figcaption></figure>`;
}
function zeige(e) {
  const f = e.target.closest?.('.fang');
  if (!f) return;
  const fig = f.closest('.diagramm'), g = fig.querySelector('.zeiger');
  g.removeAttribute('hidden'); g.querySelector('line').setAttribute('x1', f.dataset.px); g.querySelector('line').setAttribute('x2', f.dataset.px); g.querySelector('circle').setAttribute('cx', f.dataset.px); g.querySelector('circle').setAttribute('cy', f.dataset.py);
  const [d, w] = f.dataset.text.split(': ');
  fig.querySelector('figcaption').innerHTML = String(html`<b class="ziffern">${w}</b> <span>${d}${f.dataset.mehr ? ' · ' + f.dataset.mehr : ''}</span>`);
}
document.addEventListener('pointerover', zeige); document.addEventListener('click', zeige);
