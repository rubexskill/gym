// Seite „Trainer“: Chat mit dem Trainer. Antworten schreibt der geplante Claude-Auftrag nach gym-daten/trainer.json.
import { $, html, zeige, ICON, roh, esc, zahl } from '../hilfe.js';
import { aktionen } from '../akt.js';
import { tasten, beiTasten } from '../tastatur.js';
import { meldung, menue, formular, blatt } from '../blatt.js';
import { zusammenfassung } from '../zusammenfassung.js';
import { messungen, kleinerIstBesser } from '../zielrechnung.js';
import { uebung, kurzName } from '../uebungen.js';
import { kg, satzText } from '../logik.js';
import { pruefeAngabe } from '../werte.js';
import { tresor } from '../tresor.js';
import { schluessel } from '../github.js';
import { geraet, hole, speichere } from '../speicher.js';
import { tagName } from '../planer.js';
import { tag, uhr, plusTage, kurzesDatum, kurzZeit } from '../zeit.js';
import { gleicheAlles } from '../sync.js';
import { figur } from '../bausteine.js';
import { eintragKarten } from '../eintraege.js';
import * as S from '../stand.js';

const nachrichten = () => [...hole('trainer').nachrichten].sort((a, b) => (a.zeit ?? '').localeCompare(b.zeit ?? ''));
export const ungelesen = () => { const g = geraet.hole('gelesen', ''); return hole('trainer').nachrichten.filter(n => n.von === 'trainer' && (n.zeit ?? '') > g).length; };
/** Wann kommt die nächste Antwort? Der Auftrag läuft von 7 bis 22 Uhr jede Stunde. */
export function wannAntwort(d = new Date()) { const h = d.getHours(); return h >= 22 ? 'Antwort kommt morgen ab 7 Uhr' : h < 6 ? 'Antwort kommt ab 7 Uhr' : 'Antwort kommt in spätestens einer Stunde'; }
/** Fett, Listen und Absätze aus dem Text, alles andere bleibt Text. */
const schoen = t => {
  const aus = [];
  for (const z of esc(t).split('\n')) {
    const p = /^\s*[-•*]\s+(.*)/.exec(z), letzter = aus.at(-1);
    if (p) { if (letzter?.liste) letzter.liste.push(p[1]); else aus.push({ liste: [p[1]] }); }
    else if (!z.trim()) aus.push({}); else if (letzter?.text) letzter.text += '<br>' + z; else aus.push({ text: z });
  }
  return roh(aus.map(a => (a.liste ? `<ul>${a.liste.map(x => `<li>${x}</li>`).join('')}</ul>` : a.text ? `<p>${a.text}</p>` : '')).join('').replace(/\*\*(.+?)\*\*/g, '<b>$1</b>'));
};
const FRAGEN = ['Passt mein Plan zu meinen Zielen?', 'Wie springe ich höher?', 'Was soll ich heute anders machen?'];

export function zeichne(el) {
  if (!el.firstChild) {
    el.innerHTML = String(html`<header class="kopf"><div><p class="datum">Plan, Technik, Ziele</p><h1>Trainer</h1></div><div class="kopfrechts"><button class="pill glas" data-akt="liveReden">Jetzt live reden${ICON.extern}</button></div></header>
      <div class="chat" aria-live="polite"></div>
      <form class="schreiben"><textarea rows="1" placeholder="Schreib oder diktiere …" aria-label="Nachricht" autocapitalize="sentences"></textarea><button class="rund gruen" aria-label="Senden" disabled>${ICON.senden}</button></form>`);
    const f = $('form', el), t = $('textarea', f), k = $('button', f), hoch = () => { t.style.height = 'auto'; t.style.height = Math.min(140, t.scrollHeight) + 'px'; k.disabled = !t.value.trim(); };
    t.value = geraet.hole('chatEntwurf', ''); hoch();
    t.addEventListener('input', () => { hoch(); geraet.setze('chatEntwurf', t.value || null); });
    f.addEventListener('submit', e => { e.preventDefault(); const x = t.value.trim(); if (!x) return; speichere('trainer', 'nachrichten', { von: 'ich', text: x, zeit: new Date().toISOString() }); t.value = ''; geraet.setze('chatEntwurf', null); hoch(); unten(el); });
    // Tastatur: Die Eingabezeile rutscht darüber, der Verlauf bleibt am Ende
    const tast = () => { const zu = document.activeElement === t && !el.hidden ? tasten() : 0, auf = zu > 0; el.style.setProperty('--tast', auf ? Math.max(0, zu - (innerWidth < 700 ? $('#leiste').offsetHeight : 0)) + 'px' : '0px'); document.body.classList.toggle('chattast', auf); if (auf) unten(el, false); };
    beiTasten(tast);
  }
  const l = nachrichten(), chat = $('.chat', el), war = chat.scrollTop + chat.clientHeight > chat.scrollHeight - 60, letzte = l.at(-1);
  let d = '';
  const neu = zeige(chat, l.length ? html`${l.map(n => { const t = tag(new Date(n.zeit)), kopf = t !== d ? html`<p class="chattag">${tagName(t, S.heute())}</p>` : ''; d = t; return html`${kopf}<div class="blase ${n.von === 'ich' ? 'ich' : 'er'}">${schoen(n.text)}<small>${uhr(new Date(n.zeit))}</small></div>${n.eintraege?.length ? eintragKarten(n) : ''}`; })}
      ${letzte.von === 'ich' ? html`<p class="wartet"><i></i>${!schluessel() ? 'Bleibt auf dem Gerät, bis du die Zentrale verbindest' : !tresor() ? 'Bleibt auf dem Gerät, bis du das Gym-Passwort einrichtest' : wannAntwort()}</p>` : ''}${gewichtKarte()}`
    : html`<div class="chatleer">${figur('kettlebell_swing')}<h2>Frag deinen Trainer</h2><p>Er kennt deinen Plan, deine Ziele und deinen Fortschritt. ${wannAntwort()}.</p><div class="beispiele">${FRAGEN.map(f => html`<button data-akt="chatFrage">${f}</button>`)}</div></div>${gewichtKarte()}`);
  if (neu && war) unten(el, false);
  if (!el.hidden && l.length) gelesen();
}
/** Einmal pro Woche, wenn von der Waage nichts kommt. */
const gewichtKarte = () => (tresor() && S.gewichtFrage() ? html`<div class="blase er frage"><p>Wie viel wiegst du gerade? Einmal pro Woche reicht.</p><div class="knoepfe"><button class="knopf klein gruen" data-akt="gewichtJa">Eintragen</button><button class="knopf klein zweit" data-akt="gewichtNein">Nicht jetzt</button></div></div>` : '');
aktionen.gewichtJa = () => formular({ titel: 'Dein Gewicht', felder: [{ name: 'wert', text: 'Gewicht (kg)', zahl: true }], oben: html`<p class="hinweis">Am besten morgens vor dem Frühstück. Nur verschlüsselt gespeichert.</p>`,
  speichern: w => { const x = zahl(w.wert), f = pruefeAngabe('gewicht', x); if (f) return f; S.setzeAngabe('gewicht', x); meldung('Gemerkt'); } });
aktionen.gewichtNein = b => { const r = b.getBoundingClientRect(), spaeter = wann => () => { geraet.setze('gewichtFrage', wann); zeichne($('#trainer')); }; menue(r.left, r.top - 130, 'Nach dem Gewicht fragen', [{ text: 'Nächste Woche wieder', tu: spaeter(plusTage(S.heute(), 7)) }, { text: 'Nicht mehr fragen', tu: spaeter('nie') }]); };
const gelesen = () => { const z = nachrichten().filter(n => n.von === 'trainer').at(-1)?.zeit; if (z && z > geraet.hole('gelesen', '')) { geraet.setze('gelesen', z); setTimeout(() => $('#leiste [data-wert=trainer] em')?.remove(), 0); } };
const unten = (el, weich = true) => requestAnimationFrame(() => { const c = $('.chat', el); c?.scrollTo({ top: c.scrollHeight, behavior: weich ? 'smooth' : 'auto' }); });
export const auf = el => { unten(el, false); if (schluessel()) gleicheAlles(); };
aktionen.chatFrage = b => { const t = $('#trainer textarea'); t.value = b.textContent; t.dispatchEvent(new Event('input')); t.focus(); };
// ── Live reden: Zusammenfassung kopieren, dann den eigenen Trainer-Chat öffnen ──
function meinStand() {
  const h = S.heute(), dt = t => kurzesDatum(t), zahlText = (w, e) => (e === 'Level' ? `Level ${kg(w)}` : `${kg(w)} ${e}`);
  const ziele = S.ziele().map(S.zielAnsicht).map(z => {
    const m = messungen(z, { tests: S.training().tests, einheiten: S.einheiten() }).map(x => x.wert);
    if (z.art === 'muskeln') return `${z.titel}: ${m.length ? `${S.muskeln().anzahl} von ${z.ziel} Muskelgruppen mit 10 Sätzen pro Woche` : 'noch kein Training'}`;
    const best = m.length ? (kleinerIstBesser(z) ? Math.min(...m) : Math.max(...m)) : z.start;
    // Das Dunk-Ziel steckt voller Körpermaße: nur der Sprung
    const soll = z.art !== 'dunk' && z.ziel != null ? `, Ziel ${zahlText(z.ziel, z.einheit)}` : '';
    return `${z.titel}: ${best != null ? `jetzt ${zahlText(best, z.einheit)}` : 'noch nicht gemessen'}${soll}${z.bis ? ` bis ${dt(z.bis)}` : ''}`;
  });
  const tage = Array.from({ length: 7 }, (_, i) => plusTage(h, i)).map(t => {
    const x = S.woche(t).find(y => y.datum === t), e = x.einheit;
    return `${tagName(t, h)}, ${dt(t)}: ${[...x.sport.map(s => (s.spiel ? s.titel || 'Spiel' : s.art) + (s.zeit ? ` ${kurzZeit(s.zeit)} Uhr` : '')), e && `${e.name} (${e.uebungen.map(y => kurzName(y.uebung)).join(', ')})`].filter(Boolean).join(' + ') || 'frei'}`;
  });
  const trainings = [...S.einheiten()].sort((a, b) => b.datum.localeCompare(a.datum)).slice(0, 5).map(e => `${dt(e.datum)} ${e.name}: ${e.uebungen.map(x => `${kurzName(x.uebung)} ${x.saetze.filter(s => s.art !== 'w').map(s => satzText(uebung(x.uebung), s)).join(', ')}`).join('; ')}`);
  const sport = Array.from({ length: 14 }, (_, i) => plusTage(h, -i)).flatMap(t => S.getanAm(t).sport.map(s => `${dt(t)} ${s.art || 'Sport'}`)).slice(0, 5);
  const hinweise = [...nachrichten().filter(n => n.von === 'trainer').slice(-3).map(n => n.text), S.claudeTipp()?.text, ...S.vorschlaege().slice(0, 3).map(v => `${v.titel}. ${v.text}`)].filter(Boolean);
  return zusammenfassung({ stand: dt(h), ziele, prioritaeten: S.prioritaeten().map(p => p.name), tage, trainings, sport, hinweise });
}
const oeffne = href => { const a = Object.assign(document.createElement('a'), { href, target: '_blank', rel: 'noopener' }); document.body.append(a); a.click(); a.remove(); };
const kopiert = () => meldung('Zusammenfassung kopiert – im Chat einfügen.', null, 9000);
function vonHand(text, link) {
  const b = blatt({ titel: 'Live reden', inhalt: html`<p class="hinweis">Das Kopieren ging nicht von allein. Tipp auf „Kopieren“ oder markiere den Text.</p><textarea class="kopierfeld" readonly rows="10">${text}</textarea><div class="gruppe"><button class="gzl tat" data-kopie>Kopieren</button><button class="gzl tat" data-chat>Chat öffnen</button></div>` });
  b.el.addEventListener('click', e => {
    if (e.target.closest('[data-kopie]')) navigator.clipboard?.writeText(text).then(kopiert, () => { $('.kopierfeld', b.el).select(); meldung('Jetzt im Menü auf „Kopieren“ tippen'); });
    if (e.target.closest('[data-chat]')) oeffne(link);
  });
}
aktionen.liveReden = () => {
  const link = geraet.hole('chatLink', '');
  if (!link) { const b = blatt({ titel: 'Live reden', inhalt: html`<p class="fliess">Dafür braucht die App den Link zu deinem Trainer-Chat bei Claude. Einmal einrichten:</p>
    <ol class="schritte"><li>Öffne in <b>Safari</b> claude.ai und melde dich an.</li><li>Fang einen neuen Chat an und schick eine Nachricht, zum Beispiel „Du bist mein Trainer“.</li><li>Kopiere oben die Adresse. Sie sieht so aus: claude.ai/chat/…</li><li>Füge sie hier in der App unter „Trainer-Chat-Link“ ein.</li></ol>
    <div class="gruppe"><button class="gzl tat" data-einst>Zu den Einstellungen</button></div>` });
    b.el.addEventListener('click', e => { if (e.target.closest('[data-einst]')) { b.zu(); setTimeout(() => aktionen.einstellungen(), 350); } });
    return;
  }
  // Kopieren und Öffnen beides direkt im Tipp, sonst verweigert iOS
  const text = meinStand();
  const fertig = navigator.clipboard?.writeText(text);
  if (!fertig) return vonHand(text, link);
  fertig.then(kopiert, () => vonHand(text, link));
  oeffne(link);
};
