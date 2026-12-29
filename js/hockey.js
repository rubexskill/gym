// „Fürs Hockey“: welche Bewegung eines Verteidigers zu einer Übung passt, welche Muskeln dort arbeiten und was die Übung dafür bringt.
// Die Bewegungen rechnet werkzeuge/figuren/hockey.py aus (daten/hockey.json). Passt nichts sinnvoll, gibt es keinen Reiter.
import { uebung } from './uebungen.js';

/** Muskeln: 1 = arbeitet stark, .5 = hilft mit */
export const SZENEN = {
  abwehr: { name: 'Abwehrhaltung', muskeln: { quadrizeps: 1, po: 1, untererRuecken: 1, waden: .5, bauch: .5, adduktoren: .5, abduktoren: .5, unterarme: .5, obererRuecken: .5, seite: .5 } },
  block: { name: 'Block mit beiden Händen', muskeln: { quadrizeps: 1, po: 1, brust: 1, trizeps: 1, schulterVorn: 1, bauch: 1, unterarme: 1, seite: .5, adduktoren: .5, latissimus: .5 } },
  hoch: { name: 'Hohen Ball annehmen', muskeln: { schulterVorn: 1, schulterSeite: 1, trapez: 1, unterarme: 1, trizeps: .5, obererRuecken: .5, bauch: .5, quadrizeps: .5 } },
  abfangen: { name: 'Pass abfangen', muskeln: { adduktoren: 1, abduktoren: 1, quadrizeps: 1, po: 1, schulterSeite: 1, unterarme: 1, seite: 1, schulterVorn: .5, obererRuecken: .5 } },
  schlenzer: { name: 'Schlenzer aus der Abwehr', muskeln: { latissimus: 1, obererRuecken: 1, seite: 1, bauch: 1, po: 1, unterarme: 1, quadrizeps: .5, brust: .5, trizeps: .5, bizeps: .5, schulterHinten: .5 } },
  schlag: { name: 'Schlag', muskeln: { seite: 1, bauch: 1, unterarme: 1, trizeps: 1, schulterHinten: 1, po: .5, latissimus: .5, obererRuecken: .5, schulterVorn: .5, brust: .5 } },
  stechen: { name: 'Stechen', muskeln: { trizeps: 1, schulterVorn: 1, unterarme: 1, quadrizeps: 1, bauch: .5, brust: .5, po: .5, waden: .5 } },
  stoppen: { name: 'Pass stoppen', muskeln: { unterarme: 1, bizeps: .5, trizeps: .5, schulterVorn: .5, quadrizeps: .5, po: .5, bauch: .5, untererRuecken: .5 } },
  pass: { name: 'Schiebepass', muskeln: { po: 1, quadrizeps: 1, seite: 1, bauch: 1, adduktoren: .5, brust: .5, trizeps: .5, unterarme: 1, latissimus: .5, waden: .5 } },
  drehen: { name: 'Drehen und mitsprinten', muskeln: { abduktoren: 1, adduktoren: 1, po: 1, seite: 1, quadrizeps: 1, waden: .5, beinbeuger: .5, bauch: .5 } },
  fuehren: { name: 'Ball eng führen', muskeln: { unterarme: 1, bizeps: 1, untererRuecken: 1, quadrizeps: 1, bauch: .5, seite: .5, po: .5 } },
  antritt: { name: 'Antritt aus der tiefen Haltung', muskeln: { quadrizeps: 1, po: 1, waden: 1, beinbeuger: 1, untererRuecken: .5, bauch: .5, adduktoren: .5 } },
  seitwaerts: { name: 'Seitlich mitgehen', muskeln: { abduktoren: 1, adduktoren: 1, quadrizeps: 1, po: 1, waden: .5, untererRuecken: .5, bauch: .5 } },
  rueckwaerts: { name: 'Rückwärts stellen', muskeln: { quadrizeps: 1, waden: 1, untererRuecken: 1, po: .5, beinbeuger: .5, adduktoren: .5, bauch: .5 } },
  lauf: { name: 'Zurücklaufen', muskeln: { quadrizeps: 1, waden: 1, beinbeuger: 1, po: .5, bauch: .5, seite: .5 } },
};

/** Übung: [Bewegung, was sie dafür bringt]. */
const FUER = {
  bankdruecken: ['block', 'Beide Hände halten den Schläger flach gegen den Ball. Brust und Trizeps drücken dagegen, damit er nicht nachgibt.'],
  kh_bankdruecken: ['block', 'Beide Arme drücken den Schläger flach gegen den Ball. Mit Kurzhanteln arbeitet jede Seite für sich.'],
  schraegbankdruecken: ['block', 'Du streckst die Arme schräg nach vorn und hältst den Schläger fest am Boden. Obere Brust und Schulter machen genau das.'],
  liegestuetze: ['block', 'Arme drücken, Rumpf bleibt fest. So hältst du den Schläger im Block gegen den Ball.'],
  dips: ['stechen', 'Der linke Arm schnellt vor und stört den Gegner am Ball. Der Trizeps streckt ihn.'],
  trizepsdruecken: ['stechen', 'Beim Stechen streckst du den linken Arm blitzschnell. Am Kabel trainierst du genau diese Streckung.'],
  trizeps_ueberkopf: ['stechen', 'Der Trizeps bringt den Schläger beim Stechen weit nach vorn und schnell wieder zurück.'],
  schulterdruecken: ['hoch', 'Auf dem Feld nimmst du hohe Bälle über der Schulter an. Die Schultern halten den Schläger oben ruhig.'],
  seitheben: ['abfangen', 'Weiter Schritt zur Seite, Schläger flach raus. Die seitliche Schulter hebt und führt den Arm dorthin.'],
  klimmzuege: ['schlenzer', 'Die linke Hand zieht den Griff zum Körper, die rechte schiebt. Der breite Rücken macht diesen Zug.'],
  latzug: ['schlenzer', 'Beim Schlenzer ziehst du den Griff mit links zur Hüfte. Das ist die Arbeit vom breiten Rücken.'],
  rudern: ['schlenzer', 'Links zieht, rechts schiebt: So hebelst du den Ball hoch über den Gegner. Rudern macht den Zug stark.'],
  kabelrudern: ['schlenzer', 'Du ziehst den Griff kräftig zum Körper, während der Ball vom Schläger rollt. Wie beim Rudern.'],
  kh_rudern: ['schlenzer', 'Eine Seite zieht, der Rumpf dreht mit. Genau so hebelst du den langen Ball nach vorn.'],
  face_pulls: ['schlag', 'Nach dem Treffer bremst die hintere Schulter den Schläger ab. Das hält die Schulter gesund.'],
  reverse_fly: ['schlag', 'Die hintere Schulter hilft beim Ausholen und bremst nach dem Treffer.'],
  bizepscurls: ['fuehren', 'Beim Führen bleiben die Arme gebeugt vor dem Körper. Der Bizeps hält sie da, sonst ist er eher fürs Aussehen.'],
  hammercurls: ['stoppen', 'Beim Stoppen hält die linke Hand den Schläger schräg gegen den Ball und gibt weich nach. Unterarme und Griff.'],
  sz_curls: ['fuehren', 'Die linke Hand dreht den Schläger über den Ball, die Arme bleiben gebeugt. Der größere Gewinn ist das Aussehen.'],
  kniebeugen: ['antritt', 'Du lauerst tief und explodierst nach vorn. Kniebeugen geben dir die Kraft für die ersten Schritte.'],
  frontkniebeugen: ['antritt', 'Tiefe Beine, fester Rumpf, dann los. Genau aus dieser Haltung startest du zum Ball.'],
  goblet_squat: ['abwehr', 'Tief in den Knien, Brust oben, Gewicht auf den Ballen: So wartest du auf den Angreifer. Tief sitzen lernst du hier.'],
  kreuzheben: ['antritt', 'Po, hintere Oberschenkel und Rücken strecken dich beim Antritt aus der tiefen Haltung.'],
  rum_kreuzheben: ['antritt', 'Die hinteren Oberschenkel ziehen das Bein bei jedem Schritt nach hinten. Stark bist du schneller am Ball.'],
  beinpresse: ['antritt', 'Beide Beine drücken dich aus der tiefen Haltung nach vorn. Die Presse trainiert diesen Druck.'],
  hip_thrust: ['antritt', 'Der Po streckt beim ersten Schritt die Hüfte. Hier trainierst du ihn direkt.'],
  glute_bridge: ['antritt', 'Weckt den Po, der dich beim Antritt nach vorn schiebt.'],
  wadenheben: ['antritt', 'Die Waden geben bei jedem Schritt den letzten Druck in den Boden.'],
  box_jumps: ['antritt', 'Schnell viel Kraft in den Boden bringen: für den Sprung und für die ersten Meter zum Ball.'],
  sprung_kniebeugen: ['antritt', 'Aus der tiefen Haltung explodieren. Beim Antritt ist es dieselbe Bewegung, nur nach vorn.'],
  kettlebell_swing: ['antritt', 'Die Hüfte streckt sich schnell und kräftig, wie beim ersten Schritt aus der Hocke.'],
  beinheben: ['antritt', 'Der Bauch hält das Becken fest, während die Knie beim Sprint hochkommen.'],
  beinstrecker: ['rueckwaerts', 'Beim Zurückweichen bremst der vordere Oberschenkel jeden Schritt und hält dich tief.'],
  ausfallschritte: ['pass', 'Den Schiebepass spielst du aus einem tiefen Ausfallschritt. Das vordere Bein fängt dein Gewicht.'],
  bulgarisch: ['seitwaerts', 'Beim Mitgehen drückt immer ein Bein allein ab. Genau das trainierst du hier.'],
  seitspruenge: ['drehen', 'Seitlich abdrücken: So öffnest du die Hüfte und kommst aus dem Rückwärtslaufen in den Sprint.'],
  beinbeuger: ['lauf', 'Der hintere Oberschenkel bremst bei jedem Schritt das Bein. Beim Zurücksprinten zerrt man sich dort am ehesten.'],
  nordic_curls: ['lauf', 'Schützt beim Sprinten den hinteren Oberschenkel. Für keine andere Übung ist das besser belegt.'],
  dead_bug: ['lauf', 'Der Rumpf bleibt ruhig, während Arme und Beine arbeiten. Wie beim Laufen mit dem Schläger in beiden Händen.'],
  medball_rotation: ['pass', 'Erst schiebt die Hüfte, dann dreht der Rumpf, dann ziehen die Arme durch. So wird dein Pass hart.'],
  russian_twist: ['drehen', 'Der seitliche Bauch dreht Rumpf und Hüfte um, wenn du beim Überspielen kehrtmachst.'],
  holzhacker: ['schlag', 'Schräg von oben nach unten durchziehen, mit Drehung aus der Hüfte. Näher kommt keine Übung an den Schlag.'],
  plank: ['abwehr', 'In der Abwehrhaltung bleibt der Rücken flach, auch wenn du müde wirst. Ein fester Bauch hält das.'],
  seitstuetz: ['abfangen', 'Du bist weit zur Seite gestreckt und fällst trotzdem nicht um. Das hält die seitliche Rumpfmuskulatur.'],
  pallof_press: ['block', 'Der Ball schlägt gegen den Schläger und will dich verdrehen. Der Rumpf hält dagegen.'],
  weltbeste_dehnung: ['abfangen', 'Öffnet Hüfte und Leiste für den weiten Schritt zum Pass.'],
  laufen: ['lauf', 'Verteidiger stehen am längsten auf dem Feld. Gute Grundlage heißt: Du kommst auch in den letzten Minuten zurück.'],
  intervalle_4x4: ['lauf', 'Vier harte Minuten am Stück, viermal. So sprintest du auch im letzten Viertel noch zurück.'],
  intervalle_15_15: ['lauf', 'Kurz schnell, kurz locker, immer wieder. Das ist der Rhythmus im Spiel.'],
  sprints: ['antritt', 'Voller Antritt, kurze Pause, gleich noch mal. Wie bei mehreren Kontern hintereinander.'],
};

/** Passende Bewegung zu einer Übung oder null. Eigene Übungen haben keine, weil die App nicht weiß, wie sie aussehen. */
export function fuersHockey(id) {
  const u = uebung(id), f = FUER[u.id] ?? FUER[u.wie];
  if (!f) return null;
  const [s, satz] = f, z = SZENEN[s], gleich = Object.keys(z.muskeln).filter(m => u.muskeln[m]).sort((a, b) => u.muskeln[b] - u.muskeln[a] || z.muskeln[b] - z.muskeln[a]);
  return { szene: s, bewegung: 'hockey_' + s, name: z.name, muskeln: z.muskeln, gleich, nurHier: Object.keys(u.muskeln).filter(m => !z.muskeln[m]), satz };
}
