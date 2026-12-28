// Kleine Helfer: sicheres HTML, IDs, Links, Text.

class Roh { constructor(s) { this.s = s; } toString() { return this.s; } }
export const roh = s => new Roh(s);

const ZEICHEN = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = s => String(s).replace(/[&<>"']/g, z => ZEICHEN[z]);

const wert = v =>
  v == null || v === false || v === true ? '' :
  Array.isArray(v) ? v.map(wert).join('') :
  v instanceof Roh ? v.s : esc(v);

/** Vorlage, die alle eingesetzten Werte automatisch maskiert. */
export function html(teile, ...werte) {
  let aus = '';
  teile.forEach((t, i) => { aus += t; if (i < werte.length) aus += wert(werte[i]); });
  return new Roh(aus);
}

export const neueId = () =>
  Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);

/** Links aus Daten: Web- und App-Links erlaubt, ausführbare Schemata nicht. */
export function sichererLink(url) {
  if (typeof url !== 'string') return '';
  const u = url.trim();
  const schema = /^([a-z][a-z0-9+.-]*):/i.exec(u)?.[1].toLowerCase();
  if (!schema || ['javascript', 'data', 'vbscript', 'file', 'blob', 'about', 'http'].includes(schema)) return '';
  return u;
}

export const klemme = (x, min, max) => Math.min(max, Math.max(min, x));
export const zahl = v => {
  if (v === '' || v == null) return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};
export const $ = (s, el = document) => el.querySelector(s);
export const $$ = (s, el = document) => [...el.querySelectorAll(s)];
/** iPhone hochkant: eigene Ansicht mit Leiste unten und senkrechtem Tagesplan (gleiche Grenze wie im CSS). */
export const schmal = globalThis.matchMedia?.('(max-width:699.9px)') ?? { matches: false };
export const vibriere = ms => { try { navigator.vibrate?.(ms); } catch { /* iOS kann das nicht */ } };

/** Setzt innerHTML nur, wenn sich wirklich etwas geändert hat (kein Flackern). */
const letzte = new WeakMap();
export function zeige(el, inhalt) {
  const s = String(inhalt);
  if (letzte.get(el) === s) return false;
  letzte.set(el, s);
  const orte = orteIn(el);
  el.innerHTML = s;
  passend(el, orte);
  return true;
}

/** Zu lange einzeilige Texte enden nach einem ganzen Wort statt mitten darin. Der volle Text bleibt gemerkt. */
const ganz = new WeakMap();
function ganzeWoerter(wurzel) {
  const zuLang = [];
  for (const e of $$('.eine', wurzel)) {
    const t = [...e.childNodes].filter(n => n.nodeType === 3 && n.data.trim()).sort((a, b) => b.data.length - a.data.length)[0];
    if (!t) continue;
    if (ganz.has(t)) t.data = ganz.get(t); else ganz.set(t, t.data);
    zuLang.push([e, t]);
  }
  for (const [e, t] of zuLang.filter(([e]) => e.clientWidth && e.scrollWidth > e.clientWidth)) {
    const w = t.data.trimEnd().split(' ');
    let i = w.length;
    while (--i > 0) { t.data = w.slice(0, i).join(' ').replace(/[\s,;:·+&–-]+$/, '') + '…'; if (e.scrollWidth <= e.clientWidth) break; }
    if (i < 1) t.data = ganz.get(t);     // ein einziges langes Wort: normale Auslassungspunkte
  }
}

/**
 * Listen mit [data-passend]: Passt nicht alles hinein, rollt die Liste in ihrer Kachel und läuft am Rand weich aus.
 * Nichts wird versteckt. Erledigtes (data-weg) rutscht dann ans Ende. data-anfang="…" am Kind = hier fängt die Liste an.
 * data-passend="eng": Die Zeilen rücken erst zusammen, bevor gerollt wird.
 */
const anfang = new WeakMap();
const raender = box => { box.classList.toggle('oben', box.scrollTop > 2); box.classList.toggle('unten', box.scrollTop + box.clientHeight < box.scrollHeight - 2); };
const listen = wurzel => (wurzel ? $$('[data-passend]', wurzel) : []);
const orteIn = wurzel => listen(wurzel).map(b => [b.scrollTop, anfang.get(b)]);
export function passend(wurzel, orte = orteIn(wurzel)) {
  ganzeWoerter(wurzel);
  listen(wurzel).forEach((box, i) => {
    box.classList.remove('eng1', 'eng2', 'rollt', 'oben', 'unten');
    const zuHoch = () => box.scrollHeight > box.clientHeight + 1, erster = $('[data-anfang]', box), marke = erster?.dataset.anfang;
    anfang.set(box, marke);
    if (!box.clientHeight || !zuHoch()) return;
    if (box.dataset.passend === 'eng') {
      for (const k of ['eng1', 'eng2']) { box.classList.add(k); if (!zuHoch()) return; }
      box.classList.remove('eng2');     // Wenn ohnehin gerollt wird, dann in lesbarer Größe
    }
    box.classList.add('rollt');
    const lage = e => e.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    // Wo man hingerollt hat, bleibt man beim Neuzeichnen. Fängt die Liste neu an (nächster Termin läuft), springt sie dorthin.
    const [ort, alt] = orte[i] ?? [];
    box.scrollTop = ort != null && alt === marke ? ort : erster ? lage(erster) - 8 : 0;
    const neu = $('[data-bleibt]', box);
    if (neu) { const y = lage(neu); if (y < box.scrollTop || y + neu.offsetHeight > box.scrollTop + box.clientHeight - 12) box.scrollTop = y + neu.offsetHeight - box.clientHeight + 24; }
    raender(box);
  });
}
globalThis.document?.addEventListener('scroll', e => { if (e.target.classList?.contains('rollt')) raender(e.target); }, true);

const svg = (innen, breite = 2) => roh(`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${breite}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${innen}</svg>`);
const voll = innen => roh(`<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${innen}</svg>`);
export const ICON = {
  mikro: svg('<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/>'),
  haken: svg('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 3),
  mehr: voll('<circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/>'),
  neu: svg('<path d="M20 12a8 8 0 1 1-2.3-5.7M20 4v5h-5"/>', 2.2),
  zu: svg('<path d="M6 6l12 12M18 6L6 18"/>', 2.4),
  runter: svg('<path d="M5 9l7 7 7-7"/>', 2.4),
  plus: svg('<path d="M12 5v14M5 12h14"/>', 2.4), minus: svg('<path d="M5 12h14"/>', 2.4),
  links: svg('<path d="M15 5l-7 7 7 7"/>', 2.4), rechts: svg('<path d="M9 5l7 7-7 7"/>', 2.4),
  heute: svg('<path d="M4 11.2L12 4.5l8 6.700M6 9.8V19h12V9.800M10 19v-5h4v5"/>'),
  plan: svg('<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.500v3.500M15.5 3.500v3.500M8.2 14.200h.01M12 14.200h.01M15.8 14.200h.01"/>'),
  fortschritt: svg('<path d="M4 18.500l5.2-6 4 3.400L20 7.500M15.2 7.300H20v4.8"/>', 2.1),
  trainer: svg('<path d="M20 11.500c0 4-3.6 7-8 7-1 0-2-.15-2.9-.43L4.5 20l1.2-3.700C4.6 15 4 13.3 4 11.500c0-4 3.6-7 8-7s8 3 8 7z"/>'),
  hantel: svg('<path d="M3 9.500v5M6 7v10M18 7v10M21 9.500v5M6 12h12"/>', 2.2),
  hockey: svg('<path d="M16.5 3.500L10.8 16c-.8 1.9-2 3-3.9 3-1.7 0-2.9-1-2.9-2.5"/><circle cx="17.5" cy="17.5" r="2.2"/>', 2.1),
  spiel: svg('<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H4c0 3 1.2 4.7 3.2 5M17 5.500h3c0 3-1.2 4.7-3.2 5M12 14v3.500M8.5 20h7M9.5 20c0-1.5 1-2.5 2.5-2.500s2.5 1 2.5 2.5"/>', 1.9),
  lauf: svg('<circle cx="14.6" cy="4.7" r="1.9"/><path d="M7 9.700l3.300-1.900 3.400 1.300-2 4.700 3.400 2.600-.7 4.300M11.700 13.800L9.900 17H6M13.700 9.100l1.700 2.600 3.100.3"/>', 2),
  buch: svg('<path d="M12 6.500C10.300 5.300 7.700 5 4.500 5v12.500c3.200 0 5.800.3 7.500 1.500 1.700-1.200 4.300-1.500 7.500-1.500V5c-3.200 0-5.800.3-7.500 1.500zM12 6.500V19"/>', 1.9),
  frei: svg('<path d="M19.5 14.200A8 8 0 0 1 9.8 4.500a8 8 0 1 0 9.7 9.700z"/>', 2),
  flamme: voll('<path d="M12.4 2.300c.6 3.2 4.9 5.3 4.9 10 0 1-.2 1.9-.6 2.7-.2-1.3-.8-2.3-1.7-3 .3 2.7-1 4-2 5.3-.5.7-.8 1.5-.6 2.7-3.5-.5-5.9-3-5.9-6.7 0-3 1.7-4.5 3-6.2 1.2-1.5 2.5-2.7 2.9-4.800z"/>'),
  zahnrad: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 3.500v2.300M12 18.200v2.300M20.5 12h-2.300M5.8 12H3.500M18 6l-1.6 1.600M7.6 16.400L6 18M18 18l-1.6-1.600M7.6 7.600L6 6"/>'),
  spielen: voll('<path d="M8 5.200c0-.8.9-1.3 1.6-.9l10 6.800c.6.4.6 1.3 0 1.700l-10 6.800c-.7.5-1.6 0-1.6-.8z"/>'),
  halt: voll('<rect x="6.5" y="5" width="4" height="14" rx="1.3"/><rect x="13.5" y="5" width="4" height="14" rx="1.3"/>'),
  tausch: svg('<path d="M4 8.500h14M14.5 5L18 8.5 14.5 12M20 15.500H6M9.5 12L6 15.5 9.5 19"/>', 2.1),
  frage: svg('<circle cx="12" cy="12" r="8.5"/><path d="M9.7 9.700a2.4 2.4 0 1 1 3.5 2.200c-.8.4-1.2.9-1.2 1.800M12 16.600h.01"/>', 2),
  uhr: svg('<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 1.500M9.5 2.800h5"/>', 2),
  pokal: svg('<path d="M7 4h10v5a5 5 0 0 1-10 0zM7 5.500H4c0 3 1.2 4.7 3.2 5M17 5.500h3c0 3-1.2 4.7-3.2 5M12 14v3.500M8.5 20h7"/>', 2),
  ziel: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.3"/><path d="M12 12h.01"/>', 2),
  kamera: svg('<path d="M4 8.500A2.5 2.5 0 0 1 6.5 6h1.700l1.3-2h5l1.3 2h1.700A2.5 2.5 0 0 1 20 8.500v8a2.5 2.5 0 0 1-2.5 2.500h-11A2.5 2.5 0 0 1 4 16.500z"/><circle cx="12" cy="12.5" r="3.5"/>', 1.9),
  drehen: svg('<path d="M3.5 12c0-2 3.8-3.7 8.5-3.700s8.5 1.7 8.5 3.7-3.8 3.7-8.5 3.700M9 13l3 2.700L9 18.5"/>', 2),
  senden: svg('<path d="M12 19V5.500M6 11l6-6 6 6"/>', 2.6),
  auf: svg('<path d="M12 19V5M6 11l6-6 6 6"/>', 2.6), gleich: svg('<path d="M5 9h14M5 15h14"/>', 2.6), ab: svg('<path d="M12 5v14M6 13l6 6 6-6"/>', 2.6),
  griff: svg('<path d="M5 9h14M5 15h14"/>', 2),
  video: svg('<rect x="3.5" y="6" width="17" height="12" rx="3"/><path d="M10.5 9.500l4 2.5-4 2.500z"/>', 1.9),
  extern: svg('<path d="M14 5h5v5M19 5l-8 8M17 14v4.500H5.500V7H10"/>', 2),
};
export const PFEIL = roh('<span class="pfeil" aria-hidden="true">›</span>');
// Senkrecht rollende Flächen bleiben waagerecht stehen: iOS schiebt sie sonst manchmal zur Seite und schneidet links Text ab
globalThis.document?.addEventListener('scroll', e => { const z = e.target; if (z.scrollLeft && z.matches?.('.seite,.blattinhalt,.eh-inhalt,.chat')) z.scrollLeft = 0; }, true);
