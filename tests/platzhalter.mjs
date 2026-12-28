// Erfundene Beispieldaten für Tests und Bilder. Nichts davon gehört zu einer echten Person.
export const TAG = '2027-03-08', ZEIT = TAG + 'T16:20:00';     // ein Montag
const plus = (t, n) => { const d = new Date(t + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const S = (kg, wdh, g = 'p') => ({ kg, wdh, g });
/** Zehn Wochen Training mit leichtem Fortschritt. */
export function training() {
  const einheiten = [];
  for (let w = 10; w >= 1; w--) {
    const f = 10 - w, mo = plus(TAG, -7 * w), k = x => Math.round(x / 2.5) * 2.5;
    einheiten.push({ id: 'pu' + w, datum: mo, beginn: mo + 'T15:00:00Z', ende: mo + 'T15:52:00Z', min: 52, einheit: 'push', name: 'Push', uebungen: [
      { uebung: 'bankdruecken', saetze: [S(k(40 + f * 1.2), 8), S(k(40 + f * 1.2), 8), S(k(40 + f * 1.2), 7 + f % 3, 'h')] }, { uebung: 'schulterdruecken', saetze: [S(k(25 + f * .6), 9), S(k(25 + f * .6), 8)] }, { uebung: 'seitheben', saetze: [S(6, 14), S(6, 13)] }, { uebung: 'trizepsdruecken', saetze: [S(k(17.5 + f * .5), 12), S(k(17.5 + f * .5), 11)] }] });
    if (w % 4) einheiten.push({ id: 'pl' + w, datum: plus(mo, 2), beginn: plus(mo, 2) + 'T15:00:00Z', min: 48, einheit: 'pull', name: 'Pull', uebungen: [
      { uebung: 'klimmzuege', saetze: [{ wdh: 4 + (f >> 2), g: 'h' }, { wdh: 4 + (f >> 2), g: 'h' }, { wdh: 4, g: 'h' }] }, { uebung: 'rudern', saetze: [S(k(35 + f), 9), S(k(35 + f), 8)] }, { uebung: 'bizepscurls', saetze: [S(10, 11), S(10, 10)] }] });
    if (w % 3) einheiten.push({ id: 'le' + w, datum: plus(mo, 5), beginn: plus(mo, 5) + 'T10:00:00Z', min: 55, einheit: 'beine', name: 'Beine', uebungen: [
      { uebung: 'kniebeugen', saetze: [S(k(50 + f * 1.8), 8), S(k(50 + f * 1.8), 8), S(k(50 + f * 1.8), 8)] }, { uebung: 'rum_kreuzheben', saetze: [S(k(45 + f), 10), S(k(45 + f), 10)] }, { uebung: 'wadenheben', saetze: [S(40, 15), S(40, 14)] }] });
  }
  return { einheiten, sport: [], tests: [{ id: 't1', name: 'Vertikalsprung', wert: 41, einheit: 'cm', datum: plus(TAG, -42) }, { id: 't2', name: 'Vertikalsprung', wert: 42.5, einheit: 'cm', datum: plus(TAG, -21) }, { id: 't3', name: 'Vertikalsprung', wert: 44, einheit: 'cm', datum: plus(TAG, -2) }] };
}
export const athlytic = () => ({ tage: Object.fromEntries(Array.from({ length: 60 }, (_, i) => [plus(TAG, -i), { stand: '08:00', erholung: 58 + (i * 37) % 35, belastung: 2 + (i * 53) % 60 / 10, schlafMin: 400 + (i * 29) % 95, ziel: [3, 6], trainings: i % 2 }])) });
export const dash = { plan: { bloecke: [] }, termine: { termine: [] }, einstellungen: { ferien: [], name: 'Alex', vorlagen: { schultag: { bloecke: [{ titel: 'Hockey', start: '18:00', ende: '19:30', tage: ['Di'] }, { titel: 'Hockey', start: '17:30', ende: '19:00', tage: ['Fr'] }] } } } };
export const plan = { spiele: [{ id: 'sp1', datum: plus(TAG, 5), zeit: '15:00', art: 'Hockey', titel: 'Spiel gegen Muster' }] };
export const ziele = { prioritaeten: [{ id: 'p1', name: 'Hockey Halle' }, { id: 'p2', name: 'Sprungkraft' }, { id: 'p3', name: 'Kraft' }], ziele: [] };
export const trainer = { nachrichten: [{ id: 'n1', von: 'ich', text: 'Soll ich vor dem Spiel noch Beine machen?', zeit: plus(TAG, -1) + 'T18:00:00Z', beantwortet: true }, { id: 'n2', von: 'trainer', text: 'Nein, lass die Beine zwei Tage vorher ruhen.\n\nBesser:\n- Mittwoch Pull\n- Donnerstag 10 Minuten **Mobilität**', zeit: plus(TAG, -1) + 'T19:00:00Z' }, { id: 'n3', von: 'ich', text: 'Okay, und danach?', zeit: TAG + 'T15:05:00Z' }] };
export const alles = () => ({ daten: { training: training(), athlytic: athlytic(), plan: { einheiten: [], tage: [], entlastungen: [], eigene: [], regeln: {}, ...plan }, ziele, trainer }, geraet: { dash } });
export { plus };
/** Sechs Ziele ohne Werte, so wie sie in der Zentrale liegen können (nur Namen, keine Körperwerte). */
export const sechsZiele = () => [['beep', 'Beep-Test', { test: 'Beep-Test', einheit: 'Level' }], ['dunk', 'Dunken', { test: 'Vertikalsprung', einheit: 'cm' }], ['ausdauer', 'Ausdauer', { test: 'Strecke in 12 Minuten', einheit: 'm' }], ['sprung', 'Sprungkraft', { test: 'Vertikalsprung', einheit: 'cm' }], ['muskeln', 'Muskeln', { einheit: 'Gruppen' }], ['schnell', 'Schnelligkeit', { test: 'Sprint', einheit: 's' }]]
  .map(([art, titel, mehr]) => ({ id: 'ziel-' + art, art, titel, ...mehr, seit: TAG, geaendert: TAG + 'T08:00:00Z' }));
