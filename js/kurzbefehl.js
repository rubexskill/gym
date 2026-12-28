// Nimmt die Trainings vom iPhone-Kurzbefehl an, verschlüsselt sie auf dem iPhone mit dem Gym-Schlüssel und legt sie in gym-daten/uhr.json.
// Kein Modul und alles ohne Warten (synchron): Die Aktion in Kurzbefehle liest die Seite, sobald sie geladen ist.
// Schlüssel und Werte stehen hinter dem # der Adresse. Diesen Teil schickt kein Browser an den Server. Verschlüsselung und Datumslesen wie im Dashboard.
(() => {
  'use strict';
  const BEHALTEN = 60, DATEI = 'uhr', ZUSATZ = 'gym-daten/uhr';

  // ── AES-256-GCM, dasselbe Format wie Web Crypto (js/tresor.js) ──
  const S = new Uint8Array(256);
  for (let p = 1, q = 1, i = 0; i < 255; i++) {
    p = (p ^ (p << 1) ^ (p & 128 ? 0x11B : 0)) & 255;
    q ^= q << 1; q ^= q << 2; q ^= q << 4; q &= 255; if (q & 128) q ^= 9;
    const r = n => ((q << n) | (q >> (8 - n))) & 255;
    S[p] = q ^ r(1) ^ r(2) ^ r(3) ^ r(4) ^ 0x63;
  }
  S[0] = 0x63;
  const mal2 = b => ((b << 1) ^ (b & 128 ? 0x1B : 0)) & 255;

  function rundenschluessel(k) {
    const w = new Uint8Array(240); w.set(k);
    for (let i = 32, rc = 1; i < 240; i += 4) {
      let t = [w[i - 4], w[i - 3], w[i - 2], w[i - 1]];
      if (i % 32 === 0) { t = [S[t[1]] ^ rc, S[t[2]], S[t[3]], S[t[0]]]; rc = mal2(rc); }
      else if (i % 32 === 16) t = t.map(x => S[x]);
      for (let j = 0; j < 4; j++) w[i + j] = w[i - 32 + j] ^ t[j];
    }
    return w;
  }
  function block(w, ein) {
    let s = ein.map((b, i) => b ^ w[i]);
    for (let r = 1; r <= 14; r++) {
      const n = new Uint8Array(16);
      for (let i = 0; i < 16; i++) n[i] = S[s[(i + 4 * (i % 4)) % 16]];
      if (r < 14) for (let c = 0; c < 16; c += 4) {
        const [a, b, d, e] = [n[c], n[c + 1], n[c + 2], n[c + 3]], x = a ^ b ^ d ^ e;
        n[c] = a ^ x ^ mal2(a ^ b); n[c + 1] = b ^ x ^ mal2(b ^ d); n[c + 2] = d ^ x ^ mal2(d ^ e); n[c + 3] = e ^ x ^ mal2(e ^ a);
      }
      for (let i = 0; i < 16; i++) n[i] ^= w[16 * r + i];
      s = n;
    }
    return s;
  }
  function ghash(h, teile) {
    const H = new DataView(h.buffer, h.byteOffset, 16), h4 = [0, 4, 8, 12].map(i => H.getUint32(i));
    let y = [0, 0, 0, 0];
    for (const t of teile) for (let i = 0; i < t.length; i += 16) {
      for (let j = 0; j < 16 && i + j < t.length; j++) y[j >> 2] ^= t[i + j] << (24 - 8 * (j % 4));
      const z = [0, 0, 0, 0], v = [...h4];
      for (let b = 0; b < 128; b++) {
        if ((y[b >> 5] >>> (31 - (b & 31))) & 1) for (let j = 0; j < 4; j++) z[j] ^= v[j];
        const letztes = v[3] & 1;
        for (let j = 3; j > 0; j--) v[j] = (v[j] >>> 1) | (v[j - 1] << 31);
        v[0] = (v[0] >>> 1) ^ (letztes ? 0xE1000000 : 0);
      }
      y = z;
    }
    const aus = new Uint8Array(16), d = new DataView(aus.buffer);
    y.forEach((x, i) => d.setUint32(4 * i, x >>> 0));
    return aus;
  }
  function gcm(schluessel, iv, daten, zusatz, richtung) {
    const w = rundenschluessel(schluessel), h = block(w, new Uint8Array(16)), z = new Uint8Array(16), zd = new DataView(z.buffer);
    z.set(iv); zd.setUint32(12, 1);
    const anfang = block(w, z), aus = new Uint8Array(daten.length);
    for (let i = 0; i < daten.length; i += 16) {
      zd.setUint32(12, 2 + i / 16);
      const k = block(w, z);
      for (let j = 0; j < 16 && i + j < daten.length; j++) aus[i + j] = daten[i + j] ^ k[j];
    }
    const laenge = new Uint8Array(16), l = new DataView(laenge.buffer);
    l.setUint32(4, zusatz.length * 8); l.setUint32(12, daten.length * 8);
    const siegel = ghash(h, [zusatz, richtung === 'zu' ? aus : daten, laenge]).map((b, i) => b ^ anfang[i]);
    return { aus, siegel };
  }

  const bytes = s => new TextEncoder().encode(s), text = b => new TextDecoder().decode(b);
  const zu64 = b => { let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
  const von64 = s => Uint8Array.from(atob(s.replace(/\s/g, '').replace(/-/g, '+').replace(/_/g, '/')), z => z.charCodeAt(0));

  function verschluessle(schluessel, objekt) {
    const iv = crypto.getRandomValues(new Uint8Array(12)), { aus, siegel } = gcm(von64(schluessel), iv, bytes(JSON.stringify(objekt)), bytes(ZUSATZ), 'zu');
    const alles = new Uint8Array(aus.length + 16); alles.set(aus); alles.set(siegel, aus.length);
    return { hinweis: 'Verschlüsselt mit dem Gym-Passwort.', verschluesselt: 1, iv: zu64(iv), daten: zu64(alles) };
  }
  function entschluessle(schluessel, huelle) {
    const alles = von64(huelle.daten), daten = alles.slice(0, -16), { aus, siegel } = gcm(von64(schluessel), von64(huelle.iv), daten, bytes(ZUSATZ), 'auf');
    let falsch = 0;
    for (let i = 0; i < 16; i++) falsch |= siegel[i] ^ alles[alles.length - 16 + i];
    if (falsch) throw new Error('passwort');
    return JSON.parse(text(aus));
  }

  // ── Zahlen, Zeiten, Daten so lesen, wie iOS sie schreibt ──
  /** „8.432“, „1.012,5 kcal“, „512.34“ → Zahl */
  function zahl(s) {
    if (typeof s === 'number') return Number.isFinite(s) ? s : null;
    let t = /-?\d[\d.,'’\u00a0\u202f ]*/.exec(String(s ?? ''))?.[0].replace(/['’\u00a0\u202f ]/g, '').replace(/[.,]+$/, '');
    if (!t) return null;
    if (t.includes(',') && t.includes('.')) t = t.lastIndexOf(',') > t.lastIndexOf('.') ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    else t = t.replace(',', '.');
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }
  const zeilen = s => String(s ?? '').split(/\r?\n/).map(z => z.trim()).filter(Boolean);
  const zz = n => String(n).padStart(2, '0');
  const tag = d => `${d.getFullYear()}-${zz(d.getMonth() + 1)}-${zz(d.getDate())}`;
  const MONATE = ['jan', 'feb', 'mär|mar|mrz', 'apr', 'mai|may', 'jun', 'jul', 'aug', 'sep', 'okt|oct', 'nov', 'dez|dec'];

  /** „26. Dez. 2026 um 23:14“, „26.12.26, 23:14“, „2026-12-26T23:14:00+01:00“ → Date */
  function zeitpunkt(s) {
    const t = String(s).trim();
    if (/^\d{4}-\d\d-\d\dT/.test(t)) { const d = new Date(t.replace(/([+-]\d\d)(\d\d)$/, '$1:$2')); return Number.isNaN(+d) ? null : d; }
    const u = /(\d{1,2}):(\d\d)(?::\d\d)?\s*([ap]m)?/i.exec(t);
    if (!u) return null;
    let h = +u[1]; if (u[3]) h = h % 12 + (/p/i.test(u[3]) ? 12 : 0);
    const rest = t.replace(u[0], ' ');
    let m = /(\d{4})-(\d\d)-(\d\d)/.exec(rest), j, mo, d;
    if (m) [j, mo, d] = [+m[1], +m[2], +m[3]];
    else if ((m = /(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{2,4})/.exec(rest))) [d, mo, j] = [+m[1], +m[2], +m[3]];
    else if ((m = /(\d{1,2})\.?\s+([a-zäöü]{3,})\.?,?\s+(\d{4})/i.exec(rest))) [d, mo, j] = [+m[1], monat(m[2]), +m[3]];
    else if ((m = /([a-zäöü]{3,})\.?\s+(\d{1,2}),?\s+(\d{4})/i.exec(rest))) [d, mo, j] = [+m[2], monat(m[1]), +m[3]];
    if (!mo) return null;
    return new Date(j < 100 ? 2000 + j : j, mo - 1, d, h, +u[2]);
  }
  const monat = s => MONATE.findIndex(m => new RegExp('^(' + m + ')', 'i').test(s)) + 1;

  /** „0:42:10“, „42 Min.“, „1 Std. 5 Min.“, „42:10“ → Minuten */
  function minuten(s) {
    let m = /^(\d{1,2}):(\d\d):(\d\d)$/.exec(s); if (m) return +m[1] * 60 + +m[2] + m[3] / 60;
    if ((m = /^(\d{1,3}):(\d\d)$/.exec(s))) return +m[1] + m[2] / 60;
    if (!/\d\s*(h\b|std|stund|hour|hr|min|sek|sec|s\b)/i.test(s)) return null;
    const t = re => { const x = re.exec(s); return x ? zahl(x[1]) : 0; };
    return t(/([\d.,]+)\s*(?:h\b|std|stund|hour|hr)/i) * 60 + t(/([\d.,]+)\s*min/i) + t(/([\d.,]+)\s*(?:sek|sec|s\b)/i) / 60;
  }
  /** Ein Training je Zeile, Angaben mit | getrennt. Die Reihenfolge ist egal, erkannt wird an der Einheit. Was fehlt, bleibt weg. */
  function lies(t) {
    const aus = [];
    for (const z of zeilen(t)) {
      if (!z.includes('|')) continue;
      const x = { art: '' }, zeiten = [];
      for (const roh of z.split('|')) {
        const f = roh.replace(/\u00a0|\u202f/g, ' ').trim(); if (!f) continue;
        const wann = zeitpunkt(f); if (wann) { zeiten.push(wann); continue; }
        const min = minuten(f), n = zahl(f);
        if (/(kcal|kal\b|cal\b)/i.test(f) && n) x.kcal = Math.round(n); else if (/kj/i.test(f) && n) x.kcal = Math.round(n / 4.184);
        else if (/(schläge|bpm|count|\/\s*min)/i.test(f) && n) x.puls = Math.round(n);
        else if (/\d\s*km\b/i.test(f)) x.km = Math.round(n * 100) / 100; else if (/\d\s*m\b/i.test(f)) x.km = Math.round(n / 10) / 100; else if (/\d\s*mi\b/i.test(f)) x.km = Math.round(n * 160.9) / 100;
        else if (min) x.min = Math.round(min); else if (!/^[\d.,\s]+$/.test(f) && !x.art) x.art = f.slice(0, 60);
      }
      zeiten.sort((a, b) => a - b);
      if (!x.min && zeiten[1]) x.min = Math.round((zeiten[1] - zeiten[0]) / 6e4);
      if (!x.art || !zeiten[0] || !(x.min > 0 && x.min < 1000)) continue;
      const w = zeiten[0]; aus.push({ datum: tag(w), start: `${zz(w.getHours())}:${zz(w.getMinutes())}`, ...x });
    }
    return aus;
  }
  /** Alte und neue zusammen. Dasselbe Training (Tag und Beginn) kommt nur einmal vor. */
  function fuege(alt, neu) {
    const m = new Map((alt?.trainings ?? []).map(x => [x.datum + x.start, x]));
    for (const x of neu) m.set(x.datum + x.start, { ...m.get(x.datum + x.start), ...x });
    return { trainings: [...m.values()].sort((a, b) => (a.datum + a.start).localeCompare(b.datum + b.start)).slice(-BEHALTEN) };
  }

  // ── Messungen: Puls und Strecke je Minute, dazu Tageswerte ──
  const KOEPFE = [['puls', /^(puls|herzfrequenz|heart ?rate)\s*:?$/i], ['strecke', /^(strecke|distanz|distance|geh.*laufstrecke)\s*:?$/i], ['vo2max', /^(vo[2₂] ?max|cardio.?fitness)\s*:?$/i], ['gewicht', /^(gewicht|k(ö|oe)rpergewicht|weight)\s*:?$/i]];
  const GRENZE = { puls: [30, 230], strecke: [0, 1], vo2max: [15, 90], gewicht: [30, 200] };
  /** Abschnitte mit Überschrift. Darin entweder „Zeit | Wert“ je Zeile oder erst alle Zeiten, dann alle Werte. → { puls: [{ d, w }], … } */
  function messungen(t) {
    const aus = {}; let k = null, zeiten = [], werte = [];
    const zu = () => { if (k && zeiten.length === werte.length) for (let i = 0; i < zeiten.length; i++) if (zeiten[i] && werte[i] != null && werte[i] >= GRENZE[k][0] && werte[i] <= GRENZE[k][1]) (aus[k] ??= []).push({ d: zeiten[i], w: werte[i] }); zeiten = []; werte = []; };
    const wert = s => { const n = zahl(s); return n == null ? null : k === 'strecke' ? (/\d\s*m\b/i.test(s) ? n / 1000 : /\d\s*mi\b/i.test(s) ? n * 1.609 : n) : k === 'gewicht' && /lb|pfund/i.test(s) ? n * .4536 : n; };
    for (const z of zeilen(t)) {
      const kopf = KOEPFE.find(([, r]) => r.test(z)); if (kopf) { zu(); k = kopf[0]; continue; }
      if (!k) continue;
      const [a, b] = z.split('|').map(x => x.trim()), wann = zeitpunkt(a);
      if (wann) { zeiten.push(wann); if (b) werte.push(wert(b)); } else werte.push(wert(z));
    }
    zu(); return aus;
  }
  const uhrzeit = m => `${zz(Math.floor(m / 60))}:${zz(m % 60)}`, vonUhrzeit = s => +s.slice(0, 2) * 60 + +s.slice(3);
  /** Nur Zeiten mit dichtem Puls bleiben: So misst die Uhr beim Training. Den Rest des Tages speichern wir nicht. */
  function bloecke(m, alt = []) {
    const tage = {}, dazu = (t, min) => ((tage[t] ??= {})[min] ??= { p: [], m: 0 });
    for (const b of alt) { const v = vonUhrzeit(b.start); b.hf.forEach((x, i) => { if (x) { const y = dazu(b.datum, v + i); y.alt = x; y.altM = b.m?.[i] ?? 0; } }); }
    for (const { d, w } of m.puls ?? []) dazu(tag(d), d.getHours() * 60 + d.getMinutes()).p.push(w);
    for (const { d, w } of m.strecke ?? []) { const y = tage[tag(d)]?.[d.getHours() * 60 + d.getMinutes()]; if (y) y.m += w * 1000; }
    const aus = [];
    for (const [t, l] of Object.entries(tage)) {
      const min = Object.keys(l).map(Number).sort((a, b) => a - b); let von = 0;
      for (let i = 1; i <= min.length; i++) if (i === min.length || min[i] - min[i - 1] > 3) {
        const g = min.slice(von, i), n = g.at(-1) - g[0] + 1; von = i; if (g.length < 10 || g.length < n * .5) continue;
        const hf = Array(n).fill(0), me = Array(n).fill(0); for (const x of g) { const y = l[x]; hf[x - g[0]] = y.p.length ? Math.round(y.p.reduce((a, b) => a + b, 0) / y.p.length) : y.alt; me[x - g[0]] = Math.round(y.m || y.altM || 0); }
        aus.push({ datum: t, start: uhrzeit(g[0]), hf, ...(me.some(Boolean) && { m: me }) });
      }
    }
    return aus.sort((a, b) => (a.datum + a.start).localeCompare(b.datum + b.start)).slice(-30);
  }
  /** Gewicht und VO₂max: der letzte Wert je Tag. */
  function tageswerte(m, alt = []) {
    const l = new Map(alt.map(x => [x.art + x.datum, x]));
    for (const art of ['vo2max', 'gewicht']) for (const { d, w } of [...(m[art] ?? [])].sort((a, b) => a.d - b.d)) l.set(art + tag(d), { art, datum: tag(d), wert: Math.round(w * 10) / 10 });
    return [...l.values()].sort((a, b) => (a.datum + a.art).localeCompare(b.datum + b.art)).slice(-120);
  }
  function zusammen(alt, neu) {
    const b = bloecke(neu.m, alt?.bloecke), w = tageswerte(neu.m, alt?.werte);
    return { ...fuege(alt, neu.trainings), ...((b.length || alt?.bloecke) && { bloecke: b }), ...((w.length || alt?.werte) && { werte: w }) };
  }

  // ── In die Zentrale legen ──
  function frage(methode, pfad, token, daten) {
    const r = new XMLHttpRequest();
    r.open(methode, 'https://api.github.com' + pfad, false);
    r.setRequestHeader('Accept', 'application/vnd.github+json');
    r.setRequestHeader('Authorization', 'Bearer ' + token);
    if (daten) r.setRequestHeader('Content-Type', 'application/json');
    r.send(daten ? JSON.stringify(daten) : null);
    let j = null; try { j = JSON.parse(r.responseText); } catch { /* leer */ }
    return { status: r.status, j };
  }
  function lege(z, neu) {
    const pfad = `/repos/${z.r}/contents/gym-daten/${DATEI}.json`;
    for (let i = 0; i < 4; i++) {
      const a = frage('GET', `${pfad}?ref=${encodeURIComponent(z.z)}&t=${Date.now()}`, z.t);
      if (a.status !== 200 && a.status !== 404) throw new Error('github' + a.status);
      const alt = a.status === 200 ? entschluessle(z.s, JSON.parse(text(von64(a.j.content)))) : null, ganz = zusammen(alt, neu);
      if (alt && JSON.stringify(alt) === JSON.stringify(ganz)) return false;     // nichts Neues: kein Commit
      const p = frage('PUT', pfad, z.t, { message: 'Gym: Trainings von der Uhr (verschlüsselt)', content: zu64(bytes(JSON.stringify(verschluessle(z.s, ganz), null, 2) + '\n')), branch: z.z, ...(a.status === 200 && { sha: a.j.sha }) });
      if (p.status === 200 || p.status === 201) return true;
      if (p.status !== 409 && p.status !== 422) throw new Error('github' + p.status);
    }
    throw new Error('github409');
  }
  const FEHLER = {
    passwort: 'Das Gym-Passwort passt nicht. Kopiere in der Gym-App die Adresse neu und setz sie im Kurzbefehl ein.',
    adresse: 'Die Adresse ist nicht vollständig. Kopiere sie in der Gym-App neu und setz sie im Kurzbefehl ein.',
    github401: 'Der GitHub-Schlüssel ist abgelaufen. Trag in der Gym-App einen neuen ein und kopiere die Adresse neu.',
    github403: 'Der GitHub-Schlüssel darf hier nicht schreiben.',
    github404: 'Die Zentrale ist mit diesem Schlüssel nicht erreichbar.',
    github409: 'Gerade schreibt ein anderes Gerät. Versuch es gleich noch einmal.',
  };
  function los(hash) {
    try {
      const i = hash.indexOf('~'), code = hash.slice(1, i < 0 ? undefined : i);
      let z;
      try { z = JSON.parse(text(von64(code))); } catch { throw new Error('adresse'); }
      if (!z?.t || !z.s || !/^[\w.-]+\/[\w.-]+$/.test(z.r ?? '') || !z.z) throw new Error('adresse');
      let t = i < 0 ? '' : hash.slice(i + 1);
      try { t = decodeURIComponent(t); } catch { /* war nicht codiert */ }
      const neu = lies(t.split(/\r?\n/).filter((_, i, l) => !l.slice(0, i + 1).some(z => KOEPFE.some(([, r]) => r.test(z.trim())))).join('\n')), m = messungen(t);
      if (!neu.length && !Object.keys(m).length) return `✗ Nichts erkannt. ${t.trim() ? 'Prüf, ob über jedem Block die Überschrift steht (Puls, Strecke, VO2max, Gewicht) und darunter gleich viele Daten und Werte.' : 'War das iPhone gesperrt? Sonst prüfe, ob Kurzbefehle Health lesen darf.'}`;
      const anders = lege(z, { trainings: neu, m }), l = neu.at(-1), bl = bloecke(m).length;
      return `✓ ${anders ? 'Verschlüsselt angekommen' : 'Schon da'}: ${[neu.length && `${neu.length} ${neu.length === 1 ? 'Training' : 'Trainings'}`, m.puls && `Puls (${bl} ${bl === 1 ? 'Training' : 'Trainings'} erkannt)`, m.strecke && 'Strecke', m.vo2max && 'VO₂max', m.gewicht && 'Gewicht'].filter(Boolean).join(', ')}${l ? `\nZuletzt: ${l.art}, ${l.min} Min${l.km ? `, ${String(l.km).replace('.', ',')} km` : ''}` : ''}`;
    } catch (e) { return '✗ ' + (FEHLER[e.message] ?? 'Keine Verbindung zu GitHub. Beim nächsten Mal klappt es wieder.'); }
  }

  globalThis.GymKurzbefehl = { verschluessle, entschluessle, lies, fuege, messungen, bloecke, zusammen, los };
  const aus = globalThis.document?.getElementById('aus');
  if (aus) {
    const h = location.hash;
    history.replaceState(null, '', location.pathname);   // Schlüssel nicht im Verlauf stehen lassen
    aus.textContent = los(h);
  }
})();
