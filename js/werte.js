// Feste Angaben und Körperwerte (gym-daten/koerper.json, nur verschlüsselt). Reine Funktionen: laufen in der App und im Claude-Auftrag gleich.
import { POSITIONEN, ROLLEN } from './profil.js';

/** Was fest gespeichert werden darf, mit den Grenzen, in denen ein Wert glaubhaft ist. „gewicht“ wird mit Datum gemerkt, der Rest einmal. */
export const ANGABEN = {
  groesse: { name: 'Körpergröße', einheit: 'cm', min: 120, max: 230 },
  reichhoehe: { name: 'Reichhöhe im Stand', einheit: 'cm', min: 140, max: 310 },
  gewicht: { name: 'Gewicht', einheit: 'kg', min: 30, max: 200 },
  geburtsjahr: { name: 'Geburtsjahr', einheit: '', min: 1930, max: 2020 },
  maxpuls: { name: 'Höchster Puls', einheit: 'Schläge/min', min: 150, max: 230 },
};
/** Angaben mit fester Auswahl. Sie stehen im Plan (regeln), weil sie nichts Gesundheitliches sind. */
export const WAHL = {
  position: { name: 'Position im Hockey', werte: Object.fromEntries(Object.entries(POSITIONEN).map(([k, p]) => [k, p.name])) },
  halleRolle: { name: 'Rolle in der Halle', werte: Object.fromEntries(Object.entries(ROLLEN.halle).map(([k, p]) => [k, p.name])) },
  feldRolle: { name: 'Rolle auf dem Feld', werte: Object.fromEntries(Object.entries(ROLLEN.feld).map(([k, p]) => [k, p.name])) },
};
/** Fehlertext oder null */
export function pruefeAngabe(feld, wert) {
  const a = ANGABEN[feld], w = WAHL[feld];
  if (w) return wert in w.werte ? null : `${w.name}: erlaubt sind ${Object.keys(w.werte).join(', ')}`;
  if (!a) return `Angabe „${feld}“ gibt es nicht. Erlaubt: ${[...Object.keys(ANGABEN), ...Object.keys(WAHL)].join(', ')}`;
  return typeof wert === 'number' && wert >= a.min && wert <= a.max ? null : `${a.name}: ${a.min} bis ${a.max}${a.einheit ? ' ' + a.einheit : ''}`;
}
/** Feste Angabe oder null */
export const angabe = (koerper, feld) => koerper?.profil?.find(x => x.id === feld)?.wert ?? null;
/** Alle Werte einer Art, ältester zuerst: [{ datum, wert }] */
export const reihe = (koerper, art) => (koerper?.werte ?? []).filter(x => x.art === art && typeof x.wert === 'number').sort((a, b) => a.datum.localeCompare(b.datum));
