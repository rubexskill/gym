// Einstellungen: Verbindung zur Zentrale, Passwörter, Ton. Dazu der Statuspunkt unten auf „Heute“.
import { html, zeige, $, PFEIL } from './hilfe.js';
import { istAusdauer } from './uebungen.js';
import { POSITIONEN } from './profil.js';
import { geraet, ersetze, LEER, kopie } from './speicher.js';
import { schluessel, zentrale, zweig } from './github.js';
import { zustand, beiZustand, gleicheAlles, pruefeSchluessel, pruefeTresor, pruefeGesundheit, fehlerText } from './sync.js';
import { tresor, gesundheitsTresor, leiteGym, leiteGesundheit } from './tresor.js';
import { wannWar, uhr } from './zeit.js';
import { aktionen } from './akt.js';
import { blatt, meldung } from './blatt.js';
import { VERSION } from './version.js';
import { masseText } from './hoehe.js';
import * as ansage from './ansage.js';
import * as S from './stand.js';

const TOKEN_SEITE = 'https://github.com/settings/personal-access-tokens/new?name=Gym-App&description=Gym-App+auf+iPhone+und+iPad&target_name=rubexskill&expires_in=365&contents=write';
const stand = () => {
  const z = zustand.zeit && new Date(zustand.zeit), wann = z ? (wannWar(z) === 'heute' ? uhr(z) : wannWar(z)) : '';
  return { aus: ['', 'Nur auf diesem Gerät'], laeuft: ['laeuft', 'Gleicht ab …'], gut: ['gut', `Abgeglichen ${wann}`], offline: ['', wann ? `Offline · Stand ${wann}` : 'Offline'], fehler: ['fehler', zustand.text] }[zustand.art];
};
export function zeichneFuss(el = $('#h-fuss')) {
  const [k, t] = stand();
  zeige(el, html`<button data-akt="einstellungen"><i class="${k}"></i><span>${t}</span><span>· Version ${VERSION}</span></button>`);
  offen?.sanft();
}
beiZustand(() => zeichneFuss());

let offen = null;
const FEHLER = html`<p class="hinweis" data-fehler hidden style="color:#FF6961"></p>`;
aktionen.einstellungen = () => {
  if (offen) return;
  offen = blatt({
    titel: 'Einstellungen', beimZu: () => { offen = null; },
    inhalt: () => {
      const da = !!schluessel(), [, t] = stand(), p = S.plan().regeln ?? {};
      return html`<h3>1. Verbindung zur Zentrale</h3>
        ${da ? html`<div class="gruppe"><div class="gzl"><span class="links">Verbunden<small>${t}</small></span></div>
            <button class="gzl" data-jetzt><span class="links blautext">Jetzt abgleichen</span></button><button class="gzl" data-raus><span class="links rottext">Schlüssel entfernen</span></button></div>`
        : html`<form data-token class="block"><p class="hinweis">1. Tipp auf „Schlüssel holen“ und melde dich bei GitHub an.<br>2. Bei „Repository access“ wähle „Only select repositories“ und dann nur <b>zentrale</b>.<br>3. Bei „Permissions“ muss „Contents“ auf „Read and write“ stehen.<br>4. Ganz unten „Generate token“, dann kopieren und hier einfügen.</p>
            <a class="knopf zweit" href="${TOKEN_SEITE}" target="_blank" rel="noopener">Schlüssel holen ›</a>
            <input class="eingabe" type="password" name="token" placeholder="github_pat_…" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Zugangsschlüssel">${FEHLER}
            <button class="knopf blau">Verbinden</button><p class="hinweis">Er bleibt auf diesem Gerät und geht nur an GitHub. Nie in einen Chat schicken.</p></form>`}
        ${da ? html`<h3>2. Gym-Passwort</h3>${tresor() ? html`<div class="gruppe"><div class="gzl"><span class="links">Eingerichtet<small>Training, Chat und Athlytic-Kopie sind verschlüsselt</small></span></div><button class="gzl" data-gymweg><span class="links rottext">Auf diesem Gerät vergessen</span></button></div>`
          : html`<form data-gym class="block"><p class="hinweis">Damit wird dein Training verschlüsselt, bevor es in die Zentrale geht. Nimm ein neues, langes Passwort (mindestens 12 Zeichen), nicht das vom Dashboard. Auf jedem Gerät dasselbe. Vergessen heißt: Die Daten in der Zentrale sind nicht mehr lesbar.</p><input class="eingabe" type="password" name="pw" placeholder="Gym-Passwort" autocomplete="new-password" aria-label="Gym-Passwort">${FEHLER}<button class="knopf blau">Einrichten</button></form>`}` : ''}
        ${da && tresor() ? html`<h3>3. Athlytic</h3>${gesundheitsTresor() ? html`<div class="gruppe"><div class="gzl"><span class="links">Verbunden<small>Kommt über den Kurzbefehl des Dashboards</small></span></div><button class="gzl" data-gesweg><span class="links rottext">Trennen</span></button></div>`
          : html`<form data-ges class="block"><p class="hinweis">Einmal das <b>Gesundheits-Passwort vom Dashboard</b> eingeben. Die App liest damit die Werte, die dein Kurzbefehl schon sammelt. Ein Gerät reicht, die anderen bekommen eine verschlüsselte Kopie.</p><input class="eingabe" type="password" name="pw" placeholder="Gesundheits-Passwort" autocomplete="off" aria-label="Gesundheits-Passwort">${FEHLER}<button class="knopf blau">Verbinden</button></form>`}` : ''}
        ${da && tresor() ? html`<h3>4. Trainings von der Uhr</h3><p class="hinweis">${gesundheitsTresor() || S.training().einheiten.some(e => e.uhr) ? 'Läuft über Athlytic von selbst: Lauf, Krafttraining und Hockey tragen sich ein, sobald der Kurzbefehl des Dashboards gelaufen ist.' : 'Verbinde zuerst Athlytic, dann tragen sich Lauf, Krafttraining und Hockey selbst ein.'} Mit dem Kurzbefehl „Gym“ kommen Pulszonen, Strecke, Ausdauerwert und Gewicht dazu.</p>
          <div class="gruppe"><button class="gzl" data-adresse><span class="links blautext">Adresse für den Kurzbefehl kopieren<small>Enthält deine Schlüssel. Nur dort einfügen.</small></span></button><button class="gzl" data-akt="uhrAnleitung"><span class="links">Schritt für Schritt</span>${PFEIL}</button></div>` : ''}
        <h3>Training</h3><div class="gruppe">
          <div class="gzl"><span class="links">Krafteinheiten pro Woche</span>${zaehler('proWoche', p.proWoche ?? S.plan().einheiten.filter(e => !istAusdauer(e)).length, 1, 6)}</div>
          <div class="gzl"><span class="links">Läufe pro Woche<small>${p.ausdauer == null ? 'Automatisch: 1 bis 2, je nach Hockey' : 'Fest eingestellt'}</small></span>${zaehler('ausdauer', p.ausdauer ?? -1, -1, 3, p.ausdauer ?? 'Auto')}</div>
          <button class="gzl" data-akt="angaben"><span class="links">Angaben zu dir<small>Größe, Reichhöhe, Gewicht</small></span>${PFEIL}</button>
          <button class="gzl" data-akt="zonen"><span class="links">Pulszonen</span>${PFEIL}</button>
          <button class="gzl" data-akt="position"><span class="links">Position im Hockey</span><small>${POSITIONEN[p.position]?.name ?? 'nicht gesetzt'}</small>${PFEIL}</button>
          <div class="gzl"><span class="links">Wochenziel für die Serie<small>Hockey und Läufe zählen mit</small></span>${zaehler('streakZiel', S.wochenZiel(), 1, 7)}</div>
          <label class="gzl"><span class="links">Ton am Ende der Pause</span><input class="schalter" type="checkbox" role="switch" name="ton" ${geraet.hole('ton') === false ? '' : 'checked'}></label>
          <label class="gzl"><span class="links">Übungen im Training bewegen<small>Aus spart Akku</small></span><input class="schalter" type="checkbox" role="switch" name="drei" ${geraet.hole('kein3d') ? '' : 'checked'}></label></div>
        <h3>Ansagen im Ohr</h3>${ansagen()}
        <h3>Claude-App</h3><div class="gruppe"><label class="zfeld"><span>Trainer-Chat-Link</span><input name="chatLink" type="url" inputmode="url" placeholder="https://claude.ai/chat/…" value="${geraet.hole('chatLink', '')}" autocomplete="off" autocapitalize="off"></label></div>
        <p class="hinweis">Für „Live reden“: ein eigener Chat bei Claude. Die Adresse aus Safari kopieren (claude.ai/chat/…), nicht „Teilen“.</p>
        <p class="hinweis mitte">Gym · Version ${VERSION}<br><small>${masseText()}</small></p>`;
    },
  });
  const el = offen.el;
  el.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, knopf = $('button:not([type=button])', f), fehler = $('[data-fehler]', f), sag = t => { fehler.textContent = t; fehler.hidden = false; }, w = new FormData(f);
    fehler.hidden = true; knopf.disabled = true; const alt = knopf.textContent; knopf.textContent = 'Prüfe …';
    try {
      if (f.matches('[data-token]')) { const t = String(w.get('token')).trim(); if (!t) return sag('Bitte den Schlüssel einfügen.'); await pruefeSchluessel(t); geraet.setze('token', t); offen.neu(); gleicheAlles(); meldung('Verbunden'); }
      if (f.matches('[data-gym]')) {
        const p = String(w.get('pw')); if (p.length < 12) return sag('Mindestens 12 Zeichen, bitte.');
        const t = await leiteGym(p), ok = await pruefeTresor(t);
        if (ok === false) return sag('In der Zentrale liegen schon Daten mit einem anderen Gym-Passwort.');
        geraet.setze('tresor', t); offen.neu(); gleicheAlles(); meldung(ok ? 'Passt. Deine Daten kommen' : 'Gym-Passwort eingerichtet');
      }
      if (f.matches('[data-ges]')) {
        const t = await leiteGesundheit(String(w.get('pw'))), ok = await pruefeGesundheit(t);
        if (ok === false) return sag('Das passt nicht zum Dashboard.'); if (ok === null) return sag('In der Zentrale liegen noch keine Werte aus dem Kurzbefehl.');
        geraet.setze('tresorGesundheit', t); offen.neu(); gleicheAlles(); meldung('Athlytic verbunden');
      }
    } catch (x) { sag(fehlerText(x)); } finally { if (knopf.isConnected) { knopf.disabled = false; knopf.textContent = alt; } }
  });
  el.addEventListener('click', e => {
    const h = s => e.target.closest(s);
    if (h('[data-jetzt]')) gleicheAlles();
    if (h('[data-adresse]')) navigator.clipboard.writeText(kurzbefehlAdresse()).then(() => meldung('Kopiert. Jetzt im Kurzbefehl einsetzen.'), () => meldung('Kopieren ging nicht. Tipp noch einmal.'));
    if (h('[data-raus]')) { geraet.setze('token', null); offen.neu(); gleicheAlles(); }
    if (h('[data-gymweg]')) { geraet.setze('tresor', null); offen.neu(); }
    if (h('[data-gesweg]')) { geraet.setze('tresorGesundheit', null); ersetze('athlytic', kopie(LEER.athlytic)); geraet.setze('dashSha', { ...geraet.hole('dashSha', {}), gesundheit: null }); offen.neu(); }
    const w = h('[data-ans]'); if (w) { const [k, v] = w.dataset.ans.split(':'); geraet.setze(k, k === 'ansagenLaut' ? v : v === 'ja' ? true : null); offen.neu(); }
    if (h('[data-anstest]')) { ansage.freischalten(); ansage.sage(['test_ton'], { schloss: ansage.einst().schloss }); }
    const z = h('[data-z]'); if (z) { S.setzePlan({ regeln: { ...S.plan().regeln, [z.dataset.z]: z.dataset.z === 'ausdauer' && z.dataset.w < 0 ? null : Number(z.dataset.w) } }, false); offen.neu(); }
  });
  el.addEventListener('change', e => {
    if (e.target.name === 'ton') geraet.setze('ton', e.target.checked ? null : false);
    if (e.target.name === 'ansagen') { geraet.setze('ansagen', e.target.checked ? null : false); if (!e.target.checked) ansage.stoppe(); offen.neu(); }
    if (e.target.name === 'drei') geraet.setze('kein3d', e.target.checked ? null : true);
    if (e.target.name === 'chatLink') { let v = e.target.value.trim(); if (v.startsWith('claude.ai/')) v = 'https://' + v;
      if (v && /^https:\/\/claude\.ai\/share\//.test(v)) return meldung('Das ist ein geteilter Link, darin kann man nicht schreiben. Nimm die Adresse claude.ai/chat/…', null, 7000);
      if (v && !/^https:\/\/claude\.ai\/chat\/[\w-]+/.test(v)) return meldung('Der Link muss mit https://claude.ai/chat/ anfangen', null, 5000);
      geraet.setze('chatLink', v || null); geraet.setze('projekt', null); meldung('Gemerkt'); }
  });
};
const wahl = (schluessel, ist, liste) => html`<div class="auswahl">${liste.map(([v, t]) => html`<button type="button" data-ans="${schluessel}:${v}" aria-pressed="${v === ist ? 'true' : 'false'}">${t}</button>`)}</div>`;
function ansagen() {
  const e = ansage.einst();
  return html`<div class="gruppe"><label class="gzl"><span class="links">Ansagen<small>Stimme und Piepe beim Laufen, Beep-Test und in den Pausen</small></span><input class="schalter" type="checkbox" role="switch" name="ansagen" ${e.an ? 'checked' : ''}></label></div>
    ${e.an ? html`<p class="hinweis">Wie viel soll sie sagen?</p>${wahl('ansagenMehr', e.mehr ? 'ja' : 'nein', [['nein', 'Wenig'], ['ja', 'Mehr']])}
      <p class="hinweis">Lautstärke der Stimme</p>${wahl('ansagenLaut', e.laut, [['leise', 'Leise'], ['mittel', 'Mittel'], ['laut', 'Laut']])}
      <p class="hinweis">Beim Laufen und beim Beep-Test</p>${wahl('ansagenSchloss', e.schloss ? 'ja' : 'nein', [['nein', 'Musik läuft mit'], ['ja', 'Bildschirm aus']])}
      <p class="hinweis">${e.schloss ? 'Du kannst das iPhone sperren und einstecken. Dafür pausiert deine Musik, das lässt iOS einer Web-App nicht anders. Im Krafttraining läuft die Musik trotzdem weiter.' : 'Die Ansagen kommen über deine Musik. Leiser drehen kann eine Web-App die Musik nicht. Der Bildschirm bleibt an: Sperren, App-Wechsel oder der Stumm-Schalter machen die Ansagen stumm.'}</p>
      <div class="gruppe"><button type="button" class="gzl tat" data-anstest>Ton testen</button></div>` : ''}`;
}
/** Adresse für den Kurzbefehl. Enthält Schlüssel, deshalb nur kopieren, nie anzeigen. */
export const kurzbefehlAdresse = () => new URL('kurzbefehl.html', location.href.split(/[?#]/)[0]).href + '#' + btoa(JSON.stringify({ t: schluessel(), s: tresor(), r: zentrale(), z: zweig() })).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') + '~';
const SUCHEN = [['Herzfrequenz', 'letzte 2 Tage', 'Gruppieren nach: Minute'], ['Geh- + Laufstrecke', 'letzte 2 Tage', 'Gruppieren nach: Minute'], ['VO₂max (heißt auch „Cardiofitness“)', 'letzte 30 Tage', ''], ['Gewicht', 'letzte 30 Tage', '']];
aktionen.uhrAnleitung = () => blatt({ titel: 'Kurzbefehl „Gym“', inhalt: html`<p class="fliess">Einmal einrichten, etwa zehn Minuten. In der App „Kurzbefehle“:</p>
  <ol class="so">${[html`Tipp auf + und nenn den Kurzbefehl „Gym“. Hast du ihn schon, öffne ihn und lösch alles darin.`,
    html`Füg viermal die Aktion „Health-Messungen suchen“ ein:${SUCHEN.map(([t, z, g], i) => html`<span class="schrittteil"><b>${i + 1}. Typ: ${t}</b><br>Startdatum: ${z}${g ? html`<br>${g}` : ''}</span>`)}Sortieren: Startdatum, älteste zuerst. „Limit“ bleibt aus.`,
    html`Füg die Aktion „Text“ ein. Schreib jedes Wort in eine eigene Zeile und setz darunter die Ergebnisse der passenden Suche ein, zweimal hintereinander in eigenen Zeilen:<span class="schrittteil"><b>Puls</b><br>[Herzfrequenz: Startdatum]<br>[Herzfrequenz: Wert]<br><b>Strecke</b><br>[Strecke: Startdatum]<br>[Strecke: Wert]<br><b>VO2max</b><br>[VO₂max: Startdatum]<br>[VO₂max: Wert]<br><b>Gewicht</b><br>[Gewicht: Startdatum]<br>[Gewicht: Wert]</span>`,
    html`Ob Startdatum oder Wert, wählst du durch Tippen auf das blaue Feld. Beim Startdatum stell dort „ISO 8601“ mit Uhrzeit ein.`,
    'Aktion „URL codieren“ mit diesem Text.', 'Aktion „URL“: Füg die kopierte Adresse ein und häng direkt dahinter den codierten Text an.', 'Aktion „Inhalte von Webseite abrufen“, danach „Ergebnis anzeigen“. Starte ihn einmal und erlaube alles.',
    'Steht dort ✓, geh auf Automation, +, „Apple Watch-Training“, „Endet“, „Sofort ausführen“ und wähle „Gym“.'].map(x => html`<li><span>${x}</span></li>`)}</ol>
  <h3>Gewicht von der Beurer-Waage</h3><p class="hinweis">Öffne „HealthManager Pro“, dort die Einstellungen, und erlaube Apple Health das Gewicht. Prüf danach in der Health-App, ob es ankommt. Klappt es nicht, lass die Gewicht-Suche weg. Dann fragt dich die App einmal pro Woche.</p>
  <p class="hinweis">Kennt dein iPhone die Aktion „Trainings suchen“, kannst du ganz oben in den Text zusätzlich je Training eine Zeile setzen: Trainingsart | Startdatum | Dauer | Strecke. Nötig ist das nicht, Art und Dauer kommen von Athlytic.</p>
  <p class="hinweis">Ist das iPhone gesperrt, darf kein Kurzbefehl Health lesen. Dann holt der nächste Lauf alles nach, doppelt wird nichts. Häng „Gym“ deshalb auch an die Automationen, die schon den Kurzbefehl vom Dashboard starten. Die Namen können in deinem iOS etwas anders heißen. Auf einem echten iPhone haben wir das noch nicht getestet.</p>` });
const zaehler = (n, w, min, max, text = w) => html`<span class="zaehler"><button type="button" data-z="${n}" data-w="${Math.max(min, w - 1)}" aria-label="weniger" ${w <= min ? 'disabled' : ''}>−</button><b class="ziffern">${text}</b><button type="button" data-z="${n}" data-w="${Math.min(max, w + 1)}" aria-label="mehr" ${w >= max ? 'disabled' : ''}>+</button></span>`;
