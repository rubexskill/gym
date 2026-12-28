// Kurze Zusammenfassung für „Live reden“: Ziele, nächste Tage, letzte Trainings, letzte Hinweise.
// Keine Gesundheitswerte. Die Funktion bekommt alles übergeben, damit sie sich prüfen lässt.

/** Sätze, die einen Körperwert nennen (Puls, HRV, Schlaf, Körpergewicht …), bleiben weg. */
const WERT = /hrv|puls|herzfrequenz|schl[aä]f|erholung|körpergewicht|wiegst|vo2|vo₂|bpm|athlytic/i;
export const ohneWerte = text => String(text ?? '').split('\n').map(z => z.split(/(?<=[.!?])\s+/).filter(s => !(WERT.test(s) && /\d/.test(s))).join(' ')).filter(z => z.trim()).join('\n').trim();
const kurz = (t, n = 500) => (t.length > n ? t.slice(0, n).replace(/\s+\S*$/, '') + ' …' : t);

export function zusammenfassung({ stand, ziele = [], prioritaeten = [], tage = [], trainings = [], sport = [], hinweise = [] }) {
  const teil = (titel, zeilen) => (zeilen.length ? ['', titel + ':', ...zeilen.map(z => '- ' + z)] : []);
  return [
    `Du bist mein Trainer für Kraft, Hockey und Sprungkraft. Antworte auf Deutsch, kurz und konkret. Hier mein Stand aus der Gym-App vom ${stand}.`,
    ...teil('Ziele', ziele),
    ...(prioritaeten.length ? ['', 'Wichtigkeit: ' + prioritaeten.join(' vor ')] : []),
    ...teil('Plan der nächsten Tage', tage),
    ...teil('Letzte Trainings', trainings),
    ...teil('Sport zuletzt', sport),
    ...teil('Letzte Hinweise vom Trainer', hinweise.map(h => kurz(ohneWerte(h)).replace(/\n+/g, ' ')).filter(Boolean)),
    '', 'Frag mich, was ich besprechen will.',
  ].join('\n');
}
