// Jede Karte und jeder Wert öffnet Details (Feedback v5, Punkt 3).
// Eine Stelle für alles: data-akt="mehr" data-was="…" data-id="…". Ganze Karten tragen zusätzlich data-karte.
import { html, ICON, PFEIL } from './hilfe.js';
import { aktionen } from './akt.js';
import { blatt } from './blatt.js';
import { uebung, kurzName, MUSKELN, alle } from './uebungen.js';
import { kg, satzText, satzZahl, balance, rekorde, arbeit, muskelSaetze, zielText } from './logik.js';
import { verlaufDiagramm } from './diagramm.js';
import { belege, planWarum } from './quellen.js';
import { reihe, istBeep, istSprungtest } from './werte.js';
import { laufWirkung } from './puls.js';
import { grund, tagName } from './planer.js';
import { uhrText } from './uhr.js';
import { plusTage, montag, kurzesDatum, langesDatum, datumVon, kurzZeit } from './zeit.js';
import * as S from './stand.js';

const leer = t => html`<p class="hinweis">${t}</p>`;
const zeile = (links, klein, rechts, attr) => (attr
  ? html`<button class="gzl" data-akt="${attr.akt}" data-was="${attr.was ?? ''}" data-id="${attr.id ?? ''}"><span class="links">${links}${klein ? html`<small>${klein}</small>` : ''}</span>${rechts != null ? html`<b class="ziffern">${rechts}</b>` : ''}${PFEIL}</button>`
  : html`<div class="gzl"><span class="links">${links}${klein ? html`<small>${klein}</small>` : ''}</span>${rechts != null ? html`<b class="ziffern">${rechts}</b>` : ''}</div>`);
const gruppe = z => (z.length ? html`<div class="gruppe">${z}</div>` : '');
const tageBisHeute = n => Array.from({ length: n }, (_, i) => plusTage(S.heute(), -i));
const imTag = t => { const g = S.getanAm(t); return (g.kraft.length ? 1 : 0) + g.sport.length; };
const sportName = s => (s.spiel ? s.titel || 'Spiel' : s.art || 'Sport');
const getanZeilen = t => {
  const g = S.getanAm(t);
  return [
    ...g.kraft.map(x => zeile(x.name, x.uhr ? uhrText(x.uhr) : `${x.uebungen.length} Übungen${x.min ? ` · ${x.min} Min` : ''}`, null, { akt: 'einheitZeigen', id: x.id })),
    ...g.sport.map(x => zeile(sportName(x), x.uhr ? uhrText(x.uhr) : x.min ? `${x.min} Min` : null, null, x.uhr && { akt: 'lauf', id: 'sport|' + x.id })),
  ];
};
const wochenZeilen = n => Array.from({ length: n }, (_, i) => plusTage(montag(S.heute()), -7 * i));

const trainingsZeile = e => zeile(e.name, `${kurzesDatum(e.datum)} · ${satzZahl(e)} Sätze${e.min ? ` · ${e.min} Min` : ''}`, null, { akt: 'einheitZeigen', id: e.id });
const rekordZeilen = () => S.einheiten().flatMap(e => rekorde(S.einheiten(), e).map(r => ({ ...r, datum: e.datum }))).sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, 30)
  .map(r => zeile(uebung(r.uebung).name, `${satzText(uebung(r.uebung), r.satz)} · ${kurzesDatum(r.datum)}`, null, { akt: 'uebungVerlauf', id: r.uebung }));

/** Werte: Verlauf mit Datum und wofür die Zahl gut ist. */
const WERTE = {
  beep: { einheit: 'Level', was: 'Der Beep-Test misst deine Ausdauer in Stufen. Jede halbe Stufe ist ein Fortschritt. Teste alle vier bis sechs Wochen unter gleichen Bedingungen.', punkte: () => S.training().tests.filter(istBeep) },
  vo2max: { was: 'Wie viel Sauerstoff dein Körper nutzen kann. Die Uhr schätzt das beim Gehen und Laufen draußen. Schau auf die Richtung, nicht auf die Zahl.', punkte: () => reihe(S.hole('koerper'), 'vo2max') },
  lauf: { einheit: 'm', was: 'Wie weit du mit einem Herzschlag kommst. Mehr heißt: Du läufst bei gleichem Puls schneller.', punkte: () => laufWirkung(S.einheiten()) },
  hrv: { einheit: 'ms', was: 'Wie stark der Abstand zwischen zwei Herzschlägen schwankt. Deutlich unter deinem Normalbereich heißt oft: noch nicht erholt.', punkte: () => athlytic('hrv') },
  ruhepuls: { was: 'Dein Puls in Ruhe. Deutlich höher als sonst: Dein Körper arbeitet noch, etwa am Training, an wenig Schlaf oder einem Infekt.', punkte: () => athlytic('ruhepuls') },
  schlaf: { einheit: 'Std', was: 'Im Schlaf wächst der Muskel und das Gelernte bleibt. Um 8 Stunden sind gut.', punkte: () => athlytic('schlafMin', v => Math.round(v / 6) / 10) },
  gewicht: { einheit: 'kg', was: 'Zeigt deine Kraft im Verhältnis zum Körper. Die App rät nie zum Abnehmen.', punkte: () => reihe(S.hole('koerper'), 'gewicht') },
  dunk: { einheit: 'cm', was: 'Deine Reichhöhe plus Sprunghöhe, verglichen mit dem Korb. Die Linie zeigt deine Sprungtests.', punkte: () => S.training().tests.filter(istSprungtest) },
};
const athlytic = (feld, f = v => v) => Object.entries(S.hole('athlytic').tage ?? {}).filter(([t, x]) => t > plusTage(S.heute(), -56) && x?.[feld] > 0).map(([t, x]) => ({ datum: t, wert: f(x[feld]) }));

const gruppenText = { Drücken: 'Brust, Schultern, Trizeps.', Ziehen: 'Rücken und Bizeps. Mindestens so viel wie Drücken.', Beine: 'Oberschenkel, Po, Waden, dazu Sprünge.', Rumpf: 'Bauch und unterer Rücken.' };

export const DETAILS = {
  ziele: () => ({ titel: 'Ziele', inhalt: () => html`<p class="hinweis">Jedes Ziel hat Tests, einen Weg dorthin und, ab zwei Messungen, eine Prognose.</p>${gruppe(S.ziele().map(z => zeile(z.titel, null, null, { akt: 'zielZeigen', id: z.id })))}<div class="gruppe"><button class="gzl tat" data-akt="zielNeu">Neues Ziel</button></div>` }),
  serie: () => ({ titel: 'Serie', inhalt: () => { const s = S.serie(); return html`<p class="fliess">${s.wochen} ${s.wochen === 1 ? 'Woche' : 'Wochen'} in Folge mit mindestens ${s.ziel} Einheiten. Training, Läufe, Hockey und Spiele zählen.</p>
    ${gruppe(wochenZeilen(10).map(w => { const n = Array.from({ length: 7 }, (_, i) => imTag(plusTage(w, i))).reduce((a, b) => a + b, 0); return zeile(w === montag(S.heute()) ? 'Diese Woche' : `Woche ab ${kurzesDatum(w)}`, null, `${n} von ${s.ziel}`, { akt: 'mehr', was: 'woche', id: w }); }))}
    <p class="hinweis">Das Wochenziel änderst du in den Einstellungen.</p>`; } }),
  woche: w => ({ titel: `Woche ab ${kurzesDatum(w)}`, inhalt: () => { const t = Array.from({ length: 7 }, (_, i) => plusTage(w, i)).filter(x => imTag(x)); return t.length ? t.map(x => html`<h3>${langesDatum(datumVon(x))}</h3>${gruppe(getanZeilen(x))}`) : leer('In dieser Woche ist nichts eingetragen.'); } }),
  tag: t => ({ titel: tagName(t, S.heute()), inhalt: () => {
    const x = S.woche(t).find(y => y.datum === t), g = S.getanAm(t), e = !g.kraft.length && t >= S.heute() ? x?.einheit : null, sp = t >= S.heute() ? (x?.sport ?? []).filter(s => !g.sport.some(y => y.art === s.art)) : [];
    return html`<p class="hinweis">${langesDatum(datumVon(t))}</p>${g.kraft.length || g.sport.length ? html`<h3>Gemacht</h3>${gruppe(getanZeilen(t))}` : ''}
      ${sp.length ? html`<h3>Sport</h3>${gruppe(sp.map(s => zeile(sportName(s), s.zeit ? `${kurzZeit(s.zeit)} Uhr` : null, null)))}` : ''}
      ${e ? html`<h3>${e.name} · ca. ${S.minutenVon(e, t)} Min</h3>${gruppe(S.uebungenVon(e, t).map(y => html`<button class="gzl" data-akt="uebungZeigen" data-id="${y.uebung}" data-wdh="${y.wdh.join('-')}"><span class="links">${kurzName(y.uebung)}<small>${y.saetze} × ${zielText(uebung(y.uebung), y.wdh)}</small></span>${PFEIL}</button>`))}<div class="gruppe"><button class="gzl tat" data-akt="einheitBearbeiten" data-id="${e.id}">Einheit bearbeiten</button></div>` : ''}
      ${x && t >= S.heute() && grund(x, S.sport) ? leer(grund(x, S.sport)) : ''}${!g.kraft.length && !g.sport.length && !e && !sp.length ? leer(t > S.heute() ? 'Frei. Erholung gehört zum Plan.' : 'Nichts eingetragen.') : ''}`;
  } }),
  trainings: n => ({ titel: n === '28' ? 'Trainings in 4 Wochen' : 'Alle Trainings', inhalt: () => { const l = S.einheiten().filter(e => n !== '28' || e.datum > plusTage(S.heute(), -28)).sort((a, b) => (b.datum + b.beginn).localeCompare(a.datum + a.beginn)); return l.length ? gruppe(l.slice(0, 60).map(trainingsZeile)) : leer('Noch keins. Tipp auf „Heute“ auf „Los geht’s“, dann steht es hier.'); } }),
  bestwerte: () => ({ titel: 'Bestwerte', inhalt: () => { const l = rekordZeilen(); return html`<p class="hinweis">Ein Bestwert ist ein Satz, der besser war als alles davor.</p>${l.length ? gruppe(l) : leer('Noch keiner. Er kommt, sobald du eine Übung zum zweiten Mal machst und dich steigerst.')}`; } }),
  werte: () => ({ titel: 'Deine Werte', inhalt: () => { const l = S.werte(); return html`<p class="hinweis">Nur was dem Training hilft. Jeder Wert hat eine Folge für deinen Plan.</p>${gruppe(l.map(x => zeile(x.name, null, x.wert, { akt: 'mehr', was: 'wert', id: x.id })))}<div class="gruppe"><button class="gzl tat" data-akt="angaben">Angaben zu dir</button></div>`; } }),
  wert: id => ({ titel: S.werte().find(x => x.id === id)?.name ?? 'Wert', inhalt: () => { const x = S.werte().find(y => y.id === id), d = WERTE[id]; if (!x) return leer('Dazu gibt es gerade keine Daten.'); const p = [...(d?.punkte() ?? [])].sort((a, b) => a.datum.localeCompare(b.datum)).slice(-60);
    return html`<div class="gross-zahl"><b class="ziffern">${x.wert}</b></div><p class="fliess">${x.text}</p>${p.length > 1 ? verlaufDiagramm(p.map(y => ({ datum: y.datum, wert: y.wert })), { einheit: d.einheit ?? '' }) : leer('Ab zwei Messungen siehst du hier den Verlauf.')}<h3>Was ist das?</h3><p class="fliess">${d?.was ?? ''}</p>`; } }),
  ausdauer: () => ({ titel: 'Ausdauer', inhalt: () => { const l = S.laufWochen().slice().reverse(); return html`<p class="hinweis">Minuten Laufen und Hockey je Woche.</p>${gruppe(l.map(x => zeile(x.w === montag(S.heute()) ? 'Diese Woche' : `Woche ab ${kurzesDatum(x.w)}`, `Laufen ${Math.round(x.lauf)} Min · Hockey ${Math.round(x.sport)} Min`, `${Math.round(x.lauf + x.sport)} Min`, { akt: 'mehr', was: 'woche', id: x.w })))}`; } }),
  balance: n => ({ titel: 'Balance', inhalt: () => { const b = balance(S.einheiten(), plusTage(S.heute(), 1 - n)); return html`<p class="hinweis">Sätze in den letzten ${n === '7' ? '7 Tagen' : '4 Wochen'}. Gut ist, wenn Ziehen mindestens so viel hat wie Drücken und die Beine nicht fehlen.</p>${gruppe(Object.entries(b).map(([k, z]) => zeile(k, gruppenText[k], `${z} Sätze`, { akt: 'mehr', was: 'gruppe', id: `${k}|${n}` })))}`; } }),
  gruppe: id => { const [k, n] = id.split('|'); return { titel: k, inhalt: () => {
    const je = {}; for (const e of S.einheiten()) if (e.datum > plusTage(S.heute(), -n)) for (const x of e.uebungen) { const g = uebung(x.uebung).gruppe; if ((g === 'Explosiv' ? 'Beine' : g) === k) je[x.uebung] = (je[x.uebung] ?? 0) + arbeit(x).length; }
    const l = Object.entries(je).sort((a, b) => b[1] - a[1]);
    return html`<p class="fliess">${gruppenText[k]}</p>${l.length ? gruppe(l.map(([u, z]) => zeile(uebung(u).name, null, `${z} Sätze`, { akt: 'uebungVerlauf', id: u }))) : leer(`In den letzten ${n === '7' ? '7 Tagen' : '4 Wochen'} war dafür nichts dabei.`)}`; } }; },
  muskeln: () => ({ titel: 'Muskeln', inhalt: () => { const m = muskelSaetze(S.einheiten(), plusTage(S.heute(), -6), S.heute()), l = Object.keys(MUSKELN).filter(k => m[k]?.saetze).sort((a, b) => m[b].saetze - m[a].saetze);
    return l.length ? html`<p class="hinweis">Sätze in den letzten 7 Tagen.</p>${gruppe(l.map(k => zeile(MUSKELN[k], null, `${kg(Math.round(m[k].saetze * 2) / 2)}`, { akt: 'mehr', was: 'muskel', id: k })))}` : leer('In den letzten 7 Tagen war kein Krafttraining. Nach dem nächsten leuchten die Muskeln auf der Karte.'); } }),
  muskel: k => ({ titel: MUSKELN[k] ?? 'Muskel', inhalt: () => {
    const sieben = muskelSaetze(S.einheiten(), plusTage(S.heute(), -6), S.heute())[k]?.saetze ?? 0, vier = (muskelSaetze(S.einheiten(), plusTage(S.heute(), -27), S.heute())[k]?.saetze ?? 0) / 4;
    const imPlan = [...new Set(S.plan().einheiten.flatMap(e => e.uebungen.map(x => x.uebung)))].filter(u => uebung(u).muskeln[k] === 1);
    const sonst = imPlan.length ? [] : alle().filter(u => u.muskeln[k] === 1).slice(0, 5).map(u => u.id);
    return html`${gruppe([zeile('Letzte 7 Tage', null, `${kg(Math.round(sieben * 2) / 2)} Sätze`), zeile('Schnitt der letzten 4 Wochen', 'Ab 10 pro Woche wächst der Muskel gut', `${kg(Math.round(vier * 2) / 2)} Sätze`)])}
      <h3>${imPlan.length ? 'In deinem Plan' : 'Dafür gibt es'}</h3>${gruppe((imPlan.length ? imPlan : sonst).map(u => zeile(kurzName(u), null, null, { akt: 'uebungZeigen', id: u })))}`; } }),
  profil: id => { const holen = () => { const [art, i] = id.split(':'); return S.profil()[art]?.[+i]; }; const [art] = id.split(':'); return { titel: art === 'stark' ? 'Stärke' : art === 'gefuehl' ? 'So fühlten sich die Sätze an' : 'Hier ist Luft', inhalt: () => {
    if (art === 'gefuehl') { const g = S.profil().gefuehl; return html`${gruppe([['l', 'Leicht'], ['p', 'Passt'], ['h', 'Hart']].map(([k, t]) => zeile(t, null, `${Math.round(g[k] * 100)} %`)))}<p class="fliess">Aus ${g.n} Sätzen der letzten 4 Wochen. Meistens „passt“ ist richtig. Viel „leicht“: Du darfst mehr auflegen. Viel „hart“: etwas weniger, saubere Wiederholungen zählen.</p>`; }
    const x = holen(); if (!x) return leer('Das hat sich inzwischen geändert.');
    const u = alle().find(y => y.name === x.titel), m = Object.keys(MUSKELN).find(k => MUSKELN[k] === x.titel);
    return html`<div class="gross-zahl"><b>${x.titel}</b><p>${x.text}</p></div><p class="fliess">${art === 'stark' ? 'Weiter so. Die App steigert dich hier von selbst.' : u ? 'Mach die Übung frisch am Anfang, geh sauber auf die obere Wiederholungszahl und dann erst schwerer.' : 'Ein, zwei Sätze mehr pro Woche reichen. Die Vorschläge zeigen, wo sie in den Plan passen.'}</p>
      ${u ? html`<div class="gruppe"><button class="gzl tat" data-akt="uebungVerlauf" data-id="${u.id}">Verlauf ansehen</button></div>` : m ? html`<div class="gruppe"><button class="gzl tat" data-akt="mehr" data-was="muskel" data-id="${m}">Zum Muskel</button></div>` : ''}`; } }; },
  profilalle: () => ({ titel: 'Dein Profil', inhalt: () => { const p = S.profil(), l = [...p.stark.map((x, i) => zeile(x.titel, x.text, null, { akt: 'mehr', was: 'profil', id: `stark:${i}` })), ...p.schwach.map((x, i) => zeile(x.titel, x.text, null, { akt: 'mehr', was: 'profil', id: `schwach:${i}` }))];
    return html`<p class="hinweis">Verglichen wird nur mit dir selbst, über die letzten acht Wochen.</p>${l.length ? gruppe(l) : leer('Nach etwa vier Trainings stehen hier deine Stärken und wo noch Luft ist.')}<div class="gruppe"><button class="gzl tat" data-akt="position">Position im Hockey</button></div>`; } }),
  arbeit: id => ({ titel: 'Daran arbeiten', inhalt: () => { const a = S.arbeiten().find(x => x.id === id); if (!a) return leer('Erledigt. Das steht nicht mehr an.'); const v = a.vorschlag && S.vorschlaege().find(x => x.id === a.vorschlag.id);
    return html`<div class="gross-zahl"><b>${a.titel}</b></div><p class="fliess">${a.text}</p>${a.muskeln?.length ? gruppe(a.muskeln.map(k => zeile(MUSKELN[k], null, null, { akt: 'mehr', was: 'muskel', id: k }))) : ''}${belege(a.q)}
      ${v ? html`<h3>${v.titel}</h3><p class="fliess">${v.text}</p><div class="knoepfe"><button class="knopf gruen" data-akt="ratJa" data-id="${v.id}">Übernehmen</button></div>` : ''}`; } }),
  rat: id => ({ titel: 'Vorschlag', inhalt: () => { const v = S.vorschlaege().find(x => x.id === id); if (!v) return leer('Erledigt.'); const tun = [v.aenderung].flat().filter(Boolean).length;
    return html`<div class="gross-zahl"><b>${v.titel}</b></div><p class="fliess">${v.text}</p>${v.quelle ? leer(v.quelle) : ''}${belege(v.quellen)}${leer(v.lokal ? 'Von der App aus deinen Trainings errechnet.' : 'Von Claude, deinem Trainer.')}<div class="knoepfe"><button class="knopf ${tun ? 'gruen' : 'zweit'}" data-akt="ratJa" data-id="${v.id}">${tun ? 'Übernehmen' : 'Verstanden'}</button>${tun ? html`<button class="knopf zweit" data-akt="ratNein" data-id="${v.id}">Nein danke</button>` : ''}</div>`; } }),
  vorschlaege: () => ({ titel: 'Vorschläge', inhalt: () => { const l = S.vorschlaege(); return html`<p class="hinweis">Nichts ändert sich, bevor du „Übernehmen“ tippst.</p>${l.length ? gruppe(l.map(v => zeile(v.titel, null, null, { akt: 'mehr', was: 'rat', id: v.id }))) : leer('Gerade keiner.')}`; } }),
  uebungen: () => ({ titel: 'Übungen', inhalt: () => { const ids = [...new Set([...S.einheiten()].sort((a, b) => b.datum.localeCompare(a.datum)).flatMap(e => e.uebungen.map(x => x.uebung)))];
    return html`<p class="hinweis">Die Prozentzahl vergleicht die letzten acht Wochen. Bei Gewichten zählt, was du geschätzt einmal schaffen würdest.</p>${ids.length ? gruppe(ids.map(u => zeile(uebung(u).name, null, null, { akt: 'uebungVerlauf', id: u }))) : leer('Nach dem ersten Training siehst du hier Bestwerte und Trends.')}`; } }),
  check: () => ({ titel: 'Monats-Check', inhalt: () => html`<p class="fliess">Einmal im Monat ein Foto, gleiches Licht, gleiche Haltung. So siehst du Veränderungen, die keine Waage zeigt.</p><p class="hinweis">Die Fotos bleiben nur auf diesem Gerät. Sie gehen nie in die Zentrale und nie an einen Dienst.</p><div class="gruppe"><button class="gzl tat" data-akt="checkNeu">Check machen</button></div>` }),
  prios: () => ({ titel: 'Meine Prioritäten', inhalt: () => html`<p class="fliess">Was oben steht, zählt mehr. Danach richtet die App Vorschläge und die Zahl der Läufe. Hockey gibt immer den Rahmen vor.</p>${gruppe(S.prioritaeten().map((p, i) => zeile(`${i + 1}. ${p.name}`)))}<p class="hinweis">Verschieben: am Griff rechts ziehen. Umbenennen oder entfernen: auf den Namen tippen.</p>` }),
  spiele: () => ({ titel: 'Spiele', inhalt: () => html`<p class="fliess">Am Tag vor einem Spiel plant die App keine schweren Beine. Ein Tipp auf ein Spiel ändert oder löscht es.</p><div class="gruppe"><button class="gzl tat" data-akt="spielNeu">Spiel eintragen</button></div>` }),
  warum: () => ({ titel: 'Warum dieser Plan?', inhalt: () => planWarum() }),
  beispiel: () => ({ titel: 'Beispielplan', inhalt: () => html`<p class="fliess">Solange noch kein eigener Plan da ist, zeigt die App diesen. Sobald du eine Einheit änderst oder dein Trainer einen Plan schickt, ist es deiner.</p><p class="hinweis">Einheiten änderst du weiter unten unter „Einheiten“.</p>` }),
};

aktionen.mehr = b => {
  const d = DETAILS[b.dataset.was]?.(b.dataset.id);
  if (d) blatt({ titel: d.titel, dateien: ['training', 'plan', 'ziele', 'koerper', 'athlytic', 'vorschlaege'], inhalt: d.inhalt });
};
