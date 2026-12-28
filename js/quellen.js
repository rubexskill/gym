// Belege: welche Studie steht hinter welcher Regel. Kurz im Text, antippbar mit Erklärung und Link.
// Jeder Eintrag sagt auch, bei wem gemessen wurde. Was nur eine Faustregel ist, steht als solche in REGELN.
import { html, ICON } from './hilfe.js';
import { uebung } from './uebungen.js';
import { aktionen } from './akt.js';
import { blatt } from './blatt.js';

const PMC = n => `https://pmc.ncbi.nlm.nih.gov/articles/PMC${n}/`, PM = n => `https://pubmed.ncbi.nlm.nih.gov/${n}/`;
export const QUELLEN = {
  vesterinen16: { kurz: 'Vesterinen 2016', titel: 'Harte Läufe nach HRV planen', satz: 'Wer harte Einheiten nur machte, wenn die HRV im eigenen Normalbereich lag, verbesserte sich über 3000 Meter. Die Unterschiede zur festen Planung sind insgesamt klein.', wer: 'Freizeitläuferinnen und Freizeitläufer', link: 'https://pubmed.ncbi.nlm.nih.gov/26909534/' },
  cicone19: { kurz: 'Cicone 2019', titel: 'Höchstpuls bei Kindern und Jugendlichen', satz: 'Die Formel 220 minus Alter lag bei ihnen etwa 12 Schläge zu hoch, 208 minus 0,7 mal Alter nur etwa 3 zu tief. Einzelne können trotzdem deutlich abweichen.', wer: 'Zusammenfassung mehrerer Studien mit Kindern und Jugendlichen', link: 'https://doi.org/10.1080/02701367.2019.1615605' },
  helgerud07: { kurz: 'Helgerud 2007', titel: 'Harte Intervalle verbessern die Ausdauer mehr als lockeres Laufen', satz: 'Nach acht Wochen mit 4×4 Minuten stieg die maximale Sauerstoffaufnahme um gut 7 %. Gleich viel lockeres Laufen brachte dort weniger.', wer: '40 mäßig trainierte Männer', link: PM(17414804) },
  helgerud01: { kurz: 'Helgerud 2001', titel: 'Intervalle und Leistung im Spiel', satz: 'Mit 4×4 Minuten zusätzlich zum Training liefen junge Fußballer im Spiel ein Fünftel mehr.', wer: '19 Fußballer aus der Elite-Jugend, im Schnitt 18 Jahre', link: PM(11689745) },
  engel18: { kurz: 'Engel 2018', titel: 'Intensive Intervalle bei jungen Sportlern', satz: 'Kurze, harte Intervalle bringen etwa so viel wie längere Ausdauereinheiten, brauchen aber weniger Zeit.', wer: '24 Studien, 577 Sportler von 9 bis 18 Jahren', link: PMC(6072873) },
  kunz19: { kurz: 'Kunz 2019', titel: 'Intervalle oder kleine Spielformen', satz: 'Kleine Spielformen verbessern die Ausdauer genauso gut wie Intervalle. Dein Hockeytraining zählt also mit.', wer: '9 Studien, 232 junge Fußballer', link: PMC(6384288) },
  stoeggl14: { kurz: 'Stöggl 2014', titel: 'Viel locker, etwas richtig hart', satz: 'Die Mischung aus viel lockerem und etwas sehr hartem Training war am besten, besser als immer mittel.', wer: '48 gut trainierte Ausdauersportler, 9 Wochen', link: PMC(3912323) },
  schumann22: { kurz: 'Schumann 2022', titel: 'Stört Laufen den Muskelaufbau?', satz: 'Ausdauer dazu bremst weder Muskeln noch Maximalkraft. Nur schnelle Kraft leidet etwas, deshalb stehen Sprünge nie hinter dem Laufen.', wer: '43 Studien', link: PMC(8891239) },
  james21: { kurz: 'James 2021', titel: 'So viel laufen Hockeyspieler auf dem Feld', satz: 'Im Schnitt 4,9 km pro Spiel, davon rund 1,2 km schnell und 400 m im Sprint. Je nach Position ist das verschieden.', wer: '71 Länderspiele, Männer. Profis, also nur zur Orientierung', link: PMC(8196230) },
  lin23: { kurz: 'Lin 2023', titel: 'Was Verteidiger im Spiel leisten', satz: 'Verteidiger liefen am weitesten und bremsten und starteten am häufigsten, weil sie am längsten spielten. Pro Minute war es am wenigsten.', wer: '18 Profis, Männer, 11 Spiele auf dem Feld', link: 'https://hrcak.srce.hr/en/300330' },
  markovic07: { kurz: 'Markovic 2007', titel: 'Bringen Sprünge mehr Sprunghöhe?', satz: 'Sprungtraining brachte im Schnitt knapp 9 % mehr Höhe beim Sprung mit Ausholen.', wer: '26 Studien', link: PMC(2465309) },
  zhang26: { kurz: 'Zhang 2026', titel: 'Sprungtraining bei jungen Sportlern', satz: 'Sprünge verbessern Sprunghöhe, Sprint und Richtungswechsel.', wer: '31 Studien, 1.033 Sportler von 10 bis 19 Jahren', link: PMC(12867812) },
  lesinski16: { kurz: 'Lesinski 2016', titel: 'Krafttraining bei jungen Sportlern', satz: 'Krafttraining macht junge Sportler deutlich stärker und lässt sie höher springen.', wer: '43 Studien, 6 bis 18 Jahre', link: PMC(4941165) },
  seitz14: { kurz: 'Seitz 2014', titel: 'Stärkere Kniebeuge, schnellerer Sprint', satz: 'Wer in der Kniebeuge stärker wurde, sprintete meist auch schneller. Das ist ein Zusammenhang, kein Versprechen.', wer: '15 Studien, 510 Sportler', link: PM(25059334) },
  schoenfeld17: { kurz: 'Schoenfeld 2017', titel: 'Wie viele Sätze für mehr Muskeln?', satz: 'Mehr Sätze pro Woche bringen mehr Muskeln. Jeder Satz mehr hilft ein kleines Stück.', wer: '15 Studien', link: PM(27433992) },
  schoenfeld16: { kurz: 'Schoenfeld 2016', titel: 'Wie oft jeder Muskel?', satz: 'Zweimal pro Woche war besser als einmal.', wer: '10 Studien', link: PM(27102172) },
  pause16: { kurz: 'Schoenfeld 2016, Pausen', titel: 'Lange oder kurze Pausen?', satz: 'Drei Minuten Pause brachten bei schweren Übungen mehr Kraft und mehr Muskeln als eine Minute.', wer: '21 trainierte Männer', link: PM(26605807) },
  vandyk19: { kurz: 'van Dyk 2019', titel: 'Nordic Curls gegen Zerrungen', satz: 'Mit Nordic Curls im Programm gab es etwa halb so viele Verletzungen am hinteren Oberschenkel.', wer: '15 Studien, 8.459 Sportler', link: PM(30808663) },
};
/** Warum der Plan so ist: kurze Regeln mit Belegen. Ohne Beleg ist es eine Faustregel, und das steht dann auch da. */
export const REGELN = [
  { thema: 'ausdauer', titel: 'Ausdauer: wenig, aber richtig', text: 'Einmal pro Woche hart, dazu locker laufen. In Wochen mit viel Hockey reicht ein Lauf, denn dort läufst du schon viel.', q: ['helgerud07', 'engel18', 'kunz19', 'stoeggl14'] },
  { thema: 'sprung', titel: 'Sprünge zuerst', text: 'Sprünge stehen am Anfang vom Beintag, wenige und mit voller Pause. Dazu schwere Kniebeugen als Basis.', q: ['zhang26', 'markovic07', 'lesinski16'] },
  { thema: 'aussehen', titel: 'Jeder große Muskel zweimal', text: 'Brust, Rücken und Arme kommen zweimal pro Woche dran. Wichtig ist, dass die Sätze mit der Zeit mehr oder schwerer werden.', q: ['schoenfeld16', 'schoenfeld17', 'pause16'] },
  { thema: 'mischung', titel: 'Erst Kraft, dann Laufen', text: 'An Tagen mit beidem kommt die Kraft zuerst. Der Muskelaufbau leidet darunter nicht.', q: ['schumann22'] },
  { thema: 'gesund', titel: 'Hinterer Oberschenkel', text: 'Zwei Sätze Nordic Curls pro Woche schützen beim Sprinten.', q: ['vandyk19'] },
  { thema: 'pause', titel: 'Ein Tag frei, ab und zu eine leichte Woche', text: 'Vor Hockey keine schweren Beine, vor Spielen nichts Hartes, etwa alle sechs Wochen leichter. Das ist eine Faustregel aus der Trainingspraxis.', q: [] },
];

const ZU = { intervalle_4x4: ['helgerud07', 'helgerud01'], intervalle_15_15: ['helgerud07', 'engel18'], sprints: ['engel18', 'james21'], laufen: ['stoeggl14'], rad: ['stoeggl14'], nordic_curls: ['vandyk19'], kniebeugen: ['seitz14', 'lesinski16'], frontkniebeugen: ['lesinski16'], box_jumps: ['zhang26', 'markovic07'], sprung_kniebeugen: ['zhang26', 'markovic07'], seitspruenge: ['zhang26'], kettlebell_swing: ['lesinski16'] };
/** Belege zu einer Übung. Für die übrigen Kraftübungen gelten die allgemeinen Studien zu Sätzen und Kraft. */
export const quellenZu = id => ZU[id] ?? ({ Drücken: ['schoenfeld17'], Ziehen: ['schoenfeld17'], Beine: ['lesinski16'] }[uebung(id).gruppe] ?? []);
export const quellenFuer = (ids, max = 3) => { const z = {}; for (const id of ids) quellenZu(id).forEach((q, i) => { z[q] = (z[q] ?? 0) + (i ? .5 : 1) + (ZU[id] ? 1 : 0); }); return Object.keys(z).sort((a, b) => z[b] - z[a]).slice(0, max); };

/** Kleine antippbare Belege. l = Kennungen oder { titel, link } (von Claude). */
export const belege = l => { const q = (l ?? []).map(x => (typeof x === 'string' ? QUELLEN[x] && { id: x, t: QUELLEN[x].kurz } : /^https:\/\//.test(x?.link ?? '') && { link: x.link, t: x.titel })).filter(Boolean); return q.length ? html`<p class="belege">${q.map(x => (x.id ? html`<button data-akt="beleg" data-id="${x.id}">${ICON.buch}<span>${x.t}</span></button>` : html`<a href="${x.link}" target="_blank" rel="noopener">${ICON.buch}<span>${x.t || 'Quelle'}</span></a>`))}</p>` : ''; };
aktionen.beleg = b => { const q = QUELLEN[b.dataset.id]; if (q) blatt({ titel: q.kurz, art: 'belegblatt', inhalt: html`<h3 class="belegtitel">${q.titel}</h3><p class="fliess">${q.satz}</p><p class="hinweis">Untersucht: ${q.wer}.</p><a class="knopf zweit" href="${q.link}" target="_blank" rel="noopener">Studie öffnen ${ICON.extern}</a>` }); };
export const planWarum = () => html`<div class="regeln">${REGELN.map(r => html`<div><b>${r.titel}</b><p>${r.text}</p>${belege(r.q)}</div>`)}</div>`;
