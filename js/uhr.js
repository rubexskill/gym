// Trainings von der Apple Watch: aus der Athlytic-Kopie und aus dem eigenen Kurzbefehl (gym-daten/uhr.json) in den Trainingstagebuch-Eintrag.
// Oben reine Funktionen, unten die Anbindung. Alles bleibt auf dem Gerät und geht nur verschlüsselt in die Zentrale.
import { plusTage, inMinuten } from './zeit.js';
import { uebung, istAusdauer } from './uebungen.js';
import { klemme } from './hilfe.js';

const zahl = x => (typeof x === 'number' && Number.isFinite(x) && x > 0 ? x : null);
const TAGE = 7, TAGE_LAUF = 365, NAH = 20;

/** Was hat die Uhr aufgezeichnet? 'kraft' | 'lauf' | 'rad' | 'hockey' | null (zählt hier nicht) */
export const artVon = t => {
  const s = String(t ?? '').toLowerCase();
  return /hockey/.test(s) ? 'hockey' : /kraft|strength|weight|gewicht|core|rumpf/.test(s) ? 'kraft' : /lauf|run|jog/.test(s) ? 'lauf' : /\brad|rad(fahren|sport)|cycl|bik/.test(s) ? 'rad' : null;
};

/** Beide Quellen zu einer Liste je Tag, ohne Doppelte: { datum: [{ start, min, art, km, kcal, puls, last }] } */
export function sammle(athlytic = {}, uhr = []) {
  const aus = {}, dazu = (datum, x) => {
    const art = artVon(x.art), min = zahl(x.min); if (!art || !min || min < 5 || min > 600) return;
    const l = aus[datum] ??= [], m = inMinuten(x.start), da = l.find(y => y.art === art && (m != null && y.start ? Math.abs(inMinuten(y.start) - m) <= NAH : Math.abs(y.min - min) <= 5));
    const neu = Object.fromEntries(Object.entries({ start: x.start || null, min: Math.round(min), art, km: zahl(x.km), kcal: zahl(x.kcal), puls: zahl(x.puls), last: zahl(x.last) }).filter(([, v]) => v != null));
    if (da) Object.assign(da, { ...neu, ...da }); else l.push(neu);
  };
  for (const x of Array.isArray(uhr) ? uhr : []) if (x?.datum) dazu(x.datum, x);
  for (const [d, t] of Object.entries(athlytic ?? {})) if (Array.isArray(t?.trainings)) for (const x of t.trainings) if (x) dazu(d, x);
  for (const l of Object.values(aus)) l.sort((a, b) => (a.start ?? '').localeCompare(b.start ?? ''));
  return aus;
}

/** Ein Lauf zur Hockey-Zeit ist Hockey: dann gehört er zu diesem Sport-Eintrag, sonst null. */
export function hockeyZeit(w, sport, laufGeplant = false) {
  const l = sport.filter(s => s.art === 'Hockey' || s.spiel); if (!l.length) return null;
  if (w.art === 'hockey') return l[0];
  if (w.art !== 'lauf') return null;
  const a = inMinuten(w.start);
  if (a == null) return laufGeplant ? null : l[0];
  return l.find(s => { const von = inMinuten(s.zeit); return von == null ? w.min >= 40 && !laufGeplant : a < von + (s.min ?? 90) + 15 && a + w.min > von - 15 && a > von - 75; }) ?? null;
}

const summe = l => l.reduce((s, x) => s + x.min, 0);
const FELDER = ['start', 'min', 'art', 'km', 'kcal', 'puls', 'last', 'hoch', 'hf', 'm'], geordnet = x => Object.fromEntries(FELDER.filter(k => x[k] != null).map(k => [k, x[k]]));
const passt = (a, b) => (a.start && b.start ? Math.abs(inMinuten(a.start) - inMinuten(b.start)) <= NAH : Math.abs(a.min - b.min) <= 5);
/** Neue Angaben dazu, Vorhandenes bleibt. Nur eine vollständigere Pulsreihe ersetzt eine kürzere. So kommen zwei Geräte mit verschiedenem Stand auf dasselbe Ergebnis. */
const fuege = (alt = [], neu) => { const l = alt.map(x => ({ ...x })); for (const w of neu) { const d = l.find(x => passt(x, w)); if (d) { const mehr = (w.hf?.filter(Boolean).length ?? 0) > (d.hf?.filter(Boolean).length ?? 0); Object.assign(d, { ...w, ...d }, mehr && { hf: w.hf, hoch: w.hoch, puls: w.puls, km: Math.max(w.km ?? 0, d.km ?? 0) || null }); } else l.push({ ...w }); } return l.sort((a, b) => (a.start ?? '').localeCompare(b.start ?? '')).map(geordnet); };
/** Vorgabe aus dem Plan, die nach dem Lauf verglichen wird */
export const sollVon = x => Object.fromEntries(['uebung', 'zone', 'km', 'tempo'].filter(k => x?.[k] != null).map(k => [k, x[k]]));
const gleich = (a, b) => JSON.stringify(a) === JSON.stringify(b);
/**
 * Was ist einzutragen? Liefert { sport:[…], einheiten:[…], weg:[id], neu:[Text] }. Bestehende Einträge werden ergänzt, nie ersetzt.
 * geplant(t, art): die geplante Einheit für den Tag ('kraft' | 'lauf') oder null; weg(liste, id): schon gelöscht?
 */
export function abgleich({ heute, liste, training, sport, geplant, weg = () => false }) {
  const aus = { sport: [], einheiten: [], weg: [], neu: [] }, ab = plusTage(heute, -TAGE), abLauf = plusTage(heute, -TAGE_LAUF);
  for (const [t, l] of Object.entries(liste).sort(([a], [b]) => a.localeCompare(b))) {
    if (t < abLauf || t > heute) continue;
    // Ältere Tage: nur Läufe und Hockey, ohne Plan dahinter
    const alt_ = t < ab, da = training.einheiten.filter(e => e.datum === t), sp = sport(t), pl = alt_ ? null : geplant(t, 'lauf'), hockey = [], kraft = [], lauf = [];
    for (const w of l) if (w.art === 'kraft') { if (!alt_) kraft.push(w); } else if (w.art === 'rad' && alt_) continue; else if (w.art === 'hockey' || hockeyZeit(w, sp, !!pl)) hockey.push(w); else lauf.push(w);
    if (hockey.length) {
      const alt = training.sport.find(s => s.datum === t && s.art === 'Hockey' && !s.faellt), id = `uhr-${t}-hockey`, h = hockeyZeit(hockey[0], sp);
      if (!alt ? !weg('sport', id) : !gleich(alt.uhr, fuege(alt.uhr, hockey))) { aus.sport.push({ ...(alt ?? { id, datum: t, art: 'Hockey', ...(h?.spiel && { spiel: true }) }), min: summe(fuege(alt?.uhr, hockey)), uhr: fuege(alt?.uhr, hockey) }); if (!alt) aus.neu.push(`Hockey, ${summe(hockey)} Min`); }
    }
    if (kraft.length) {
      const nur = da.find(e => e.nurUhr), echt = da.filter(e => !e.nurUhr && !istAusdauer(e) && e.uebungen.length).at(-1), id = `uhr-${t}-kraft`, min = summe(kraft);
      if (echt) { if (!gleich(echt.uhr, fuege(echt.uhr, kraft))) aus.einheiten.push({ ...echt, min: Math.max(min, echt.min ?? 0), uhr: fuege(echt.uhr, kraft) }); if (nur) aus.weg.push(nur.id); }
      else if (nur ? !gleich(nur.uhr, fuege(nur.uhr, kraft)) : !weg('einheiten', id)) { const p = geplant(t, 'kraft'); aus.einheiten.push({ ...(nur ?? { id, datum: t, einheit: p?.id ?? '', name: p?.name ?? 'Krafttraining', uebungen: [], nurUhr: true }), min, uhr: fuege(nur?.uhr, kraft) }); if (!nur) aus.neu.push(`${p?.name ?? 'Krafttraining'}, ${min} Min`); }
    }
    const frei = da.filter(e => istAusdauer(e));
    for (const w of lauf) {
      const i = frei.findIndex(e => e.uhr?.[0] ? e.uhr[0].start === w.start || (w.start && e.uhr[0].start && Math.abs(inMinuten(e.uhr[0].start) - inMinuten(w.start)) <= NAH) : true), alt = i < 0 ? null : frei.splice(i, 1)[0];
      if (alt) { if (!gleich(alt.uhr, fuege(alt.uhr, [w]))) aus.einheiten.push({ ...alt, min: alt.uhr ? alt.min : w.min, uhr: fuege(alt.uhr, [w]) }); continue; }
      const id = `uhr-${t}-${(w.start ?? 'lauf').replace(':', '')}`; if (weg('einheiten', id)) continue;
      const rad = w.art === 'rad', p = !rad && pl && lauf.indexOf(w) === 0 ? pl : null, plan = p?.uebungen.filter(x => uebung(x.uebung).gruppe === 'Ausdauer') ?? [], hart = plan.some(x => uebung(x.uebung).hart);
      // Geplante Intervalle zählen als gelaufen, wenn die Zeit dafür gereicht hat. Sonst zählt der Lauf, wie ihn die Uhr gemessen hat.
      const reicht = hart && w.min * 60 >= plan.reduce((s, x) => s + x.saetze * (x.wdh?.[0] ?? 0), 0);
      const uebungen = reicht ? plan.map(x => ({ uebung: x.uebung, saetze: Array.from({ length: x.saetze }, () => ({ wdh: x.wdh[0] })) })) : [{ uebung: rad ? 'rad' : 'laufen', saetze: [{ wdh: w.min * 60 }] }];
      aus.einheiten.push({ id, datum: t, einheit: p?.id ?? '', name: p?.name ?? (rad ? 'Radfahren' : 'Lauf'), min: w.min, uebungen, ...(p && { soll: sollVon(plan[0]) }), uhr: fuege([], [w]) }); aus.neu.push(`${p?.name ?? (rad ? 'Radfahren' : 'Lauf')}, ${w.min} Min`);
    }
  }
  return aus;
}
/** „16:02 Uhr · 42 Min · 6,2 km · Puls 148 · 410 kcal“ */
export function uhrText(uhr) {
  if (!uhr?.length) return '';
  const s = k => { const l = uhr.map(x => x[k]).filter(Boolean); return l.length ? l.reduce((a, b) => a + b) : null; }, km = s('km'), kcal = s('kcal'), mitPuls = uhr.filter(x => x.puls), puls = mitPuls.length ? mitPuls.reduce((a, x) => a + x.puls * x.min, 0) / summe(mitPuls) : null, last = Math.max(0, ...uhr.map(x => x.last ?? 0));
  return [uhr[0].start && `${uhr[0].start} Uhr`, `${summe(uhr)} Min`, km && `${(Math.round(km * 10) / 10).toLocaleString('de-DE')} km`, puls && `Puls ${Math.round(puls)}`, kcal && `${Math.round(kcal)} kcal`, last && `Belastung ${klemme(last, 0, 10).toLocaleString('de-DE', { maximumFractionDigits: 1 })}`].filter(Boolean).join(' · ');
}
