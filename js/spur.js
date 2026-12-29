// Die Tonspur des Sprach-Trainers: aus einem Ablauf wird eine Liste „wann piept oder spricht was“, daraus eine WAV-Datei.
// Reine Funktionen, ohne Browser. Geprüft in tests/ansage.test.mjs.

export const RATE = 16000;

// ── Beep-Test: 20-m-Pendellauf nach Léger ─────────────────
// Start 8,5 km/h, jede Minute 0,5 km/h schneller (Léger u. a. 1984/1988). Eine Stufe hat so viele Bahnen,
// dass sie so nah wie möglich an 60 Sekunden liegt.
export const STUFEN = 21, BAHN_M = 20;
export const tempo = stufe => 8.5 + (stufe - 1) * .5;            // km/h
export const bahnZeit = stufe => BAHN_M * 3.6 / tempo(stufe);     // Sekunden für 20 m
export const bahnen = stufe => Math.round(60 / bahnZeit(stufe) + 1e-9);
export const VORLAUF = 10;

/** Jeder Piepton des Tests: { t: Sekunden ab Beginn der Spur, stufe, bahn (1 …) }. */
export function beepZeiten(bis = STUFEN, vorlauf = VORLAUF) {
  const l = []; let ab = vorlauf;
  for (let s = 1; s <= bis; s++) {
    const d = bahnZeit(s), n = bahnen(s);
    for (let b = 1; b <= n; b++) l.push({ t: ab + b * d, stufe: s, bahn: b });
    ab += n * d;
  }
  return l;
}
/** Wo ist der Test bei Sekunde `sek`? fertig = letzte ganz gelaufene Bahn (oder null), jetzt = die laufende. */
export function beepStand(sek, zeiten = beepZeiten()) {
  let i = zeiten.findIndex(z => z.t > sek + 1e-6); if (i < 0) i = zeiten.length;
  const jetzt = zeiten[i] ?? null;
  return { fertig: zeiten[i - 1] ?? null, jetzt, rest: jetzt ? jetzt.t - sek : 0, vorlauf: sek < VORLAUF ? VORLAUF - sek : 0 };
}
/** Ergebnis als Zahl für den Verlauf: Stufe plus Anteil der Stufe (Stufe 9 mit 5 von 10 Bahnen = 9,5). */
export const beepWert = (stufe, bahn) => Math.round((stufe + Math.min(.9, Math.max(0, bahn) / bahnen(stufe))) * 10) / 10;
/** Die Bahn davor, über Stufen hinweg. Für „die letzte habe ich nicht mehr geschafft“. */
export function beepSchritt(stufe, bahn, r) {
  let s = stufe, b = bahn + r;
  while (b < 0 && s > 1) { s--; b += bahnen(s); }
  while (s < STUFEN && b > bahnen(s)) { b -= bahnen(s); s++; }
  return { stufe: s, bahn: Math.max(0, Math.min(bahnen(s), b)) };
}

// ── Zahlen und Sätze aus Schnipseln ───────────────────────
export function zahlTeile(x) {
  const v = Math.max(0, Math.round(x * 100) / 100), g = Math.floor(v), nach = String(Math.round((v - g) * 100)).padStart(2, '0').replace(/0$/, '');
  const ganz = g <= 300 ? [`z${g}`] : [`z${Math.min(300, Math.floor(g / 100) * 100)}`, ...(g % 100 ? [`z${g % 100}`] : [])];
  return Math.round((v - g) * 100) ? [...ganz, 'komma', ...[...nach].map(c => `z${c}`)] : ganz;
}
/** „8 Wiederholungen“, aber „eine Wiederholung“. */
export const anzahl = (n, eins, viele, art = 'eine') => (n === 1 ? [art, eins] : [...zahlTeile(n), viele]);
/** Eine Dauer in Sekunden. `satzende`: mit fallender Stimme am Schluss. */
export function dauerTeile(s, satzende = true) {
  const m = Math.floor(s / 60), r = Math.round(s - m * 60), min = satzende ? 'minuten' : 'min', sek = satzende ? 'sekunden' : 'sek';
  if (s < 120 && s !== 60) return [...zahlTeile(s), sek];
  if (!r) return anzahl(m, 'minute', min);
  return [...anzahl(m, 'minute', 'min'), ...zahlTeile(r), sek];
}
/** Ein Satz im Krafttraining: { id, art, kg, wdh, einseitig } → „Kniebeugen, 80 Kilo, 8 Wiederholungen“. */
export function satzTeile({ id, art, kg, wdh, einseitig }) {
  const l = [`u_${id}`];
  if (kg > 0) l.push(...(art === 'gewicht' ? [] : ['zusatz']), ...(kg === 1 ? ['ein'] : zahlTeile(kg)), 'kilo');
  l.push(...(art === 'zeit' ? dauerTeile(wdh) : anzahl(wdh, 'wdh1', 'wdh')));
  if (einseitig) l.push('je_seite');
  return l;
}

// ── Abläufe ───────────────────────────────────────────────
// Ereignis: { t, ton: 'bahn'|'stufe'|'start'|'tick'|'hoch'|'tief' } oder { t, sag: [Schlüssel], wichtig }

export function planBeep() {
  const e = [{ t: .3, sag: ['test_in_10'], wichtig: true }], z = beepZeiten();
  for (const k of [3, 2, 1]) e.push({ t: VORLAUF - k, sag: [`z${k}`], wichtig: true }, { t: VORLAUF - k, ton: 'tick' });
  e.push({ t: VORLAUF, ton: 'start' }, { t: VORLAUF + .75, sag: ['stufe', 'z1'], wichtig: true });
  for (const x of z) {
    const letzte = x.bahn === bahnen(x.stufe);
    e.push({ t: x.t, ton: letzte && x.stufe < STUFEN ? 'stufe' : 'bahn' });
    if (letzte) e.push({ t: x.t + .5, sag: x.stufe < STUFEN ? ['stufe', `z${x.stufe + 1}`] : ['beendet'], wichtig: true });
  }
  return { e, dauer: z.at(-1).t + 2.5 };
}

/** Sekunden je Abschnitt aus intervall.js. `mehr`: zusätzlich Zähler und „noch eine Minute“. */
export function planIntervalle(l, { mehr = false } = {}) {
  const e = [], bereit = l[0]?.art === 'bereit' ? l[0].s : 0, ganz = l.reduce((s, x) => s + x.s, 0), schnell = l.filter(x => x.art === 'schnell').length;
  e.push({ t: .3, sag: [bereit >= 8 ? 'start_in_10' : 'gleich'], wichtig: true });
  let t = 0, nr = 0;
  for (let i = 0; i < l.length; i++) {
    const a = l[i], lang = a.s >= 20;
    if (i > 0 || !bereit) {
      const erster = i === (bereit ? 1 : 0);
      if (a.art === 'schnell') {
        nr++;
        e.push({ t, ton: 'hoch' }, { t: t + .5, sag: lang ? ['schnell_fuer', ...dauerTeile(a.s)] : ['kurz_schnell'], wichtig: true });
        if (mehr && lang && schnell > 1) e.push({ t: t + 3, sag: nr === schnell ? ['letztes'] : ['intervall', `z${nr}`, 'von', `z${schnell}`] });
      } else {
        e.push({ t, ton: 'tief' }, { t: t + .5, sag: [erster ? 'locker_los' : a.art === 'pause' ? 'pause_traben' : lang ? 'locker' : 'kurz_locker'], wichtig: true });
      }
    }
    // Ankündigung vor dem nächsten Wechsel. Bei kurzen Abschnitten nur drei Ticks, sonst redet es ununterbrochen.
    if (i > 0 || !bereit) {
      if (a.s >= 30) e.push({ t: t + a.s - 3, sag: ['noch3'], wichtig: true });
      else if (a.s >= 8) for (const k of [3, 2, 1]) e.push({ t: t + a.s - k, ton: 'tick' });
      if (mehr && a.s >= 150) e.push({ t: t + a.s - 60, sag: ['noch1min'] });
    } else for (const k of [3, 2, 1]) e.push({ t: t + a.s - k, ton: 'tick' });
    t += a.s;
  }
  // Halbzeit, aber nie mitten in eine andere Ansage
  if (ganz - bereit >= 120) {
    let h = bereit + (ganz - bereit) / 2;
    const stoert = () => e.find(x => x.sag && x.t > h - 3.5 && x.t < h + 2);
    for (let x = stoert(); x; x = stoert()) h = x.t + 3.5;
    if (h < ganz - 6) e.push({ t: h, sag: ['halbzeit'], wichtig: true });
  }
  const minuten = Math.max(1, Math.round((ganz - bereit) / 60));
  e.push({ t: ganz, ton: 'hoch' }, { t: ganz + .5, sag: ['auslaufen'], wichtig: true });
  e.push({ t: ganz + 3.5, sag: [...anzahl(minuten, 'minute', 'min'), ...(schnell > 1 ? [...anzahl(schnell, 'intervall', 'intervalle', 'ein')] : [])], wichtig: true });
  return { e: e.sort((a, b) => a.t - b.t), dauer: ganz + 8, ende: ganz };
}

/**
 * Pause im Krafttraining. naechster: Sprachteile für den Satz danach. neueUebung: Name (Schlüssel), wenn jetzt eine andere dran ist.
 */
export function planPause({ dauer, naechster, neueUebung = null, letzter = false, mehr = false }) {
  const e = [];
  if (neueUebung) e.push({ t: .6, sag: ['naechste_uebung', neueUebung], wichtig: true });
  if (mehr && dauer >= 90) e.push({ t: dauer - 30, sag: ['noch30'] });
  if (dauer >= 20) e.push({ t: dauer - 10, sag: ['noch10'], wichtig: true });
  const satz = naechster ? [mehr && letzter ? 'letzter_satz' : 'naechster_satz', ...naechster] : [];
  if (dauer > 0) e.push({ t: dauer, ton: 'hoch' });
  if (satz.length) e.push({ t: dauer > 0 ? dauer + .55 : neueUebung ? 3.4 : .3, sag: satz, wichtig: true });
  return { e, dauer: (dauer > 0 ? dauer : 3) + 7 };
}

// ── Mischen ───────────────────────────────────────────────
const TOENE = {
  bahn: [[1175, 0, .28]], stufe: [[1175, 0, .16], [1568, .23, .2]], start: [[1568, 0, .65]], tick: [[880, 0, .09]],
  hoch: [[880, 0, .12], [1175, .15, .12], [1568, .3, .22]], tief: [[988, 0, .16], [659, .2, .26]],
};
function ton(aus, ab, art, staerke) {
  for (const [f, wann, lang] of TOENE[art]) {
    const a = ab + Math.round(wann * RATE), n = Math.round(lang * RATE), rand = .006 * RATE;
    for (let i = 0; i < n && a + i < aus.length; i++) {
      const h = Math.min(1, i / rand, (n - i) / (rand * 4));
      aus[a + i] += Math.sin(2 * Math.PI * f * i / RATE) * h * staerke;
    }
  }
}
export const LAUT = { leise: .4, mittel: .7, laut: 1 };

/**
 * Ablauf zu PCM. schnipsel: Map Schlüssel → Float32Array (16 kHz). Worte, die fehlen (eigene Übung), werden ausgelassen.
 * Gesprochenes überlappt nie: Was nicht passt, rückt nach hinten; Unwichtiges fällt dann weg.
 * Ergebnis: { pcm: Int16Array, gesagt: [{ t, ende, sag }] }
 */
export function mische(plan, schnipsel, { laut = 'laut', stimme = true, von = 0 } = {}) {
  const roh = new Float32Array(Math.ceil((plan.dauer - von) * RATE)), g = LAUT[laut] ?? 1, gesagt = [];
  let frei = 0;
  for (const x of plan.e) {
    if (x.ton) { const a = Math.round((x.t - von) * RATE); if (a >= 0) ton(roh, a, x.ton, Math.max(.45, g) * (x.ton === 'tick' ? .45 : .7)); continue; }
    if (!stimme) continue;
    const teile = x.sag.map(k => schnipsel.get(k)).filter(Boolean);
    if (!teile.length) continue;
    const start = Math.max(x.t, frei), spaet = start - x.t;
    if (spaet > 1.5 && !x.wichtig) continue;
    let p = start;
    for (const s of teile) { const a = Math.round((p - von) * RATE); for (let i = Math.max(0, -a); i < s.length && a + i < roh.length; i++) roh[a + i] += s[i] * g; p += s.length / RATE + .03; }
    frei = p + .08;
    gesagt.push({ t: start, ende: p, sag: x.sag });
  }
  const pcm = new Int16Array(roh.length);
  for (let i = 0; i < roh.length; i++) pcm[i] = Math.max(-1, Math.min(1, roh[i])) * 32767;
  return { pcm, gesagt };
}

/** 16-Bit-Mono-WAV: [Kopf, Daten], so wie `new Blob(…)` es nimmt. */
export function wav(pcm, rate = RATE) {
  const k = new DataView(new ArrayBuffer(44)), schreib = (o, s) => [...s].forEach((c, i) => k.setUint8(o + i, c.charCodeAt(0)));
  schreib(0, 'RIFF'); k.setUint32(4, 36 + pcm.byteLength, true); schreib(8, 'WAVEfmt '); k.setUint32(16, 16, true); k.setUint16(20, 1, true); k.setUint16(22, 1, true);
  k.setUint32(24, rate, true); k.setUint32(28, rate * 2, true); k.setUint16(32, 2, true); k.setUint16(34, 16, true); schreib(36, 'data'); k.setUint32(40, pcm.byteLength, true);
  return [k.buffer, pcm];
}
