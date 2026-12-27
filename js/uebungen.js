// Übungskatalog aus daten/uebungen.json, dazu eigene Übungen aus dem Plan.
export let ALLE = [];
let nach = new Map();
let eigene = [];
export function setzeUebungen(l) { ALLE = l; nach = new Map(l.map(u => [u.id, u])); }
export async function ladeUebungen() {
  const r = await fetch(new URL('../daten/uebungen.json', import.meta.url));
  setzeUebungen((await r.json()).uebungen);
}
/** Eigene Übungen: { id, name, gruppe, art, muskeln } – der Rest wird sinnvoll ergänzt. */
export function setzeEigene(l) {
  eigene = (l ?? []).filter(e => e?.id && e.name).map(e => ({ geraet: 'Eigene Übung', art: 'gewicht', gruppe: 'Drücken', muskeln: {}, saetze: 3, wdh: [8, 12], pause: 90, so: [], alias: [], tausch: [], schritt: 2.5, start: 10, eigen: true, ...e }));
}
export const alle = () => [...ALLE, ...eigene];
const UNBEKANNT = { id: '', name: 'Übung', gruppe: '', geraet: '', art: 'gewicht', muskeln: {}, saetze: 3, wdh: [8, 12], pause: 90, so: [], alias: [], tausch: [], schritt: 2.5, start: 10 };
export const uebung = id => nach.get(id) ?? eigene.find(e => e.id === id) ?? { ...UNBEKANNT, id, name: String(id ?? 'Übung') };
/** Kurzer Name für Listen. Der volle steht in „So geht's“ und im Training. */
export const kurzName = id => { const u = uebung(id); return u.kurz ?? u.name; };
export const gibtEs = id => nach.has(id) || eigene.some(e => e.id === id);
export const hatBild = id => nach.has(id);
/** Bild und Bewegung: Laufformen teilen sich die des Dauerlaufs (wie). */
export const bewegungVon = id => nach.get(id)?.wie ?? id;
export const bild = (id, ende) => `bilder/uebungen/${bewegungVon(id)}-${ende}.webp`;

export const istLauf = u => u.gruppe === 'Ausdauer';
/** Reine Ausdauer-Einheit? Hart: mit Intervallen oder Sprints. */
export const istAusdauer = e => { const l = (e?.uebungen ?? []).map(x => uebung(x.uebung)).filter(u => u.gruppe !== 'Aufwärmen'); return l.length > 0 && l.every(istLauf); };
export const istHart = e => (e?.uebungen ?? []).some(x => uebung(x.uebung).hart);

export const MUSKELN = {
  brust: 'Brust', schulterVorn: 'Vordere Schulter', schulterSeite: 'Seitliche Schulter', schulterHinten: 'Hintere Schulter', bizeps: 'Bizeps', trizeps: 'Trizeps', unterarme: 'Unterarme',
  bauch: 'Bauch', seite: 'Seitlicher Bauch', trapez: 'Nacken', latissimus: 'Breiter Rücken', obererRuecken: 'Oberer Rücken', untererRuecken: 'Unterer Rücken',
  po: 'Po', abduktoren: 'Äußere Hüfte', quadrizeps: 'Vordere Oberschenkel', adduktoren: 'Innere Oberschenkel', beinbeuger: 'Hintere Oberschenkel', waden: 'Waden', schienbein: 'Schienbein',
};
/** Grobe Bereiche für kurze Texte und die Balance. */
export const BEREICHE = {
  Brust: ['brust'], Schultern: ['schulterVorn', 'schulterSeite', 'schulterHinten'], Arme: ['bizeps', 'trizeps', 'unterarme'],
  Rücken: ['latissimus', 'obererRuecken', 'untererRuecken', 'trapez'], Rumpf: ['bauch', 'seite'], Beine: ['quadrizeps', 'beinbeuger', 'po', 'waden', 'adduktoren', 'abduktoren'],
};
export const bereichVon = m => Object.keys(BEREICHE).find(b => BEREICHE[b].includes(m));
/** Die Hauptbereiche mehrerer Übungen, nach Gewicht sortiert. */
export function bereiche(ids, hoechstens = 3) {
  const s = {};
  for (const id of ids) for (const [m, w] of Object.entries(uebung(id).muskeln)) { const b = bereichVon(m); if (b) s[b] = Math.max(s[b] ?? 0, 0) + (w === 1 ? 1 : .25); }
  const l = Object.entries(s).sort((a, b) => b[1] - a[1]);
  return l.filter(([, w]) => w >= Math.max(1, l[0][1] * .25)).slice(0, hoechstens).map(([b]) => b);
}

export const klein = s => String(s ?? '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
/** Zum Vergleichen: ohne Umlaute, Leer- und Satzzeichen. */
export const kern = s => klein(s).replace(/[^a-z0-9]/g, '');
/** Übungen zu einem Suchtext, beste zuerst. */
export function suche(text) {
  const t = kern(text);
  if (!t) return alle();
  return alle().map(u => {
    const n = [u.name, ...u.alias].map(kern);
    const p = n.some(x => x === t) ? 4 : n[0].startsWith(t) ? 3 : n.some(x => x.startsWith(t)) ? 2 : n.some(x => x.includes(t)) || kern(u.geraet).includes(t) || Object.keys(u.muskeln).some(m => u.muskeln[m] === 1 && kern(MUSKELN[m] ?? '').includes(t)) ? 1 : 0;
    return [p, u];
  }).filter(([p]) => p).sort((a, b) => b[0] - a[0]).map(([, u]) => u);
}
