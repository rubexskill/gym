// Seite „Fortschritt“: Ziele, Trends, Balance, Vorschläge, Serie, Rekorde, Monats-Check.
import { $, html, zeige, ICON, PFEIL, zahl, neueId } from '../hilfe.js';
import { aktionen } from '../akt.js';
import { blatt, formular, meldung } from '../blatt.js';
import { figur, linie } from '../bausteine.js';
import { uebung, kurzName } from '../uebungen.js';
import { kg, satzText, trend, balance, rekorde, satzZahl } from '../logik.js';
import { ZIELARTEN, messungen, prognose, anteil, phaseJetzt, naechsterTest, planVon, kleinerIstBesser } from '../zielrechnung.js';
import { MUSKELN } from '../uebungen.js';
import { KORB, DRUEBER } from '../werte.js';
import { verlaufDiagramm } from '../diagramm.js';
import { zeichneKoerper } from '../koerperkarte.js';
import { waehleUebung, zeigeUebung } from '../uebungsblatt.js';
import { ratListe } from './rat.js';
import { checkKarte } from '../monatscheck.js';
import { datumVon, plusTage, montag, kurzesDatum, tageBis, MONATE } from '../zeit.js';
import { tresor } from '../tresor.js';
import { POSITIONEN } from '../profil.js';
import * as S from '../stand.js';

const messe = z => messungen(z, { tests: S.training().tests, einheiten: S.einheiten() });
const alleRekorde = () => S.einheiten().flatMap(e => rekorde(S.einheiten(), e).map(r => ({ ...r, datum: e.datum }))).sort((a, b) => b.datum.localeCompare(a.datum));

export function zeichne(el) {
  if (!el.firstChild) el.innerHTML = `<div id="f-oben"></div><div class="spalten"><div class="spalte" id="f-links"></div><div class="spalte"><section class="karte koerperkarte" id="f-koerper"></section><div class="spalte" id="f-rechts"></div></div></div>`;
  const h = S.heute(), e = S.einheiten(), s = S.serie(), von = plusTage(h, -28), rek = alleRekorde();
  zeige($('#f-oben', el), html`<header class="kopf"><div><p class="datum">${e.length ? `${e.length} ${e.length === 1 ? 'Training' : 'Trainings'} bisher` : 'Hier wächst dein Verlauf'}</p><h1>Fortschritt</h1></div></header>
    <div class="kpis"><button data-akt="mehr" data-was="serie"><span class="kpizahl"><b class="ziffern">${s.wochen}</b>${s.wochen ? ICON.flamme : ''}</span><small>Wochen in Folge</small></button><button data-akt="mehr" data-was="trainings" data-id="28"><b class="ziffern">${e.filter(x => x.datum > von).length}</b><small>Trainings in 4 Wochen</small></button><button data-akt="mehr" data-was="bestwerte"><b class="ziffern">${rek.filter(r => r.datum > von).length}</b><small>Bestwerte in 4 Wochen</small></button></div>`);
  const ids = [...new Set([...e].sort((a, b) => b.datum.localeCompare(a.datum)).flatMap(x => x.uebungen.map(y => y.uebung)))].filter(id => !['Aufwärmen', 'Ausdauer'].includes(uebung(id).gruppe)), ar = S.arbeiten(), vor = S.vorschlaege(), z = S.ziele().map(S.zielAnsicht);
  zeige($('#f-links', el), html`<section class="karte" data-akt="${z.length ? 'mehr' : 'zielNeu'}" data-was="ziele" data-karte><div class="kopfzeile"><h2 class="titel">Ziele</h2><button class="textknopf gross" data-akt="zielNeu">Neu</button></div>${z.length ? z.map(zielKarte) : html`<p class="hinweis">Ein Ziel bekommt einen Plan, Tests und eine Prognose. Zum Beispiel höher springen.</p><button class="knopf zweit" data-akt="zielNeu">Ziel setzen</button>`}</section>
    ${vor.length ? html`<section class="karte" data-akt="mehr" data-was="vorschlaege" data-karte><div class="kopfzeile"><h2 class="titel">Vorschläge</h2></div>${ratListe(vor)}</section>` : ''}
    ${werteKarte()}
    ${ausdauerKarte()}
    <section class="karte" data-akt="mehr" data-was="uebungen" data-karte><div class="kopfzeile"><h2 class="titel">Übungen</h2><small class="neben">8 Wochen</small></div>${ids.length ? html`<div class="ueliste">${ids.slice(0, 14).map(id => { const u = uebung(id), v = S.verlaufVon(id), t = trend(v, h), b = v.reduce((a, x) => (!a || x.wert > a.wert ? x : a), null); return html`<button class="uezeile" data-akt="uebungVerlauf" data-id="${id}"><span class="uebild">${figur(id)}</span><span class="uetext"><b class="name">${kurzName(id)}</b><small class="ziffern">${b ? `Best ${satzText(u, b.best)}` : ''}</small></span>${linie(v.slice(-10).map(x => x.wert), { b: 56, farbe: (t ?? 0) < -1 ? 'var(--orange)' : 'var(--gruen)' })}<span class="proz ziffern">${t == null ? '' : `${t > 0 ? '+' : ''}${Math.round(t)} %`}</span></button>`; })}</div>` : html`<p class="hinweis">Nach dem ersten Training siehst du hier Bestwerte und Trends.</p>`}</section>`);
  zeichneKoerper($('#f-koerper', el), 'fortschritt');
  const b = balance(e, von), max = Math.max(12, ...Object.values(b));
  zeige($('#f-rechts', el), html`<section class="karte" data-akt="mehr" data-was="balance" data-id="28" data-karte><div class="kopfzeile"><h2 class="titel">Balance</h2><small class="neben">Sätze in 4 Wochen</small></div><div class="balken">${Object.entries(b).map(([k, n]) => html`<button data-akt="mehr" data-was="gruppe" data-id="${k}|28"><span>${k}</span><i><u style="width:${n / max * 100}%"></u></i><b class="ziffern">${n}</b></button>`)}</div></section>
    ${profilKarte()}
    ${ar.length ? html`<section class="karte"><div class="kopfzeile"><h2 class="titel">Daran arbeiten</h2></div><div class="arbeit">${ar.map(a => html`<button data-akt="mehr" data-was="arbeit" data-id="${a.id}"><span><b>${a.titel}</b><span class="atext">${a.text}</span></span>${PFEIL}</button>`)}</div></section>` : ''}
    ${kalender()}
    ${rek.length ? html`<section class="karte" data-akt="mehr" data-was="bestwerte" data-karte><div class="kopfzeile"><h2 class="titel">Rekorde</h2></div><div class="rekorde">${rek.slice(0, 5).map(r => { const u = uebung(r.uebung); return html`<button data-akt="uebungVerlauf" data-id="${r.uebung}">${ICON.pokal}<span><b>${u.name}</b><small class="ziffern">${satzText(u, r.satz)} · ${kurzesDatum(r.datum)}</small></span>${PFEIL}</button>`; })}</div></section>` : ''}
    ${checkKarte()}
    ${e.length ? html`<section class="karte" data-akt="mehr" data-was="trainings" data-id="alle" data-karte><div class="kopfzeile"><h2 class="titel">Letzte Trainings</h2></div><div class="gruppe glatt">${[...e].sort((x, y) => (y.datum + y.beginn).localeCompare(x.datum + x.beginn)).slice(0, 6).map(x => html`<button class="gzl" data-akt="einheitZeigen" data-id="${x.id}"><span class="links">${x.name}<small>${kurzesDatum(x.datum)} · ${satzZahl(x)} Sätze${x.min ? ` · ${x.min} Min` : ''}</small></span>${PFEIL}</button>`)}</div></section>` : ''}`);
}
/** „Deine Werte“: nur was dem Training hilft, jede Zeile mit der Folge. */
function werteKarte() {
  const l = S.werte(), sprung = S.ziele().some(z => z.art === 'sprung' || z.art === 'dunk') && S.meineAngabe('reichhoehe') == null;
  if (!l.length && !sprung) return '';
  return html`<section class="karte" id="f-werte" data-akt="mehr" data-was="werte" data-karte><div class="kopfzeile"><h2 class="titel">Deine Werte</h2><button class="textknopf gross" data-akt="angaben">Angaben</button></div>
    ${l.length ? html`<div class="werte">${l.map(x => html`<button class="${x.stufe ?? ''}" data-akt="mehr" data-was="wert" data-id="${x.id}"><span class="wtext"><small>${x.name}</small><b class="ziffern">${x.wert}</b></span>${x.reihe.length > 1 ? linie(x.reihe, { farbe: x.stufe === 'achtung' ? 'var(--orange)' : 'var(--gruen)' }) : html`<span></span>`}<span class="wfolge">${x.text}</span></button>`)}</div>` : ''}
    ${sprung ? html`<p class="hinweis">Trag deine Reichhöhe ein, dann siehst du, wie viel dir bis zum Dunk fehlt.</p>` : ''}</section>`;
}
/** Minuten Laufen und Hockey je Woche, acht Wochen. */
function ausdauerKarte() {
  const l = S.laufWochen(), max = Math.max(60, ...l.map(x => x.lauf + x.sport)), j = l.at(-1), min = x => `${Math.round(x)} Min`;
  if (!l.some(x => x.lauf + x.sport)) return html`<section class="karte" data-akt="mehr" data-was="ausdauer" data-karte><div class="kopfzeile"><h2 class="titel">Ausdauer</h2></div><p class="hinweis">Nach dem ersten Lauf oder Hockey siehst du hier deine Minuten pro Woche.</p></section>`;
  return html`<section class="karte" data-akt="mehr" data-was="ausdauer" data-karte><div class="kopfzeile"><h2 class="titel">Ausdauer</h2><small class="neben">Minuten pro Woche</small></div>
    <div class="laufbalken">${l.map((x, i) => html`<button class="${i === l.length - 1 ? 'jetzt' : ''}" data-akt="mehr" data-was="woche" data-id="${x.w}" aria-label="Woche ab ${kurzesDatum(x.w)}: Laufen ${min(x.lauf)}, Hockey ${min(x.sport)}"><b class="ziffern">${x.lauf + x.sport ? Math.round(x.lauf + x.sport) : ''}</b><span><i class="lf" style="height:${x.lauf / max * 100}%"></i><i class="sp" style="height:${x.sport / max * 100}%"></i></span><small>${Number(x.w.slice(8))}.${Number(x.w.slice(5, 7))}.</small></button>`)}</div>
    <p class="legende"><span class="gr">Laufen</span><span class="bl">Hockey und Spiele</span></p>
    <p class="hinweis">${j.lauf || j.sport ? `Diese Woche: ${[j.lauf && `${min(j.lauf)} gelaufen${j.hart ? ` (${min(j.hart)} hart)` : ''}`, j.sport && `${min(j.sport)} Hockey`].filter(Boolean).join(', ')}.` : 'Diese Woche noch nichts gelaufen.'}</p></section>`;
}
/** „Dein Profil“: Position, Stärken, Schwächen, Gefühl. Verglichen wird nur mit dir selbst. */
function profilKarte() {
  const p = S.profil(), pos = POSITIONEN[S.plan().regeln?.position], g = p.gefuehl, zl = (l, k, art) => l.map((x, i) => html`<li class="${k}"><button data-akt="mehr" data-was="profil" data-id="${art}:${i}"><span>${k === 'gut' ? ICON.auf : ICON.ziel}</span><p><b>${x.titel}</b> ${x.text}</p>${PFEIL}</button></li>`);
  return html`<section class="karte" data-akt="mehr" data-was="profilalle" data-karte><div class="kopfzeile"><h2 class="titel">Dein Profil</h2><button class="textknopf gross" data-akt="position">${pos ? pos.name : 'Position wählen'}</button></div>
    ${p.stark.length || p.schwach.length ? html`<ul class="profil">${zl(p.stark, 'gut', 'stark')}${zl(p.schwach, 'offen', 'schwach')}</ul>` : html`<p class="hinweis">Nach etwa vier Trainings stehen hier deine Stärken und wo noch Luft ist.</p>`}
    ${g.n >= 10 ? html`<button class="gefuehl" data-akt="mehr" data-was="profil" data-id="gefuehl:0"><small>So fühlten sich deine Sätze an (4 Wochen)</small><span>${[['l', 'leicht'], ['p', 'passt'], ['h', 'hart']].map(([k, t]) => html`<span><b class="ziffern">${Math.round(g[k] * 100)} %</b>${t}</span>`)}</span></button>` : ''}</section>`;
}
/** Streak-Kalender: eine Zeile je Woche, zehn Wochen. */
function kalender() {
  const h = S.heute(), s = S.serie(), m = montag(h), w = Array.from({ length: 10 }, (_, i) => plusTage(m, (i - 9) * 7));
  const erster = [...S.einheiten(), ...S.training().sport].map(x => x.datum).sort()[0], ab = Math.max(0, erster ? w.findIndex(x => plusTage(x, 6) >= erster) : 9), zeilen = w.slice(Math.min(ab, 6));
  return html`<section class="karte" id="f-serie" data-akt="mehr" data-was="serie" data-karte><div class="kopfzeile"><h2 class="titel">Serie</h2><small class="neben">Ziel ${s.ziel}× pro Woche</small></div>
    <div class="kalender"><div class="kz kopfz"><span></span>${['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'].map(t => html`<small>${t}</small>`)}<span></span></div>
    ${zeilen.map(x => { let n = 0; const tage = Array.from({ length: 7 }, (_, i) => plusTage(x, i)).map(t => { const g = S.getanAm(t); n += (g.kraft.length ? 1 : 0) + g.sport.length; return html`<i class="${g.kraft.length ? 'kraft' : g.sport.some(y => y.spiel) ? 'spiel' : g.sport.length ? 'sport' : ''} ${t === h ? 'heute' : ''} ${t > h ? 'spaeter' : ''}" title="${kurzesDatum(t)}">${g.kraft.length ? ICON.hantel : g.sport.length ? (g.sport[0].spiel ? ICON.spiel : ICON.hockey) : ''}</i>`; }); return html`<button class="kz" data-akt="mehr" data-was="woche" data-id="${x}" aria-label="Woche ab ${kurzesDatum(x)}: ${n} von ${s.ziel}"><small>${kurzesDatum(x)}</small>${tage}<span class="${n >= s.ziel ? 'ok' : ''}">${n >= s.ziel ? ICON.flamme : `${n}/${s.ziel}`}</span></button>`; })}</div>
    <p class="hinweis">Hockey und Spiele zählen mit.</p></section>`;
}

// ── Ziele ─────────────────────────────────────────────────
const wert = (z, w) => (w == null ? '–' : z.einheit === 'Level' ? `Level ${kg(w)}` : `${z.einheit === 'm' && w >= 100 ? Math.round(w / 10) * 10 : kg(w)} ${z.einheit ?? ''}`.trim());
/** Aktueller Stand: bei Muskeln der heutige, sonst die beste Messung. */
const bester = (z, m) => (z.art === 'muskeln' ? (m.length ? S.muskeln().anzahl : null) : m.length ? (kleinerIstBesser(z) ? Math.min : Math.max)(...m.map(x => x.wert)) : z.start);
/** Was steht unter dem Titel: Phase, Termin oder was noch fehlt. */
function unterzeile(z, m, ph) {
  if (z.art === 'dunk' && z.ziel == null) return 'Reichhöhe fehlt noch';
  if (z.art === 'muskeln') return m.length ? 'Gruppen mit 10 Sätzen pro Woche' : 'zählt ab dem ersten Training';
  if (!m.length && z.start == null) return 'noch keine Messung';
  if (z.art === 'dunk') { const b = bester(z, m); return b >= z.ziel ? 'Höhe reicht!' : `noch ${kg(z.ziel - b)} cm Sprunghöhe`; }
  return ph ? `Woche ${ph.woche} · ${ph.phase.name}` : z.bis ? `bis ${kurzesDatum(z.bis)}` : '';
}
function zielKarte(z) {
  const a = ZIELARTEN[z.art] ?? ZIELARTEN.frei, m = messe(z), p = prognose(z, m, S.heute()), jetzt = bester(z, m), an = anteil(z, jetzt), ph = phaseJetzt(z, S.heute());
  return html`<button class="zielkarte" data-akt="zielZeigen" data-id="${z.id}">${figur(z.uebung ?? a.bild)}<span class="zieltext"><b class="eine">${z.titel}</b><small>${unterzeile(z, m, ph)}</small><span class="zielbalken"><i style="width:${(an ?? 0) * 100}%"></i></span><span class="zielzahlen ziffern"><b>${wert(z, jetzt)}</b><em>${z.ziel != null ? wert(z, z.ziel) : 'Ziel offen'}</em></span></span>
    ${p ? html`<span class="prog">Wenn du dranbleibst: <b class="ziffern">${wert(z, p.amEnde)}</b> am ${kurzesDatum(p.endeAm).replace(/ /g, ' ')}</span>` : ''}</button>`;
}
const WAS = { beep: '8 Wochen mit Intervallen und Tests', dunk: 'Sprungplan, Ziel aus deiner Reichhöhe', ausdauer: '8 Wochen mit Intervallen und Tests', sprung: 'Fertiger 12-Wochen-Plan mit Tests', muskeln: 'Zählt deine Sätze pro Muskel', schnell: 'Antritt und Sprint', kraft: 'Eine Übung schwerer schaffen', wdh: 'Zum Beispiel 10 Klimmzüge', frei: 'Claude recherchiert und macht den Plan' };
aktionen.zielNeu = () => {
  const b = blatt({ titel: 'Neues Ziel', abbruch: true, inhalt: html`<div class="gruppe">${Object.keys(WAS).map(k => html`<button class="gzl bildzl" data-art="${k}"><span class="uebild">${figur(ZIELARTEN[k].bild)}</span><span class="links">${ZIELARTEN[k].name}<small>${WAS[k]}</small></span>${PFEIL}</button>`)}</div>` });
  b.el.addEventListener('click', e => { const k = e.target.closest('[data-art]')?.dataset.art; if (!k) return; b.zu(); if (k === 'kraft' || k === 'wdh') waehleUebung({ titel: 'Welche Übung?', vorschlaege: k === 'kraft' ? ['bankdruecken', 'kniebeugen', 'rudern'] : ['klimmzuege', 'liegestuetze', 'dips'], beiWahl: id => zielForm(k, id) }); else zielForm(k); });
};
/** Ziel und Termin eines vorhandenen Ziels ändern. */
function zielAendern(id) {
  const z = S.ziele().find(x => x.id === id), a = ZIELARTEN[z.art] ?? ZIELARTEN.frei, fest = z.art === 'dunk' || z.art === 'muskeln', an = S.zielAnsicht(z), v = bester(an, messe(z));
  formular({ titel: z.titel, werte: { ziel: z.ziel ?? '', bis: z.bis ?? plusTage(S.heute(), a.wochen * 7) }, oben: html`<p class="hinweis">${a.testText}${!fest && v != null ? ` Zuletzt: ${wert(an, v)}.` : ''}</p>`,
    felder: [...(fest ? [] : [{ name: 'ziel', text: `Ziel (${an.einheit})`.replace(' ()', ''), zahl: true }]), { name: 'bis', text: 'Bis wann', art: 'date' }],
    speichern: w => {
      const zi = fest ? null : zahl(w.ziel);
      if (!fest && w.ziel && (zi == null || zi <= 0 || zi > 1e5)) return 'Bitte eine Zahl eingeben.';
      S.aendereZiel(id, { bis: w.bis || null, ...(!fest && { ziel: zi }) }); meldung('Gemerkt');
    } });
}
function zielForm(art, id = null) {
  const a = ZIELARTEN[art], u = id && uebung(id), v = id ? S.verlaufVon(id).at(-1) : null, start = v ? (u.art === 'gewicht' ? Math.round(v.wert) : v.best.wdh) : '';
  formular({ titel: u?.name ?? a.name, werte: { titel: u ? `${u.name}: ${a.name.toLowerCase()}` : a.titel, start, einheit: a.einheit, bis: plusTage(S.heute(), a.wochen * 7) },
    felder: [{ name: 'titel', text: 'Ziel' }, ...(art === 'muskeln' ? [] : [{ name: 'start', text: a.jetztText ?? `Jetzt${u?.art === 'gewicht' ? ' (1 Wdh, geschätzt)' : ''}`, zahl: true, platz: a.test ? 'später' : '' }]), ...(art === 'muskeln' || art === 'dunk' ? [] : [{ name: 'ziel', text: 'Ziel', zahl: true }]), ...(art === 'frei' ? [{ name: 'einheit', text: 'Einheit', platz: 's, cm, km' }] : []), { name: 'bis', text: 'Bis wann', art: 'date' }],
    oben: html`<p class="hinweis">${a.testText}</p>`,
    speichern: w => {
      if (!w.titel) return 'Wie heißt das Ziel?';
      const zi = zahl(w.ziel), st = zahl(w.start), fest = art === 'muskeln' || art === 'dunk';
      if (art !== 'frei' && !fest && zi == null) return 'Welchen Wert willst du schaffen?';
      if (art !== 'frei' && !fest && st != null && (a.kleiner ? zi >= st : zi <= st)) return a.kleiner ? 'Das Ziel sollte schneller sein als jetzt.' : 'Das Ziel sollte höher sein als jetzt.';
      const z = S.speichere('ziele', 'ziele', { id: neueId(), art, titel: w.titel, ...(id && { uebung: id }), ...(a.test && { test: a.test }), einheit: u ? (u.art === 'gewicht' ? 'kg' : u.art === 'zeit' ? 's' : 'Wdh') : w.einheit ?? a.einheit, start: st, ...(!fest && { ziel: zi }), bis: w.bis, seit: S.heute(), ...(a.phasen && { plan: { phasen: a.phasen, quellen: a.quellen, von: 'app' } }) });
      if (st != null && a.test) S.speichere('training', 'tests', { datum: S.heute(), name: a.test, wert: st, einheit: a.einheit });
      if (a.phasen || art === 'frei') S.speichere('inbox', 'eintraege', { text: `Neues Ziel: ${w.titel}. Bitte recherchieren und den Plan dazu schreiben.`, art: 'ziel', ziel: z.id, status: 'neu', erstellt: new Date().toISOString() });
      meldung((a.phasen || art === 'frei') && tresor() ? 'Ziel gesetzt. Claude recherchiert dazu' : 'Ziel gesetzt');
    } });
}
aktionen.zielZeigen = b0 => {
  const id = b0.dataset.id, roh = () => S.ziele().find(z => z.id === id), hol = () => { const z = roh(); return z && S.zielAnsicht(z); };
  const b = blatt({ titel: roh().titel, dateien: ['ziele', 'training', 'koerper'], kopf: html`<button data-weg class="rottext">Löschen</button>`, inhalt: () => {
    const z = hol(); if (!z) return '';
    const a = ZIELARTEN[z.art] ?? ZIELARTEN.frei, m = messe(z), p = prognose(z, m, S.heute()), ph = phaseJetzt(z, S.heute()), nt = naechsterTest(z, m, S.heute()), weg = planVon(z);
    return html`${z.art === 'muskeln' ? muskelTeil() : z.art === 'dunk' ? dunkTeil(z, m) : ''}${p ? html`<div class="prognose"><small>Wenn du dranbleibst</small><b class="ziffern">${wert(z, p.amEnde)}</b><span>am ${kurzesDatum(p.endeAm)}${z.ziel != null && p.ziel ? ` · Ziel erreicht etwa ${tageBis(p.ziel, S.heute()) <= 0 ? 'jetzt' : 'im ' + MONATE[datumVon(p.ziel).getMonth()]}` : ''}</span></div>
      ${verlaufDiagramm(m.length ? m : [{ datum: z.seit ?? S.heute(), wert: z.start }], { einheit: z.einheit, prognose: p.bis, ziel: z.ziel })}
      <p class="hinweis">${p.sicher ? 'Gerechnet aus deinem eigenen Trend. Am Anfang geht es schneller, später langsamer.' : 'Noch zu wenige Messungen. Das ist ein üblicher Verlauf, kein Versprechen.'}</p>` : z.art === 'muskeln' ? '' : html`<p class="hinweis">Miss einmal, dann rechnet die App eine Prognose.</p>`}
      ${z.uebung || z.art === 'muskeln' ? '' : html`<div class="gruppe"><button class="gzl tat" data-test>${nt && nt <= S.heute() ? 'Jetzt testen und eintragen' : `Wert eintragen (nächster Test ${kurzesDatum(nt)})`}</button></div><p class="hinweis">${a.testText}</p>`}
      ${z.uebung ? '' : html`<div class="gruppe"><button class="gzl tat" data-aendern>Ziel und Termin ändern</button></div>`}
      ${weg?.phasen?.length ? html`<h3>Dein Weg</h3><div class="phasen">${weg.phasen.map((f, i) => html`<div class="${ph && i === ph.nr ? 'jetzt' : ph && i < ph.nr ? 'vorbei' : ''}"><span class="nr">${i + 1}</span><div><b>${f.name}</b><small>${f.wochen} ${f.wochen === 1 ? 'Woche' : 'Wochen'}${ph && i === ph.nr ? ` · du bist in Woche ${ph.woche}` : ''}</small><p>${f.text}</p>${f.uebungen?.length ? html`<p class="chips">${f.uebungen.map(x => html`<button data-ue="${x}">${uebung(x).name}</button>`)}</p>` : ''}</div></div>`)}</div>
        ${weg.von === 'app' ? html`<p class="hinweis">Standardplan. Claude recherchiert dazu und passt ihn an dich an, sobald der Auftrag läuft.</p>` : ''}
        ${weg.quellen?.length ? html`<h3>Quellen</h3><div class="gruppe">${weg.quellen.filter(q => /^https:\/\//.test(q.link ?? '')).map(q => html`<a class="gzl" href="${q.link}" target="_blank" rel="noopener"><span class="links klein">${q.titel}</span>${ICON.extern}</a>`)}</div>` : ''}` : html`<p class="hinweis">${z.art === 'frei' ? 'Claude recherchiert den Plan beim nächsten Lauf.' : 'Bleib bei deinem Plan. Die App steigert dich automatisch.'}</p>`}`;
  } });
  b.el.addEventListener('click', e => {
    const z = hol(), q = e.target.closest('[data-ue]');
    if (q) zeigeUebung(q.dataset.ue);
    if (e.target.closest('[data-weg]')) { b.zu(); const r = S.entferne('ziele', 'ziele', id); meldung('Ziel gelöscht', { text: 'Rückgängig', tu: r }); }
    if (e.target.closest('[data-aendern]')) zielAendern(id);
    if (e.target.closest('[data-angaben]')) aktionen.angaben();
    if (e.target.closest('[data-test]')) formular({ titel: z.test ?? z.titel, werte: { datum: S.heute() }, felder: [{ name: 'wert', text: `Wert${z.einheit ? ` (${z.einheit})` : ''}`, zahl: true }, { name: 'datum', text: 'Tag', art: 'date' }], speichern: w => { const x = zahl(w.wert); if (x == null || x < 0 || x > 1e5) return 'Bitte eine Zahl eingeben.'; if (roh().start == null) S.aendereZiel(z.id, { start: x }); S.speichere('training', 'tests', { datum: w.datum || S.heute(), name: z.test ?? z.titel, ziel: z.id, wert: x, einheit: z.einheit }); meldung('Eingetragen'); } });
  });
};

/** Dunken: was bis zum Korb fehlt. */
function dunkTeil(z, m) {
  const reich = S.meineAngabe('reichhoehe'), sprung = m.length ? Math.max(...m.map(x => x.wert)) : z.start, meter = cm => (cm / 100).toFixed(2).replace('.', ',') + ' m';
  return html`<div class="gruppe"><div class="gzl"><span class="links">Korb und etwas darüber</span><b>${meter(KORB + DRUEBER)}</b></div>
    <button class="gzl" data-angaben><span class="links">Reichhöhe im Stand</span><b>${reich ? meter(reich) : 'eintragen'}</b>${PFEIL}</button>
    <div class="gzl"><span class="links">Bester Sprung</span><b>${sprung ? `${kg(sprung)} cm` : 'noch keiner'}</b></div>
    ${reich && sprung ? html`<div class="gzl"><span class="links">Noch zu springen</span><b>${kg(Math.max(0, z.ziel - sprung))} cm</b></div>` : ''}</div>`;
}
/** Muskeln: Sätze pro Woche je sichtbarem Muskel. */
function muskelTeil() {
  const m = S.muskeln(), max = Math.max(12, ...m.je.map(x => x.saetze));
  return html`<p class="hinweis">Sätze pro Woche, Schnitt der letzten 4 Wochen. Ab 10 ist es ein guter Wert.</p><div class="balken muskeln">${[...m.je].sort((x, y) => y.saetze - x.saetze).map(x => html`<div class="${x.saetze >= 10 ? 'gut' : ''}"><span>${MUSKELN[x.muskel]}</span><i><u style="width:${x.saetze / max * 100}%"></u></i><b class="ziffern">${kg(x.saetze)}</b></div>`)}</div>`;
}
