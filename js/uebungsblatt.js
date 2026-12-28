// „So geht's“: drehbare 3D-Vorführung, Hinweise, eigener Verlauf. Und die Übungsauswahl.
import { $, $$, html, roh, ICON, PFEIL, sichererLink } from './hilfe.js';
import { blatt, meldung, formular } from './blatt.js';
import { aktionen } from './akt.js';
import { figur } from './bausteine.js';
import { uebung, suche, hatBild, bewegungVon, istLauf, MUSKELN, alle } from './uebungen.js';
import { ansicht, kann3d, GLUT } from './koerper3d.js';
import { fuersHockey, SZENEN } from './hockey.js';
import { satzText, kg, trend } from './logik.js';
import { verlaufDiagramm } from './diagramm.js';
import { kurzesDatum } from './zeit.js';
import { belege, quellenZu } from './quellen.js';
import * as S from './stand.js';

export const farben = u => Object.fromEntries(Object.entries(u.muskeln).map(([m, w]) => [m, w === 1 ? { farbe: GLUT.gruen, wert: 1 } : { farbe: GLUT.gruen2, wert: .8 }]));
/** Auf dem Feld: Grün ist, was die Übung trainiert. Blau arbeitet dort außerdem. */
export const hockeyFarben = h => ({ ...Object.fromEntries(h.nurHier.map(m => [m, { farbe: GLUT.gruen, wert: .9 }])), ...Object.fromEntries(Object.entries(h.muskeln).map(([m, w]) => [m, h.gleich.includes(m) ? { farbe: GLUT.gruen, wert: 1, beide: true } : w === 1 ? { farbe: GLUT.blau, wert: .85 } : { farbe: GLUT.blau2, wert: .8 }])) });
/** Was die Farben heißen. Nur, was auch zu sehen ist. */
export const hockeyLegende = h => html`<p class="legende">${h.gleich.length ? html`<span class="gb">hier trainiert und im Hockey gebraucht</span>` : ''}${h.nurHier.length ? html`<span class="gr">nur hier trainiert</span>` : ''}<span class="bl">arbeitet im Hockey mit</span></p>`;
const video = u => (S.plan().videos ?? []).find(v => v.id === u.id)?.link;

export function zeigeUebung(id, { wdh, teil = 'so' } = {}) {
  const u = uebung(id), ziel = wdh ?? u.wdh, h = fuersHockey(id);
  let a3 = null, feld = false;
  const muskelzeile = () => (feld ? html`<p class="feldsatz"><b>${h.name}</b>${h.satz}</p>${hockeyLegende(h)}` : '')
    + html`<div class="muskelzeile">${feld ? [...h.gleich.map(m => html`<span class="beide">${MUSKELN[m]}</span>`), ...h.nurHier.map(m => html`<span class="haupt">${MUSKELN[m]}</span>`), ...Object.keys(h.muskeln).filter(m => h.muskeln[m] === 1 && !h.gleich.includes(m)).map(m => html`<span class="blau_">${MUSKELN[m]}</span>`)] : Object.entries(u.muskeln).sort((x, y) => y[1] - x[1]).map(([m, w]) => html`<span class="${w === 1 ? 'haupt' : ''}">${MUSKELN[m]}</span>`)}</div>`;
  const v = () => S.verlaufVon(id);
  const b = blatt({
    titel: u.name, art: 'uebungsblatt', dateien: ['training', 'plan'], beimZu: () => a3?.weg(),
    inhalt: html`<div class="vorfuehrung"><div class="vbild">${figur(id)}</div>${hatBild(id) ? html`<canvas></canvas><button class="rund glas vspiel" data-spiel aria-label="Abspielen oder anhalten">${ICON.halt}</button><small class="vtipp">Mit dem Finger drehen</small>` : ''}</div>
      ${h ? html`<div class="reiter feldwahl" role="group"><button data-feld="" aria-pressed="true">Übung</button><button data-feld="1" aria-pressed="false">${ICON.hockey}Fürs Hockey</button></div>` : ''}
      <div data-muskeln>${roh(muskelzeile())}</div>
      ${u.so.length ? html`<ol class="so">${u.so.map(s => html`<li>${s}</li>`)}</ol>` : ''}
      ${u.fehler ? html`<p class="fehler"><b>Häufiger Fehler</b>${u.fehler}</p>` : ''}
      ${quellenZu(id).length ? html`<div class="belegt"><small>Belegt durch</small>${belege(quellenZu(id))}</div>` : ''}
      <div data-verlauf></div>
      <div class="gruppe">${video(u) ? html`<a class="gzl" href="${sichererLink(video(u))}" target="_blank" rel="noopener">${ICON.video}<span class="links">Dein Video</span>${ICON.extern}</a>` : html`<a class="gzl" href="https://www.youtube.com/results?search_query=${encodeURIComponent(u.name + ' richtige Technik')}" target="_blank" rel="noopener">${ICON.video}<span class="links">Video suchen</span>${ICON.extern}</a>`}
        <button class="gzl" data-video><span class="links">${video(u) ? 'Video ändern' : 'Eigenen Video-Link merken'}</span>${PFEIL}</button></div>`,
  });
  b.beiNeu = () => zeichneVerlauf(); zeichneVerlauf();
  function zeichneVerlauf() {
    const l = v(), ort = $('[data-verlauf]', b.el); if (!ort) return;
    const r = S.naechstesMal(id, ziel), t = trend(l, S.heute());
    ort.innerHTML = String(html`<div class="kopfzeile"><h3>Dein Verlauf</h3>${t == null ? '' : html`<small class="neben">${t > 0 ? '+' : ''}${kg(t)} % in 8 Wochen</small>`}</div>
      <p class="naechst ${r.art}"><b>${r.text}: ${satzText(u, r)}</b> ${r.grund}</p>
      ${l.length > 1 ? verlaufDiagramm(l.map(x => ({ datum: x.datum, wert: istLauf(u) ? Math.round(x.saetze.reduce((s, y) => s + y.wdh, 0) / 6) / 10 : Math.round(x.wert * 10) / 10, text: x.saetze.map(s => satzText(u, s)).join(' · ') })), { einheit: u.art === 'gewicht' ? 'kg' : istLauf(u) ? 'Min' : u.art === 'zeit' ? 's' : 'Wdh' }) : ''}
      ${l.length > 1 && u.art === 'gewicht' ? html`<p class="hinweis">Die Linie zeigt, was du geschätzt einmal schaffen würdest.</p>` : ''}
      ${l.length ? html`<div class="gruppe letzte">${[...l].reverse().slice(0, 5).map(x => html`<div class="gzl"><span class="links ziffern">${x.saetze.map(s => satzText(u, s)).join(' · ')}</span><small>${kurzesDatum(x.datum)}</small></div>`)}</div>` : ''}`);
  }
  const spielKnopf = () => { const k = $('[data-spiel]', b.el); if (k && a3) k.innerHTML = String(a3.laeuft ? ICON.halt : ICON.spielen); };
  b.el.addEventListener('click', e => {
    const f = e.target.closest('[data-feld]');
    if (f && !!f.dataset.feld !== feld) {
      feld = !feld; for (const k of $$('[data-feld]', b.el)) k.setAttribute('aria-pressed', String(!!k.dataset.feld === feld));
      $('[data-muskeln]', b.el).innerHTML = String(muskelzeile()); $('.vtipp', b.el)?.remove();
      if (a3) { a3.uebung(feld ? h.bewegung : bewegungVon(id))?.catch(() => meldung('Die Hockey-Bewegung lädt gerade nicht. Prüf die Verbindung.')); a3.muskeln(feld ? hockeyFarben(h) : farben(u)); a3.laufe(true); spielKnopf(); }
    }
    if (e.target.closest('[data-spiel]') && a3) { a3.laufe(!a3.laeuft); spielKnopf(); }
    if (e.target.closest('[data-video]')) formular({ titel: 'Video-Link', felder: [{ name: 'link', text: 'https://…' }], werte: { link: video(u) ?? '' }, speichern: w => { if (w.link && !/^https:\/\//.test(w.link)) return 'Der Link muss mit https:// anfangen.'; const l = (S.plan().videos ?? []).filter(x => x.id !== u.id); S.setzePlan({ videos: w.link ? [...l, { id: u.id, link: w.link }] : l }, false); b.zu(); zeigeUebung(id, { wdh }); } });
  });
  if (hatBild(id) && kann3d()) setTimeout(async () => { try { const c = $('.vorfuehrung canvas', b.el); if (!c) return; a3 = await ansicht(c, { uebung: bewegungVon(id), muskeln: farben(u), bewegt: false }); if (!b.el.isConnected) return a3.weg(); if (feld) { a3.uebung(h.bewegung)?.catch(() => {}); a3.muskeln(hockeyFarben(h), true); } setTimeout(() => { $('.vorfuehrung', b.el)?.classList.add('drei'); a3.laufe(true); }, 200); } catch { $('[data-spiel]', b.el)?.remove(); } }, 320);
  if (teil === 'verlauf') setTimeout(() => $('[data-verlauf]', b.el)?.scrollIntoView({ block: 'start' }), 60);
  return b;
}

/** Übung aussuchen. vorschlaege: Kennungen, die zuerst stehen. */
export function waehleUebung({ titel, vorschlaege = [], beiWahl, gruppe = '' }) {
  let filter = gruppe, text = '';
  const GR = ['Drücken', 'Ziehen', 'Beine', 'Explosiv', 'Rumpf', 'Ausdauer', 'Aufwärmen'];
  const zl = u => html`<button class="gzl bildzl" data-id="${u.id}"><span class="uebild">${figur(u.id)}</span><span class="links">${u.name}<small>${u.geraet} · ${Object.keys(u.muskeln).filter(m => u.muskeln[m] === 1).slice(0, 2).map(m => MUSKELN[m]).join(', ')}</small></span></button>`;
  const liste = () => { const l = (text ? suche(text) : alle()).filter(u => !filter || u.gruppe === filter); return html`${!text && !filter && vorschlaege.length ? html`<h3>Passt gut</h3><div class="gruppe">${vorschlaege.map(uebung).map(zl)}</div><h3>Alle</h3>` : ''}${l.length ? html`<div class="gruppe">${l.map(zl)}</div>` : ''}${text ? html`<div class="gruppe"><button class="gzl tat" data-eigen>„${text}“ als eigene Übung anlegen</button></div>` : ''}`; };
  const b = blatt({ titel, art: 'hochblatt', abbruch: true, inhalt: html`<input class="eingabe suche" type="search" placeholder="Suchen" autocomplete="off" autocorrect="off" enterkeyhint="search" aria-label="Übung suchen"><div class="filter">${GR.map(g => html`<button data-g="${g}" aria-pressed="false">${g}</button>`)}</div><div class="treffer">${liste()}</div>` });
  const neu = () => { $('.treffer', b.el).innerHTML = String(liste()); for (const k of b.el.querySelectorAll('[data-g]')) k.setAttribute('aria-pressed', k.dataset.g === filter); };
  neu();
  $('.suche', b.el).addEventListener('input', e => { text = e.target.value.trim(); neu(); });
  b.el.addEventListener('click', e => {
    const g = e.target.closest('[data-g]'), z = e.target.closest('[data-id]');
    if (g) { filter = filter === g.dataset.g ? '' : g.dataset.g; neu(); }
    if (z) { b.zu(); beiWahl(z.dataset.id); }
    if (e.target.closest('[data-eigen]')) { b.zu(); eigeneUebung(text, beiWahl); }
  });
}
function eigeneUebung(name, beiWahl) {
  formular({ titel: 'Eigene Übung', werte: { name, gruppe: 'Drücken', art: 'gewicht' }, felder: [{ name: 'name', text: 'Name' }, { art: 'wahl', name: 'gruppe', text: 'Was ist es?', optionen: ['Drücken', 'Ziehen', 'Beine', 'Rumpf', 'Ausdauer'].map(x => [x, x]) }, { art: 'wahl', name: 'art', text: 'Was zählst du?', optionen: [['gewicht', 'Gewicht'], ['wdh', 'Wiederholungen'], ['zeit', 'Zeit']] }],
    speichern: w => {
      if (!w.name) return 'Wie heißt die Übung?';
      const mu = { Drücken: { brust: 1, trizeps: .5 }, Ziehen: { latissimus: 1, bizeps: .5 }, Beine: { quadrizeps: 1, po: 1 }, Rumpf: { bauch: 1 }, Ausdauer: { quadrizeps: .5, waden: .5 } }[w.gruppe];
      const e = { id: 'eigen-' + Date.now().toString(36), name: w.name, gruppe: w.gruppe, art: w.art, muskeln: mu, ...(w.art === 'zeit' && { wdh: [30, 60] }) };
      S.setzePlan({ eigene: [...(S.plan().eigene ?? []), e] }, false); meldung('Übung angelegt'); beiWahl(e.id);
    } });
}
aktionen.uebungVerlauf = b => zeigeUebung(b.dataset.id, { teil: 'verlauf' });

/** Eine Bewegung aus dem Hockey allein zeigen, mit den Übungen, die dafür da sind. */
export function zeigeSzene(id) {
  const z = SZENEN[id], l = alle().filter(u => fuersHockey(u.id)?.szene === id).slice(0, 5); let a3 = null;
  const b = blatt({ titel: z.name, art: 'uebungsblatt', beimZu: () => a3?.weg(), inhalt: html`<div class="vorfuehrung"><div class="vbild"></div><canvas></canvas></div>
      <div class="muskelzeile">${Object.keys(z.muskeln).filter(m => z.muskeln[m] === 1).map(m => html`<span class="blau_">${MUSKELN[m]}</span>`)}</div>
      <h3>Das hilft dafür</h3><div class="gruppe">${l.map(u => html`<button class="gzl bildzl" data-id="${u.id}"><span class="uebild">${figur(u.id)}</span><span class="links">${u.name}</span>${PFEIL}</button>`)}</div>` });
  b.el.addEventListener('click', e => { const u = e.target.closest('[data-id]'); if (u) zeigeUebung(u.dataset.id); });
  const ohne = () => { const v = $('.vorfuehrung', b.el); if (v) v.outerHTML = '<p class="hinweis">Die Bewegung lässt sich gerade nicht zeigen.</p>'; };
  if (!kann3d()) ohne(); else setTimeout(async () => { try { const c = $('.vorfuehrung canvas', b.el); if (!c) return; a3 = await ansicht(c, { uebung: 'hockey_' + id, muskeln: Object.fromEntries(Object.entries(z.muskeln).map(([m, w]) => [m, w === 1 ? { farbe: GLUT.blau, wert: .85 } : { farbe: GLUT.blau2, wert: .8 }])), bewegt: false }); if (!b.el.isConnected) return a3.weg(); setTimeout(() => { $('.vorfuehrung', b.el)?.classList.add('drei'); a3.laufe(true); }, 100); } catch { ohne(); } }, 320);
  return b;
}
