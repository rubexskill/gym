// Ablauf der Intervall-Uhr: aus Runden, Takt und Pausen wird eine Liste von Abschnitten. Reine Funktionen, ohne Anzeige.
// Gerechnet wird immer mit der echten Uhrzeit. So stimmt die Zeit auch, wenn die App zwischendurch im Hintergrund war.

/**
 * Abschnitte: [{ art: 'bereit'|'schnell'|'locker'|'pause', s, runde, nr, von, ende }]
 * runden = [Sekunden je Runde], takt = [schnell, locker] innerhalb einer Runde, ab = erste offene Runde (0 …)
 */
export function abschnitte(u, runden, pause, { ab = 0, bereit = 10 } = {}) {
  const l = [{ art: 'bereit', s: bereit, runde: ab }];
  runden.forEach((s, i) => {
    if (i < ab) return;
    if (u.takt) { const [a, b] = u.takt, n = Math.max(1, Math.round(s / (a + b))); for (let k = 0; k < n; k++) { l.push({ art: 'schnell', s: a, runde: i, nr: k + 1, von: n }); l.push({ art: 'locker', s: b, runde: i, nr: k + 1, von: n, ende: k === n - 1 }); } }
    else l.push({ art: u.hart ? 'schnell' : 'locker', s, runde: i, ende: true });
    if (pause > 0 && i < runden.length - 1) l.push({ art: 'pause', s: pause, runde: i });
  });
  return l;
}
export const laenge = l => l.reduce((s, x) => s + x.s, 0);
/** Wo steht die Uhr nach so vielen Sekunden? { i, x, rest, vorbei, runden } – runden = fertig gelaufene Runden */
export function stelle(l, sek) {
  let t = 0; const fertig = [];
  for (let i = 0; i < l.length; i++) {
    if (sek < t + l[i].s) return { i, x: l[i], rest: t + l[i].s - sek, vorbei: false, runden: fertig };
    t += l[i].s; if (l[i].ende) fertig.push(l[i].runde);
  }
  return { i: l.length, x: null, rest: 0, vorbei: true, runden: fertig };
}
/** Sekunden bis zum Beginn von Abschnitt i, zum Vorspringen. */
export const beginn = (l, i) => laenge(l.slice(0, i));
export const ART = { bereit: 'Gleich geht’s los', schnell: 'Schnell', locker: 'Locker', pause: 'Pause' };
