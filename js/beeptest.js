// Beep-Test (20-m-Pendellauf nach Léger) mit Ansage: erklären, laufen, stoppen, bestätigen, als Test eintragen.
import { $, html, ICON, PFEIL, vibriere } from './hilfe.js';
import { aktionen } from './akt.js';
import { blatt, meldung } from './blatt.js';
import { kg } from './logik.js';
import { istBeep } from './werte.js';
import { planBeep, beepZeiten, beepStand, beepWert, beepSchritt, bahnen, bahnZeit, tempo, VORLAUF, BAHN_M } from './spur.js';
import * as ansage from './ansage.js';
import * as S from './stand.js';

const ZEITEN = beepZeiten();
const uhr = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

export function beepTest() {
  let b, was = 'vor', seit = 0, halt = 0, takt = 0, wach = null, erg = null, grund = '';
  const sek = () => (was === 'halt' ? halt : ansage.laeuft() ? ansage.stelle() : (performance.now() - seit) / 1000);
  function aus() { clearInterval(takt); takt = 0; wach?.release?.().catch?.(() => {}); wach = null; document.removeEventListener('visibilitychange', sichtbar); }

  const vor = () => {
    const e = ansage.einst();
    return html`<h3>20 Meter abmessen</h3><ol class="so"><li><span>In der Sporthalle: Die Breite des Handballfelds, von Seitenlinie zu Seitenlinie, ist genau 20 m.</span></li>
      <li><span>Sonst mit dem Maßband. Stell an beide Enden eine Flasche oder ein Hütchen.</span></li></ol>
      <h3>So läuft der Test</h3><ol class="so"><li><span>Bei jedem Piep bist du mit einem Fuß an der anderen Linie und drehst um.</span></li>
      <li><span>Jede Minute eine Stufe schneller. Zwei Piepe ertönen, dann sagt die Stimme die neue Stufe.</span></li>
      <li><span>Schaffst du die Linie zweimal hintereinander nicht rechtzeitig, tipp auf „Stopp“.</span></li></ol>
      <p class="hinweis">Lauf dich vorher gut warm. ${e.an ? '' : 'Ansagen sind aus, es piept nur. '}${e.schloss ? 'Du darfst sperren, deine Musik pausiert dabei.' : 'Bildschirm anlassen (bleibt von selbst an), Stumm-Schalter aus. Wechselst du die App, ist der Test vorbei.'}</p>
      <button class="knopf gruen riesig" data-los>${ICON.spielen}Start</button>`;
  };
  const lauf = () => html`<div class="beeplauf"><p class="bstufe">Stufe <b class="ziffern" data-stufe>1</b></p><p class="bbahn ziffern" data-bahn></p>
      <p class="bzahl ziffern" data-rest></p><p class="hinweis mitte" data-unter></p></div>
    ${was === 'halt' ? html`<button class="knopf gruen riesig" data-weiter>${ICON.spielen}Weiter</button>` : ''}
    <button class="knopf rot riesig" data-stopp>Stopp</button>`;
  const ende = () => {
    const w = beepWert(erg.stufe, erg.bahn), alt = S.training().tests.filter(istBeep).reduce((m, t) => Math.max(m, t.wert), 0);
    return html`<div class="gross-zahl"><b class="ziffern">Stufe ${erg.stufe}, Bahn ${erg.bahn}</b><p>${grund || 'Stell ein, welche Bahn du zuletzt noch rechtzeitig geschafft hast.'}</p></div>
      <div class="gruppe"><div class="gzl"><span class="links">Letzte Bahn<small>${erg.bahn} von ${bahnen(erg.stufe)} in Stufe ${erg.stufe}</small></span><span class="zaehler"><button type="button" data-r="-1" aria-label="eine Bahn weniger">−</button><button type="button" data-r="1" aria-label="eine Bahn mehr">+</button></span></div>
      <div class="gzl"><span class="links">Wird eingetragen als<small>${alt ? `Bisher bester: Level ${kg(alt)}` : 'Dein erster Test'}</small></span><b class="ziffern">Level ${kg(w)}</b></div></div>
      <button class="knopf gruen riesig" data-ein>${ICON.haken}Eintragen</button><button class="textknopf mitte" data-nicht>Nicht eintragen</button>`;
  };

  function zeige() {
    if (was !== 'lauf' && was !== 'halt') return;
    const s = sek(), z = beepStand(s, ZEITEN), j = z.jetzt ?? ZEITEN.at(-1), vorn = s < VORLAUF;
    const setze = (sel, t) => { const e = $(sel, b.el); if (e && e.textContent !== t) e.textContent = t; };
    setze('[data-stufe]', String(j.stufe));
    setze('[data-bahn]', vorn ? 'Gleich geht’s los' : `Bahn ${j.bahn} von ${bahnen(j.stufe)}`);
    setze('[data-rest]', vorn ? String(Math.ceil(VORLAUF - s)) : z.rest.toFixed(1).replace('.', ','));
    setze('[data-unter]', vorn ? 'Stell dich an eine Linie' : `${tempo(j.stufe).toFixed(1).replace('.', ',')} km/h · ${bahnZeit(j.stufe).toFixed(1).replace('.', ',')} s je Bahn · ${uhr(s - VORLAUF)} · ${(ZEITEN.indexOf(j)) * BAHN_M} m`);
    if (!z.jetzt) return stopp('Du hast den ganzen Test geschafft.');
  }
  const starte = () => {
    was = 'lauf'; seit = performance.now(); b.neu();
    ansage.spiele(planBeep(), { titel: 'Beep-Test', nurToene: true, beiPause: () => { if (was === 'lauf' && ansage.mitSchloss()) anhalten(); }, fern: { play: () => fortsetzen(), pause: () => anhalten(), stop: () => stopp() } })
      .then(l => { if (ansage.laeuft()) seit = performance.now() - ansage.stelle() * 1000; if (l?.fehlt) meldung('Der Ton startet nicht. Tipp auf „Stopp“ und starte neu.', null, 8000); });
    takt = setInterval(zeige, 100); zeige();
    navigator.wakeLock?.request('screen').then(w => { if (takt) wach = w; else w.release(); }).catch(() => {});
    document.addEventListener('visibilitychange', sichtbar);
  };
  function anhalten() { if (was !== 'lauf') return; halt = sek(); was = 'halt'; ansage.halte(); b.neu(); zeige(); }
  function fortsetzen() { if (was !== 'halt') return; was = 'lauf'; seit = performance.now() - halt * 1000; ansage.weiter(halt); b.neu(); zeige(); }
  function stopp(warum = '', s = sek()) {
    if (was !== 'lauf' && was !== 'halt') return;
    aus(); ansage.stoppe(); vibriere(20);
    const f = beepStand(s, ZEITEN).fertig;
    if (!f) { was = 'vor'; b.neu(); return meldung('Noch keine Bahn gelaufen'); }
    // Gestoppt wird, weil die letzte nicht mehr gereicht hat: eine zurück vorschlagen
    erg = beepSchritt(f.stufe, f.bahn, warum ? 0 : -1); grund = warum; was = 'ende'; b.neu();
  }
  // „Mit Musik“ macht iOS die Ansagen stumm, sobald die App nicht mehr zu sehen ist: Dann zählt der Stand von dem Moment
  let weg = null;
  function sichtbar() {
    if (ansage.mitSchloss()) return;
    if (document.hidden) { if (was === 'lauf') weg = sek(); } else if (weg != null) { const s = weg; weg = null; stopp('Unterbrochen, weil die App nicht zu sehen war. Stand von diesem Moment.', s); }
  }
  b = blatt({ titel: 'Beep-Test', art: 'beepblatt', inhalt: () => ({ vor, lauf, halt: lauf, ende }[was]()), geaendert: () => was !== 'vor', frage: { titel: 'Der Test ist noch nicht eingetragen', weiter: 'Zurück zum Test', weg: 'Verwerfen' }, rechts: html`<button type="button" data-raus class="fertigknopf">Schließen</button>`, beimZu: () => { aus(); if (was === 'lauf' || was === 'halt') ansage.stoppe(); } });
  b.el.addEventListener('click', e => {
    const h = s => e.target.closest(s);
    if (h('[data-raus]')) b.beiseite();
    if (h('[data-los]')) { ansage.freischalten(); starte(); }
    if (h('[data-stopp]')) stopp();
    if (h('[data-weiter]')) fortsetzen();
    const r = h('[data-r]'); if (r) { erg = beepSchritt(erg.stufe, erg.bahn, Number(r.dataset.r)); b.neu(); }
    if (h('[data-nicht]')) b.zu();
    if (h('[data-ein]')) {
      const wert = beepWert(erg.stufe, erg.bahn), alt = S.training().tests.filter(istBeep).reduce((m, t) => Math.max(m, t.wert), 0), z = S.ziele().find(x => x.art === 'beep');
      if (z && z.start == null) S.aendereZiel(z.id, { start: wert });
      S.speichere('training', 'tests', { datum: S.heute(), name: z?.test ?? 'Beep-Test', ...(z && { ziel: z.id }), wert, einheit: 'Level', notiz: `Stufe ${erg.stufe}, Bahn ${erg.bahn}` });
      const best = alt > 0 && wert > alt;
      if (best && ansage.einst().mehr) ansage.sage(['bestwert']);
      meldung(best ? `Neuer Bestwert: Level ${kg(wert)}` : `Eingetragen: Level ${kg(wert)}`); was = 'vor'; b.zu();
    }
  });
  return b;
}
/** Zeile zum Antippen, überall wo es um den Beep-Test geht. */
export const beepKnopf = () => html`<button class="gzl tat" data-akt="beeptest">Beep-Test mit Ansage machen ${PFEIL}</button>`;
aktionen.beeptest = () => { beepTest(); };
