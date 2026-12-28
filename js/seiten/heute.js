// Seite „Heute“: Woche, Training des Tages, Tagesform, Übungen, Muskeln, Vorschläge.
import { $, html, zeige, ICON, PFEIL } from '../hilfe.js';
import { aktionen } from '../akt.js';
import { blatt, menue, meldung } from '../blatt.js';
import { figur, ring, tagArt, AMPEL } from '../bausteine.js';
import { uebung, kurzName, bereiche, istAusdauer, istHart } from '../uebungen.js';
import { kg, dauerS, zielText, kuerze, dauer, balance } from '../logik.js';
import { grund, tagName, istBeine } from '../planer.js';
import { tipp, stunden } from '../athlytic.js';
import { TAGE, datumVon, langesDatum, plusTage, kurzZeit, montag, tageBis } from '../zeit.js';
import * as S from '../stand.js';
import { zeichneKoerper } from '../koerperkarte.js';
import { laeuft, starte, setzeFort } from '../einheit.js';
import { zeigeUebung } from '../uebungsblatt.js';
import { uhrText } from '../uhr.js';
import { vorgabe } from '../puls.js';
import { schluessel } from '../github.js';
import { zeichneFuss } from '../einstellungen.js';
import { ratListe } from './rat.js';

/** Der Tag, der gerade angesehen wird (Wochenleiste). */
let gewaehlt = null;
const tagJetzt = () => (gewaehlt && gewaehlt >= montag(S.heute()) ? gewaehlt : S.heute());

const plusZeichen = { steigern: ICON.auf, halten: ICON.gleich, senken: ICON.ab, neu: ICON.plus, entlastung: ICON.gleich };
export const ratMarke = (r, u) => html`<span class="marke ${r.art}">${plusZeichen[r.art]}<span>${u.art === 'gewicht' ? `${kg(r.kg)} kg` : u.art === 'zeit' ? (r.wdh >= 90 ? dauerS(Math.round(r.wdh / 60) * 60) : `${r.wdh} s`) : `${r.wdh}×`}</span></span>`;

/** Kam Ruben über die Kachel im Dashboard (?von=dashboard)? Dann gibt es einen Weg zurück. */
const vonDashboard = (() => { try { if (new URLSearchParams(location.search).get('von') === 'dashboard') sessionStorage.setItem('gym.von', '1'); return !!sessionStorage.getItem('gym.von'); } catch { return false; } })();

function kopf() {
  const s = S.serie();
  zeige($('#h-kopf'), html`<div>${vonDashboard ? html`<a class="zurueck" href="../steuerzentrale/">‹ Dashboard</a>` : ''}<p class="datum">${langesDatum(datumVon(S.heute()))}</p><h1>${gewaehlt && gewaehlt !== S.heute() ? tagName(gewaehlt, S.heute()) : 'Heute'}</h1></div>
    <div class="kopfrechts">${s.wochen || s.dieseWoche ? html`<button class="serie" data-akt="zuSerie" aria-label="${s.wochen} Wochen in Folge">${ICON.flamme}<b>${s.wochen}</b></button>` : ''}
    <button class="rund glas" data-akt="einstellungen" aria-label="Einstellungen">${ICON.zahnrad}</button></div>`);
}
function wochenleiste() {
  const h = S.heute(), an = tagJetzt();
  zeige($('#h-woche'), html`<div class="woche">${S.woche(h).map(x => { const a = tagArt(x, S.getanAm(x.datum)); return html`<button class="wtag ${a.k} ${x.datum === h ? 'heute' : ''}" data-akt="tagWahl" data-tag="${x.datum}" aria-pressed="${x.datum === an ? 'true' : 'false'}" aria-label="${tagName(x.datum, h)}: ${a.t || 'frei'}"><small>${TAGE[datumVon(x.datum).getDay()]}</small><span class="wkreis">${a.i || html`<i></i>`}</span><em class="eine">${a.t}</em></button>`; })}</div>`);
}

/** Zielzone vor dem Lauf, dazu was beim letzten Mal auffiel. */
function laufHinweis(e) {
  const y = e.uebungen.find(z => uebung(z.uebung).gruppe === 'Ausdauer'), v = y && vorgabe(S.zonen(), y), a = y && !uebung(y.uebung).hart ? S.letzterLauf() : null;
  return html`${v ? html`<button class="laufziel ziffern" data-akt="zonen">${v}</button>` : ''}${a && a.stufe !== 'gut' ? html`<p class="warum">${a.stufe === 'schnell' ? `Letztes Mal ${a.drueber ? `${a.drueber} Min ` : ''}zu schnell. Fang ruhiger an.` : 'Letztes Mal war noch Luft. Etwas schneller ist gut.'}</p>` : ''}`;
}
function held(x) {
  const el = $('#h-held'), h = S.heute(), heute = x.datum === h, wann = heute ? 'Heute' : tagName(x.datum, h), l = laeuft();
  const getan = S.getanAm(x.datum), e = x.einheit, sp = x.sport[0];
  Object.assign(el.dataset, { akt: 'mehr', was: 'tag', id: x.datum, karte: '' });
  el.dataset.art = getan.kraft.length ? 'getan' : e ? 'kraft' : sp ? 'sport' : 'frei';
  if (getan.kraft.length) {
    const g = getan.kraft.at(-1), p = g.nurUhr && S.einheit(g.einheit);
    if (g.nurUhr) return zeige(el, html`<div class="heldtext"><p class="titel">${wann} geschafft</p><h2 class="${g.name.length > 13 ? 'lang' : ''}">${g.name}</h2><p class="unter">${uhrText(g.uhr)}</p><p class="warum">Von deiner Uhr erkannt. Trag die Sätze ein, dann stimmen auch die Steigerungen.</p>
      <div class="knoepfe">${p && heute ? html`<button class="knopf gruen" data-akt="uhrSaetze" data-id="${p.id}">Sätze eintragen</button>` : html`<button class="knopf zweit" data-akt="einheitZeigen" data-id="${g.id}">Ansehen</button>`}</div></div>${figur(p ? p.bild ?? p.uebungen[0]?.uebung : 'bankdruecken', 'heldbild')}`);
    return zeige(el, html`<div class="heldtext"><p class="titel">${wann} geschafft</p><h2 class="${(g.name).length > 13 ? "lang" : ""}">${g.name}</h2><p class="unter">${g.uhr ? uhrText(g.uhr) : `${g.min ? `${g.min} Min · ` : ''}${g.uebungen.length} ${g.uebungen.length === 1 ? 'Übung' : 'Übungen'}`}</p>${(a => (a?.kurz ? html`<p class="warum"><b>${a.kurz}.</b> ${a.tipp}</p>` : ''))(S.auswertung(g))}
      <div class="knoepfe"><button class="knopf zweit" data-akt="einheitZeigen" data-id="${g.id}">Ansehen</button></div></div>${figur(g.uebungen[0]?.uebung, 'heldbild')}`);
  }
  if (e) {
    const u = S.uebungenVon(e, x.datum), warum = grund(x, S.sport), lauf = istAusdauer(e), form = heute && !l ? tagesTipp(x) : {}, runden = u.reduce((s, y) => s + y.saetze, 0);
    return zeige(el, html`<div class="heldtext"><p class="titel">${wann}${S.istEntlastung(x.datum) ? ' · leichte Woche' : ''}</p><h2 class="${(e.name).length > 13 ? "lang" : ""}">${e.name}</h2><p class="unter">${lauf ? (runden > 1 ? `${runden} Runden` : 'Am Stück') : `${u.length} Übungen`} · ca. ${dauer(u, { auf: lauf ? 8 : 6 })} Min</p>
      <p class="chips">${[...(lauf ? ['Ausdauer', istHart(e) ? 'Schnell' : 'Locker'] : bereiche(e.uebungen.map(y => y.uebung), e.dazu ? 2 : 3)), ...(e.dazu ? ['Ausdauer'] : [])].map(b => html`<span>${b}</span>`)}</p>
      ${lauf || e.dazu ? laufHinweis(e) : ''}${warum && !(lauf && S.letzterLauf()?.stufe && S.letzterLauf().stufe !== 'gut') ? html`<p class="warum">${warum}</p>` : ''}
      <div class="knoepfe">${l ? html`<button class="knopf gruen" data-akt="weiter">Weiter</button>` : html`<button class="knopf gruen" data-akt="los" data-tag="${x.datum}">${ICON.spielen}Los geht's</button>`}<button class="rund glas" data-akt="tagMenue" data-tag="${x.datum}" aria-label="Mehr">${ICON.mehr}</button></div>
      ${form.locker || form.kuerzer ? html`<button class="textknopf sanfter" data-akt="losSanft" data-tag="${x.datum}">${form.locker ? 'Heute besser: 25 Min locker' : 'Heute besser: kürzer (30 Min)'} ${PFEIL}</button>` : ''}</div>${figur(e.bild ?? u.find(y => uebung(y.uebung).muster)?.uebung ?? u[0]?.uebung, 'heldbild')}`);
  }
  const ug = getan.sport.find(s => s.uhr);
  if (ug) return zeige(el, html`<div class="heldtext"><p class="titel">${wann} geschafft</p><h2>${ug.art}</h2><p class="unter">${uhrText(ug.uhr)}</p><p class="warum">Von deiner Uhr übernommen.</p></div>${figur('seitspruenge', 'heldbild')}`);
  if (sp) return zeige(el, html`<div class="heldtext"><p class="titel">${wann}${sp.zeit ? ` · ${kurzZeit(sp.zeit)} Uhr` : ''}</p><h2 class="${(sp.spiel ? sp.titel : sp.art).length > 13 ? "lang" : ""}">${sp.spiel ? sp.titel : sp.art}</h2><p class="unter">${sp.spiel ? 'Spieltag' : `${sp.min} Min Training`}</p><p class="warum">${grund(x, S.sport)}</p>
      <div class="knoepfe"><button class="knopf zweit" data-akt="sportWarm">Aufwärmen</button><button class="rund glas" data-akt="tagMenue" data-tag="${x.datum}" aria-label="Mehr">${ICON.mehr}</button></div></div>${figur(sp.art === 'Hockey' ? 'seitspruenge' : 'box_jumps', 'heldbild')}`);
  const n = S.woche(h).find(y => y.datum > x.datum && y.einheit) ?? S.woche(plusTage(h, 7)).find(y => y.einheit);
  return zeige(el, html`<div class="heldtext"><p class="titel">${wann}</p><h2>Pause</h2><p class="unter">${n ? `Weiter geht es ${tagName(n.datum, h) === 'Morgen' ? 'morgen' : 'am ' + tagName(n.datum, h)} mit ${n.einheit.name}.` : 'Erholung gehört zum Plan.'}</p><p class="warum">${grund(x, S.sport)}</p>
      <div class="knoepfe"><button class="knopf zweit" data-akt="sportWarm">Etwas dehnen</button><button class="rund glas" data-akt="tagMenue" data-tag="${x.datum}" aria-label="Mehr">${ICON.mehr}</button></div></div>${figur('katze_kuh', 'heldbild')}`);
}

const tagesTipp = x => tipp(S.lage(), { einheit: x.einheit, sportHeute: x.sport, sportMorgen: S.sport(plusTage(x.datum, 1)), entlastung: S.istEntlastung(x.datum) });
function form(x) {
  const l = S.lage(), t = tagesTipp(x), c = S.claudeTipp();
  Object.assign($('#h-form').dataset, { akt: 'formMehr', karte: '' });
  const last = l?.reihe.slice(-14) ?? [];
  zeige($('#h-form'), html`<div class="kopfzeile"><h2 class="titel">Tagesform</h2>${l ? html`<small class="neben">${l.frisch ? 'Athlytic' : `Stand ${tagName(l.datum, S.heute()).toLowerCase()}`}</small>` : ''}</div>
    ${l ? html`<button class="formringe" data-akt="formMehr">
      <span class="formwert">${ring(l.erholung == null ? null : l.erholung / 100, AMPEL[t.stufe] ?? 'var(--gruen)', { innen: html`<b>${l.erholung ?? '–'}</b>` })}<small>Erholung</small></span>
      <span class="formwert">${ring(l.schlaf == null ? null : l.schlaf / 100, 'var(--hellblau)', { innen: html`<b>${l.schlafMin != null ? stunden(l.schlafMin) : l.schlaf ?? '–'}</b>` })}<small>Schlaf</small></span>
      <span class="formwert">${ring(l.gestern == null ? null : l.gestern / 10, 'var(--lila)', { innen: html`<b>${l.gestern == null ? '–' : kg(l.gestern)}</b>` })}<small>Last gestern</small></span></button>
      <div class="lastreihe" aria-hidden="true">${last.map(y => html`<i style="height:${y.wert == null ? 4 : Math.min(100, Math.max(6, y.wert * 10))}%" class="${y.wert == null ? 'leer' : y.t === S.heute() ? 'heute' : ''}"></i>`)}</div>` : ''}
    <div class="tipp-text"><b>${t.titel}</b><p>${c ? c.text : t.text}</p></div>
    ${(z => (z ? html`<button class="textknopf" data-akt="zielZeigen" data-id="${z.id}">Guter Tag für deinen Test: ${z.test ?? z.titel} ${PFEIL}</button>` : ''))(S.testHeute())}
    ${!l && schluessel() ? html`<button class="textknopf" data-akt="einstellungen">Athlytic verbinden ${PFEIL}</button>` : ''}`);
}

function liste(x) {
  const el = $('#h-liste'), e = x.einheit;
  el.hidden = !e || !!S.getanAm(x.datum).kraft.length;
  if (el.hidden) return zeige(el, '');
  Object.assign(el.dataset, { akt: 'mehr', was: 'tag', id: x.datum, karte: '' });
  const u = S.uebungenVon(e, x.datum);
  zeige(el, html`<div class="kopfzeile"><h2 class="titel">Übungen</h2><button class="textknopf gross" data-akt="einheitBearbeiten" data-id="${e.id}">Bearbeiten</button></div>
    <div class="ueliste">${u.map((y, i) => { const v = uebung(y.uebung), r = S.naechstesMal(y.uebung, y.wdh); return html`<button class="uezeile" data-akt="uebungZeigen" data-id="${y.uebung}" data-wdh="${y.wdh.join('-')}"><span class="uebild">${figur(y.uebung)}</span><span class="uetext"><b class="name">${kurzName(y.uebung)}</b><small>${y.saetze} × ${y.super ? html`${zielText(v, y.wdh).replace(' Wdh', '')} · <em>Supersatz</em>` : zielText(v, y.wdh)}</small></span>${ratMarke(r, v)}</button>`; })}</div>`);
}

function verbinden() { return schluessel() ? '' : html`<div class="einladung"><b>Mit der Zentrale verbinden</b><p>Dann kennt die App dein Hockey, deine Tagesform und sichert alles.</p><button class="knopf blau" data-akt="einstellungen">Einrichten</button></div>`; }
function rat() {
  const el = $('#h-rat'), l = S.vorschlaege(), von = plusTage(S.heute(), -6), b = balance(S.einheiten(), von), max = Math.max(9, ...Object.values(b));
  zeige(el, html`${verbinden()}${l.length ? html`<div class="kopfzeile"><h2 class="titel">Vorschläge</h2></div>${ratListe(l.slice(0, 2))}${l.length > 2 ? html`<button class="textknopf" data-akt="geheZu" data-wert="fortschritt">Alle ${l.length} ansehen ${PFEIL}</button>` : ''}` : ''}
    <div class="kopfzeile"><h2 class="titel">Letzte 7 Tage</h2><small class="neben">Sätze</small></div>
    <div class="balken">${Object.entries(b).map(([k, n]) => html`<button data-akt="mehr" data-was="gruppe" data-id="${k}|7"><span>${k}</span><i><u style="width:${n / max * 100}%"></u></i><b>${n}</b></button>`)}</div>`);
  Object.assign(el.dataset, { akt: 'mehr', was: 'balance', id: '7', karte: '' });
}

export function zeichne() {
  const x = S.woche(tagJetzt()).find(y => y.datum === tagJetzt()) ?? S.tagPlan();
  kopf(); wochenleiste(); held(x); form(S.tagPlan()); liste(x); rat(); zeichneFuss($('#h-fuss'));
  zeichneKoerper($('#h-koerper'), 'heute');
  setzeFort($('#h-laeuft'));
}

aktionen.tagWahl = b => { gewaehlt = b.dataset.tag === S.heute() ? null : b.dataset.tag; zeichne(); };
export const zurueckAufHeute = () => { gewaehlt = null; };
aktionen.los = b => { const x = S.woche(b.dataset.tag).find(y => y.datum === b.dataset.tag); starte(x.einheit); };
aktionen.uhrSaetze = b => starte(S.einheit(b.dataset.id));
const kurzStart = (e, t) => starte({ ...e, uebungen: kuerze(S.uebungenVon(e, t)) }, { kurz: true });
const lockerStart = e => starte({ ...e, name: 'Dauerlauf', uebungen: [{ id: 'laufen', uebung: 'laufen', saetze: 1, wdh: [1500, 1500], pause: 0 }] });
aktionen.losSanft = b => { const e = S.woche(b.dataset.tag).find(y => y.datum === b.dataset.tag).einheit; if (istAusdauer(e)) lockerStart(e); else kurzStart(e, b.dataset.tag); };
aktionen.uebungZeigen = b => zeigeUebung(b.dataset.id, { wdh: b.dataset.wdh?.split('-').map(Number) });

/** „Mehr“ an einem Tag: kürzer, andere Einheit, frei, Sport fällt aus. */
aktionen.tagMenue = b => {
  const t = b.dataset.tag, x = S.woche(t).find(y => y.datum === t), r = b.getBoundingClientRect(), e = x.einheit;
  menue(r.left, r.bottom + 8, tagName(t, S.heute()), [
    e && !istAusdauer(e) && { text: 'Kürzer (30 Min)', tu: () => kurzStart(e, t) },
    e && istAusdauer(e) && istHart(e) && { text: 'Lieber locker laufen', tu: () => lockerStart(e) },
    { text: e ? 'Andere Einheit' : 'Trotzdem trainieren', tu: () => waehleEinheit(t) },
    e && { text: 'Heute frei machen'.replace('Heute', tagName(t, S.heute())), tu: () => { S.legeTag(t, 'frei'); meldung('Der Plan rückt zurecht', { text: 'Rückgängig', tu: () => S.legeTag(t, null) }); } },
    x.fest && { text: 'Wieder automatisch planen', tu: () => S.legeTag(t, null) },
    x.sport.length && { text: `${x.sport[0].spiel ? 'Spiel' : x.sport[0].art} fällt aus`, tu: () => faelltAus(t, x.sport[0]) },
    { text: 'Freies Training starten', tu: () => starte({ id: '', name: 'Freies Training', uebungen: [] }) },
  ].filter(Boolean));
};
export function faelltAus(t, s) {
  if (s.quelle === 'app') { const zurueck = S.entferne('plan', 'spiele', s.id); return meldung('Spiel entfernt', { text: 'Rückgängig', tu: zurueck }); }
  const n = S.speichere('training', 'sport', { datum: t, art: s.art, faellt: true });
  meldung('Notiert. Der Plan rückt zurecht', { text: 'Rückgängig', tu: () => S.entferne('training', 'sport', n.id) });
}
function waehleEinheit(t) {
  const morgen = S.sport(plusTage(t, 1)).length > 0;
  const b = blatt({ titel: 'Einheit wählen', abbruch: true, inhalt: html`<div class="gruppe">${S.plan().einheiten.map(e => html`<button class="gzl bildzl" data-id="${e.id}"><span class="uebild">${figur(e.bild ?? e.uebungen[0]?.uebung)}</span><span class="links">${e.name}<small>${morgen && istBeine(e) ? 'Morgen ist Sport – lieber nicht schwer' : istAusdauer(e) ? e.hinweis ?? 'Ausdauer' : bereiche(e.uebungen.map(x => x.uebung)).join(', ')}</small></span>${PFEIL}</button>`)}</div>` });
  b.el.addEventListener('click', ev => { const z = ev.target.closest('[data-id]'); if (z) { b.zu(); S.legeTag(t, z.dataset.id); } });
}
/** Mehr zur Tagesform: Verlauf der Last in Worten. */
aktionen.formMehr = () => {
  const l = S.lage();
  if (!l) return blatt({ titel: 'Tagesform', inhalt: html`<p class="fliess">Hier stehen Erholung, Schlaf und die Last von gestern, sobald Athlytic-Werte da sind.</p><p class="hinweis">Sie kommen über deinen Kurzbefehl in die Zentrale. In den Einstellungen verbindest du die App damit. Bis dahin richtet sich der Plan nach deinen Trainings und Hockey.</p><div class="gruppe"><button class="gzl tat" data-akt="einstellungen">Zu den Einstellungen</button></div>` });
  blatt({ titel: 'Tagesform', inhalt: html`<div class="gruppe">
      <div class="gzl"><span class="links">Erholung<small>${l.geschaetzt ? 'Geschätzt aus Schlaf und Last' : 'Aus Athlytic'}</small></span><b>${l.erholung == null ? '–' : l.erholung + ' %'}</b></div>
      <div class="gzl"><span class="links">Schlaf</span><b>${l.schlafMin == null ? '–' : stunden(l.schlafMin) + ' Std'}</b></div>
      <div class="gzl"><span class="links">Last gestern<small>0 = nichts, 10 = alles gegeben</small></span><b>${l.gestern == null ? '–' : kg(l.gestern)}</b></div>
      ${l.ziel ? html`<div class="gzl"><span class="links">Empfohlene Last heute</span><b>${l.ziel.map(kg).join('–')}</b></div>` : ''}
      <div class="gzl"><span class="links">Diese Woche gegen den Monat<small>${l.verhaeltnis == null ? 'Braucht zwei Wochen Daten' : l.verhaeltnis >= 1.3 ? 'Deutlich mehr als sonst. Nicht noch drauflegen.' : l.verhaeltnis <= .8 ? 'Weniger als sonst. Da ist Platz.' : 'Im normalen Bereich.'}</small></span><b>${l.verhaeltnis == null ? '–' : Math.round(l.verhaeltnis * 100) + ' %'}</b></div></div>
      <h3>Last der letzten 4 Wochen</h3><div class="lastreihe gross">${l.reihe.map(y => html`<i style="height:${y.wert == null ? 3 : Math.min(100, Math.max(5, y.wert * 10))}%" class="${y.wert == null ? 'leer' : y.t === S.heute() ? 'heute' : ''}"></i>`)}</div>
      <p class="hinweis">Diese Werte liegen nur auf deinen Geräten und verschlüsselt in der Zentrale. Sie ersetzen keinen Arzt. Wenn etwas weh tut, mach Pause.</p>` });
};
export const inTagen = t => tageBis(t, S.heute());
