// Bildschirmtastatur: Ein Wert für alle, --tasten = so viel deckt sie unten ab (0 = keine).
// iOS meldet die Tastatur erst, wenn sie schon steht. Darum merkt sich die App ihre Höhe und rückt beim Antippen gleich mit,
// statt danach zu springen. Kommt dann doch keine (iPad mit Tastaturhülle), geht alles wieder zurück und die Höhe wird vergessen.
import { geraet } from './speicher.js';
import { $ } from './hilfe.js';

const EINGABE = 'input:not([type=checkbox]):not([type=date]):not([type=time]):not([type=file]),textarea,[contenteditable]', MIN = 120, WARTEN = 900;
const vv = globalThis.visualViewport, hoerer = [];
let jetzt = 0, geahnt = 0;
export const tasten = () => jetzt;
/** f(neu, alt) nach jeder Änderung, vor() kurz davor (zum Messen) */
export const beiTasten = (f, vor) => { hoerer.push({ f, vor }); };
const lage = () => (innerWidth > innerHeight ? 'quer' : 'hoch');
const tippt = () => !!document.activeElement?.matches(EINGABE);
const gemerkt = () => geraet.hole('tasten', {})[lage()] ?? 0;
const merke = w => { const l = geraet.hole('tasten', {}); if (Math.abs((l[lage()] ?? 0) - w) > 1) geraet.setze('tasten', { ...l, [lage()]: w }); };

function setze(neu) {
  if (neu === jetzt) return;
  const alt = jetzt;
  jetzt = neu;
  for (const h of hoerer) h.vor?.();
  document.documentElement.style.setProperty('--tasten', neu + 'px');
  for (const h of hoerer) h.f(neu, alt);
}
const gemessen = () => (vv.scale > 1.05 ? 0 : Math.max(0, Math.round($('#app').offsetHeight - vv.height - vv.offsetTop)));
function pruefe() {
  const zu = gemessen();
  if ((tippt() || jetzt) && (vv.offsetTop > 0 || scrollY > 0)) scrollTo(0, 0);
  // Ohne Textfeld gibt es keine Tastatur: Beim Drehen passen die Höhen nur kurz nicht zusammen
  if (tippt() && zu > MIN) { clearTimeout(geahnt); geahnt = 0; merke(zu); setze(zu); } else if (!geahnt) setze(0);
}
if (vv) {
  vv.addEventListener('resize', pruefe); vv.addEventListener('scroll', pruefe); addEventListener('masse', pruefe);
  document.addEventListener('focusin', e => {
    if (!e.target.matches?.(EINGABE)) return;
    const h = gemerkt();
    if (jetzt || !h || gemessen() > MIN || !matchMedia('(pointer:coarse)').matches) return pruefe();
    geahnt = setTimeout(() => { geahnt = 0; if (gemessen() <= MIN) { geraet.setze('tasten', null); setze(0); } }, WARTEN);
    setze(h);
  });
  // Beim Wechsel ins nächste Feld bleibt die Tastatur stehen
  document.addEventListener('focusout', () => setTimeout(() => { if (!tippt()) { clearTimeout(geahnt); geahnt = 0; setze(0); } }, 40));
}
