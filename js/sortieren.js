// Zeilen mit dem Griff verschieben. Beim Ziehen folgt die Zeile dem Finger, die anderen rücken weich zur Seite.
import { $$ } from './hilfe.js';
import { beginnt, endet } from './geste.js';

/** box: Behälter, dessen direkte Kinder mit [data-zeile] sortiert werden. beiEnde(ids) nach dem Loslassen. */
export function sortierbar(box, beiEnde) {
  box.addEventListener('pointerdown', e => {
    const griff = e.target.closest('.griff'), z = griff?.closest('[data-zeile]');
    if (!z || !e.isPrimary) return;
    e.preventDefault(); e.stopPropagation(); beginnt();
    griff.setPointerCapture(e.pointerId);
    const alle = $$(':scope>[data-zeile]', box), hoehe = z.offsetHeight, i0 = alle.indexOf(z), oben = alle.map(x => x.offsetTop);
    let i = i0;
    z.classList.add('zieht');
    const bewege = ev => {
      const dy = ev.clientY - e.clientY, mitte = oben[i0] + dy + hoehe / 2;
      i = 0; alle.forEach((x, k) => { if (k !== i0 && mitte > oben[k] + x.offsetHeight / 2) i++; });
      z.style.transform = `translate3d(0,${dy}px,0)`;
      alle.forEach((x, k) => { if (k !== i0) x.style.transform = k > i0 && k <= i ? `translate3d(0,${-hoehe}px,0)` : k < i0 && k >= i ? `translate3d(0,${hoehe}px,0)` : ''; });
    };
    const los = () => {
      griff.removeEventListener('pointermove', bewege); griff.removeEventListener('pointerup', los); griff.removeEventListener('pointercancel', los);
      z.classList.remove('zieht'); alle.forEach(x => { x.style.transform = ''; });
      endet();
      if (i !== i0) { const l = [...alle]; l.splice(i, 0, l.splice(i0, 1)[0]); beiEnde(l.map(x => x.dataset.zeile)); }
    };
    griff.addEventListener('pointermove', bewege); griff.addEventListener('pointerup', los); griff.addEventListener('pointercancel', los);
  });
}
