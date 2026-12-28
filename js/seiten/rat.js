// Vorschläge mit „Übernehmen“. Kommen von Claude (vorschlaege.json) oder aus den Regeln der App.
import { html } from '../hilfe.js';
import { aktionen } from '../akt.js';
import { neuZeichnen } from '../speicher.js';
import { meldung } from '../blatt.js';
import { belege } from '../quellen.js';
import * as S from '../stand.js';

let alle = false;
/** Höchstens zwei auf einmal, damit die Seite ruhig bleibt. */
export const ratListe = l => html`<div class="ratliste">${(alle ? l : l.slice(0, 2)).map(v => html`<div class="rat" data-akt="mehr" data-was="rat" data-id="${v.id}" data-karte><p class="von">${v.lokal ? '' : 'Von Claude'}</p><b>${v.titel}</b><p>${v.text}</p>${v.quelle ? html`<p class="quelle">${v.quelle}</p>` : ''}${belege(v.quellen)}<div class="knoepfe"><button class="knopf klein ${[v.aenderung].flat().filter(Boolean).length ? 'gruen' : 'zweit'}" data-akt="ratJa" data-id="${v.id}">${[v.aenderung].flat().filter(Boolean).length ? 'Übernehmen' : 'Verstanden'}</button>${[v.aenderung].flat().filter(Boolean).length ? html`<button class="knopf klein zweit" data-akt="ratNein" data-id="${v.id}">Nein danke</button>` : ''}</div></div>`)}${!alle && l.length > 2 ? html`<button class="textknopf mitte" data-akt="ratAlle">Noch ${l.length - 2} zeigen</button>` : ''}</div>`;
aktionen.ratAlle = () => { alle = true; neuZeichnen(); };
const nach = b => S.vorschlaege().find(v => v.id === b.dataset.id);
aktionen.ratJa = b => { const v = nach(b); if (!v) return; const z = S.entscheide(v, true); meldung([v.aenderung].flat().filter(Boolean).length ? 'Übernommen' : 'Alles klar', { text: 'Rückgängig', tu: z }); };
aktionen.ratNein = b => { const v = nach(b); if (!v) return; const z = S.entscheide(v, false); meldung('Weg damit', { text: 'Rückgängig', tu: z }); };
