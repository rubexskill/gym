// Einträge, die der Trainer im Chat vorschlägt: Test, Training, Sport, feste Angabe. Erst ein Tipp auf „Eintragen“ schreibt sie wirklich.
import { html, ICON } from './hilfe.js';
import { aktionen } from './akt.js';
import { meldung } from './blatt.js';
import { uebung } from './uebungen.js';
import { satzText, kg } from './logik.js';
import { tagName } from './planer.js';
import { ANGABEN, WAHL } from './werte.js';
import { figur } from './bausteine.js';
import * as S from './stand.js';

const wann = d => tagName(d, S.heute());
function zeile(e) {
  if (e.art === 'test') return [ICON.ziel, e.name, `${kg(e.wert)} ${e.einheit} · ${wann(e.datum)}`];
  if (e.art === 'sport') return [ICON.hockey, `${e.sport}, ${e.min} Min`, wann(e.datum)];
  if (e.art === 'training') return [figur(e.uebungen[0].uebung), e.name ?? 'Training', html`${e.uebungen.map(x => { const u = uebung(x.uebung); return html`${u.name}: ${x.saetze.map(s => satzText(u, s).replace(/ /g, '\u00a0')).join(' · ')}<br>`; })}${wann(e.datum)}`];
  const a = ANGABEN[e.feld], w = WAHL[e.feld]; return [ICON.haken, (a ?? w).name, w ? w.werte[e.wert] : `${e.feld === 'geburtsjahr' ? e.wert : kg(e.wert)} ${a.einheit}`];
}
/** Karten unter einer Nachricht. */
export const eintragKarten = n => {
  const offen = n.eintraege.filter(e => !e.status);
  return html`<div class="eintraege">${n.eintraege.map(e => { const [bild, titel, unter] = zeile(e); return html`<div class="eintrag ${e.status ?? ''}"><span class="uebild">${bild}</span><span class="etext"><b>${titel}</b><small>${unter}</small>${e.status ? html`<em>${e.status === 'ja' ? 'Eingetragen · vom Trainer' : 'Nicht eingetragen'}</em>` : ''}</span>
    <span class="knoepfe">${e.status ? html`<button class="textknopf" data-akt="${e.status === 'ja' ? 'eintragWeg' : 'eintragJa'}" data-n="${n.id}" data-id="${e.id}">${e.status === 'ja' ? 'Rückgängig' : 'Doch eintragen'}</button>` : html`<button class="knopf klein gruen" data-akt="eintragJa" data-n="${n.id}" data-id="${e.id}">Eintragen</button><button class="knopf klein zweit" data-akt="eintragNein" data-n="${n.id}" data-id="${e.id}">Nein</button>`}</span></div>`; })}
    ${offen.length > 1 ? html`<button class="textknopf mitte" data-akt="eintragAlle" data-n="${n.id}">Alle ${offen.length} eintragen</button>` : ''}</div>`;
};

/** Trägt ein und gibt zurück, was fürs Rückgängigmachen nötig ist. */
function trage(e) {
  const von = 'trainer';
  if (e.art === 'test') return { liste: 'tests', id: S.speichere('training', 'tests', { id: 'tr-' + e.id, datum: e.datum, name: e.name, wert: e.wert, einheit: e.einheit, von }).id };
  if (e.art === 'sport') return { liste: 'sport', id: S.speichere('training', 'sport', { id: 'tr-' + e.id, datum: e.datum, art: e.sport, min: e.min, von }).id };
  if (e.art === 'training') { S.trageTraining(e); return {}; }
  if (e.feld in WAHL) { const alt = S.plan().regeln?.[e.feld] ?? null; S.setzePlan({ regeln: { ...S.plan().regeln, [e.feld]: e.wert } }, false); return { alt }; }
  return { alt: S.setzeAngabe(e.feld, e.wert, { von, datum: e.datum }) };
}
function nimm(e) {
  const x = e.spur ?? {};
  if (x.liste) S.entferne('training', x.liste, x.id);
  else if (e.art === 'training') S.nimmTraining(e.id);
  else if (e.feld in WAHL) S.setzePlan({ regeln: { ...S.plan().regeln, [e.feld]: x.alt } }, false);
  else if (e.art === 'profil') S.setzeAngabe(e.feld, x.alt, { datum: e.datum });
}
function setze(b, status, ids = [b.dataset.id]) {
  const n = S.hole('trainer').nachrichten.find(x => x.id === b.dataset.n); if (!n) return;
  // Was schon so steht, wird nicht noch einmal eingetragen (doppelt getippt oder vom anderen Gerät)
  S.speichere('trainer', 'nachrichten', { ...n, eintraege: n.eintraege.map(e => {
    if (!ids.includes(e.id) || e.status === status) return e;
    if (e.status === 'ja') nimm(e);
    const { spur, ...rest } = e; return { ...rest, status, ...(status === 'ja' && { spur: trage(e) }) };
  }) });
}
aktionen.eintragJa = b => { setze(b, 'ja'); meldung('Eingetragen'); };
aktionen.eintragNein = b => setze(b, 'nein');
aktionen.eintragWeg = b => { setze(b, 'nein'); meldung('Wieder entfernt'); };
aktionen.eintragAlle = b => { const n = S.hole('trainer').nachrichten.find(x => x.id === b.dataset.n); setze(b, 'ja', n.eintraege.filter(e => !e.status).map(e => e.id)); meldung('Alles eingetragen'); };
