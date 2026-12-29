// „Läufe“ unter Fortschritt: Überblick, jeder Lauf im Detail, Bestwerte, Belastung, Spiele, Weg zum Beep-Test.
import { html, ICON, PFEIL } from './hilfe.js';
import { aktionen } from './akt.js';
import { blatt, meldung } from './blatt.js';
import { DETAILS } from './details.js';
import { verlaufDiagramm } from './diagramm.js';
import { tempoText, zoneText } from './puls.js';
import { bestwerte, belastung, beepReihe, tempoBeiPuls, spiele } from './laeufe.js';
import { prognose } from './zielrechnung.js';
import { istBeep } from './werte.js';
import { beepKnopf } from './beeptest.js';
import { kg } from './logik.js';
import { kurzesDatum, langesDatum, datumVon, MONATE, montag } from './zeit.js';
import * as S from './stand.js';

const km = x => `${(Math.round(x * 10) / 10).toLocaleString('de-DE')} km`;
const pace = s => `${tempoText(s)} /km`;
const min = x => `${Math.round(x)} Min`;
const NAMEN = { km: 'Schnellster Kilometer', lang: 'Längster Lauf', runde: 'Beste Intervall-Runde' };
const bestText = b => (b.name === 'lang' ? km(b.wert) : pace(b.wert));
const zeile = (links, klein, rechts, attr) => (attr
  ? html`<button class="gzl" data-akt="${attr.akt}" data-was="${attr.was ?? ''}" data-id="${attr.id ?? ''}"><span class="links">${links}${klein ? html`<small>${klein}</small>` : ''}</span>${rechts != null ? html`<b class="ziffern">${rechts}</b>` : ''}${PFEIL}</button>`
  : html`<div class="gzl"><span class="links">${links}${klein ? html`<small>${klein}</small>` : ''}</span>${rechts != null ? html`<b class="ziffern">${rechts}</b>` : ''}</div>`);
const gruppe = z => html`<div class="gruppe">${z}</div>`;
const mehr = (was, id = '') => ({ akt: 'mehr', was, id });

const laufZeile = l => zeile(`${l.name} · ${kurzesDatum(l.datum)}`, [l.km && km(l.km), min(l.min), l.tempo && pace(l.tempo), l.puls && `Puls ${l.puls}`].filter(Boolean).join(' · '), null, { akt: 'lauf', id: l.id });

const WIE = () => html`<p class="hinweis">So kommen die Läufe rein: Deine Uhr speichert sie in Apple Health. Der Kurzbefehl „Gym“ schickt sie verschlüsselt in die Zentrale, die App holt sie von dort. Auch Hockey zählt mit, wenn die Uhr es als Laufen aufzeichnet. Puls und Strecke sammeln sich ab dem Einrichten, ältere Läufe erscheinen nur, soweit Athlytic sie mitbringt.</p>
  <div class="gruppe"><button class="gzl tat" data-akt="uhrAnleitung">Anleitung für den Kurzbefehl</button></div>`;

/** Der Weg zum Beep-Test: Schätzung aus Läufen, dazu echte Tests, und wann das Ziel erreicht wäre. */
function beepWeg() {
  const tests = S.training().tests.filter(istBeep), r = beepReihe(S.laeufe(), tests, S.zonen()), z = S.ziele().find(x => x.art === 'beep');
  const werte = [...tests.map(t => ({ datum: t.datum, wert: t.wert })), ...r.punkte].sort((a, b) => a.datum.localeCompare(b.datum));
  const p = werte.length ? prognose({ art: 'beep', ziel: z?.ziel ?? null, bis: z?.bis }, werte, S.heute()) : null;
  return { tests, r, z, werte, p, jetzt: p?.jetzt ?? null };
}
const beepKurz = w => (w.jetzt == null ? 'Braucht lockere Läufe mit Puls und Strecke' : w.z?.ziel == null ? 'Noch kein Ziel gesetzt' : w.jetzt >= w.z.ziel ? (w.tests.some(t => t.wert >= w.z.ziel) ? 'Ziel erreicht' : 'Laut Schätzung erreicht, mach den Test') : w.p.ziel ? `Geschafft etwa ${MONATE[datumVon(w.p.ziel).getMonth()]} ${w.p.ziel.slice(0, 4)}` : 'Mit diesem Trend noch nicht absehbar');

const belastungText = b => (b.wochen < 2 ? 'Braucht zwei Wochen Daten' : b.sprung ? 'Stark gesprungen' : b.jetzt.min > b.schnitt.min * 1.15 ? 'Etwas mehr als sonst' : b.jetzt.min < b.schnitt.min * .7 ? 'Ruhiger als sonst' : 'Wie gewohnt');
const belastungJetzt = () => belastung(S.laeufe(), S.training().sport, S.heute());
const WARNUNG = { hoch: 'Diese Woche viel mehr hartes Tempo als gewohnt. So steigt die Verletzungsgefahr. Lass den nächsten Lauf locker.', umfang: 'Diese Woche viel mehr Umfang als gewohnt. So steigt die Verletzungsgefahr. Steigere lieber in kleinen Schritten.' };

/** Minuten Laufen und Hockey je Woche, acht Wochen. */
function wochenBalken() {
  const l = S.laufWochen(), max = Math.max(60, ...l.map(x => x.lauf + x.sport)), j = l.at(-1);
  if (!l.some(x => x.lauf + x.sport)) return '';
  const weg = S.laeufe().filter(x => x.datum >= montag(S.heute())).reduce((s, x) => s + (x.km ?? 0), 0);
  return html`<h3>Umfang je Woche</h3><div class="laufbalken">${l.map((x, i) => html`<button class="${i === l.length - 1 ? 'jetzt' : ''}" data-akt="mehr" data-was="woche" data-id="${x.w}" aria-label="Woche ab ${kurzesDatum(x.w)}: Laufen ${min(x.lauf)}, Hockey ${min(x.sport)}"><b class="ziffern">${x.lauf + x.sport ? Math.round(x.lauf + x.sport) : ''}</b><span><i class="lf" style="height:${x.lauf / max * 100}%"></i><i class="sp" style="height:${x.sport / max * 100}%"></i></span><small>${Number(x.w.slice(8))}.${Number(x.w.slice(5, 7))}.</small></button>`)}</div>
    <p class="legende"><span class="gr">Laufen</span><span class="bl">Hockey und Spiele</span></p>
    <p class="hinweis">${j.lauf || j.sport ? `Diese Woche: ${[j.lauf && `${min(j.lauf)} gelaufen${j.hart ? ` (${min(j.hart)} hart)` : ''}`, j.sport && `${min(j.sport)} Hockey`].filter(Boolean).join(', ')}${weg ? `, ${km(weg)}` : ''}.` : 'Diese Woche noch nichts gelaufen.'}</p>`;
}

export function laeufeKarte() {
  const l = S.laeufe(), balken = wochenBalken(), kopf = html`<div class="kopfzeile"><h2 class="titel">Läufe</h2>${l.length ? html`<button class="textknopf gross" data-akt="mehr" data-was="laeufe">Alle ${l.length}</button>` : ''}</div>`;
  const karte = inhalt => html`<section class="karte" id="f-laeufe" data-akt="mehr" data-was="laeufe" data-karte>${kopf}${inhalt}</section>`;
  if (!l.length) return karte(html`${balken}<p class="hinweis">Noch kein Lauf mit Daten. Tipp auf „Heute“ auf „Los geht’s“ oder lauf mit der Uhr.</p>${WIE()}`);
  const best = bestwerte(l, S.heute()), neu = best.filter(b => b.neu), b = belastungJetzt(), w = beepWeg(), t = tempoBeiPuls(l), sp = spiele(l);
  return karte(html`${neu.length ? html`<button class="bestneu" data-akt="mehr" data-was="bestlauf">${ICON.pokal}<span>Neuer Bestwert: ${neu.map(x => NAMEN[x.name]).join(', ')}</span></button>` : ''}
    ${b.sprung ? html`<button class="warnung" data-akt="mehr" data-was="belastung">${WARNUNG[b.sprung]}</button>` : ''}
    ${gruppe([
      zeile('Weg zum Beep-Test', beepKurz(w), w.jetzt == null ? null : w.z?.ziel != null ? `${kg(w.jetzt)} / ${kg(w.z.ziel)}` : kg(w.jetzt), mehr('beepweg')),
      zeile('Belastung, 7 Tage', belastungText(b), min(b.jetzt.min), mehr('belastung')),
      zeile('Bestwerte', best.length ? best.map(x => bestText(x)).join(' · ') : 'Braucht Läufe mit Strecke', null, mehr('bestlauf')),
      zeile('Tempo bei gleichem Puls', t.punkte.length ? `bei Puls ${t.puls}` : 'Braucht lockere Läufe mit Uhr', t.punkte.length ? tempoText(t.punkte.at(-1).wert * 60) : null, mehr('tempo')),
      zeile('Hockey-Spiele', sp.l.length ? `zuletzt ${kurzesDatum(sp.l[0].datum)}` : 'noch keins mit Uhr', sp.l.length || null, mehr('spiele')),
    ])}
    ${balken}
    <h3>Zuletzt</h3>${gruppe(l.slice(0, 3).map(laufZeile))}`);
}

Object.assign(DETAILS, {
  laeufe: () => ({ titel: 'Alle Läufe', inhalt: () => {
    const l = S.laeufe(); if (!l.length) return WIE();
    const monate = new Map(); for (const x of l) { const k = `${MONATE[datumVon(x.datum).getMonth()]} ${x.datum.slice(0, 4)}`; (monate.get(k) ?? monate.set(k, []).get(k)).push(x); }
    return html`${gruppe(zeile('Umfang je Woche', 'Minuten Laufen und Hockey', null, mehr('ausdauer')))}${[...monate].map(([k, v]) => html`<h3>${k}</h3>${gruppe(v.map(laufZeile))}`)}`;
  } }),
  bestlauf: () => ({ titel: 'Bestwerte beim Laufen', inhalt: () => { const best = bestwerte(S.laeufe(), S.heute());
    return html`<p class="hinweis">Aus deinen Trainingsläufen, Hockey zählt hier nicht. Kilometer und Runden sind auf die Minute genau gemessen, also ungefähr.</p>${best.length ? gruppe(best.map(b => zeile(NAMEN[b.name], `${kurzesDatum(b.datum)}${b.neu ? ' · neu' : ''}`, bestText(b), { akt: 'lauf', id: b.lauf }))) : html`<p class="hinweis">Noch keiner. Dafür braucht ein Lauf eine Strecke.</p>`}`; } }),
  belastung: () => ({ titel: 'Belastung', inhalt: () => { const b = belastungJetzt();
    return html`<div class="gross-zahl"><b>${belastungText(b)}</b></div>${b.sprung ? html`<p class="fliess warntext">${WARNUNG[b.sprung]}</p>` : ''}
      ${gruppe([zeile('Umfang, letzte 7 Tage', `Schnitt der 4 Wochen davor: ${min(b.schnitt.min)}`, min(b.jetzt.min)), zeile('Davon in Zone 4–5', `Schnitt davor: ${min(b.schnitt.hoch)}`, min(b.jetzt.hoch))])}
      <p class="hinweis">Gezählt werden Läufe, Hockey und Spiele. Zone 4–5 nur, wenn die Uhr den Puls geliefert hat. Ein Hinweis kommt, wenn es über die Hälfte mehr ist als gewohnt. Das ist eine Faustregel, keine Diagnose. Bei Schmerzen: Pause.</p>`; } }),
  tempo: () => ({ titel: 'Tempo bei gleichem Puls', inhalt: () => { const t = tempoBeiPuls(S.laeufe());
    return html`<p class="fliess">So schnell wärst du in jedem lockeren Lauf bei Puls ${t.puls ?? '…'} gewesen. Fällt die Linie, wirst du ausdauernder.</p>${t.punkte.length > 1 ? verlaufDiagramm(t.punkte, { einheit: '/km', format: v => tempoText(v * 60) }) : html`<p class="hinweis">Ab zwei lockeren Läufen von 15 Minuten mit Puls und Strecke siehst du hier den Verlauf.</p>${WIE()}`}`; } }),
  beepweg: () => ({ titel: 'Weg zum Beep-Test', inhalt: () => { const w = beepWeg(), ziel = w.z?.ziel;
    const knopf = html`<div class="gruppe">${beepKnopf()}${w.z ? html`<button class="gzl tat" data-akt="zielZeigen" data-id="${w.z.id}">${ziel == null ? 'Ziel setzen' : 'Zum Ziel'}</button>` : html`<button class="gzl tat" data-akt="zielNeu">Ziel setzen</button>`}</div>`;
    if (w.jetzt == null) return html`<p class="fliess">Für die Prognose braucht die App lockere Läufe von mindestens 12 Minuten mit Puls und Strecke, oder einen echten Beep-Test.</p>${knopf}${WIE()}`;
    return html`<div class="gross-zahl"><b>Level ${kg(w.jetzt)}</b><p>${beepKurz(w)}</p></div>
      ${gruppe([zeile('Ziel', w.z?.bis ? `bis ${kurzesDatum(w.z.bis)}` : null, ziel != null ? `Level ${kg(ziel)}` : 'offen'), ...(ziel != null && w.jetzt < ziel ? [zeile('Noch', null, `${kg(Math.round((ziel - w.jetzt) * 10) / 10)} Level`)] : []), ...(w.p.ziel && w.jetzt < ziel ? [zeile('Geschafft etwa', null, langesDatum(datumVon(w.p.ziel)).replace(/^\w+, /, ''))] : [])])}
      ${w.werte.length > 1 ? verlaufDiagramm(w.werte, { einheit: 'Level', prognose: w.p.bis, ziel }) : ''}
      <p class="hinweis">${w.r.geeicht ? 'Aus deinen Läufen geschätzt und an deinen echten Tests ausgerichtet.' : w.tests.length ? 'Aus Tests und Läufen.' : 'Nur aus Puls und Tempo geschätzt, das kann um ein bis zwei Level danebenliegen. Mach einen echten Beep-Test, dann wird es genau.'}${w.p.sicher ? '' : ' Für einen eigenen Trend braucht es Werte aus mindestens drei Wochen, bis dahin rechnet die App mit üblichem Fortschritt.'}</p>${knopf}`; } }),
  spiele: () => ({ titel: 'Hockey-Spiele', inhalt: () => { const s = spiele(S.laeufe()), x = s.l[0], v = s.vergleich;
    if (!x) return html`<p class="fliess">Noch kein Spiel mit Uhrdaten. Ein Spiel erkennt die App am Termin im Dashboard oder unter „Plan“. Zeichne es mit der Uhr auf, auch als Laufen.</p>${WIE()}`;
    const prozent = (a, b) => (a != null && b ? ` (${a >= b ? '+' : '−'}${Math.abs(Math.round((a / b - 1) * 100))} %)` : '');
    return html`${v ? html`<h3>${v.n === 1 ? 'Letztes Spiel gegen das davor' : `Letztes Spiel gegen die ${v.n} davor`}</h3>${gruppe([zeile('Strecke', v.km ? `sonst ${km(v.km)}` : null, x.km ? km(x.km) + prozent(x.km, v.km) : '–'), zeile('Zeit in Zone 4–5', v.hochMin != null ? `sonst ${min(v.hochMin)}` : null, x.hochMin != null ? min(x.hochMin) + prozent(x.hochMin, v.hochMin) : '–')])}` : ''}
      <h3>Alle Spiele</h3>${gruppe(s.l.map(y => zeile(kurzesDatum(y.datum), [y.km ? km(y.km) : 'ohne Strecke', y.hochMin != null ? `${min(y.hochMin)} in Zone 4–5` : 'ohne Puls'].join(' · '), null, { akt: 'lauf', id: y.id })))}`; } }),
});

/** Ein Lauf mit allem, was die Uhr geliefert hat. */
aktionen.lauf = b => {
  const id = b.dataset.id, hol = () => S.laeufe().find(l => l.id === id), start = hol(); if (!start) return;
  const fenster = blatt({ titel: start.name, dateien: ['training', 'koerper'], inhalt: () => {
    const l = hol(); if (!l) return html`<p class="hinweis">Diesen Lauf gibt es nicht mehr.</p>`;
    const best = bestwerte(S.laeufe(), S.heute()).filter(x => x.lauf === l.id), zonen = S.zonen(), max = Math.max(1, ...(l.zeit ?? []));
    const e = l.liste === 'einheiten' ? S.einheiten().find(x => x.id === l.eintrag) : null, a = e && S.auswertung(e), sp = l.liste === 'sport' ? S.training().sport.find(x => x.id === l.eintrag) : null;
    const kachel = (w, t) => html`<span><b class="ziffern">${w ?? '–'}</b>${t}</span>`;
    return html`<p class="hinweis">${langesDatum(datumVon(l.datum))}${l.start ? `, ${l.start} Uhr` : ''}</p>
      <div class="kacheln">${kachel(l.km && km(l.km), 'Strecke')}${kachel(min(l.min), 'Dauer')}${kachel(l.tempo && tempoText(l.tempo), 'Tempo pro km')}${kachel(l.puls, 'Puls im Schnitt')}${kachel(l.hoch, 'höchster Puls')}${kachel(l.hochMin != null ? min(l.hochMin) : null, 'in Zone 4–5')}</div>
      ${best.length ? gruppe(best.map(x => zeile(NAMEN[x.name], x.neu ? 'Neuer Bestwert' : 'Dein Bestwert', bestText(x)))) : ''}
      ${a?.kurz ? html`<p class="fliess"><b>${a.kurz}.</b> ${a.tipp}</p>` : ''}
      <h3>Zeit in den Pulszonen</h3>${l.zeit ? html`<div class="balken zonen">${l.zeit.map((n, i) => html`<div class="${i >= 3 ? 'ziel' : ''}"><span>Zone ${i + 1}</span><i><u style="width:${n / max * 100}%"></u></i><b class="ziffern">${n} Min</b></div>`)}</div><p class="hinweis">Hervorgehoben: die hohen Zonen (${zoneText(zonen, { nr: 4, bis: 5 }).split(': ')[1]}).</p>` : html`<p class="hinweis">Keine Pulsmessungen je Minute. Die bringt der Kurzbefehl „Gym“.</p>`}
      <h3>Intervalle</h3>${l.intervalle.length ? gruppe(l.intervalle.map((x, i) => zeile(`Runde ${i + 1}`, [`ab Minute ${x.ab}`, x.m && `${Math.round(x.m / 10) * 10} m`, x.puls && `Puls ${x.puls}`].filter(Boolean).join(' · '), x.tempo ? pace(x.tempo) : min(x.min)))) : html`<p class="hinweis">${l.hf || l.m ? 'Keine erkannt: kein Wechsel aus schnell und Pause.' : 'Dafür braucht es Strecke oder Puls je Minute.'}</p>`}
      ${e ? html`<div class="gruppe"><button class="gzl tat" data-akt="einheitZeigen" data-id="${e.id}">Training ansehen</button></div>` : ''}
      ${sp ? html`<div class="gruppe"><button class="gzl tat" data-spiel>${sp.spiel ? 'Das war kein Spiel' : 'Das war ein Spiel'}</button></div>` : ''}
      ${!l.hf && !l.km ? WIE() : ''}`;
  } });
  fenster.el.addEventListener('click', ev => {
    if (!ev.target.closest('[data-spiel]')) return;
    const l = hol(), sp = l && S.training().sport.find(x => x.id === l.eintrag); if (!sp) return;
    S.speichere('training', 'sport', { ...sp, spiel: !sp.spiel }); meldung(sp.spiel ? 'Zählt als Hockey-Training' : 'Zählt als Spiel');
  });
};
