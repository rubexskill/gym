// Training im Gym: Aufwärmen, Sätze antippen, Pausen-Timer, Abschluss. Der Stand liegt sofort auf dem Gerät,
// auch wenn die App zwischendurch geschlossen wird.
import { $, $$, html, zeige, ICON, PFEIL, klemme, vibriere, zahl, neueId } from './hilfe.js';
import { aktionen, gehalten } from './akt.js';
import { blatt, menue, meldung, formular } from './blatt.js';
import { stille } from './geste.js';
import { geraet, speichere, hole } from './speicher.js';
import { figur, ring } from './bausteine.js';
import { uhrText as vonUhr, sollVon } from './uhr.js';
import { vorgabe } from './puls.js';
import { laufKarte } from './zonen.js';
import { uebung, hatBild, bewegungVon, istLauf, istAusdauer } from './uebungen.js';
import { kg, satzText, zielText, aufwaermen, aufwaermSaetze, anpassen, scheiben, rekorde, volumen, kuerze, satzZahl, rundeGewicht, laufMinuten, dauerS } from './logik.js';
import { ansicht, kann3d, GLUT } from './koerper3d.js';
import { zeigeUebung, waehleUebung, farben, hockeyFarben, hockeyLegende } from './uebungsblatt.js';
import { fuersHockey } from './hockey.js';
import { tag } from './zeit.js';
import { abschnitte, stelle, beginn, laenge, ART } from './intervall.js';
import { planIntervalle, planPause, satzTeile, anzahl } from './spur.js';
import * as ansage from './ansage.js';
import * as S from './stand.js';

const el = $('#einheit');
let t = geraet.hole('laeuft');
export const laeuft = () => t;
const sichere = () => geraet.setze('laeuft', t);
const hoerer = new Set();
export const beiEinheit = f => hoerer.add(f);
const sage = () => hoerer.forEach(f => f());

// ── Beginn ────────────────────────────────────────────────
/** Übung für die laufende Einheit vorbereiten: Vorschlag, letzte Werte, Aufwärmsätze. */
function baue(x, erste) {
  const u = uebung(x.uebung), wdh = x.wdh ?? u.wdh, rat = S.naechstesMal(x.uebung, wdh), v = S.verlaufVon(x.uebung).at(-1);
  const auf = u.gruppe === 'Aufwärmen' || erste == null ? [] : aufwaermSaetze(u, rat.kg, erste);
  return { id: neueId(), uebung: x.uebung, wdh, pause: x.pause ?? u.pause, ...(x.super && { super: x.super }), rat, letzte: v?.saetze ?? [], notiz: x.notiz ?? '', ...(istLauf(u) && { soll: sollVon(x) }),
    saetze: [...auf, ...Array.from({ length: x.saetze ?? u.saetze }, () => ({ kg: rat.kg, wdh: rat.wdh }))] };
}
export function starte(e, { kurz = false } = {}) {
  if (t) return oeffne();
  ansage.freischalten();
  const plan = S.uebungenVon(e), muster = new Set();
  t = {
    id: neueId(), datum: tag(), beginn: new Date().toISOString(), einheit: e.id, name: e.name, kurz, entlastung: S.istEntlastung(),
    auf: aufwaermen(plan.map(x => x.uebung), kurz), ort: plan.length ? -1 : 0, pause: null,
    uebungen: plan.map(x => { const m = uebung(x.uebung).muster, bereich = m === 'beine' ? 'u' : 'o'; const erste = m ? (muster.has(bereich) ? null : !muster.size) : null; if (m) muster.add(bereich); return baue(x, erste); }),
  };
  sichere(); wachBleiben(); oeffne(); sage();
}
export const starteSport = () => { if (t) return oeffne(); t = { id: neueId(), datum: tag(), beginn: new Date().toISOString(), einheit: '', name: 'Aufwärmen', nurAuf: true, auf: aufwaermen(['kniebeugen', 'plank']), ort: -1, pause: null, uebungen: [] }; sichere(); oeffne(); sage(); };
aktionen.sportWarm = starteSport;

// ── Rechnen am Stand ──────────────────────────────────────
const da = () => t.uebungen[t.ort];
const offenIn = x => x.saetze.findIndex(s => !s.fertig);
const fertigIn = x => x.saetze.filter(s => s.fertig && s.art !== 'w').length;
const partner = i => { const s = t.uebungen[i]?.super; if (!s) return [i]; let a = i, b = i; while (t.uebungen[a - 1]?.super === s) a--; while (t.uebungen[b + 1]?.super === s) b++; return Array.from({ length: b - a + 1 }, (_, k) => a + k); };
/** Wo geht es nach diesem Satz weiter? { ort, pause } */
function weiter(i, satz) {
  const g = partner(i), x = t.uebungen[i];
  if (g.length > 1 && satz.art !== 'w') {
    const offen = g.filter(k => offenIn(t.uebungen[k]) >= 0);
    if (offen.length) { const naechste = offen.reduce((a, k) => (fertigIn(t.uebungen[k]) < fertigIn(t.uebungen[a]) ? k : a)); return { ort: naechste, pause: fertigIn(t.uebungen[naechste]) < fertigIn(x) && naechste !== i ? 0 : x.pause }; }
  }
  if (offenIn(x) >= 0) return { ort: i, pause: satz.art === 'w' ? Math.min(60, x.pause) : x.pause };
  const n = [...t.uebungen.keys()].slice(i + 1).find(k => offenIn(t.uebungen[k]) >= 0) ?? t.uebungen.findIndex(y => offenIn(y) >= 0);
  return n < 0 ? { ort: i, pause: 0, alles: true } : { ort: n, pause: Math.max(x.pause, 60) };
}

function satzFertig() {
  const i = t.ort, x = da(), n = offenIn(x), s = x.saetze[n];
  if (!s) return;
  s.fertig = true; ton('an'); vibriere(10); ansage.freischalten();
  const w = weiter(i, s);
  t.pause = w.pause ? { bis: Date.now() + w.pause * 1000, dauer: w.pause, von: [i, n] } : { bis: 0, dauer: 0, von: [i, n], fertig: true };
  if (s.art === 'w' && !w.pause) t.pause = null;
  t.ort = w.ort; t.hinweis = '';
  // Ohne Pause (Supersatz) gleich weiter, die Frage „Wie war’s?“ steht trotzdem kurz da
  if (!w.pause && !w.alles) t.pause = null;
  sichere(); zeichne(); figurWechsel();
  if (!t.pause && !w.alles) pausenTon({ i, sofort: true });
}
function gefuehl(g) {
  const [i, n] = t.pause?.von ?? [], x = t.uebungen[i], s = x?.saetze[n];
  if (!s) return;
  s.g = s.g === g ? undefined : g;
  if (istLauf(uebung(x.uebung))) for (const y of x.saetze) if (y.fertig) y.g = s.g;     // beim Laufen zählt das Ganze
  const a = s.g && anpassen(uebung(x.uebung), s, x.wdh);
  t.hinweis = '';
  if (a) { x.saetze.forEach((y, k) => { if (k > n && !y.fertig && y.art !== 'w') y.kg = a.kg; }); if (offenIn(x) >= 0) t.hinweis = a.text; }
  sichere(); zeichne();
}
/** Gewicht oder Wiederholungen ändern. Folgende Sätze mit gleichem Wert ziehen mit. */
function aendere(feld, wert) {
  const x = da(), n = offenIn(x), s = x?.saetze[n];
  if (!s) return;
  const alt = s[feld];
  for (const y of x.saetze.slice(n)) if (!y.fertig && y.art === s.art && y[feld] === alt) y[feld] = wert;
  sichere(); zeichne();
}
function schritt(feld, r) {
  const x = da(), s = x?.saetze[offenIn(x)], u = uebung(x.uebung);
  if (!s) return;
  if (feld === 'kg') { const k = s.kg ?? 0, w = u.art === 'gewicht' ? rundeGewicht(k + r * (u.schritt || 2.5), u) : Math.max(0, k + r * 1.25); return aendere('kg', u.art !== 'gewicht' && !w ? null : Math.min(500, w)); }
  aendere('wdh', klemme(s.wdh + r * (istLauf(u) ? 60 : u.art === 'zeit' ? (s.wdh >= 120 ? 30 : 5) : 1), 1, 7200));
}

// ── Ton und Bildschirm ────────────────────────────────────
let klang = null, wach = null;
function ton(art) {
  if (geraet.hole('ton') === false) return;
  try {
    klang ??= new (globalThis.AudioContext ?? globalThis.webkitAudioContext)();
    klang.resume?.();
    if (art === 'an') return;      // nur freischalten: iOS erlaubt Töne erst nach einem Tippen
    for (const [f, a] of { los: [[880, 0], [1175, .16], [1568, .32]], ruhe: [[988, 0], [659, .2]], tick: [[740, 0]] }[art]) { const o = klang.createOscillator(), g = klang.createGain(), z = klang.currentTime + a; o.frequency.value = f; g.gain.setValueAtTime(0, z); g.gain.linearRampToValueAtTime(.22, z + .015); g.gain.exponentialRampToValueAtTime(.001, z + .3); o.connect(g).connect(klang.destination); o.start(z); o.stop(z + .32); }
  } catch { /* kein Ton */ }
}
async function wachBleiben() { try { if (t && !wach && !document.hidden) { wach = await navigator.wakeLock?.request('screen'); wach?.addEventListener('release', () => { wach = null; }); } } catch { /* geht nicht überall */ } }
document.addEventListener('visibilitychange', () => {
  if (document.hidden || !t) return;
  tick(); if (!el.hidden) wachBleiben();
  // Zurück aus einer anderen App: Die Ansagen an der richtigen Stelle weiterlaufen lassen
  if (t.uhr && t.uhr.halt == null && !ansage.laeuft()) { const st = uhrStand(); if (ansage.geladen()) ansage.weiter(st?.sek); else uhrTon(); }
  else if (t.pause && !t.pause.fertig && !ansage.laeuft() && ansage.geladen()) ansage.weiter(t.pause.dauer - (t.pause.bis - Date.now()) / 1000);
});

// ── Sprach-Trainer ────────────────────────────────────────
let pauseSagt = null;     // wofür gerade eine Spur läuft
/** Ansagen zur Pause: noch 10 Sekunden, nächster Satz, nächste Übung. Bei jeder Änderung neu. */
function pausenTon({ i = t?.pause?.von?.[0], sofort = false } = {}) {
  const e = ansage.einst(), p = sofort ? null : t?.pause, x = t?.uebungen[i], y = t && da(), k = y ? offenIn(y) : -1, s = y?.saetze[k];
  if (!e.an || t.uhr || !x || !s || istLauf(uebung(x.uebung))) return;
  const u = uebung(y.uebung), neu = y !== x && !x.saetze.some(z => !z.fertig) ? `u_${y.uebung}` : null;
  const naechster = istLauf(u) ? null : satzTeile({ id: y.uebung, art: u.art, kg: s.kg, wdh: s.wdh, einseitig: u.einseitig });
  const was = JSON.stringify([p?.bis ?? 0, naechster, neu, k]);
  if (was === pauseSagt) return;
  pauseSagt = was;
  const dauer = p?.bis ? p.dauer : 0, von = dauer ? klemme(dauer - (p.bis - Date.now()) / 1000, 0, dauer) : 0;
  const plan = planPause({ dauer, naechster, neueUebung: neu, letzter: y.saetze.slice(k + 1).every(z => z.fertig), mehr: e.mehr });
  // Im Krafttraining immer über die Musik: Sie soll nicht nach jedem Satz stehen bleiben
  ansage.spiele(plan, { von, titel: 'Pause', schloss: false });
}
function tonAus() { pauseSagt = null; ansage.stoppe(); }
/** Spur zum Lauf ab der jetzigen Stelle der Uhr. */
function uhrTon() {
  const st = uhrStand(), e = ansage.einst();
  if (!st || st.vorbei || !e.an || t.uhr.halt != null) return;
  const von = st.sek < 1.5 ? 0 : st.sek;
  ansage.spiele(planIntervalle(st.l, { mehr: e.mehr }), { von, titel: st.u.name, fern: { play: () => t?.uhr?.halt != null && aktionen.ehUhrHalt(), pause: () => t?.uhr && t.uhr.halt == null && aktionen.ehUhrHalt() },
    // Gesperrt und von außen angehalten (Anruf, Kopfhörer raus): Uhr auch anhalten. „Mit Musik“ läuft die Uhr weiter.
    beiPause: () => { if (t?.uhr && t.uhr.halt == null && ansage.mitSchloss()) { t.uhr.halt = uhrStand()?.sek ?? 0; sichere(); zeichne(); } } })
    .then(l => { if (l && von === 0 && t?.uhr && t.uhr.halt == null) { t.uhr.start = Date.now() - ansage.stelle() * 1000; sichere(); } });
}

// ── Pausen-Uhr ────────────────────────────────────────────
const uhrText = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
let takt = 0;
function tick() {
  if (!t) return;
  if (t.uhr) uhrTick();
  const seit = Math.max(0, Math.floor((Date.now() - Date.parse(t.beginn)) / 1000));
  for (const e of $$('.eh-zeit')) { const s = seit >= 3600 ? `${Math.floor(seit / 3600)}:${uhrText(seit % 3600).padStart(5, '0')}` : uhrText(seit); if (e.textContent !== s) e.textContent = s; }
  const p = t.pause;
  if (!p || p.fertig) return;
  const rest = Math.ceil((p.bis - Date.now()) / 1000);
  if (rest <= 0) { p.fertig = true; if (!ansage.laeuft()) ton('los'); vibriere([60, 60, 60]); sichere(); zeichne(); return; }
  for (const e of $$('.pausenzahl')) if (e.textContent !== uhrText(rest)) e.textContent = uhrText(rest);
  const k = $('.pausenring circle:last-of-type', el); if (k) { const u = 2 * Math.PI * 52; k.style.strokeDasharray = `${u * klemme((p.bis - Date.now()) / 1000 / p.dauer, 0, 1)} ${u}`; }
}

// ── Anzeige ───────────────────────────────────────────────
export function oeffne() {
  if (!t) return;
  if (el.hidden || el.classList.contains('geht')) {
    clearTimeout(zuUhr); el.hidden = false; el.classList.remove('geht');
    el.innerHTML = String(html`<div class="eh"><header class="eh-kopf"></header><div class="eh-balken"></div>
      <div class="eh-mitte"><div class="eh-buehne"><div class="eh-bild"></div><canvas class="eh-3d" aria-hidden="true"></canvas><div class="eh-knoepfe"></div></div><div class="eh-inhalt"></div></div><footer class="eh-fuss"></footer></div>`);
    stille(440); document.body.classList.add('training');
    clearInterval(takt); takt = setInterval(tick, 250);
    wachBleiben();
  }
  zeichne(); figurWechsel(); tick();
}
let zuUhr = 0;
export function schliesse() {
  if (el.hidden || el.classList.contains('geht')) return;
  clearInterval(takt); takt = t ? setInterval(tick, 1000) : 0;
  sicht?.weg?.(); sicht = null; sichtFuer = null;
  stille(280);
  document.body.classList.remove('training');
  el.classList.add('geht');
  zuUhr = setTimeout(() => { el.hidden = true; el.classList.remove('geht'); el.innerHTML = ''; }, 260);
  sage();
}
/** „Training läuft“ auf der Startseite. */
export function setzeFort(ort) {
  zeige(ort, t ? html`<button class="laeuft" data-akt="weiter"><span class="lpunkt"></span><span class="eine"><b>${t.name}</b> läuft</span><span class="eh-zeit ziffern"></span>${PFEIL}</button>` : '');
  if (t && !takt) takt = setInterval(tick, 1000);
  tick();
}
aktionen.weiter = oeffne;

function zeichne() {
  if (el.hidden || !t) return;
  const auf = t.ort < 0, x = da(), alles = t.uebungen.length > 0 && t.uebungen.every(y => offenIn(y) < 0);
  zeige($('.eh-kopf', el), html`<button class="rund glas" data-akt="ehKlein" aria-label="Kleiner machen">${ICON.runter}</button>
    <button class="eh-titel" data-akt="ehUebersicht"><b class="eine">${t.name}</b><small class="eh-zeit ziffern"></small></button>
    <button class="rund glas" data-akt="ehMenue" aria-label="Mehr">${ICON.mehr}</button>`);
  zeige($('.eh-balken', el), html`${t.auf.length ? html`<button class="${auf ? 'an' : ''}" data-akt="ehOrt" data-i="-1" aria-label="Aufwärmen"><i style="--v:${t.auf.filter(a => a.fertig).length / t.auf.length}"></i></button>` : ''}${t.uebungen.map((y, i) => html`<button class="${i === t.ort ? 'an' : ''} ${y.super && t.uebungen[i + 1]?.super === y.super ? 'paar' : ''}" data-akt="ehOrt" data-i="${i}" aria-label="${uebung(y.uebung).name}"><i style="--v:${y.saetze.length ? y.saetze.filter(s => s.fertig).length / y.saetze.length : 0}"></i></button>`)}`);
  el.classList.toggle('auf', auf); el.classList.toggle('ruht', !!t.pause && !auf); el.classList.toggle('leer', !auf && !x);
  if (auf) { zeichneAuf(); tick(); return; }
  if (!x) {
    zeige($('.eh-knoepfe', el), ''); zeige($('.eh-inhalt', el), html`<div class="eh-frei"><h2>Freies Training</h2><p>Nimm eine Übung dazu und leg los.</p><button class="knopf gruen" data-akt="ehDazu">${ICON.plus}Übung wählen</button></div>`);
    zeige($('.eh-fuss', el), ''); tick(); return;
  }
  const u = uebung(x.uebung), n = offenIn(x), s = x.saetze[n], g = partner(t.ort), h = fuersHockey(x.uebung);
  if (feldFuer !== x.uebung) { feld = false; feldFuer = x.uebung; }
  let nr = 0;
  zeige($('.eh-knoepfe', el), html`<button data-akt="ehSo"><span>${ICON.frage}</span>So geht's</button><button data-akt="ehTausch"><span>${ICON.tausch}</span>Tauschen</button>${h ? html`<button class="feldknopf" data-akt="ehFeld" aria-pressed="${feld ? 'true' : 'false'}"><span>${ICON.hockey}</span>Hockey</button>` : ''}`);
  zeige($('.eh-inhalt', el), html`<div class="eh-name">${g.length > 1 ? html`<p class="eh-super">Supersatz mit ${g.filter(i => i !== t.ort).map(i => uebung(t.uebungen[i].uebung).name).join(', ')}</p>` : ''}<h2>${u.name}</h2><p class="unter">${x.saetze.filter(y => y.art !== 'w').length} × ${zielText(u, x.wdh)}${u.einseitig ? ' je Seite' : ''}</p>
      ${feld && h ? html`<p class="eh-rat hockeysatz"><b>${h.name}</b> ${h.satz}</p>${hockeyLegende(h)}` : html`<p class="eh-rat ${x.rat.art}"><b>${x.rat.text}</b> ${x.rat.grund.replace(/(\d)–(\d)/g, '$1\u2060–\u2060$2')}</p>`}</div>
    <div class="saetze">${x.saetze.map((y, i) => { const w = y.art === 'w', nrt = w ? 'W' : ++nr, l = w ? null : x.letzte[nr - 1]; return html`<button class="satz ${y.fertig ? 'fertig' : i === n ? 'dran' : ''} ${w ? 'warm' : ''}" data-akt="ehSatz" data-i="${i}"><span class="nr">${nrt}</span><span class="wert ziffern">${satzText(u, y)}</span><small class="ziffern">${y.fertig ? { l: 'leicht', p: 'passt', h: 'hart' }[y.g] ?? '' : w ? 'Aufwärmen' : l ? `zuletzt ${satzText(u, l)}` : ''}</small><span class="kreis">${ICON.haken}</span></button>`; })}
      <button class="satz neu" data-akt="ehSatzDazu">${ICON.plus}<span>${istLauf(u) ? 'Runde' : 'Satz'} dazu</span></button></div>
    ${x.notiz ? html`<p class="hinweis">Notiz: ${x.notiz}</p>` : ''}`);
  const stelle = t.ort + '/' + n;
  if (stelle !== zeichne.stelle) { zeichne.stelle = stelle; requestAnimationFrame(() => { const f = $('.eh-inhalt', el), d = $('.satz.dran', el); if (!d || n < 1) return;
    // Den Namen ganz zeigen oder ganz wegschieben, nie halb abschneiden
    const da = d.offsetTop - f.offsetTop, name = d.parentElement.offsetTop - f.offsetTop, z = Math.max(0, da - (f.clientHeight - d.offsetHeight) / 2);
    f.scrollTo({ top: z >= name ? z : da + d.offsetHeight + 8 <= f.clientHeight ? 0 : name, behavior: 'smooth' }); }); }
  if (t.pause && !t.pause.fertig) pausenTon(); else if (!t.pause && pauseSagt && !t.uhr) { if (JSON.parse(pauseSagt)[0]) tonAus(); else pauseSagt = null; }
  if (t.uhr) zeichneUhr(); else if (t.pause) zeichnePause(alles); else if (alles || !s) zeige($('.eh-fuss', el), html`<div class="eh-ende"><button class="knopf zweit" data-akt="ehSatzDazu">${istLauf(u) ? 'Noch eine Runde' : 'Noch ein Satz'}</button>${alles ? html`<button class="knopf gruen" data-akt="ehFertig">Training beenden</button>` : html`<button class="knopf gruen" data-akt="ehNaechste">Nächste Übung</button>`}</div>`);
  else zeichneSatz(x, u, s, n);
  tick();
}
// ── Intervall-Uhr: läuft durch alle Runden, piept beim Wechsel und hakt selbst ab ──
/** t.uhr = { id: Übung in der Einheit, start: Zeitpunkt, halt: Sekunden oder null, ab: erste Runde, i: zuletzt gemeldeter Abschnitt } */
function uhrStand() {
  const i = t.uebungen.findIndex(y => y.id === t.uhr?.id), x = t.uebungen[i];
  if (!x) return null;
  const u = uebung(x.uebung), l = abschnitte(u, x.saetze.map(s => s.wdh), x.pause, { ab: t.uhr.ab }), sek = t.uhr.halt ?? (Date.now() - t.uhr.start) / 1000;
  return { ...stelle(l, sek), ort: i, x, u, l, sek };
}
function uhrStart() { const x = da(); t.pause = null; t.uhr = { id: x.id, start: Date.now(), halt: null, ab: Math.max(0, offenIn(x)), i: 0 }; pauseSagt = null; ton('an'); ansage.freischalten(); clearTimeout(ruhe); sicht?.laufe(false); wachBleiben(); sichere(); zeichne(); uhrTon(); }
function uhrSpring(sek) { const h = t.uhr; if (h.halt != null) h.halt = sek; else h.start = Date.now() - sek * 1000; if (ansage.geladen()) { ansage.weiter(sek).then(() => { if (t?.uhr?.halt != null) ansage.halte(); }); } uhrTick(); if (t?.uhr) zeichne(); }
function uhrAus() {
  const st = uhrStand(); t.uhr = null;
  if (st) { const letzte = st.x.saetze.findLastIndex(s => s.fertig); t.ort = st.ort; if (letzte >= 0) t.pause = { bis: 0, dauer: 0, von: [st.ort, letzte], fertig: true }; }
  sichere(); zeichne();
}
let letzterTick = -1;
function uhrTick() {
  const st = uhrStand();
  if (!st) { t.uhr = null; sichere(); return zeichne(); }
  let neu = false;
  for (const r of st.runden) if (!st.x.saetze[r].fertig) { st.x.saetze[r].fertig = true; neu = true; }
  if (st.vorbei) { if (!ansage.laeuft()) ton('los'); vibriere([60, 60, 60]); return uhrAus(); }
  if (st.i !== t.uhr.i) { if (st.i > t.uhr.i && !ansage.laeuft()) ton(st.x && st.l[st.i].art === 'schnell' ? 'los' : st.l[st.i].art === 'bereit' ? 'tick' : 'ruhe'); t.uhr.i = st.i; neu = true; }
  const rest = Math.ceil(st.rest);
  if (rest !== letzterTick && t.uhr.halt == null) { letzterTick = rest; if (rest <= 3 && st.l[st.i].s > 8 && !ansage.laeuft()) ton('tick'); }
  if (neu) { sichere(); zeichne(); return; }
  for (const e of $$('.uhrzahl', el)) if (e.textContent !== uhrText(rest)) e.textContent = uhrText(rest);
  const k = $('.uhrring circle:last-of-type', el); if (k) { const um = 2 * Math.PI * 52; k.style.strokeDasharray = `${um * klemme(st.rest / st.l[st.i].s, 0, 1)} ${um}`; }
}
function zeichneUhr() {
  const st = uhrStand(); if (!st || st.vorbei) return;
  const a = st.l[st.i], n = st.l[st.i + 1], runden = st.x.saetze.length, um = 2 * Math.PI * 52, halt = t.uhr.halt != null, ganz = laenge(st.l) - st.sek;
  zeige($('.eh-fuss', el), html`<div class="laufuhr ${a.art} ${halt ? 'halt' : ''}"><span class="ring uhrring"><svg viewBox="0 0 116 116" aria-hidden="true"><circle cx="58" cy="58" r="52" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="8"/><circle cx="58" cy="58" r="52" fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round" transform="rotate(-90 58 58)" style="stroke-dasharray:${um * klemme(st.rest / a.s, 0, 1)} ${um}"/></svg><span class="ringtext"><b class="uhrzahl ziffern">${uhrText(Math.ceil(st.rest))}</b></span></span>
      <span class="uhrtext" aria-live="polite"><b>${halt ? 'Angehalten' : ART[a.art]}</b><span>${a.art === 'bereit' ? 'Ein paar lockere Schritte' : runden > 1 ? `${st.u.takt ? 'Block' : 'Runde'} ${a.runde + 1} von ${runden}${a.nr ? ` · ${a.nr}/${a.von}` : ''}` : vorgabe(S.zonen(), { uebung: st.x.uebung, ...st.x.soll }) || 'So, dass du noch reden kannst'}</span><small>${n ? `Danach ${{ schnell: 'schnell', locker: 'locker' }[n.art] ?? ART[n.art]}, ${dauerS(n.s)}` : 'Danach bist du fertig'}<br>Noch etwa ${Math.max(1, Math.round(ganz / 60))} Min</small></span></div>
    <div class="uhrknoepfe ${['pause', 'bereit'].includes(a.art) ? 'drei' : ''}"><button class="knopf zweit" data-akt="ehUhrEnde">Beenden</button><button class="knopf ${halt ? 'gruen' : 'zweit'}" data-akt="ehUhrHalt">${halt ? ICON.spielen : ICON.halt}${halt ? 'Weiter' : 'Anhalten'}</button>${['pause', 'bereit'].includes(a.art) ? html`<button class="knopf zweit" data-akt="ehUhrVor">Direkt los</button>` : ''}</div>`);
}
function zeichneLauf(x, u, s) {
  const v = vorgabe(S.zonen(), { uebung: x.uebung, ...x.soll });
  zeige($('.eh-fuss', el), html`${v ? html`<p class="laufziel ziffern">${v}</p>` : ''}${u.hart ? '' : html`<div class="regler2 eins">${regler('wdh', 'Zeit', uhrText(s.wdh), 'Minuten')}</div>`}
    <button class="knopf gruen riesig" data-akt="ehUhr">${ICON.uhr}${u.hart ? 'Intervall-Uhr starten' : 'Uhr starten'}</button><button class="textknopf mitte" data-akt="ehGelaufen">Schon gelaufen, nur eintragen</button>
    <p class="hinweis mitte">${lauftext(u)}</p><button class="textknopf mitte" data-akt="watchZonen">Puls-Warnung auf der Apple Watch einstellen</button>`);
}
function lauftext(u) {
  const e = ansage.einst();
  if (!e.an) return `${u.hart ? 'Piept bei jedem Wechsel. ' : ''}Lass den Bildschirm dabei an, sonst bleibt der Ton stumm.`;
  return e.schloss ? 'Die Stimme sagt jeden Wechsel an. Du kannst das iPhone sperren, deine Musik pausiert dabei.' : 'Die Stimme sagt jeden Wechsel an, deine Musik läuft weiter. Bildschirm anlassen und Stumm-Schalter aus.';
}
const regler = (feld, name, wert, einheit) => html`<div class="regler"><button data-akt="ehMinus" data-halten="ehMinus" data-feld="${feld}" aria-label="${name} weniger">${ICON.minus}</button><button class="rwert" data-akt="ehTippen" data-feld="${feld}"><b class="ziffern">${wert}</b><small>${einheit}</small></button><button data-akt="ehPlus" data-halten="ehPlus" data-feld="${feld}" aria-label="${name} mehr">${ICON.plus}</button></div>`;
function zeichneSatz(x, u, s, n) {
  if (istLauf(u)) return zeichneLauf(x, u, s);
  const mitKg = u.art === 'gewicht' || s.kg != null, sch = u.stange && mitKg ? scheiben(s.kg, u.stange) : null, nr = x.saetze.slice(0, n + 1).filter(y => y.art !== 'w').length;
  zeige($('.eh-fuss', el), html`<div class="regler2 ${mitKg ? '' : 'eins'}">${mitKg ? regler('kg', 'Gewicht', kg(s.kg ?? 0), 'kg') : ''}${regler('wdh', u.art === 'zeit' ? 'Zeit' : 'Wiederholungen', u.art === 'zeit' ? (s.wdh >= 120 ? uhrText(s.wdh) : s.wdh) : s.wdh, u.art === 'zeit' ? (s.wdh >= 120 ? 'Minuten' : 'Sekunden') : 'Wdh')}</div>
    ${sch ? html`<button class="scheibenzeile" data-akt="ehScheiben">${sch.unter ? 'Leichter als die Stange' : sch.je.length ? html`<span class="mini">${sch.je.map(k => html`<i style="--s:${k}"></i>`)}</span>je Seite ${sch.je.map(kg).join(' + ')} kg${sch.rest ? ` (+${kg(sch.rest)})` : ''}` : `nur die Stange (${u.stange} kg)`}${PFEIL}</button>` : ''}
    ${u.art === 'zeit' ? html`<button class="knopf gruen riesig" data-akt="ehStoppuhr">${ICON.uhr}Uhr starten</button><button class="textknopf mitte" data-akt="ehSatzFertig">Schon geschafft</button>` : html`<button class="knopf gruen riesig" data-akt="ehSatzFertig">${ICON.haken}${s.art === 'w' ? 'Aufwärmsatz' : `Satz ${nr}`} fertig</button>`}`);
}
function zeichnePause(alles) {
  const p = t.pause, [i, n] = p.von, x = t.uebungen[i], s = x?.saetze[n], y = da(), k = offenIn(y), u = uebung(y.uebung), rest = Math.max(0, Math.ceil((p.bis - Date.now()) / 1000));
  zeige($('.eh-fuss', el), html`${s && s.art !== 'w' ? html`<div class="wie"><p>${istLauf(uebung(x.uebung)) ? 'Wie war der Lauf?' : `Wie war Satz ${x.saetze.slice(0, n + 1).filter(z => z.art !== 'w').length}?`}</p><div>${[['l', 'leicht'], ['p', 'passt'], ['h', 'hart']].map(([g, w]) => html`<button class="${g}" data-akt="ehGefuehl" data-g="${g}" aria-pressed="${s.g === g ? 'true' : 'false'}">${w}</button>`)}</div></div>` : ''}
    ${p.fertig ? '' : html`<div class="pausenzeile"><span class="ring pausenring"><svg viewBox="0 0 116 116" aria-hidden="true"><circle cx="58" cy="58" r="52" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="7"/><circle cx="58" cy="58" r="52" fill="none" stroke="var(--gruen)" stroke-width="7" stroke-linecap="round" transform="rotate(-90 58 58)"/></svg><span class="ringtext"><b class="pausenzahl ziffern">${uhrText(rest)}</b><small>Pause</small></span></span>
      <span class="danach"><small>Danach</small><b>${y === x ? '' : u.name + ' '}${k >= 0 ? satzText(u, y.saetze[k]) : ''}</b>${t.hinweis ? html`<em>${t.hinweis}</em>` : ''}</span>
      <button class="pill glas" data-akt="ehPlus30">+30 s</button></div>`}
    ${alles ? html`<button class="knopf gruen riesig" data-akt="ehFertig">Training beenden</button>` : html`<button class="knopf ${p.fertig ? 'gruen' : 'zweit'} riesig" data-akt="ehPauseWeg">${p.fertig ? (k < 0 ? 'Weiter' : y === x ? `Weiter mit ${istLauf(u) ? 'Runde' : 'Satz'} ${y.saetze.slice(0, k + 1).filter(z => z.art !== 'w').length}` : 'Weiter: ' + u.name) : 'Pause überspringen'}</button>${p.fertig && k >= 0 && istLauf(uebung(x?.uebung ?? y.uebung)) ? html`<button class="textknopf mitte" data-akt="ehFertig">Für heute reicht’s</button>` : ''}`}`);
}
function zeichneAuf() {
  const alle = t.auf.every(a => a.fertig);
  zeige($('.eh-knoepfe', el), '');
  zeige($('.eh-inhalt', el), html`<div class="eh-name"><h2>${t.nurAuf ? 'Warm werden' : 'Aufwärmen'}</h2><p class="unter">Etwa ${t.kurz ? 3 : 6} Minuten${t.nurAuf ? '' : `, passend zu ${t.name}`}</p></div>
    <div class="aufliste">${t.auf.map((a, i) => { const u = uebung(a.uebung); return html`<div class="aufzl ${a.fertig ? 'fertig' : ''}"><button class="uebild" data-akt="uebungZeigen" data-id="${a.uebung}" aria-label="So geht ${u.name}">${figur(a.uebung)}</button><button class="auftext" data-akt="ehAuf" data-i="${i}"><b>${u.name}</b><small>${zielText(u, [a.wdh, a.wdh])}${u.einseitig ? ' je Seite' : ''}</small></button><button class="kreis" data-akt="ehAuf" data-i="${i}" aria-label="Erledigt">${ICON.haken}</button></div>`; })}</div>`);
  zeige($('.eh-fuss', el), t.nurAuf ? html`<button class="knopf gruen riesig" data-akt="ehAufEnde">Fertig</button>` : html`<button class="knopf ${alle ? 'gruen' : 'zweit'} riesig" data-akt="ehAufEnde">${alle ? 'Los zur ersten Übung' : 'Aufwärmen überspringen'}</button>`);
}

// ── Figur: erst das Bild, dann das 3D-Modell an derselben Stelle ──
let sicht = null, sichtFuer = null, sichtLaedt = false, ruhe = 0, feld = false, feldFuer = null;
/** Was das Modell gerade zeigt: die Übung oder die passende Bewegung auf dem Feld. */
const zeigt = id => { const h = feld && fuersHockey(id); return h ? { id: h.bewegung, muskeln: hockeyFarben(h) } : { id: bewegungVon(id), muskeln: farben(uebung(id)) }; };
async function figurWechsel() {
  const x = !t || t.ort < 0 ? null : da(), id = x?.uebung ?? null, was = id && (feld ? 'feld/' : '') + id, buehne = $('.eh-buehne', el);
  if (!buehne || was === sichtFuer) return;
  const nurFeld = !!sicht && sichtFuer?.replace('feld/', '') === id;     // gleiche Übung, nur umgeschaltet: ohne Umweg über das Bild
  sichtFuer = was;
  if (!nurFeld) { buehne.classList.remove('drei'); zeige($('.eh-bild', el), id ? figur(id) : ''); }
  if (!id || !hatBild(id) || !kann3d() || geraet.hole('kein3d')) return;
  if (sichtLaedt) return;
  try {
    const c = $('.eh-3d', el), neu = !sicht, z = zeigt(id);
    if (neu) { sichtLaedt = true; const a = await ansicht(c, { uebung: z.id, muskeln: z.muskeln, bewegt: false }); sichtLaedt = false; if (!c.isConnected) { a.weg(); return; } sicht = a; }
    if (sichtFuer !== was) { const s = sichtFuer; sichtFuer = null; if (s) figurWechsel(); return; }
    if (!neu) { sicht.uebung(z.id)?.catch(() => meldung('Die Hockey-Bewegung lädt gerade nicht. Prüf die Verbindung.')); sicht.muskeln(z.muskeln, true); }
    clearTimeout(ruhe);
    // Kurz das Standbild wirken lassen, dann drei Wiederholungen vormachen
    ruhe = setTimeout(() => { if (sichtFuer !== was || !sicht) return; buehne.classList.add('drei'); sicht.laufe(true); ruhe = setTimeout(() => sicht?.laufe(false), 12e3); }, nurFeld ? 0 : 450);
  } catch { sichtLaedt = false; }
}
// Nach einem Neuladen mitten im Lauf darf erst ein Tipp wieder Ton starten
el.addEventListener('click', () => { if (t?.uhr && t.uhr.halt == null && !ansage.geladen() && ansage.einst().an) { ansage.freischalten(); uhrTon(); } }, true);
el.addEventListener('click', e => { if (e.target.closest('.eh-3d') && sicht) { clearTimeout(ruhe); sicht.laufe(!sicht.laeuft); } });

// ── Aktionen ──────────────────────────────────────────────
Object.assign(aktionen, {
  ehKlein: schliesse,
  ehSatzFertig: satzFertig,
  ehGefuehl: b => gefuehl(b.dataset.g),
  ehPlus: b => schritt(b.dataset.feld, 1), ehMinus: b => schritt(b.dataset.feld, -1),
  ehPlus30: () => { t.pause.bis += 30e3; t.pause.dauer += 30; sichere(); tick(); pausenTon(); },
  ehPauseWeg: () => { t.pause = null; t.hinweis = ''; if (offenIn(da()) < 0) t.ort = weiter(t.ort, {}).ort; sichere(); zeichne(); figurWechsel(); },
  ehOrt: b => { t.ort = Number(b.dataset.i); if (t.pause?.fertig) t.pause = null; sichere(); zeichne(); figurWechsel(); $('.eh-inhalt', el).scrollTop = 0; },
  ehNaechste: () => { t.ort = weiter(t.ort, {}).ort; sichere(); zeichne(); figurWechsel(); },
  ehAuf: b => { const a = t.auf[b.dataset.i]; a.fertig = !a.fertig; vibriere(8); sichere(); zeichne(); },
  ehAufEnde: () => { if (t.nurAuf) return verwirf(); t.ort = Math.max(0, t.uebungen.findIndex(x => offenIn(x) >= 0)); sichere(); zeichne(); figurWechsel(); },
  ehFeld: () => { feld = !feld; vibriere(8); zeichne(); $('.eh-inhalt', el).scrollTop = 0; figurWechsel(); },
  ehSo: () => zeigeUebung(da().uebung, { wdh: da().wdh }),
  ehSatzDazu: () => { const x = da(), l = x.saetze.filter(s => s.art !== 'w').at(-1) ?? { kg: x.rat.kg, wdh: x.rat.wdh }; x.saetze.push({ kg: l.kg, wdh: l.wdh }); t.pause = t.pause?.fertig ? null : t.pause; sichere(); zeichne(); },
  ehSatz: b => satzBlatt(Number(b.dataset.i)),
  ehScheiben: scheibenBlatt,
  ehTippen: b => tippen(b.dataset.feld),
  ehTausch: () => tauschen(t.ort),
  ehDazu: () => waehleUebung({ titel: 'Übung dazu', beiWahl: id => { t.uebungen.push(baue({ uebung: id }, uebung(id).muster && !t.uebungen.length ? true : null)); t.ort = t.uebungen.length - 1; t.pause = null; sichere(); zeichne(); figurWechsel(); } }),
  ehFertig: () => fertig(),
  ehUebersicht: uebersicht,
  ehStoppuhr: stoppuhr,
  ehUhr: uhrStart,
  ehUhrHalt: () => { const h = t.uhr, st = uhrStand(); if (!st) return; if (h.halt != null) { h.start = Date.now() - h.halt * 1000; const bei = h.halt; h.halt = null; ton('an'); wachBleiben(); if (ansage.geladen()) ansage.weiter(bei); else uhrTon(); } else { h.halt = st.sek; ansage.halte(); } sichere(); zeichne(); },
  ehUhrVor: () => { const st = uhrStand(); if (st) uhrSpring(beginn(st.l, st.i + 1)); },
  ehUhrEnde: () => {
    const st = uhrStand(); if (!st) return;
    // Angefangene Runde: ab einer Minute zählt, was gelaufen ist
    const a = st.l[st.i], weg = st.sek - beginn(st.l, st.l.findIndex(y => y.runde === a?.runde && y.art !== 'bereit' && y.art !== 'pause'));
    if (a && a.art !== 'pause' && a.art !== 'bereit' && weg >= 60 && !st.x.saetze[a.runde].fertig) Object.assign(st.x.saetze[a.runde], { wdh: Math.round(weg), fertig: true });
    tonAus(); uhrAus();
  },
  ehGelaufen: () => { const x = da(); for (const s of x.saetze) s.fertig = true; t.pause = { bis: 0, dauer: 0, von: [t.ort, x.saetze.length - 1], fertig: true }; vibriere(10); sichere(); zeichne(); },
  ehMenue(b) {
    const r = b.getBoundingClientRect(), x = t.ort >= 0 ? da() : null;
    menue(r.right - 240, r.bottom + 8, t.name, [
      { text: 'Alle Übungen', tu: uebersicht },
      { text: 'Übung dazu', tu: () => aktionen.ehDazu() },
      x && { text: 'Pausenlänge', tu: () => pausenlaenge(x) },
      x && { text: 'Notiz', tu: () => formular({ titel: 'Notiz', felder: [{ name: 'notiz', text: 'z. B. Bank auf Stufe 4' }], werte: { notiz: x.notiz }, speichern: w => { x.notiz = w.notiz; sichere(); zeichne(); } }) },
      x && { text: 'Übung auslassen', tu: () => { const i = t.ort, weg = t.uebungen.splice(i, 1)[0]; t.ort = klemme(i, 0, Math.max(0, t.uebungen.length - 1)); t.pause = null; sichere(); zeichne(); figurWechsel(); meldung(`${uebung(weg.uebung).name} ausgelassen`, { text: 'Rückgängig', tu: () => { if (!t) return; t.uebungen.splice(i, 0, weg); t.ort = i; sichere(); zeichne(); figurWechsel(); } }); } },
      !t.kurz && t.uebungen.length > 3 && { text: 'Kürzer (30 Min)', tu: kuerzer },
      satzZahl(ergebnis()) > 0 && { text: 'Training beenden', tu: () => fertig() },
      { text: 'Verwerfen', rot: true, tu: () => { const alt = t; verwirf(); meldung('Training verworfen', { text: 'Rückgängig', tu: () => { t = alt; sichere(); oeffne(); sage(); } }); } },
    ].filter(Boolean));
  },
});
for (const [n, r] of [['ehPlus', 1], ['ehMinus', -1]]) gehalten[n] = b => { const f = b.dataset.feld; schritt(f, r); const i = setInterval(() => schritt(f, r), 130), aus = () => clearInterval(i); addEventListener('pointerup', aus, { once: true }); addEventListener('pointercancel', aus, { once: true }); };

function verwirf() { t = null; tonAus(); sichere(); schliesse(); wach?.release?.(); }
function kuerzer() {
  const fest = t.uebungen.filter(x => x.saetze.some(s => s.fertig)), offen = t.uebungen.filter(x => !fest.includes(x));
  const k = kuerze(offen.map(x => ({ id: x.id, uebung: x.uebung, wdh: x.wdh, pause: x.pause, saetze: x.saetze.filter(s => s.art !== 'w').length })), Math.max(12, 30 - fest.length * 8));
  t.uebungen = [...fest, ...k.map(y => { const x = offen.find(z => z.id === y.id), arbeit = x.saetze.filter(s => s.art !== 'w').slice(0, y.saetze); return { ...x, pause: y.pause, super: undefined, saetze: [...x.saetze.filter(s => s.art === 'w'), ...arbeit] }; })];
  t.kurz = true; if (t.ort >= 0) t.ort = Math.max(0, t.uebungen.findIndex(x => offenIn(x) >= 0)); t.pause = null;
  sichere(); zeichne(); figurWechsel(); meldung('Gekürzt auf das Wichtigste');
}
function tauschen(i) {
  const x = t.uebungen[i], u = uebung(x.uebung);
  waehleUebung({ titel: `${u.name} tauschen`, vorschlaege: u.tausch, beiWahl: id => {
    const fertige = x.saetze.filter(s => s.fertig && s.art !== 'w');
    const neu = baue({ uebung: id, saetze: Math.max(1, x.saetze.filter(s => s.art !== 'w').length - fertige.length), pause: uebung(id).pause, super: x.super }, null);
    if (fertige.length) { x.saetze = x.saetze.filter(s => s.fertig); t.uebungen.splice(i + 1, 0, neu); t.ort = i + 1; } else { t.uebungen[i] = neu; t.ort = i; }
    t.pause = null; sichere(); zeichne(); figurWechsel();
    const e = S.einheit(t.einheit);
    if (e?.uebungen.some(y => y.uebung === u.id)) meldung(`Heute ${uebung(id).name}`, { text: 'Immer', tu: () => { S.aenderePlan([{ op: 'tausch', einheit: e.id, von: u.id, zu: id }]); meldung('Im Plan getauscht'); } });
  } });
}
function pausenlaenge(x) {
  const b = blatt({ titel: 'Pause', inhalt: html`<p class="hinweis">Schwere Grundübungen brauchen 2–3 Minuten, kleine Übungen reichen 60 Sekunden.</p><div class="auswahl">${[30, 45, 60, 90, 120, 150, 180, 240].map(s => html`<button data-s="${s}" aria-pressed="${s === x.pause ? 'true' : 'false'}">${uhrText(s)}</button>`)}</div>` });
  b.el.addEventListener('click', e => { const k = e.target.closest('[data-s]'); if (k) { x.pause = Number(k.dataset.s); sichere(); b.zu(); } });
}
function tippen(feld) {
  const x = da(), s = x.saetze[offenIn(x)], u = uebung(x.uebung), ist = feld === 'kg', min = !ist && istLauf(u);
  formular({ titel: ist ? 'Gewicht' : min ? 'Minuten' : u.art === 'zeit' ? 'Sekunden' : 'Wiederholungen', felder: [{ name: 'w', text: ist ? 'kg' : min ? 'Minuten' : u.art === 'zeit' ? 'Sekunden' : 'Wdh', zahl: true }], werte: { w: '' }, speichern: w => { const z = zahl(w.w) == null ? null : zahl(w.w) * (min ? 60 : 1); if (z == null || z < 0 || z > (ist ? 500 : 7200) || (!ist && z < 1)) return 'Bitte eine Zahl eingeben.'; aendere(feld, ist ? Math.round(z * 100) / 100 : Math.round(z)); } });
  setTimeout(() => { const i = $('.blatt .zfeld input'); if (i) i.placeholder = ist ? kg(s.kg ?? 0) : min ? kg(s.wdh / 60) : String(s.wdh); i?.focus(); }, 0);
}
function satzBlatt(i) {
  const x = da(), s = x.saetze[i], u = uebung(x.uebung), n = offenIn(x);
  if (t.uhr || (!s.fertig && i === n)) return;
  formular({ titel: s.art === 'w' ? 'Aufwärmsatz' : `Satz ${x.saetze.slice(0, i + 1).filter(y => y.art !== 'w').length}`, werte: { kg: s.kg == null ? '' : kg(s.kg), wdh: s.wdh, g: s.g ?? '' },
    felder: [{ art: 'wahl', name: 'g', text: 'Wie war’s?', optionen: [['l', 'leicht'], ['p', 'passt'], ['h', 'hart']] }, { name: 'kg', text: u.art === 'gewicht' ? 'Gewicht (kg)' : 'Zusatzgewicht (kg)', zahl: true }, { name: 'wdh', text: u.art === 'zeit' ? 'Sekunden' : 'Wiederholungen', zahl: true }],
    extra: s.fertig ? [{ text: 'Doch nicht geschafft', tu: () => { delete s.fertig; delete s.g; t.pause = null; sichere(); zeichne(); } }] : [],
    speichern: w => { const k = zahl(w.kg), r = zahl(w.wdh); if (!r || r < 1 || r > 7200 || (u.art === 'gewicht' && k == null) || k > 500) return 'Bitte Zahlen eingeben.'; s.kg = k; s.wdh = Math.round(r); if (s.fertig && w.g) s.g = w.g; sichere(); zeichne(); },
    loeschen: x.saetze.length > 1 ? () => { x.saetze.splice(i, 1); t.pause = null; sichere(); zeichne(); } : null });
}
function scheibenBlatt() {
  const x = da(), s = x.saetze[offenIn(x)], u = uebung(x.uebung);
  let stange = geraet.hole('stangen', {})[u.id] ?? u.stange;
  const b = blatt({ titel: 'Scheiben', inhalt: () => { const r = scheiben(s.kg, stange); return html`<div class="hantelbild"><span class="hstange"></span>${r.je.map(k => html`<i style="--s:${k}"><b>${kg(k)}</b></i>`)}<span class="hende"></span></div>
      <p class="hantelsatz">${r.unter ? 'Das ist leichter als die Stange.' : r.je.length ? html`<b>${kg(s.kg)} kg</b> = Stange ${kg(stange)} + je Seite ${r.je.map(kg).join(' + ')}` : html`<b>Nur die Stange</b>`}${r.rest ? html`<br><small>Geht nicht genau auf, es fehlen ${kg(r.rest)} kg je Seite.</small>` : ''}</p>
      <h3>Stange</h3><div class="auswahl">${[20, 15, 10, 7.5].map(k => html`<button data-st="${k}" aria-pressed="${k === stange ? 'true' : 'false'}">${kg(k)} kg</button>`)}</div>`; } });
  b.el.addEventListener('click', e => { const k = e.target.closest('[data-st]'); if (k) { stange = Number(k.dataset.st); b.neu(); } });
}
/** Uhr für Plank und Co.: läuft hoch, Tippen stoppt und trägt ein. */
function stoppuhr() {
  const x = da(), n = offenIn(x), s = x.saetze[n], start = Date.now() + 3000, u = uebung(x.uebung);
  ton('an');
  let zu = false, piep = false;
  const b = blatt({ titel: u.name, art: 'uhrblatt', rechts: '', inhalt: html`<div class="stoppuhr">${ring(0, 'var(--gruen)', { r: 96, dick: 10, innen: html`<b class="ziffern sz">3</b><small>gleich geht's los</small>` })}</div><button class="knopf gruen riesig" data-stopp>Stopp</button>`, beimZu: () => { zu = true; clearInterval(i); } });
  const zahlEl = $('.sz', b.el), text = $('.ringtext small', b.el), kreis = $$('circle', b.el)[1], um = 2 * Math.PI * 96;
  const i = setInterval(() => { const v = Math.floor((Date.now() - start) / 1000); zahlEl.textContent = v < 0 ? -v : v; text.textContent = v < 0 ? 'gleich geht’s los' : `Ziel ${s.wdh} s`; kreis.style.strokeDasharray = `${um * klemme((Date.now() - start) / 1000 / s.wdh, 0, 1)} ${um}`; if (v >= s.wdh && !piep) { piep = true; ton('los'); vibriere([60, 60, 60]); } }, 100);
  $('[data-stopp]', b.el).onclick = () => { if (zu) return; const v = Math.floor((Date.now() - start) / 1000); b.zu(); if (v >= 3) { s.wdh = v; satzFertig(); } };
}
function uebersicht() {
  const b = blatt({ titel: 'Alle Übungen', inhalt: () => html`<div class="gruppe">${t.auf.length ? html`<button class="gzl" data-i="-1"><span class="links">Aufwärmen</span><small>${t.auf.filter(a => a.fertig).length}/${t.auf.length}</small></button>` : ''}${t.uebungen.map((x, i) => { const u = uebung(x.uebung), a = x.saetze.filter(s => s.art !== 'w'), f = a.filter(s => s.fertig).length; return html`<button class="gzl bildzl ${f === a.length ? 'fertig' : ''}" data-i="${i}"><span class="uebild">${figur(x.uebung)}</span><span class="links">${u.name}<small>${f ? `${f} von ${a.length} Sätzen` : `${a.length} × ${zielText(u, x.wdh)}`}${x.super ? ' · Supersatz' : ''}</small></span>${f === a.length ? html`<span class="gruenhaken">${ICON.haken}</span>` : PFEIL}</button>`; })}</div>
    <div class="gruppe"><button class="gzl tat" data-dazu>Übung dazu</button></div>` });
  b.el.addEventListener('click', e => { const k = e.target.closest('[data-i]'); if (k) { b.zu(); aktionen.ehOrt(k); } if (e.target.closest('[data-dazu]')) { b.zu(); aktionen.ehDazu(); } });
}

// ── Ende ──────────────────────────────────────────────────
function ergebnis() {
  return { id: t.id, datum: t.datum, beginn: t.beginn, einheit: t.einheit, name: t.name, ...(t.entlastung && { entlastung: true }), ...(t.kurz && { kurz: true }), ...(l => l?.soll && { soll: l.soll })(t.uebungen.find(x => istLauf(uebung(x.uebung)))),
    uebungen: t.uebungen.map(x => ({ uebung: x.uebung, ...(x.notiz && { notiz: x.notiz }), saetze: x.saetze.filter(s => s.fertig).map(({ kg: k, wdh, g, art }) => ({ ...(k != null && { kg: k }), wdh, ...(g && { g }), ...(art && { art }) })) })).filter(x => x.saetze.length) };
}
function fertig() {
  const e = ergebnis();
  if (!satzZahl(e)) return meldung('Noch kein Satz eingetragen');
  const offen = t.uebungen.reduce((s, x) => s + x.saetze.filter(y => !y.fertig && y.art !== 'w').length, 0);
  if (offen && !fertig.sicher) { const r = $('.eh-fuss', el).getBoundingClientRect(); return menue(innerWidth / 2 - 120, r.top - 130, `Noch ${offen} ${offen === 1 ? 'Satz' : 'Sätze'} offen`, [{ text: 'Trotzdem beenden', tu: () => { fertig.sicher = true; fertig(); } }, { text: 'Weiter trainieren', tu() {} }]); }
  fertig.sicher = false;
  e.ende = new Date().toISOString(); e.min = Math.max(1, Math.round((Date.parse(e.ende) - Date.parse(e.beginn)) / 60e3));
  if (e.min > 240) e.min = Math.round(satzZahl(e) * 3.2);     // App über Nacht offen gelassen
  const rek = rekorde(hole('training').einheiten, e);
  speichere('training', 'einheiten', e);
  zusammenfassung(e, rek);
  t = null; sichere(); wach?.release?.(); schliesse();
  zeigeEinheit(e, rek);
}
/** Kurz ins Ohr, wenn Kraft dabei war (beim Lauf sagt es schon die Spur): Zeit, Sätze, vielleicht ein Bestwert. */
function zusammenfassung(e, rek) {
  const a = ansage.einst();
  pauseSagt = null;
  if (!a.an || istAusdauer(e)) return;
  ansage.sage([...anzahl(e.min, 'minute', 'min'), ...anzahl(satzZahl(e), 'satz1', 'saetze', 'ein'), ...(a.mehr && rek.length ? ['bestwert'] : [])]);
}
/** Zusammenfassung einer Einheit, frisch beendet oder aus dem Kalender. */
export function zeigeEinheit(e, rek = null) {
  const frisch = !!rek; rek ??= rekorde(S.einheiten(), e);
  const mu = {}; for (const x of e.uebungen) for (const [m, w] of Object.entries(uebung(x.uebung).muskeln)) mu[m] = Math.max(mu[m] ?? 0, w);
  const lm = laufMinuten(e), lauf = Math.round(lm.hart + lm.locker), nurLauf = istAusdauer(e), vol = volumen(e), neu = S.einheiten().filter(x => x.id === e.id).length;
  let a3 = null;
  const b = blatt({ titel: frisch ? 'Stark!' : e.name, art: 'ergebnis', beimZu: () => a3?.weg(), inhalt: () => html`<div class="endbuehne"><canvas></canvas><div class="endzahlen"><span><b class="ziffern">${e.min ?? '–'}</b><small>${e.min === 1 ? 'Minute' : 'Minuten'}</small></span><span><b class="ziffern">${satzZahl(e)}</b><small>${nurLauf ? (satzZahl(e) === 1 ? 'Runde' : 'Runden') : satzZahl(e) === 1 ? 'Satz' : 'Sätze'}</small></span><span><b class="ziffern">${!vol && lauf ? lauf : vol >= 1000 ? kg(Math.round(vol / 100) / 10) : Math.round(vol)}</b><small>${!vol && lauf ? 'Min gelaufen' : `${vol >= 1000 ? 'Tonnen' : 'kg'} bewegt`}</small></span></div></div>
    ${e.uhr ? html`<p class="hinweis mitte">Von der Uhr: ${vonUhr(e.uhr)}</p>` : ''}
    ${laufKarte(e)}${e.von === 'trainer' ? html`<p class="hinweis mitte">Vom Trainer eingetragen</p>` : ''}
    ${rek.length ? html`<div class="rekorde">${rek.map(r => { const u = uebung(r.uebung); return html`<div>${ICON.pokal}<span><b>${u.name}</b><small>Neuer Bestwert: ${satzText(u, r.satz)}, vorher ${satzText(u, r.vorher)}</small></span></div>`; })}</div>` : ''}
    ${e.uebungen.length ? '' : html`<p class="hinweis">Noch keine Sätze eingetragen.</p>`}<h3 ${e.uebungen.length ? '' : 'hidden'}>${frisch ? 'Nächstes Mal' : 'Übungen'}</h3><div class="gruppe">${e.uebungen.map(x => { const u = uebung(x.uebung), a = x.saetze.filter(s => s.art !== 'w'); if (u.gruppe === 'Aufwärmen') return ''; const p = S.einheit(e.einheit)?.uebungen.find(y => y.uebung === x.uebung), r = S.naechstesMal(x.uebung, p?.wdh ?? u.wdh); return html`<button class="gzl bildzl" data-akt="${frisch ? 'uebungZeigen' : 'saetzeAendern'}" data-id="${x.uebung}" data-einheit="${e.id}"><span class="uebild">${figur(x.uebung)}</span><span class="links">${u.name}<small class="ziffern">${a.map(s => satzText(u, s)).join(' · ')}</small>${frisch ? html`<small class="next ${r.art}">${r.text}: ${satzText(u, r)}</small>` : ''}</span></button>`; })}</div>
    ${frisch || !neu ? '' : html`<div class="gruppe"><button class="gzl tat rot" data-weg>Training löschen</button></div>`}` });
  b.el.addEventListener('click', ev => { if (ev.target.closest('[data-weg]')) { b.zu(); const z = S.entferne('training', 'einheiten', e.id); meldung('Training gelöscht', { text: 'Rückgängig', tu: z }); } });
  if (kann3d()) ansicht($('canvas', b.el), { muskeln: Object.fromEntries(Object.entries(mu).map(([m, w]) => [m, w === 1 ? { farbe: GLUT.gruen, wert: 1 } : { farbe: GLUT.gruen2, wert: .7 }])), az: 25 }).then(a => { a3 = a; if (!b.el.isConnected) return a.weg(); setTimeout(() => a.drehe(385), 350); }).catch(() => {});
}
aktionen.einheitZeigen = b => { const e = S.einheiten().find(x => x.id === b.dataset.id); if (e) zeigeEinheit(e); };
aktionen.saetzeAendern = b => {
  const e = S.einheiten().find(x => x.id === b.dataset.einheit), u = uebung(b.dataset.id), x = e?.uebungen.find(y => y.uebung === u.id);
  if (!x) return;
  const a = x.saetze;
  formular({ titel: u.name, felder: a.flatMap((s, i) => (istLauf(u) ? [{ name: 'w' + i, text: `Runde ${i + 1}: Minuten`, zahl: true }] : u.art === 'gewicht' ? [{ name: 'k' + i, text: `Satz ${i + 1}: kg`, zahl: true }, { name: 'w' + i, text: `Satz ${i + 1}: Wdh`, zahl: true }] : [{ name: 'w' + i, text: `Satz ${i + 1}`, zahl: true }])), werte: Object.fromEntries(a.flatMap((s, i) => [['k' + i, kg(s.kg ?? 0)], ['w' + i, istLauf(u) ? kg(Math.round(s.wdh / 6) / 10) : s.wdh]])),
    speichern: w => { const neu = a.map((s, i) => ({ ...s, ...(u.art === 'gewicht' && { kg: zahl(w['k' + i]) ?? s.kg }), wdh: Math.round((zahl(w['w' + i]) ?? 0) * (istLauf(u) ? 60 : 1)) })).filter(s => s.wdh > 0); S.speichere('training', 'einheiten', { ...e, uebungen: e.uebungen.map(y => (y === x ? { ...x, saetze: neu } : y)).filter(y => y.saetze.length) }); $('.blatt.ergebnis') && meldung('Geändert'); } });
};
