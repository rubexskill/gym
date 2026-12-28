// Monats-Check mit Foto und Maßen. Bleibt nur auf diesem Gerät: Fotos in IndexedDB, Maße in localStorage, kein Abgleich.
import { $, html, ICON, zahl } from './hilfe.js';
import { aktionen } from './akt.js';
import { blatt, meldung } from './blatt.js';
import { geraet, lager } from './speicher.js';
import { kg } from './logik.js';
import { kurzesDatum, tag, tageBis, plusTage } from './zeit.js';

const fotos = lager('fotos'), checks = () => geraet.hole('checks', []);
const SEITEN = [['vorn', 'Vorn'], ['seite', 'Seite'], ['hinten', 'Hinten']], MASSE = [['gewicht', 'Körpergewicht (kg)'], ['brust', 'Brust (cm)'], ['taille', 'Taille (cm)'], ['arm', 'Oberarm (cm)'], ['bein', 'Oberschenkel (cm)']];

export function checkKarte() {
  const l = checks(), letzter = l.at(-1), faellig = !letzter || tageBis(tag(), letzter.datum) >= 28;
  return html`<section class="karte" data-akt="mehr" data-was="check" data-karte><div class="kopfzeile"><h2 class="titel">Monats-Check</h2>${letzter ? html`<small class="neben">zuletzt ${kurzesDatum(letzter.datum)}</small>` : ''}</div>
    <p class="hinweis">${faellig ? 'Ein Foto im selben Licht zeigt mehr als die Waage.' : `Der nächste ist am ${kurzesDatum(plusTage(letzter.datum, 30))}.`} Bleibt nur auf diesem Gerät.</p>
    <div class="knoepfe"><button class="knopf ${faellig ? 'gruen' : 'zweit'} klein" data-akt="checkNeu">${ICON.kamera}Check machen</button>${l.length ? html`<button class="knopf zweit klein" data-akt="checkAlle">Vergleichen</button>` : ''}</div></section>`;
}
/** Foto verkleinern, damit der Speicher reicht. */
async function klein(datei) {
  const b = await createImageBitmap(datei, { imageOrientation: 'from-image' }), f = Math.min(1, 1400 / Math.max(b.width, b.height)), c = document.createElement('canvas');
  c.width = Math.round(b.width * f); c.height = Math.round(b.height * f); c.getContext('2d').drawImage(b, 0, 0, c.width, c.height); b.close?.();
  return new Promise(ok => c.toBlob(ok, 'image/jpeg', .86));
}
aktionen.checkNeu = () => {
  const neu = {}, urls = {};
  const b = blatt({ titel: 'Monats-Check', abbruch: true, geaendert: () => Object.keys(neu).length > 0, rechts: html`<button class="fertigknopf" data-los>Sichern</button>`, beimZu: () => Object.values(urls).forEach(u => URL.revokeObjectURL(u)),
    inhalt: html`<div class="fotos">${SEITEN.map(([k, t]) => html`<label class="foto" data-k="${k}">${ICON.kamera}<span>${t}</span><input type="file" accept="image/*" name="${k}" hidden></label>`)}</div><p class="hinweis">Alles ist freiwillig. Gleiche Stelle, gleiches Licht, dann kannst du gut vergleichen.</p><details class="hilfe"><summary>Kamera geht nicht?</summary><p class="hinweis">Tipp noch einmal auf das Feld und nimm „Fotomediathek“, das klappt immer. Für die Kamera: iOS-Einstellungen, „Apps“, „Safari“, „Kamera“ auf „Fragen“ stellen, dann die App neu öffnen.</p></details>
      <form class="gruppe masse">${MASSE.map(([k, t]) => html`<label class="zfeld quer"><span>${t}</span><input name="${k}" type="text" inputmode="decimal" autocomplete="off" placeholder="${kg(checks().at(-1)?.masse?.[k] ?? 0) === '0' ? '' : kg(checks().at(-1).masse[k])}"></label>`)}</form>` });
  b.el.addEventListener('change', async e => { const f = e.target.files?.[0], k = e.target.name; if (!f) return; e.target.value = ''; /* dasselbe Bild darf noch einmal gewählt werden */ try { neu[k] = await klein(f); urls[k] = URL.createObjectURL(neu[k]); const l = $(`[data-k=${k}]`, b.el); l.style.backgroundImage = `url(${urls[k]})`; l.classList.add('voll'); } catch { meldung('Das Bild ging nicht'); } });
  $('form', b.el).addEventListener('submit', e => e.preventDefault());
  $('[data-los]', b.el).addEventListener('click', async () => {
    const masse = Object.fromEntries([...new FormData($('form', b.el))].map(([k, v]) => [k, zahl(v)]).filter(([, v]) => v != null && v > 0 && v < 500));
    if (!Object.keys(neu).length && !Object.keys(masse).length) return meldung('Noch nichts eingetragen');
    const id = Date.now().toString(36);
    try { for (const [k, x] of Object.entries(neu)) await fotos.setze(`${id}-${k}`, x); } catch { return meldung('Der Speicher auf dem Gerät reicht nicht'); }
    geraet.setze('checks', [...checks(), { id, datum: tag(), masse, fotos: Object.keys(neu) }]); b.zu(); meldung('Gesichert, nur auf diesem Gerät'); aktionen.geheZu({ dataset: { wert: 'fortschritt' } });
  });
};
aktionen.checkAlle = async () => {
  const l = checks(); let seite = SEITEN.find(([k]) => l.some(c => c.fotos.includes(k)))?.[0] ?? 'vorn', urls = [];
  const b = blatt({ titel: 'Vergleichen', beimZu: () => urls.forEach(u => URL.revokeObjectURL(u)), inhalt: () => { const a = l[0], z = l.at(-1), da = l.filter(c => c.fotos.includes(seite)); return html`${l.some(c => c.fotos.length) ? html`<div class="auswahl">${SEITEN.map(([k, t]) => html`<button data-s="${k}" aria-pressed="${k === seite ? 'true' : 'false'}">${t}</button>`)}</div><div class="vergleich">${da.length ? [da[0], ...(da.length > 1 ? [da.at(-1)] : [])].map(c => html`<figure><img data-f="${c.id}-${seite}" alt=""><figcaption>${kurzesDatum(c.datum)}</figcaption></figure>`) : html`<p class="hinweis">Kein Foto von dieser Seite.</p>`}</div>` : ''}
      <div class="gruppe">${MASSE.filter(([k]) => l.some(c => c.masse[k])).map(([k, t]) => { const w = l.filter(c => c.masse[k]), d = w.at(-1).masse[k] - w[0].masse[k]; return html`<div class="gzl"><span class="links">${t}<small>${w.length > 1 ? `seit ${kurzesDatum(w[0].datum)}: ${d > 0 ? '+' : ''}${kg(d)}` : ''}</small></span><b class="ziffern">${kg(w.at(-1).masse[k])}</b></div>`; })}</div>
      <h3>Alle Checks</h3><div class="gruppe">${[...l].reverse().map(c => html`<div class="gzl"><span class="links">${kurzesDatum(c.datum)}<small>${c.fotos.length} Fotos, ${Object.keys(c.masse).length} Maße</small></span><button class="textknopf rottext" data-weg="${c.id}">Löschen</button></div>`)}</div>${a === z ? '' : ''}`; } });
  const fuelle = async () => { for (const i of b.el.querySelectorAll('[data-f]')) { const x = await fotos.hole(i.dataset.f).catch(() => null); if (x) { const u = URL.createObjectURL(x); urls.push(u); i.src = u; } } };
  b.beiNeu = fuelle; fuelle();
  b.el.addEventListener('click', async e => {
    const s = e.target.closest('[data-s]'), w = e.target.closest('[data-weg]');
    if (s) { seite = s.dataset.s; b.neu(); }
    if (w && (w.dataset.sicher || (w.dataset.sicher = 1, w.textContent = 'Wirklich?', false))) { const c = checks().find(x => x.id === w.dataset.weg); for (const k of c?.fotos ?? []) await fotos.weg(`${c.id}-${k}`).catch(() => {}); geraet.setze('checks', checks().filter(x => x !== c && x.id !== c.id)); b.zu(); aktionen.geheZu({ dataset: { wert: 'fortschritt' } }); }
  });
};
