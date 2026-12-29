// Pulszonen ansehen und ändern, feste Angaben, Karte „So lief es“ nach einem Lauf. Alles davon liegt nur verschlüsselt in der Zentrale.
import { html, zahl, PFEIL } from './hilfe.js';
import { aktionen } from './akt.js';
import { blatt, formular, meldung } from './blatt.js';
import { ANGABEN, pruefeAngabe, reihe } from './werte.js';
import { ZONENTEXT, bereich, zoneText, tempoText } from './puls.js';
import { belege } from './quellen.js';
import { kg } from './logik.js';
import * as S from './stand.js';

/** Soll und Ist nach einem Lauf. Leer, wenn die Uhr nichts geliefert hat. */
export function laufKarte(e) {
  const a = S.auswertung(e); if (!a || !(a.puls || a.zeit || a.km)) return '';
  const max = Math.max(1, ...(a.zeit ?? [])), drin = i => a.ziel && i + 1 >= a.ziel.nr && i + 1 <= a.ziel.bis;
  return html`<div class="laufaus">${a.kurz ? html`<b class="kurz">${a.kurz}</b>` : ''}${a.tipp ? html`<p>${a.tipp}</p>` : ''}
    <div class="gefuehl"><div>${[[a.tempo && tempoText(a.tempo), 'Tempo pro km'], [a.puls, 'Puls im Schnitt'], [a.hoch, 'höchster Puls']].filter(([w]) => w).map(([w, t]) => html`<span><b class="ziffern">${w}</b>${t}</span>`)}</div></div>
    ${a.zeit ? html`<div class="balken zonen" role="group" aria-label="Zeit in den Pulszonen">${a.zeit.map((n, i) => html`<div class="${drin(i) ? 'ziel' : ''}"><span>Zone ${i + 1}</span><i><u style="width:${n / max * 100}%"></u></i><b class="ziffern">${n} Min</b></div>`)}</div>
      <p class="klein">${a.ziel ? `Grün war das Ziel (${zoneText(S.zonen(), a.ziel)}). ` : ''}<button class="textknopf" data-akt="zonen">Deine Zonen</button></p>` : a.puls ? html`<p class="klein">Mit den Pulsmessungen aus dem Kurzbefehl „Gym“ siehst du hier auch die Zeit in jeder Zone.</p>` : ''}</div>`;
}

/** Die Uhr warnt selbst: Eine Web-App bekommt den Puls nicht live, deshalb die Anleitung. */
aktionen.watchZonen = () => blatt({ titel: 'Warnung auf der Uhr', dateien: ['koerper', 'athlytic'], inhalt: () => { const z = S.zonen();
  return html`<p class="fliess">Den Puls deiner Apple Watch bekommt diese App nicht live. Stell die Warnung auf der Uhr ein, dann meldet sie sich selbst, auch während die Ansagen laufen.</p>
    <h3>1. Zonen wie in der App</h3><ol class="so"><li><span>Auf der Uhr: Einstellungen, Training, Herzfrequenzbereiche, „Manuell“.</span></li><li><span>Trag diese Grenzen ein:</span></li></ol>
    <div class="gruppe">${[2, 3, 4].map(n => { const r = bereich(z, n); return html`<div class="gzl"><span class="links">Bereich ${n}</span><b class="ziffern">${r.von}–${r.bis}</b></div>`; })}</div>
    <p class="hinweis">Bereich 1 und 5 rechnet die Uhr daraus selbst.</p>
    <h3>2. Warnung einschalten</h3><ol class="so"><li><span>App „Training“ öffnen und mit der Krone „Laufen outdoor“ (oder indoor) wählen.</span></li><li><span>Auf die Taste „Hinweise“ tippen, „Herzfrequenz“ wählen und den Bereich einstellen: locker ist Bereich 2.</span></li></ol>
    <p class="hinweis">Im Stromsparmodus schickt die Uhr keine Puls-Mitteilungen. Die Namen können je nach watchOS etwas anders heißen.</p>
    <div class="gruppe"><a class="gzl" href="https://support.apple.com/de-de/guide/watch/apd66fcd5c5c/watchos" target="_blank" rel="noopener"><span class="links klein">Apple: Hinweise zu einem Training hinzufügen</span></a></div>`; } });
aktionen.zonen = () => {
  const b = blatt({ titel: 'Deine Pulszonen', dateien: ['koerper', 'athlytic', 'training'], inhalt: () => {
    const z = S.zonen();
    return html`<div class="gruppe">${ZONENTEXT.map((t, i) => { const r = bereich(z, i + 1); return html`<div class="gzl"><span class="links">Zone ${i + 1}<small>${t}</small></span><b class="ziffern">${r.von == null ? `bis ${r.bis}` : r.bis == null ? `ab ${r.von}` : `${r.von}–${r.bis}`}</b></div>`; })}</div>
      <p class="hinweis">${z.eigen ? 'Diese Grenzen hast du selbst eingestellt.' : `Schläge pro Minute. Gerechnet mit Höchstpuls ${z.max} (${z.quelle}) und Ruhepuls ${z.ruhe} (${z.ruheQuelle}).`}</p>
      <div class="gruppe"><button class="gzl" data-akt="angaben"><span class="links">Geburtsjahr oder Höchstpuls eintragen</span>${PFEIL}</button><button class="gzl" data-grenzen><span class="links">Grenzen selbst einstellen<small>Zum Beispiel wie auf deiner Uhr: Einstellungen, Training, Herzfrequenzbereiche</small></span>${PFEIL}</button><button class="gzl" data-akt="watchZonen"><span class="links">Warnung auf der Apple Watch</span>${PFEIL}</button>${z.eigen ? html`<button class="gzl" data-auto><span class="links blautext">Wieder automatisch rechnen</span></button>` : ''}</div>
      <p class="hinweis">Eine Formel kann um zehn Schläge danebenliegen. Kannst du in Zone 2 noch ganze Sätze reden, passt sie.</p>${belege(['cicone19'])}`;
  } });
  b.el.addEventListener('click', e => {
    if (e.target.closest('[data-auto]')) S.setzeAngabe('zonen', null);
    if (e.target.closest('[data-grenzen]')) formular({ titel: 'Zonen einstellen', werte: Object.fromEntries(S.zonen().grenzen.map((g, i) => ['g' + i, g])), felder: [2, 3, 4, 5].map((n, i) => ({ name: 'g' + i, text: `Zone ${n} ab`, zahl: true })),
      speichern: w => { const g = [0, 1, 2, 3].map(i => Math.round(zahl(w['g' + i]) ?? 0)); if (g.some(x => x < 60 || x > 225) || g.some((x, i) => i && x <= g[i - 1])) return 'Bitte vier Pulswerte, jeder höher als der davor.'; S.setzeAngabe('zonen', g); } });
  });
};
const WERTE = () => Object.fromEntries(Object.keys(ANGABEN).map(k => [k, k === 'gewicht' ? reihe(S.hole('koerper'), 'gewicht').at(-1)?.wert : S.meineAngabe(k)]));
aktionen.angaben = () => {
  const alt = WERTE(), t = (k, v) => (v == null ? '' : k === 'geburtsjahr' ? String(v) : kg(v));
  formular({ titel: 'Angaben zu dir', oben: html`<p class="hinweis">Alles freiwillig und nur verschlüsselt gespeichert. Reichhöhe: flach an die Wand stellen und mit einer Hand so hoch wie möglich fassen.</p>`,
    werte: Object.fromEntries(Object.entries(alt).map(([k, v]) => [k, t(k, v)])), felder: Object.entries(ANGABEN).map(([k, a]) => ({ name: k, text: `${a.name}${a.einheit ? ` (${a.einheit})` : ''}`, zahl: true, platz: k === 'maxpuls' ? 'automatisch' : '' })),
    speichern: w => {
      const neu = []; for (const k of Object.keys(ANGABEN)) { const v = w[k] ? zahl(w[k]) : null; if (w[k] === t(k, alt[k])) continue; if (v != null || w[k]) { const f = pruefeAngabe(k, v); if (f) return f; } neu.push([k, v]); }
      for (const [k, v] of neu) if (k !== 'gewicht' || v != null) S.setzeAngabe(k, v); if (neu.length) meldung('Gemerkt');
    } });
};
