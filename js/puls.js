// Pulszonen, Zeit pro Zone und die Auswertung nach einem Lauf. Reine Funktionen: laufen in der App und im Claude-Auftrag gleich.
import { uebung } from './uebungen.js';
import { angabe } from './werte.js';
import { plusTage, inMinuten } from './zeit.js';
import { klemme } from './hilfe.js';

const ANTEILE = [.6, .7, .8, .9];
export const ZONENTEXT = ['Ganz leicht', 'Locker, du kannst reden', 'Zügig', 'Hart', 'Fast alles'];
const mitte = l => { const s = [...l].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };

/**
 * Deine Zonen: { max, ruhe, grenzen:[ab Zone 2, 3, 4, 5], quelle, eigen, geschaetzt }.
 * Nach der Herzfrequenzreserve (Höchstpuls minus Ruhepuls). Höchstpuls: selbst eingetragen, sonst gemessen, sonst 208 − 0,7 × Alter
 * (Cicone 2019: bei Jugendlichen deutlich näher dran als 220 − Alter). Eigene Grenzen gehen vor.
 */
export function zonen({ koerper, tage = {}, einheiten = [], sport = [], heute }) {
  const ab = plusTage(heute, -30), rp = Object.entries(tage).filter(([t, x]) => t > ab && x?.ruhepuls > 25 && x.ruhepuls < 110).map(([, x]) => x.ruhepuls);
  const ruhe = rp.length >= 5 ? Math.round(mitte(rp)) : 60, jahr = angabe(koerper, 'geburtsjahr'), fest = angabe(koerper, 'maxpuls');
  const gemessen = Math.max(0, ...[...einheiten, ...sport].filter(e => e.datum > plusTage(heute, -365)).flatMap(e => e.uhr ?? []).map(w => w.hoch ?? 0).filter(h => h <= 220));
  const alter = jahr ? klemme(Number(heute.slice(0, 4)) - jahr, 8, 90) : null, formel = alter ? Math.round(208 - .7 * alter) : 195;
  const max = fest ?? Math.max(formel, gemessen), eigen = angabe(koerper, 'zonen');
  const g = Array.isArray(eigen) && eigen.length === 4 ? eigen : ANTEILE.map(a => Math.round(ruhe + a * (max - ruhe)));
  return { max, ruhe, grenzen: g, eigen: g === eigen, geschaetzt: fest == null && gemessen <= formel, quelle: fest != null ? 'dein eigener Wert' : gemessen > formel ? 'höchster Wert deiner Uhr' : alter ? 'geschätzt aus dem Alter' : 'grob geschätzt, trag dein Geburtsjahr ein', ruheQuelle: rp.length >= 5 ? 'aus Athlytic' : 'angenommen' };
}
export const zoneVon = (z, puls) => z.grenzen.filter(g => puls >= g).length + 1;
/** { von, bis } in Schlägen pro Minute. Zone 1 hat keinen Anfang, Zone 5 kein Ende. */
export const bereich = (z, nr, bis = nr) => ({ von: nr > 1 ? z.grenzen[nr - 2] : null, bis: bis < 5 ? z.grenzen[bis - 1] - 1 : null });
/** „Zone 2: 135–150“, „Zone 4–5: ab 172“ */
export function zoneText(z, ziel) {
  if (!ziel) return '';
  const b = bereich(z, ziel.nr, ziel.bis); return `Zone ${ziel.bis > ziel.nr ? `${ziel.nr}–${ziel.bis}` : ziel.nr}: ${b.von == null ? `bis ${b.bis}` : b.bis == null ? `ab ${b.von}` : `${b.von}–${b.bis}`}`;
}
/** Zielzone einer Übung im Plan: { nr, bis, hart } oder null. Bei kurzen Sprints hinkt der Puls hinterher, da zählt das Tempo. */
export function zielZone(x) {
  const u = uebung(x?.uebung); if (u.gruppe !== 'Ausdauer' || u.id === 'sprints') return null;
  const nr = x.zone >= 1 && x.zone <= 5 ? x.zone : u.hart ? 4 : 2; return { nr, bis: nr >= 4 ? 5 : nr, hart: nr >= 4 };
}
/** Vorgabe in Worten: „Zone 2: 135–150 · 6 km · 6:30 /km“ */
export const vorgabe = (z, x) => [zoneText(z, zielZone(x)), x?.km && `${kommazahl(x.km)} km`, x?.tempo && `${x.tempo} /km`].filter(Boolean).join(' · ');
const kommazahl = x => (Math.round(x * 10) / 10).toLocaleString('de-DE');

/** Puls je Minute für ein Training aus den Messblöcken des Kurzbefehls: ergänzt hf, puls, hoch, km. bloecke: [{ datum, start, hf:[…], m:[…] }] */
export function mitPuls(liste, bloecke = []) {
  for (const [t, l] of Object.entries(liste)) for (const w of l) {
    const hier = bloecke.filter(b => b.datum === t); if (!hier.length) continue;
    // Ohne Uhrzeit (Athlytic gibt sie nicht immer mit) zählt der Block mit der passenden Länge, wenn es genau einen gibt
    if (!w.start) { const p = hier.filter(b => Math.abs(b.hf.length - w.min) <= Math.max(4, w.min * .15)); if (p.length === 1 && !l.some(y => y !== w && y.start === p[0].start)) w.start = p[0].start; else continue; }
    const a = inMinuten(w.start), hf = Array(w.min).fill(0), m = Array(w.min).fill(0); let strecke = 0;
    for (const b of hier) { const v = inMinuten(b.start); b.hf.forEach((x, i) => { const j = v + i - a; if (j >= 0 && j < w.min) { hf[j] = x || hf[j]; m[j] = b.m?.[i] ?? m[j]; } }); }
    strecke = m.reduce((s, x) => s + x, 0); const da = hf.filter(Boolean); if (da.length < Math.min(10, w.min * .5)) continue;
    Object.assign(w, { hf, ...(m.some(Boolean) && { m }), hoch: Math.max(...da), puls: w.puls ?? Math.round(da.reduce((s, x) => s + x, 0) / da.length), ...(!w.km && w.art === 'lauf' && strecke > 500 && { km: Math.round(strecke / 10) / 100 }) });
  }
  return liste;
}
/** Minuten je Zone: [Zone 1, …, Zone 5] */
export const zeitInZonen = (hf, z) => hf.filter(Boolean).reduce((a, p) => { a[zoneVon(z, p) - 1]++; return a; }, [0, 0, 0, 0, 0]);
export const tempoText = s => `${Math.floor(Math.round(s) / 60)}:${String(Math.round(s) % 60).padStart(2, '0')}`;

/**
 * Auswertung eines Laufs: { ziel, min, km, tempo (s/km), puls, hoch, zeit, prozent, drueber, drunter, stufe, kurz, tipp } oder null (kein Lauf).
 * stufe: 'gut' | 'schnell' | 'langsam' | null (ohne Pulswerte)
 */
export function laufAuswertung(e, z) {
  const x = (e?.uebungen ?? []).find(y => uebung(y.uebung).gruppe === 'Ausdauer'); if (!x) return null;
  const u = uebung(x.uebung), soll = { ...x, ...e.soll }, ziel = zielZone(soll), uhr = e.uhr ?? [], hf = uhr.flatMap(w => w.hf ?? []), min = uhr.reduce((s, w) => s + w.min, 0) || e.min || 0, km = uhr.reduce((s, w) => s + (w.km ?? 0), 0) || null;
  const mp = uhr.filter(w => w.puls), puls = mp.length ? Math.round(mp.reduce((s, w) => s + w.puls * w.min, 0) / mp.reduce((s, w) => s + w.min, 0)) : null;
  const aus = { ziel, min, km, tempo: km && min ? min * 60 / km : null, puls, hoch: Math.max(0, ...uhr.map(w => w.hoch ?? 0)) || null, zeit: hf.some(Boolean) ? zeitInZonen(hf, z) : null, soll, stufe: null, kurz: '', tipp: '' };
  if (!ziel) return { ...aus, tipp: puls ? 'Bei kurzen Sprints zählt das Tempo, nicht der Puls.' : '' };
  const b = bereich(z, ziel.nr, ziel.bis), name = zoneText(z, ziel).split(':')[0];
  if (!aus.zeit) {
    if (!puls) return aus;
    if (ziel.hart) return { ...aus, kurz: `Puls im Schnitt ${puls}` };
    const s = b.bis != null && puls > b.bis ? 'schnell' : b.von != null && puls < b.von ? 'langsam' : 'gut';
    return { ...aus, stufe: s, kurz: `Im Schnitt ${puls}, Ziel war ${zoneText(z, ziel)}`, tipp: s === 'schnell' ? 'Lauf nächstes Mal langsamer an und mach Gehpausen, wenn der Puls steigt.' : s === 'langsam' ? 'Da ist noch etwas Luft, du darfst etwas schneller laufen.' : 'Genau richtig.' };
  }
  if (ziel.hart) {
    const hart = aus.zeit.slice(ziel.nr - 1).reduce((s, n) => s + n, 0), schnell = Math.max(1, x.saetze.filter(s => s.art !== 'w').reduce((s, y) => s + y.wdh, 0) / 60), gut = hart >= schnell * .5;
    return { ...aus, prozent: Math.min(100, Math.round(hart / schnell * 100)), stufe: u.hart ? (gut ? 'gut' : 'langsam') : null, kurz: `${hart} Min in ${name}, ${Math.round(schnell)} Min waren schnell geplant`, tipp: gut ? 'Passt. Halte beim nächsten Mal alle Runden gleich schnell.' : 'Die schnellen Teile dürfen schneller sein. Der Puls braucht etwa zwei Minuten, bis er oben ist, also nicht bremsen.' };
  }
  // Die ersten Minuten steigt der Puls erst, die zählen für „zu langsam“ nicht mit
  const l = hf.map((p, i) => ({ p, i })).filter(y => y.p && (y.i >= 3 || hf.length < 12)), hoch = l.filter(y => b.bis != null && y.p > b.bis), tief = l.filter(y => b.von != null && y.p < b.von), n = l.length || 1, drin = n - hoch.length - tief.length;
  const prozent = Math.round(drin / n * 100), stufe = hoch.length / n > .2 ? 'schnell' : tief.length / n > .5 ? 'langsam' : 'gut', tempo = d => (aus.tempo ? `, etwa ${tempoText(aus.tempo + d)} pro km` : '');
  const kurz = `${prozent} % in ${name}${hoch.length >= Math.max(2, tief.length) ? `, ${hoch.length} Min zu schnell` : tief.length >= 3 ? `, ${tief.length} Min darunter` : ''}`;
  let tipp;
  if (stufe === 'schnell') {
    const frueh = l.slice(0, Math.ceil(n / 3)), anteilFrueh = frueh.filter(y => hoch.includes(y)).length / frueh.length, erst = l.find((y, j) => hoch.includes(y) && hoch.includes(l[j + 1] ?? y))?.i ?? hoch[0].i;
    tipp = hoch.length / n > .6 ? `Lauf deutlich langsamer${tempo(45)}. Geh jedes Mal eine Minute, wenn der Puls über ${b.bis} steigt.` : anteilFrueh > .3 ? `Fang langsamer an${tempo(20)}. In den ersten zehn Minuten soll es sich zu leicht anfühlen.` : `Ab Minute ${erst + 1} war der Puls zu hoch. Geh dann eine Minute, bis er wieder unter ${b.bis} ist.`;
  } else tipp = stufe === 'langsam' ? `Da ist Luft. Du darfst etwas schneller laufen${tempo(-15)}.` : 'Genau richtig. Nächstes Mal gern fünf Minuten länger im gleichen Tempo.';
  return { ...aus, prozent, drueber: hoch.length, drunter: tief.length, stufe, kurz, tipp };
}
/** Letzter lockerer Lauf mit Auswertung, für den Hinweis vor dem nächsten. */
export function letzterLauf(einheiten, z, heute) {
  for (const e of [...einheiten].filter(x => x.datum <= heute && x.datum > plusTage(heute, -28)).sort((a, b) => b.datum.localeCompare(a.datum))) { const a = laufAuswertung(e, z); if (a?.stufe && !a.ziel.hart) return { ...a, datum: e.datum }; }
  return null;
}
/** Meter pro Herzschlag bei lockeren Läufen: steigt das, wirst du ausdauernder. [{ datum, wert }] */
export const laufWirkung = einheiten => einheiten.flatMap(e => { const x = (e.uebungen ?? []).find(y => uebung(y.uebung).gruppe === 'Ausdauer'); if (!x || uebung(x.uebung).id !== 'laufen') return []; return (e.uhr ?? []).filter(w => w.km && w.puls && w.min >= 15 && w.art === 'lauf').map(w => ({ datum: e.datum, wert: Math.round(w.km * 1000 / (w.min * w.puls) * 100) / 100 })); }).sort((a, b) => a.datum.localeCompare(b.datum));
