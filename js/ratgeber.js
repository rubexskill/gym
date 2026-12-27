// „Daran arbeiten“, Vorschläge und leichte Wochen. Rechnet nur auf dem Gerät, ohne KI. Reine Funktionen.
import { uebung, MUSKELN, hatBild } from './uebungen.js';
import { balance, verlauf, stillstand, trend, satzZahl } from './logik.js';
import { plusTage, montag, tageBis } from './zeit.js';
import { istBeine } from './planer.js';

/** Änderungen am Plan, wie sie auch Claude in vorschlaege.json schreibt. Rückgabe: neuer Plan oder null, wenn nichts passt. */
export function wendeAn(plan, aenderung) {
  let e = plan.einheiten, anders = false;
  const p = { ...plan };
  const jede = (id, f) => { e = e.map(x => { if (id && x.id !== id) return x; const u = f(x.uebungen); if (!u) return x; anders = true; return { ...x, uebungen: u }; }); };
  const punkt = a => { const u = uebung(a.uebung); return { id: a.uebung, uebung: a.uebung, saetze: a.saetze ?? u.saetze, wdh: a.wdh ?? u.wdh, pause: a.pause ?? u.pause }; };
  for (const a of [aenderung].flat().filter(Boolean)) {
    if (a.op === 'dazu') jede(a.einheit, l => { if (l.some(x => x.uebung === a.uebung)) return null; const n = [...l]; n.splice(a.stelle ?? n.length, 0, punkt(a)); return n; });
    else if (a.op === 'weg') jede(a.einheit, l => (l.some(x => x.uebung === a.uebung) ? l.filter(x => x.uebung !== a.uebung) : null));
    else if (a.op === 'tausch') jede(a.einheit, l => (l.some(x => x.uebung === a.von) && !l.some(x => x.uebung === a.zu) ? l.map(x => (x.uebung === a.von ? { ...punkt({ uebung: a.zu, saetze: x.saetze }), ...(x.super && { super: x.super }) } : x)) : null));
    else if (a.op === 'saetze') jede(a.einheit, l => (l.some(x => x.uebung === a.uebung) ? l.map(x => (x.uebung === a.uebung ? { ...x, ...(a.saetze && { saetze: a.saetze }), ...(a.wdh && { wdh: a.wdh }), ...(a.pause && { pause: a.pause }) } : x)) : null));
    else if (a.op === 'entlastung') { const w = montag(a.woche); if (!(p.entlastungen ?? []).some(x => x.id === w)) { p.entlastungen = [...(p.entlastungen ?? []), { id: w }]; anders = true; } }
    else if (a.op === 'proWoche' && a.wert >= 1 && a.wert <= 6) { p.regeln = { ...p.regeln, proWoche: a.wert }; anders = true; }
    else if (a.op === 'tag' && a.datum) { p.tage = [...(p.tage ?? []).filter(x => x.id !== a.datum), { id: a.datum, einheit: a.einheit ?? 'frei' }]; anders = true; }
  }
  return anders ? { ...p, einheiten: e } : null;
}

/** Ist eine leichte Woche dran? null oder { grund } */
export function entlastungFaellig({ einheiten, entlastungen = [], lage, heute }) {
  const m = montag(heute), letzte = entlastungen.map(x => x.id).filter(x => x <= m).sort().at(-1);
  if (entlastungen.some(x => x.id >= m)) return null;
  let wochen = 0;
  for (let w = plusTage(m, -7); (!letzte || w > letzte) && einheiten.filter(e => e.datum >= w && e.datum < plusTage(w, 7)).length >= 2; w = plusTage(w, -7)) wochen++;
  if (lage?.verhaeltnis >= 1.4 && lage.erholung != null && lage.erholung < 45) return { grund: 'Viel mehr Last als sonst und wenig erholt.' };
  if (wochen >= 6) return { grund: `${wochen} Wochen ohne leichte Woche.` };
  const steht = new Set(einheiten.filter(e => e.datum >= plusTage(heute, -28)).flatMap(e => e.uebungen.map(x => x.uebung))), zu = [...steht].filter(id => uebung(id).muster && stillstand(verlauf(einheiten, id)) >= 4);
  if (wochen >= 4 && zu.length >= 3) return { grund: `${zu.length} Übungen stehen seit Wochen.` };
  return null;
}

/** Woran arbeiten? [{ id, art, titel, text, muskeln, vorschlag? }] – höchstens vier, Wichtiges zuerst. */
export function arbeitenAn({ einheiten, plan, prioritaeten = [], ziele = [], heute, sportTage = 0 }) {
  const aus = [], von = plusTage(heute, -28), neu = einheiten.filter(e => e.datum >= von), b = balance(einheiten, von), w = montag(heute);
  const ein = f => plan.einheiten.find(f), hat = id => plan.einheiten.some(e => e.uebungen.some(x => x.uebung === id));
  const zieh = ein(e => e.uebungen.filter(x => uebung(x.uebung).gruppe === 'Ziehen').length >= 2), beine = ein(istBeine), rumpf = ein(e => e.uebungen.some(x => uebung(x.uebung).gruppe === 'Rumpf')) ?? plan.einheiten[0];
  if (neu.length >= 3) {
    if (b.Drücken > 6 && b.Ziehen < b.Drücken * .8) {
      const dazu = ['face_pulls', 'kabelrudern', 'reverse_fly', 'kh_rudern'].find(id => zieh && !zieh.uebungen.some(x => x.uebung === id));
      aus.push({ id: 'ziehen', titel: 'Mehr ziehen', text: `${b.Ziehen} Sätze Ziehen auf ${b.Drücken} Sätze Drücken in vier Wochen. Mehr Rücken hält die Schultern gesund.`, muskeln: ['latissimus', 'obererRuecken'], vorschlag: dazu && zieh && { titel: `${uebung(dazu).name} dazu`, text: `3 Sätze mehr für den Rücken in „${zieh.name}“.`, aenderung: [{ op: 'dazu', einheit: zieh.id, uebung: dazu }] } });
    }
    if (b.Beine < (b.Drücken + b.Ziehen) * .28) aus.push({ id: 'beine', titel: 'Beine kommen zu kurz', text: sportTage >= 4 ? `Nur ${b.Beine} Sätze in vier Wochen. Hockey ersetzt kein Krafttraining für die Beine.` : `Nur ${b.Beine} Sätze in vier Wochen.`, muskeln: ['quadrizeps', 'beinbeuger', 'po'] });
    if (b.Rumpf < 6) { const id = ['pallof_press', 'plank', 'dead_bug'].find(x => !hat(x)); aus.push({ id: 'rumpf', titel: 'Rumpf stärken', text: 'Ein starker Rumpf hilft beim Sprinten, Springen und bei jedem Schuss.', muskeln: ['bauch', 'seite'], vorschlag: id && rumpf && { titel: `${uebung(id).name} dazu`, text: `Zum Schluss von „${rumpf.name}“.`, aenderung: [{ op: 'dazu', einheit: rumpf.id, uebung: id }] } }); }
  }
  const drin = new Set(plan.einheiten.flatMap(e => e.uebungen.map(x => x.uebung)));
  for (const id of drin) {
    const v = verlauf(einheiten, id), s = stillstand(v), u = uebung(id);
    if (s < 4 || !v.length || tageBis(heute, v.at(-1).datum) > 21) continue;
    const zu = u.tausch.find(t => !drin.has(t) && hatBild(t) && uebung(t).gruppe === u.gruppe);
    aus.push({ id: 'steht-' + id, titel: `${u.name} steht`, text: `Seit ${s} Malen kein neuer Bestwert. Ein neuer Reiz hilft oft.`, muskeln: Object.keys(u.muskeln).filter(m => u.muskeln[m] === 1), uebung: id, vorschlag: zu && { titel: `${uebung(zu).name} statt ${u.name}`, text: 'Für 4–6 Wochen tauschen, danach zurück.', aenderung: [{ op: 'tausch', von: id, zu }] } });
  }
  const sprung = ziele.some(z => z.art === 'sprung' && !z.fertig) || prioritaeten.slice(0, 2).some(p => /sprung/i.test(p.name)), hockey = /hockey/i.test(prioritaeten[0]?.name ?? '');
  if (sprung && beine) {
    const id = ['box_jumps', 'sprung_kniebeugen', 'seitspruenge'].find(x => !hat(x)), l = beine.uebungen, da = l.findIndex(x => uebung(x.uebung).gruppe === 'Explosiv');
    if (da > 0) aus.push({ id: 'sprung-zuerst', titel: 'Sprünge zuerst', text: 'Springen bringt am meisten, wenn die Beine noch frisch sind.', muskeln: ['quadrizeps', 'waden', 'po'], vorschlag: { titel: 'Sprünge an den Anfang', text: `${uebung(l[da].uebung).name} wird die erste Übung in „${beine.name}“.`, aenderung: [{ op: 'weg', einheit: beine.id, uebung: l[da].uebung }, { op: 'dazu', einheit: beine.id, stelle: 0, ...l[da] }] } });
    else if (id && l.filter(x => uebung(x.uebung).gruppe === 'Explosiv').length < 2) aus.push({ id: 'sprung-dazu', titel: 'Mehr Sprünge', text: 'Zwei Sprungübungen pro Woche passen gut zu deinem Ziel.', muskeln: ['quadrizeps', 'waden', 'po'], vorschlag: { titel: `${uebung(id).name} dazu`, text: `3 kurze Sätze am Anfang von „${beine.name}“, volle Pause.`, aenderung: [{ op: 'dazu', einheit: beine.id, uebung: id, stelle: 1 }] } });
  }
  if (hockey && !hat('seitspruenge') && !hat('ausfallschritte') && !hat('bulgarisch') && beine) aus.push({ id: 'hockey-einbeinig', titel: 'Einbeinig stärker', text: 'Antritte und Ausfallschritte im Hockey kommen von einem Bein.', muskeln: ['po', 'quadrizeps', 'adduktoren'], vorschlag: { titel: 'Bulgarische Kniebeugen dazu', text: `3 Sätze in „${beine.name}“.`, aenderung: [{ op: 'dazu', einheit: beine.id, uebung: 'bulgarisch' }] } });
  return aus.slice(0, 5).map(a => ({ ...a, vorschlag: a.vorschlag ? { id: `${a.id}-${w}`, art: 'plan', lokal: true, muskeln: a.muskeln, ...a.vorschlag } : null }));
}

/** Kurze Zahlen ohne Gesundheitswerte, für den Trainer im Claude-Projekt (gym-daten/stand.json). */
export function kurzstand({ einheiten, heute, serie, plan, ampel }) {
  const w = montag(heute), ids = [...new Set(einheiten.filter(e => e.datum >= plusTage(heute, -56)).flatMap(e => e.uebungen.map(x => x.uebung)))];
  return {
    hinweis: 'Automatisch aus der Gym-App. Nur Trends in Prozent, keine Gewichte und keine Gesundheitswerte.',
    stand: heute, wochenInFolge: serie.wochen, einheitenDieseWoche: einheiten.filter(e => e.datum >= w).length, einheitenLetzte4Wochen: einheiten.filter(e => e.datum >= plusTage(heute, -28)).length,
    letzteEinheiten: [...einheiten].sort((a, b) => a.datum.localeCompare(b.datum)).slice(-6).map(e => ({ datum: e.datum, name: e.name, saetze: satzZahl(e) })),
    balance4Wochen: balance(einheiten, plusTage(heute, -28)), tagesform: ampel ?? 'unbekannt',
    uebungen: ids.map(id => ({ uebung: uebung(id).name, trendProzent: trend(verlauf(einheiten, id), heute), ohneBestwertSeit: stillstand(verlauf(einheiten, id)) })).filter(x => x.trendProzent != null),
    leichteWochen: (plan.entlastungen ?? []).map(x => x.id).slice(-3),
  };
}
export const muskelNamen = l => l.map(m => MUSKELN[m]).join(', ');
