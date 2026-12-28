// „Sag's einfach“: liest Werte aus normalen Sätzen, nach festen Regeln und ohne KI.
// Was hier niemand versteht, geht als Nachricht an Claude (gym-daten/inbox.json).
import { alle, kern, klein } from './uebungen.js';
import { plusTage, datumVon, TAGE_LANG, MONATE } from './zeit.js';

// ── Zahlwörter: „fünfundvierzig“ → 45 ─────────────────────
const EINER = { null: 0, ein: 1, eins: 1, eine: 1, einen: 1, einem: 1, einer: 1, zwei: 2, zwo: 2, drei: 3, vier: 4, fuenf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, elf: 11, zwoelf: 12, dreizehn: 13, vierzehn: 14, fuenfzehn: 15, sechzehn: 16, siebzehn: 17, achtzehn: 18, neunzehn: 19 };
const ZEHNER = { zwanzig: 20, dreissig: 30, vierzig: 40, fuenfzig: 50, sechzig: 60, siebzig: 70, achtzig: 80, neunzig: 90, hundert: 100 };
export function zahlwort(w) {
  const k = klein(w);
  if (k in EINER) return EINER[k];
  if (k in ZEHNER) return ZEHNER[k];
  let m = /^(ein|zwei|drei|vier|fuenf|sechs|sieben|acht|neun)und(\w+zig|dreissig)$/.exec(k);
  if (m && m[2] in ZEHNER) return EINER[m[1]] + ZEHNER[m[2]];
  m = /^(ein)?hundert(und)?(\w*)$/.exec(k);
  if (m) { const r = m[3] ? zahlwort(m[3]) : 0; return r == null ? null : 100 + r; }
  return null;
}
/** Zahlwörter durch Ziffern ersetzen. „ein/eine“ nur, wenn danach etwas Zählbares kommt. */
function mitZiffern(t) {
  return t.replace(/[a-zäöüß]+/gi, (w, i) => {
    const z = zahlwort(w);
    if (z == null) return w;
    if (/^ein/i.test(w) && w.length <= 5 && !/^\s*(kilo|kg|mal|wiederholung|satz|sekunde|minute|stunde|x\b|×)/i.test(t.slice(i + w.length))) return w;
    return String(z);
  }).replace(/(\d+)\s*(komma|punkt)\s*(\d+)/gi, '$1,$3').replace(/(\d+)(,5)?\s*einhalb/gi, '$1,5');
}

const HEUTE = /\b(heute|eben|gerade|jetzt)\b/i;
/** Ein Tag im Text: { tag, rest } */
export function tagAus(text, heute) {
  let m;
  const raus = r => text.replace(r, ' ');
  if ((m = /\bvorgestern\b/i.exec(text))) return { tag: plusTage(heute, -2), rest: raus(m[0]) };
  if ((m = /\bgestern\b/i.exec(text))) return { tag: plusTage(heute, -1), rest: raus(m[0]) };
  if ((m = /\bübermorgen\b/i.exec(text))) return { tag: plusTage(heute, 2), rest: raus(m[0]) };
  if ((m = /\bmorgen\b(?!s)/i.exec(text))) return { tag: plusTage(heute, 1), rest: raus(m[0]) };
  if ((m = /\b(?:am\s+)?(\d{1,2})\.\s?(\d{1,2})\.?(\d{2,4})?(?!\d)/.exec(text)) || (m = new RegExp(`\\b(?:am\\s+)?(\\d{1,2})\\.\\s?(${MONATE.join('|')})`, 'i').exec(text))) {
    const monat = /^\d+$/.test(m[2]) ? +m[2] : MONATE.findIndex(x => x.toLowerCase() === m[2].toLowerCase()) + 1, j = +heute.slice(0, 4), zz = x => String(x).padStart(2, '0');
    if (monat >= 1 && monat <= 12 && +m[1] >= 1 && +m[1] <= 31) { let t = `${j}-${zz(monat)}-${zz(m[1])}`; if (t < plusTage(heute, -200)) t = `${j + 1}${t.slice(4)}`; return { tag: t, rest: raus(m[0]) }; }
  }
  if ((m = new RegExp(`\\b(?:(am|nächste[nr]?|kommende[nr]?|letzte[nr]?|diese[nr]?|jeden)\\s+)?(${TAGE_LANG.join('|')}|Sonnabend)(vormittag|mittag|nachmittag|abend)?\\b`, 'i').exec(text))) {
    const ziel = /sonnabend/i.test(m[2]) ? 6 : TAGE_LANG.findIndex(x => x.toLowerCase() === m[2].toLowerCase()), jetzt = datumVon(heute).getDay();
    const letzte = /letzte/i.test(m[1] ?? ''); let d = (ziel - jetzt + 7) % 7;
    if (letzte) d = d === 0 ? -7 : d - 7;
    return { tag: plusTage(heute, d), rest: raus(m[0]), wochentag: true };
  }
  return { tag: null, rest: HEUTE.test(text) ? raus(HEUTE) : text, heute: HEUTE.test(text) };
}
/** Uhrzeit: „um 15 Uhr“, „15:30“, „halb vier“ */
export function zeitAus(roh) {
  const text = mitZiffern(roh);
  let m;
  const zz = x => String(x).padStart(2, '0');
  if ((m = /\b(?:um\s+|ab\s+)?(\d{1,2})[:.](\d{2})(?:\s*uhr)?\b/i.exec(text)) && +m[1] < 24 && +m[2] < 60) return { zeit: `${zz(m[1])}:${m[2]}`, rest: text.replace(m[0], ' ') };
  if ((m = /\b(?:um\s+|ab\s+)?halb\s+(\d{1,2})(?:\s*uhr)?\b/i.exec(text)) && +m[1] <= 12) { const h = +m[1] - 1; return { zeit: `${zz(h < 8 ? h + 12 : h)}:30`, rest: text.replace(m[0], ' ') }; }
  if ((m = /\b(?:um\s+|ab\s+)?(\d{1,2})\s*uhr(?:\s*(\d{1,2}))?\b/i.exec(text)) && +m[1] < 24) return { zeit: `${zz(m[1])}:${zz(m[2] ?? 0)}`, rest: text.replace(m[0], ' ') };
  if ((m = /\bum\s+(\d{1,2})\b/i.exec(text)) && +m[1] < 24) return { zeit: `${zz(+m[1] < 8 ? +m[1] + 12 : m[1])}:00`, rest: text.replace(m[0], ' ') };
  return { zeit: '', rest: text };
}

/** Findet die Übung im Text: längster passender Name gewinnt. Rückgabe { u, rest } */
export function uebungAus(text) {
  const worte = [...text.matchAll(/[a-zäöüß0-9-]+/gi)].map(m => ({ w: m[0], a: m.index, e: m.index + m[0].length }));
  let b = null;
  const namen = alle().flatMap(u => [u.name, ...u.alias].map(n => [kern(n), u]));
  for (let i = 0; i < worte.length; i++) for (let j = i; j < Math.min(worte.length, i + 5); j++) {
    const k = kern(worte.slice(i, j + 1).map(x => x.w).join(''));
    if (k.length < 4 || /^\d+$/.test(worte[j].w) || /^\d/.test(worte[i].w)) continue;
    for (const [n, u] of namen) {
      const nah = k === n ? 3 : n.length > 5 && (k === n + 'n' || k === n + 's' || k === n + 'e' || k + 'n' === n || k + 's' === n || k + 'en' === n) ? 2 : k.length > 7 && abstand(k, n) <= (k.length > 11 ? 2 : 1) ? 1 : 0;
      if (nah && (!b || k.length + nah / 10 > b.p)) b = { p: k.length + nah / 10, u, a: worte[i].a, e: worte[j].e };
    }
  }
  return b && { u: b.u, rest: text.slice(0, b.a) + ' ' + text.slice(b.e), a: b.a };
}
function abstand(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let v = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) { const z = [i]; for (let j = 1; j <= b.length; j++) z[j] = Math.min(v[j] + 1, z[j - 1] + 1, v[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); v = z; }
  return v[b.length];
}

const Z = '(\\d+(?:[.,]\\d+)?)', KG = '(?:kg|kilo(?:gramm)?s?)', MAL = '(?:x|×|\\*|mal)', WDH = '(?:wdh\\.?|wiederholung(?:en)?|reps?|stück)';
const f = s => Number(String(s).replace(',', '.'));
/** Sätze aus dem Rest: [{ kg, wdh, g }] oder null. */
export function saetzeAus(rest, u) {
  let t = ' ' + rest.replace(/\s+/g, ' ').trim() + ' ', m, k = null, saetze = null, wdh = [];
  const g = /\b(war|ging|sehr|zu|super)?\s*(leicht|easy|locker)\b/i.test(t) ? 'l' : /\b(schwer|hart|knapp|gerade so|letzte ging nicht)\b/i.test(t) ? 'h' : /\b(passt|gut|okay|ok)\b/i.test(t) ? 'p' : undefined;
  const fertig = l => (l.length && l.length <= 12 && l.every(s => s.wdh >= 1 && s.wdh <= (u.art === 'zeit' ? 7200 : 200) && (s.kg == null || (s.kg >= 0 && s.kg <= 500))) ? l.map(s => ({ ...(s.kg != null && { kg: s.kg }), wdh: s.wdh, ...(g && { g }) })) : null);
  if (u.art === 'zeit') {
    let n = 1;
    if ((m = new RegExp(`${Z}\\s*(?:${MAL}|s(?:ä|ae)tze)\\s*(?:à|a|zu|mit|je|von)?\\s*(?=\\d)`, 'i').exec(t))) { n = f(m[1]); t = t.replace(m[0], ' '); }
    let s = 0, da = false;
    t = t.replace(new RegExp(`${Z}\\s*(?:std|stunden?|h)\\b`, 'i'), (_, a) => { s += f(a) * 3600; da = true; return ' '; });
    t = t.replace(/(\d+):(\d{2})\s*(?:min\w*)?/i, (_, a, b) => { s += +a * 60 + +b; da = true; return ' '; });
    t = t.replace(new RegExp(`${Z}\\s*(?:min(?:uten?)?)\\b`, 'i'), (_, a) => { s += f(a) * 60; da = true; return ' '; });
    t = t.replace(new RegExp(`${Z}\\s*(?:s|sek(?:unden?)?)\\b`, 'i'), (_, a) => { s += f(a); da = true; return ' '; });
    if (!da && (m = new RegExp(Z).exec(t))) { s = f(m[1]); if (u.gruppe === 'Ausdauer') s *= 60; da = true; }
    return da ? fertig(Array.from({ length: Math.min(12, n) }, () => ({ wdh: Math.round(s) }))) : null;
  }
  // Mehrere Paare: „40 kg × 8, 45 kg × 6“
  const paare = [...t.matchAll(new RegExp(`${Z}\\s*${KG}\\s*(?:${MAL}|für|mit|à|a|und|,|bei)?\\s*(\\d+)(?!\\s*(?:${KG}|s(?:ä|ae)tze|[.,]\\d))\\s*(?:${MAL}|${WDH})?`, 'gi'))];
  if (paare.length > 1) return fertig(paare.map(p => ({ kg: f(p[1]), wdh: +p[2] })));
  if ((m = new RegExp(`${Z}\\s*${KG}`, 'i').exec(t))) { k = f(m[1]); t = t.replace(m[0], ' ; '); }
  if ((m = /(\d+)\s*s(?:ä|ae)tze?n?\b/i.exec(t)) || (m = /(\d+)\s*satz\b/i.exec(t))) { saetze = +m[1]; t = t.replace(m[0], ' '); }
  if ((m = new RegExp(`(\\d+)\\s*${MAL}\\s*(\\d+)(?:\\s*${MAL}\\s*${Z})?`, 'i').exec(t))) {
    // 3×8 = drei Sätze mit acht. Bei „45 × 6“ ist die große Zahl das Gewicht.
    const [a, b] = [+m[1], +m[2]];
    if (k == null && m[3]) { saetze = a; wdh = [b]; k = f(m[3]); } else if (k == null && u.art === 'gewicht' && a > 10) { k = a; wdh = [b]; } else { saetze = a; wdh = [b]; }
    t = t.replace(m[0], ' ');
  }
  if (!wdh.length && k == null && u.art === 'gewicht' && (m = new RegExp(`${Z}\\s*${MAL}\\s*(\\d+)`, 'i').exec(t))) { k = f(m[1]); wdh = [+m[2]]; t = t.replace(m[0], ' '); }
  if (!wdh.length) wdh = [...t.matchAll(/(?<![\d.,])(\d+)(?![\d.,]*\d|\s*(?:kg|kilo|uhr|min|sek))/gi)].map(x => +x[1]);
  if (!wdh.length) return null;
  if (k == null && u.art === 'gewicht') { if (wdh.length === 2 && wdh[0] > wdh[1] && wdh[0] > 10) { k = wdh[0]; wdh = [wdh[1]]; } else return null; }
  if (saetze && wdh.length === 1) wdh = Array(Math.min(12, Math.max(1, saetze))).fill(wdh[0]);
  return fertig(wdh.map(w => ({ kg: k, wdh: w })));
}

const SPORT = [[/hallenhockey|feldhockey|hockey/i, 'Hockey'], [/basketball/i, 'Basketball'], [/fu(ß|ss)ball/i, 'Fußball'], [/handball/i, 'Handball'], [/volleyball/i, 'Volleyball'], [/tennis/i, 'Tennis'], [/schwimm|geschwommen/i, 'Schwimmen']];
const sportArt = t => SPORT.find(([r]) => r.test(t))?.[1] ?? null;
const FRAGE = /\?|\b(warum|wieso|weshalb|wie (?:oft|viel|lange|soll|kann)|was (?:soll|kann|ist)|soll ich|kann ich|darf ich|möchte|will|würde gern|zwickt|schmerz|tut weh|weh getan|verletzt|krank|muskelkater)\b/i;

/**
 * Liest einen Text. Rückgabe: { taten: [...], rest: '' } – `rest` ist, was an Claude gehen soll.
 * Taten: { art:'saetze', uebung, saetze, datum } · { art:'spiel', datum, zeit, sport, titel } · { art:'sport', datum, sport, min }
 *        { art:'faellt', datum, sport } · { art:'test', name, wert, einheit, datum } · { art:'frei', datum }
 */
export function lies(text, heute) {
  const taten = [], rest = [];
  let letzte = null;
  // Sätze trennen: Zeilen, Punkte, „und dann“, Komma vor einem Übungsnamen
  const teile = String(text ?? '').split(/\n|;|(?<!\d)\.\s|(?<=\D\s?)\.\s*$|\bund dann\b|\bdanach\b|\baußerdem\b/i).flatMap(t => trenne(t)).map(t => t.trim()).filter(Boolean);
  for (const original of teile) {
    const t = mitZiffern(original), { tag, rest: ohneTag, wochentag } = tagAus(t, heute), datum = tag ?? heute;
    const frage = FRAGE.test(original);
    // Spiel eintragen oder absagen
    const spiel = /\b\w*(spiel|spiele|turnier|match|wettkampf)(tag)?\b/i.test(t) && !/spielen|gespielt|videospiel|spielerisch|beispiel/i.test(t);
    if (!frage && /\b(fällt|faellt|fiel|ausgefallen|abgesagt)\b/i.test(t) && (spiel || sportArt(t) || /training/i.test(t))) { taten.push({ art: 'faellt', datum, sport: sportArt(t), spiel, text: original }); continue; }
    if (!frage && spiel && !uebungAus(t)) {
      const z = zeitAus(ohneTag), gegen = /\bgegen\s+([\wäöüß. -]{2,30}?)(?=\s+(?:um|am|ab)\b|[,.]|$)/i.exec(z.rest)?.[1]?.trim(), s = sportArt(t);
      if (tag || /\bheute\b/i.test(t)) { taten.push({ art: 'spiel', datum, zeit: z.zeit, sport: s, titel: `${s ? s + '-' : ''}${/turnier/i.test(t) ? (s ? 'Turnier' : 'Turnier') : 'Spiel'}${gegen ? ' gegen ' + gegen : ''}` }); continue; }
    }
    // Test: „Vertikalsprung 58 cm“
    const te = /\b(\w*sprung(?:höhe|kraft|test)?|jump ?& ?reach|vertikalsprung|standweitsprung|sprint(?:\s*\d+\s*m)?)\b.*?(\d+(?:[.,]\d+)?)\s*(cm|zentimeter|m|meter|s|sek\w*)\b/i.exec(t), beep = /\b(?:beep|piep|shuttle)[\s-]*(?:run|test)?\b.*?(\d+(?:[.,]\d+)?)/i.exec(t);
    if (!frage && beep) { taten.push({ art: 'test', name: 'Beep-Test', wert: f(beep[1]), einheit: 'Level', datum: datum > heute ? heute : datum }); continue; }
    if (!frage && te && !/kniebeuge|jumps/i.test(te[1])) { const e = /^(cm|z)/i.test(te[3]) ? 'cm' : /^s/i.test(te[3]) ? 's' : 'm'; taten.push({ art: 'test', name: /weit/i.test(te[1]) ? 'Standweitsprung' : /sprint/i.test(te[1]) ? 'Sprint' : 'Vertikalsprung', wert: f(te[2]), einheit: e, datum: datum > heute ? heute : datum }); continue; }
    // Sport gemacht: „Hockey 90 Minuten“
    const ue = uebungAus(ohneTag), sp = sportArt(t), mi = /(\d+(?:[.,]\d+)?)\s*(min|std|stunde|h\b)/i.exec(t);
    if (!frage && sp && !ue && mi && datum <= heute) { taten.push({ art: 'sport', datum, sport: sp, min: Math.round(f(mi[1]) * (/^min/i.test(mi[2]) ? 1 : 60)) }); continue; }
    // Übung mit Werten
    if (ue || (letzte && /\d/.test(ohneTag) && !/[a-zäöü]{5,}/i.test(ohneTag.replace(/wiederholung\w*|s(ä|ae)tze|sekunden|minuten/gi, '')))) {
      const u = ue?.u ?? letzte, s = saetzeAus(ue ? ue.rest : ohneTag, u);
      const d = wochentag && datum > heute ? plusTage(datum, -7) : datum;
      if (s && !(frage && !/geschafft|gemacht/i.test(t)) && d <= heute) {
        letzte = u;
        const da = taten.find(x => x.art === 'saetze' && x.uebung === u.id && x.datum === d);
        if (da) da.saetze.push(...s); else taten.push({ art: 'saetze', uebung: u.id, saetze: s, datum: d });
        continue;
      }
    }
    rest.push(original);
  }
  // Nichts erkannt: den Text unverändert weitergeben
  return { taten, rest: taten.length ? rest.join('. ') : String(text ?? '').trim() };
}
/** Steht dieser Teil für sich? Übung, Spiel, Sport, Test oder ein eigener Satz ohne Zahlen. */
const eigen = s => !!uebungAus(s) || !!sportArt(s) || /\b\w*(spiel|turnier|match|sprung)/i.test(s) || (!/\d/.test(s) && s.trim().split(/\s+/).length >= 3);
/** „Bankdrücken 45×6, Rudern 40×8 und die Schulter zwickt“ → drei Teile. Kommas zwischen Zahlen bleiben. */
function trenne(t) {
  const st = t.split(/(,\s+(?=[A-ZÄÖÜa-zäöü])|\s+und\s+)/), aus = [st[0]];
  for (let i = 1; i < st.length; i += 2) if (eigen(st[i + 1]) && eigen(aus.at(-1))) aus.push(st[i + 1]); else aus[aus.length - 1] += st[i] + st[i + 1];
  return aus;
}
