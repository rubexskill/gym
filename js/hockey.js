// „Fürs Hockey“: welche Bewegung auf dem Feld zu einer Übung passt, welche Muskeln dort arbeiten und was es bringt.
// Die Bewegungen selbst rechnet werkzeuge/figuren/hockey.py aus (Kennungen hockey_… in daten/bewegungen.json).
import { uebung, MUSKELN } from './uebungen.js';

/** Muskeln: 1 = arbeitet stark, .5 = hilft mit */
export const SZENEN = {
  antritt: { name: 'Antritt', kurz: 'Die ersten Meter zum Ball', muskeln: { quadrizeps: 1, po: 1, waden: 1, beinbeuger: 1, adduktoren: .5, bauch: .5 } },
  lauf: { name: 'Laufen übers Feld', kurz: 'Tempo halten bis zum Schluss', muskeln: { quadrizeps: 1, waden: 1, beinbeuger: 1, po: .5, bauch: .5 } },
  tief: { name: 'Tiefe Haltung', kurz: 'Unten bleiben und den Ball führen', muskeln: { quadrizeps: 1, po: 1, untererRuecken: 1, unterarme: 1, adduktoren: .5, beinbeuger: .5, bauch: .5, bizeps: .5 } },
  schlag: { name: 'Schlag', kurz: 'Ausholen, drehen, durchschwingen', muskeln: { seite: 1, unterarme: 1, trizeps: 1, po: 1, bauch: .5, latissimus: .5, schulterVorn: .5, schulterHinten: .5, brust: .5 } },
  schlenzer: { name: 'Schlenzer', kurz: 'Aus den Beinen über den Rumpf in den Schläger', muskeln: { seite: 1, bauch: 1, po: 1, quadrizeps: 1, unterarme: 1, brust: .5, schulterVorn: .5, trizeps: .5, adduktoren: .5 } },
  wechsel: { name: 'Richtungswechsel', kurz: 'Abbremsen, umdrehen, weg', muskeln: { abduktoren: 1, adduktoren: 1, quadrizeps: 1, po: 1, waden: .5, seite: .5 } },
  abwehr: { name: 'Abwehr im Ausfallschritt', kurz: 'Weit raus an den Ball', muskeln: { quadrizeps: 1, po: 1, adduktoren: 1, unterarme: 1, beinbeuger: .5, schulterVorn: .5, untererRuecken: .5 } },
  abschirmen: { name: 'Ball abschirmen', kurz: 'Den Körper zwischen Gegner und Ball stellen', muskeln: { bauch: 1, seite: 1, po: 1, trapez: 1, quadrizeps: .5, brust: .5, schulterVorn: .5, schulterSeite: .5, trizeps: .5, latissimus: .5, obererRuecken: .5 } },
};

/** Übung: [Szene, was sie im Hockey bringt]. Wo es vor allem ums Aussehen geht, steht das auch so da. */
const FUER = {
  bankdruecken: ['abschirmen', 'Eine kräftige Brust hilft dir, im Zweikampf stehen zu bleiben. Vor allem ist sie fürs Aussehen.'],
  kh_bankdruecken: ['abschirmen', 'Beide Arme drücken einzeln, so wie du dich im Zweikampf auch mal mit einer Seite stemmst.'],
  schraegbankdruecken: ['abschirmen', 'Obere Brust und Schulter halten den Gegner auf Abstand, wenn er von der Seite kommt.'],
  liegestuetze: ['abschirmen', 'Arme und Rumpf arbeiten zusammen. Genau das brauchst du, wenn dich jemand vom Ball drücken will.'],
  dips: ['schlag', 'Der Trizeps streckt beim Schlag die Arme durch. Dips machen ihn stark.'],
  schulterdruecken: ['abschirmen', 'Stabile Schultern geben im Zweikampf nicht nach.'],
  seitheben: ['abschirmen', 'Breite Schultern sind vor allem fürs Aussehen. Im Zweikampf halten sie dich stabil.'],
  kabelfliegende: ['schlenzer', 'Beim Schlenzer führt die Brust den Arm nach vorn. Der Rest ist fürs Aussehen.'],
  trizepsdruecken: ['schlag', 'Der Trizeps streckt beim Schlag die Arme. Am Kabel trainierst du genau das.'],
  trizeps_ueberkopf: ['schlag', 'Der lange Teil vom Trizeps hilft beim Durchschwingen und macht den Arm breiter.'],
  klimmzuege: ['schlag', 'Rücken und Griff führen den Schläger durch den ganzen Schwung.'],
  latzug: ['schlag', 'Der breite Rücken zieht den Schläger nach unten zum Ball.'],
  rudern: ['abschirmen', 'Ein starker Rücken hält dich aufrecht, wenn der Gegner drückt.'],
  kabelrudern: ['abschirmen', 'Der obere Rücken hält die Schultern hinten. So bleibst du am Ball stabil.'],
  kh_rudern: ['schlag', 'Eine Seite zieht, der Rumpf hält dagegen. So ähnlich wie beim Schwung.'],
  face_pulls: ['schlag', 'Die hintere Schulter bremst den Arm nach dem Schlag. Das hält die Schulter in Form.'],
  reverse_fly: ['schlag', 'Die hintere Schulter holt aus und bremst nach dem Schlag wieder ab.'],
  bizepscurls: ['tief', 'Der Bizeps hält die Arme am Schläger gebeugt. Der größere Gewinn ist das Aussehen.'],
  hammercurls: ['tief', 'Unterarme und Griff führen den Ball. Hammercurls treffen beides.'],
  sz_curls: ['tief', 'Der Bizeps hilft beim Führen des Schlägers. Der größere Gewinn ist das Aussehen.'],
  kniebeugen: ['tief', 'Wer stark aus der Hocke kommt, bleibt länger tief am Ball und kommt schneller weg.'],
  frontkniebeugen: ['tief', 'Aufrechter Rumpf, tiefe Beine: fast die Haltung, in der du den Ball führst.'],
  goblet_squat: ['tief', 'Tief sitzen mit geradem Rücken. Das ist die Haltung für Ballführung und Abwehr.'],
  kreuzheben: ['antritt', 'Hintere Oberschenkel, Po und Rücken schieben dich beim Antritt nach vorn.'],
  rum_kreuzheben: ['antritt', 'Kräftige hintere Oberschenkel machen dich schneller und schützen beim Sprinten.'],
  beinpresse: ['antritt', 'Viel Kraft in den Beinen, ohne dass der Rücken bremst. Sie schiebt dich beim Antritt an.'],
  beinstrecker: ['tief', 'Der vordere Oberschenkel hält dich in der tiefen Haltung.'],
  beinbeuger: ['lauf', 'Der hintere Oberschenkel bremst bei jedem Schritt das Bein. Dort zerrt man sich beim Sprinten am ehesten.'],
  ausfallschritte: ['abwehr', 'Der weite Schritt zum Ball, nur mit Gewicht. Näher am Hockey geht kaum.'],
  bulgarisch: ['wechsel', 'Ein Bein trägt alles, wie beim Abbremsen vor dem Richtungswechsel.'],
  hip_thrust: ['antritt', 'Der Po streckt beim Antritt die Hüfte. Hier trainierst du ihn direkt.'],
  wadenheben: ['antritt', 'Die Waden geben dem Fuß bei jedem Schritt den letzten Druck.'],
  nordic_curls: ['lauf', 'Die Übung mit den besten Belegen gegen Zerrungen im hinteren Oberschenkel.'],
  box_jumps: ['antritt', 'Schnell viel Kraft in den Boden bringen: für den Sprung und für die ersten Meter.'],
  sprung_kniebeugen: ['antritt', 'Aus der tiefen Haltung explodieren, wie beim Antritt aus dem Stand.'],
  kettlebell_swing: ['antritt', 'Die Hüfte streckt sich schnell und kräftig, wie beim Antritt.'],
  medball_rotation: ['schlag', 'Kraft aus der Hüfte über den Rumpf in die Arme. So entsteht auch der Schlag.'],
  seitspruenge: ['wechsel', 'Seitlich abdrücken und sicher landen: ein Richtungswechsel ohne Ball.'],
  plank: ['tief', 'Ein fester Bauch hält den Rücken gerade, wenn du lange tief bist.'],
  seitstuetz: ['wechsel', 'Die Seite hält dich stabil, wenn du hart abbremst und umdrehst.'],
  pallof_press: ['abschirmen', 'Der Rumpf lässt sich nicht wegdrehen. Genau das brauchst du im Zweikampf.'],
  beinheben: ['schlenzer', 'Der Bauch zieht beim Schlenzer den Oberkörper nach vorn.'],
  dead_bug: ['lauf', 'Ruhiger Rumpf, während Arme und Beine arbeiten, wie beim Laufen.'],
  russian_twist: ['schlenzer', 'Der seitliche Bauch dreht den Oberkörper beim Schlenzer.'],
  holzhacker: ['schlag', 'Die Drehung von oben nach unten kommt dem Schlag am nächsten.'],
  hampelmann: ['lauf', 'Macht den Kreislauf und die Waden bereit fürs Laufen.'],
  armkreisen: ['schlag', 'Macht die Schultern locker, bevor du schwingst.'],
  band_auseinander: ['schlag', 'Weckt die hintere Schulter, die den Schwung abbremst.'],
  katze_kuh: ['tief', 'Macht den Rücken beweglich für die tiefe Haltung.'],
  weltbeste_dehnung: ['abwehr', 'Öffnet Hüfte und Leiste für den weiten Schritt zum Ball.'],
  beinpendel: ['lauf', 'Macht die Hüfte locker für lange Schritte.'],
  glute_bridge: ['antritt', 'Weckt den Po, der dich beim Antritt schiebt.'],
  laufen: ['lauf', 'Eine gute Grundlage lässt dich zwischen den Sprints schneller erholen.'],
  rad: ['lauf', 'Ausdauer ohne Stöße auf die Gelenke. Gut an Tagen nach dem Spiel.'],
  intervalle_4x4: ['lauf', 'Vier harte Minuten am Stück. So hältst du das Tempo auch im letzten Viertel.'],
  intervalle_15_15: ['lauf', 'Kurz schnell, kurz locker, immer wieder. Das ist der Rhythmus im Spiel.'],
  sprints: ['antritt', 'Volle Sprints mit kurzer Pause, wie bei Kontern direkt hintereinander.'],
};

/** Passende Szene zu einer Übung. Für eigene Übungen die mit den meisten gemeinsamen Muskeln. */
export function fuersHockey(id) {
  const u = uebung(id), f = FUER[u.id];
  let s = f?.[0];
  if (!s) {
    const wert = k => Object.entries(u.muskeln).reduce((x, [m, w]) => x + w * (SZENEN[k].muskeln[m] ?? 0), 0);
    s = Object.keys(SZENEN).reduce((a, k) => (wert(k) > wert(a) ? k : a));
    if (!wert(s)) return null;
  }
  const z = SZENEN[s], gleich = Object.keys(z.muskeln).filter(m => u.muskeln[m]).sort((a, b) => u.muskeln[b] - u.muskeln[a] || z.muskeln[b] - z.muskeln[a]);
  return { szene: s, bewegung: 'hockey_' + s, name: z.name, kurz: z.kurz, muskeln: z.muskeln, gleich, satz: f?.[1] ?? `Trainiert ${gleich.slice(0, 2).map(m => MUSKELN[m]).join(' und ')}. Das brauchst du hier auch.` };
}
