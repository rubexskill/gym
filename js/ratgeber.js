// „Daran arbeiten“, Vorschläge und leichte Wochen. Rechnet nur auf dem Gerät, ohne KI. Reine Funktionen.
import { uebung, MUSKELN, hatBild, istAusdauer, istLauf } from './uebungen.js';
import { balance, verlauf, stillstand, trend, satzZahl, muskelSaetze, laufMinuten } from './logik.js';
import { position, SICHTBAR, gefuehl } from './profil.js';
import { plusTage, montag, tageBis } from './zeit.js';
import { istBeine, LAUFEINHEITEN } from './planer.js';
import { ZIELARTEN } from './zielrechnung.js';

/** Was am wichtigsten ist, solange man im Plan nichts anderes sortiert hat. Hockey ist immer der Rahmen. */
export const PRIORITAETEN = [['ausdauer', 'Ausdauer'], ['sprungkraft', 'Sprungkraft'], ['aussehen', 'Aussehen (Muskeln)']].map(([id, name]) => ({ id: 'standard-' + id, name }));
const THEMEN = { ausdauer: /ausdauer|kondition|laufen|puste/i, sprung: /sprung|spring|explosiv|schnell/i, aussehen: /aussehen|muskel|optik|masse|breit|(^|\s)kraft/i, hockey: /hockey/i };
/** Rang eines Themas in den Prioritäten, 0 = ganz oben, 9 = steht nicht drin */
export const rang = (prio, thema) => { const i = (prio ?? []).findIndex(p => THEMEN[thema]?.test(p.name ?? '')); return i < 0 ? 9 : i; };

/** Vorgaben für Läufe: Pulszone, Strecke, Tempo je km ("6:30") */
const vorgaben = a => Object.fromEntries(['zone', 'km', 'tempo'].filter(k => a[k] != null).map(k => [k, a[k]]));
/** Änderungen am Plan, wie sie auch Claude in vorschlaege.json schreibt. Rückgabe: neuer Plan oder null, wenn nichts passt. */
export function wendeAn(plan, aenderung) {
  let e = plan.einheiten, anders = false;
  const p = { ...plan };
  const jede = (id, f) => { e = e.map(x => { if (id && x.id !== id) return x; const u = f(x.uebungen); if (!u) return x; anders = true; return { ...x, uebungen: u }; }); };
  const punkt = a => { const u = uebung(a.uebung); return { id: a.uebung, uebung: a.uebung, saetze: a.saetze ?? u.saetze, wdh: a.wdh ?? u.wdh, pause: a.pause ?? u.pause, ...vorgaben(a) }; };
  for (const a of [aenderung].flat().filter(Boolean)) {
    if (a.op === 'dazu') jede(a.einheit, l => { if (l.some(x => x.uebung === a.uebung)) return null; const n = [...l]; n.splice(a.stelle ?? n.length, 0, punkt(a)); return n; });
    else if (a.op === 'weg') jede(a.einheit, l => (l.some(x => x.uebung === a.uebung) ? l.filter(x => x.uebung !== a.uebung) : null));
    else if (a.op === 'tausch') jede(a.einheit, l => (l.some(x => x.uebung === a.von) && !l.some(x => x.uebung === a.zu) ? l.map(x => (x.uebung === a.von ? { ...punkt({ uebung: a.zu, saetze: x.saetze }), ...(x.super && { super: x.super }) } : x)) : null));
    else if (a.op === 'saetze') jede(a.einheit, l => (l.some(x => x.uebung === a.uebung) ? l.map(x => (x.uebung === a.uebung ? { ...x, ...(a.saetze && { saetze: a.saetze }), ...(a.wdh && { wdh: a.wdh }), ...(a.pause && { pause: a.pause }), ...vorgaben(a) } : x)) : null));
    else if (a.op === 'entlastung') { const w = montag(a.woche); if (!(p.entlastungen ?? []).some(x => x.id === w)) { p.entlastungen = [...(p.entlastungen ?? []), { id: w }]; anders = true; } }
    else if (a.op === 'einheit' && a.neu?.id && a.neu.name && a.neu.uebungen?.length) { if (!e.some(x => x.id === a.neu.id)) { e = [...e, { ...a.neu, uebungen: a.neu.uebungen.map(x => ({ ...punkt(x), ...(x.super && { super: x.super }) })) }]; anders = true; } }
    else if (a.op === 'ausdauer' && a.wert >= 0 && a.wert <= 3) { p.regeln = { ...p.regeln, ausdauer: a.wert }; anders = true; }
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
  if (lage?.verhaeltnis >= 1.4 && lage.erholung != null && lage.erholung < 45) return { grund: 'Gerade ist alles etwas viel.' };
  // Der Grund steht nach Rubens Antwort offen in vorschlaege.json, darum ohne Körperwerte
  if (wochen >= 3 && lage?.werte?.muede) return { grund: 'Gerade ist alles etwas viel.' };
  if (wochen >= 6) return { grund: `${wochen} Wochen ohne leichte Woche.` };
  const steht = new Set(einheiten.filter(e => e.datum >= plusTage(heute, -28)).flatMap(e => e.uebungen.map(x => x.uebung))), zu = [...steht].filter(id => uebung(id).muster && stillstand(verlauf(einheiten, id)) >= 4);
  if (wochen >= 4 && zu.length >= 3) return { grund: `${zu.length} Übungen stehen seit Wochen.` };
  return null;
}

/** Woran arbeiten? [{ id, art, titel, text, muskeln, vorschlag? }] – höchstens fünf, nach den Prioritäten sortiert. */
export function arbeitenAn({ einheiten, plan, prioritaeten = [], ziele = [], heute, sportTage = 0 }) {
  const aus = [], von = plusTage(heute, -28), neu = einheiten.filter(e => e.datum >= von), b = balance(einheiten, von), w = montag(heute);
  const ein = f => plan.einheiten.find(f), hat = id => plan.einheiten.some(e => e.uebungen.some(x => x.uebung === id));
  const zieh = ein(e => e.uebungen.filter(x => uebung(x.uebung).gruppe === 'Ziehen').length >= 2), beine = ein(istBeine), rumpf = ein(e => e.uebungen.some(x => uebung(x.uebung).gruppe === 'Rumpf')) ?? plan.einheiten[0];
  if (neu.length >= 3) {
    if (b.Drücken > 6 && b.Ziehen < b.Drücken * .8) {
      const dazu = ['face_pulls', 'kabelrudern', 'reverse_fly', 'kh_rudern'].find(id => zieh && !zieh.uebungen.some(x => x.uebung === id));
      aus.push({ id: 'ziehen', thema: 'gesund', titel: 'Mehr ziehen', text: `${b.Ziehen} Sätze Ziehen auf ${b.Drücken} Sätze Drücken in vier Wochen. Mehr Rücken hält die Schultern gesund.`, muskeln: ['latissimus', 'obererRuecken'], vorschlag: dazu && zieh && { titel: `${uebung(dazu).name} dazu`, text: `3 Sätze mehr für den Rücken in „${zieh.name}“.`, aenderung: [{ op: 'dazu', einheit: zieh.id, uebung: dazu }] } });
    }
    if (b.Beine < (b.Drücken + b.Ziehen) * .28) aus.push({ id: 'beine', thema: 'sprung', titel: 'Beine kommen zu kurz', text: sportTage >= 4 ? `Nur ${b.Beine} Sätze in vier Wochen. Hockey ersetzt kein Krafttraining für die Beine.` : `Nur ${b.Beine} Sätze in vier Wochen.`, muskeln: ['quadrizeps', 'beinbeuger', 'po'] });
    if (b.Rumpf < 6) { const id = ['pallof_press', 'plank', 'dead_bug'].find(x => !hat(x)); aus.push({ id: 'rumpf', thema: 'hockey', titel: 'Rumpf stärken', text: 'Ein starker Rumpf hilft beim Sprinten, Springen und bei jedem Schuss.', muskeln: ['bauch', 'seite'], vorschlag: id && rumpf && { titel: `${uebung(id).name} dazu`, text: `Zum Schluss von „${rumpf.name}“.`, aenderung: [{ op: 'dazu', einheit: rumpf.id, uebung: id }] } }); }
  }
  const drin = new Set(plan.einheiten.flatMap(e => e.uebungen.map(x => x.uebung)));
  for (const id of drin) {
    const v = verlauf(einheiten, id), s = stillstand(v), u = uebung(id);
    if (s < 4 || !v.length || tageBis(heute, v.at(-1).datum) > 21) continue;
    const zu = u.tausch.find(t => !drin.has(t) && hatBild(t) && uebung(t).gruppe === u.gruppe);
    aus.push({ id: 'steht-' + id, thema: 'aussehen', titel: `${u.name} steht`, text: `Seit ${s} Malen kein neuer Bestwert. Ein neuer Reiz hilft oft.`, muskeln: Object.keys(u.muskeln).filter(m => u.muskeln[m] === 1), uebung: id, vorschlag: zu && { titel: `${uebung(zu).name} statt ${u.name}`, text: 'Für 4–6 Wochen tauschen, danach zurück.', aenderung: [{ op: 'tausch', von: id, zu }] } });
  }
  const prio = prioritaeten.length ? prioritaeten : PRIORITAETEN, wichtig = t => rang(prio, t) < 3 || ziele.some(z => (ZIELARTEN[z.art]?.thema ?? z.art) === t && !z.fertig);
  // ── Ausdauer
  const laeufe = plan.einheiten.filter(istAusdauer), lauf = plan.einheiten.flatMap(e => e.uebungen.map(x => ({ e, x, u: uebung(x.uebung) }))).filter(y => istLauf(y.u));
  if (wichtig('ausdauer') && !lauf.length) aus.push({ id: 'ausdauer-dazu', thema: 'ausdauer', titel: 'Ausdauer einbauen', text: 'Dein Plan hat noch keinen Lauf. Einmal Intervalle und ein lockerer Lauf, die App legt sie um Hockey herum.', muskeln: [], q: ['helgerud07', 'kunz19'], vorschlag: { titel: 'Intervalle und Dauerlauf dazu', text: 'Zwei Laufeinheiten. In Wochen mit viel Hockey plant die App nur eine.', aenderung: LAUFEINHEITEN.map(neu => ({ op: 'einheit', neu })) } });
  else if (wichtig('ausdauer') && neu.length >= 4 && laeufe.length) {
    const m = neu.filter(e => e.datum > plusTage(heute, -14)).reduce((a, e) => { const y = laufMinuten(e); return a + y.hart + y.locker; }, 0);
    if (m < 15) aus.push({ id: 'ausdauer-fehlt', thema: 'ausdauer', titel: 'Laufen kommt zu kurz', text: `${m < 1 ? 'Kein Lauf' : `Nur ${Math.round(m)} Minuten Laufen`} in zwei Wochen. Schon 25 Minuten mit Intervallen bringen viel.`, muskeln: [], q: ['engel18'] });
  }
  // ── Sprungkraft
  if (wichtig('sprung') && beine) {
    const id = ['box_jumps', 'sprung_kniebeugen', 'seitspruenge'].find(x => !hat(x)), l = beine.uebungen, da = l.findIndex(x => uebung(x.uebung).gruppe === 'Explosiv');
    if (da > 0) aus.push({ id: 'sprung-zuerst', thema: 'sprung', titel: 'Sprünge zuerst', text: 'Springen bringt am meisten, wenn die Beine noch frisch sind.', muskeln: ['quadrizeps', 'waden', 'po'], q: ['zhang26'], vorschlag: { titel: 'Sprünge an den Anfang', text: `${uebung(l[da].uebung).name} wird die erste Übung in „${beine.name}“.`, aenderung: [{ op: 'weg', einheit: beine.id, uebung: l[da].uebung }, { op: 'dazu', einheit: beine.id, stelle: 0, ...l[da] }] } });
    else if (id && l.filter(x => uebung(x.uebung).gruppe === 'Explosiv').length < 2) aus.push({ id: 'sprung-dazu', thema: 'sprung', titel: 'Mehr Sprünge', text: 'Zwei Sprungübungen pro Woche passen gut zu deinem Ziel.', muskeln: ['quadrizeps', 'waden', 'po'], q: ['zhang26', 'markovic07'], vorschlag: { titel: `${uebung(id).name} dazu`, text: `3 kurze Sätze am Anfang von „${beine.name}“, volle Pause.`, aenderung: [{ op: 'dazu', einheit: beine.id, uebung: id, saetze: 3, stelle: Math.max(0, da + 1) }] } });
  }
  // ── Aussehen: der sichtbare Muskel mit den wenigsten Sätzen
  if (wichtig('aussehen') && neu.filter(e => !istAusdauer(e)).length >= 6) {
    const m = muskelSaetze(einheiten, von, heute), wenig = Object.keys(SICHTBAR).map(k => ({ k, n: (m[k]?.saetze ?? 0) / 4 })).filter(x => x.n < 7).sort((a, b) => a.n - b.n)[0];
    if (wenig) {
      const e = plan.einheiten.find(y => !istAusdauer(y) && y.uebungen.some(x => uebung(x.uebung).muskeln[wenig.k] === 1)), x = e?.uebungen.find(y => uebung(y.uebung).muskeln[wenig.k] === 1 && y.saetze < 5), neuU = SICHTBAR[wenig.k], ziel = e ?? plan.einheiten.find(y => !istAusdauer(y) && y.uebungen.some(z => uebung(z.uebung).gruppe === uebung(neuU).gruppe));
      aus.push({ id: 'muskel-' + wenig.k, thema: 'aussehen', titel: `Mehr für: ${MUSKELN[wenig.k]}`, text: `Etwa ${Math.round(wenig.n)} ${Math.round(wenig.n) === 1 ? 'Satz' : 'Sätze'} pro Woche in vier Wochen. Für sichtbare Muskeln sind 10 und mehr ein guter Wert.`, muskeln: [wenig.k], q: ['schoenfeld17', 'schoenfeld16'], vorschlag: x ? { titel: `Ein Satz mehr: ${uebung(x.uebung).name}`, text: `${x.saetze + 1} statt ${x.saetze} Sätze in „${e.name}“.`, aenderung: [{ op: 'saetze', einheit: e.id, uebung: x.uebung, saetze: x.saetze + 1 }] } : ziel && !hat(neuU) ? { titel: `${uebung(neuU).name} dazu`, text: `3 Sätze in „${ziel.name}“.`, aenderung: [{ op: 'dazu', einheit: ziel.id, uebung: neuU }] } : null });
    }
  }
  // ── Feedback leicht / passt / hart
  const g = gefuehl(einheiten, plusTage(heute, -14)), kraft = plan.einheiten.filter(e => !istAusdauer(e));
  if (g.n >= 15 && g.h > .6) { const e = [...kraft].sort((a, b) => b.uebungen.reduce((s, x) => s + x.saetze, 0) - a.uebungen.reduce((s, x) => s + x.saetze, 0))[0], x = e?.uebungen.find(y => !uebung(y.uebung).muster && y.saetze > 2); aus.push({ id: 'gefuehl-hart', thema: 'gesund', titel: 'Es ist gerade viel', text: `${Math.round(g.h * 100)} % deiner Sätze waren in zwei Wochen hart. Etwas weniger bringt oft mehr.`, muskeln: [], vorschlag: x && { titel: `Ein Satz weniger: ${uebung(x.uebung).name}`, text: `${x.saetze - 1} statt ${x.saetze} Sätze in „${e.name}“.`, aenderung: [{ op: 'saetze', einheit: e.id, uebung: x.uebung, saetze: x.saetze - 1 }] } }); }
  else if (g.n >= 15 && g.l > .6) { const e = kraft[0], x = e?.uebungen.find(y => uebung(y.uebung).muster && y.saetze < 5); aus.push({ id: 'gefuehl-leicht', thema: 'aussehen', titel: 'Da geht mehr', text: `${Math.round(g.l * 100)} % deiner Sätze waren leicht. Der letzte Satz darf ruhig schwer sein.`, muskeln: [], q: ['schoenfeld17'], vorschlag: x && { titel: `Ein Satz mehr: ${uebung(x.uebung).name}`, text: `${x.saetze + 1} statt ${x.saetze} Sätze in „${e.name}“.`, aenderung: [{ op: 'saetze', einheit: e.id, uebung: x.uebung, saetze: x.saetze + 1 }] } }); }
  // ── Position im Hockey
  const pos = position(plan.regeln, heute);
  if (pos) {
    const y = lauf.find(z => z.u.hart);
    if (y && y.x.uebung !== pos.lauf && !hat(pos.lauf)) aus.push({ id: 'position-lauf-' + plan.regeln.position, thema: 'ausdauer', titel: `Passend zu ${pos.name}${pos.rolle ? `, ${pos.rolle}` : ''}`, text: pos.text, muskeln: [], q: pos.zahlen ? ['james21'] : [], vorschlag: { titel: `${uebung(pos.lauf).name} statt ${y.u.name}`, text: `Passt besser zu deiner Position (${pos.name}).`, aenderung: [{ op: 'tausch', einheit: y.e.id, von: y.x.uebung, zu: pos.lauf }] } });
    if (beine && !hat(pos.kraft) && (pos.kraft === 'seitspruenge' || (!hat('bulgarisch') && !hat('ausfallschritte')))) aus.push({ id: 'position-kraft-' + plan.regeln.position + (pos.kraft === 'seitspruenge' ? '-seite' : ''), thema: 'hockey', titel: pos.kraft === 'seitspruenge' ? 'Schneller zur Seite' : 'Einbeinig stärker', text: pos.kraft === 'seitspruenge' ? 'In der Halle bremst und startest du dauernd zur Seite.' : 'Antritte und weite Schritte im Hockey kommen von einem Bein.', muskeln: ['po', 'quadrizeps', 'adduktoren'], vorschlag: { titel: `${uebung(pos.kraft).name} dazu`, text: `3 Sätze in „${beine.name}“, passend zu ${pos.name}.`, aenderung: [{ op: 'dazu', einheit: beine.id, uebung: pos.kraft }] } });
  } else if (rang(prio, 'hockey') === 0 && !hat('seitspruenge') && !hat('ausfallschritte') && !hat('bulgarisch') && beine) aus.push({ id: 'hockey-einbeinig', thema: 'hockey', titel: 'Einbeinig stärker', text: 'Antritte und Ausfallschritte im Hockey kommen von einem Bein.', muskeln: ['po', 'quadrizeps', 'adduktoren'], vorschlag: { titel: 'Bulgarische Kniebeugen dazu', text: `3 Sätze in „${beine.name}“.`, aenderung: [{ op: 'dazu', einheit: beine.id, uebung: 'bulgarisch' }] } });
  // Reihenfolge nach den Prioritäten. Was die Gesundheit betrifft, bleibt vorn.
  const platz = a => (!a.thema || a.thema === 'gesund' ? -1 : Math.min(8, rang(prio, a.thema)));
  return aus.map((a, i) => [a, i]).sort(([a, i], [b, j]) => platz(a) - platz(b) || i - j).slice(0, 5).map(([a]) => ({ ...a, vorschlag: a.vorschlag ? { id: `${a.id}-${w}`, art: 'plan', lokal: true, muskeln: a.muskeln, quellen: a.q, ...a.vorschlag } : null }));
}

/** Kurze Zahlen ohne Gesundheitswerte, für den Trainer im Claude-Projekt (gym-daten/stand.json). */
export function kurzstand({ einheiten, heute, serie, plan }) {
  const w = montag(heute), ids = [...new Set(einheiten.filter(e => e.datum >= plusTage(heute, -56)).flatMap(e => e.uebungen.map(x => x.uebung)))];
  return {
    hinweis: 'Automatisch aus der Gym-App. Nur Trends in Prozent, keine Gewichte und keine Gesundheitswerte.',
    stand: heute, wochenInFolge: serie.wochen, einheitenDieseWoche: einheiten.filter(e => e.datum >= w).length, einheitenLetzte4Wochen: einheiten.filter(e => e.datum >= plusTage(heute, -28)).length,
    letzteEinheiten: [...einheiten].sort((a, b) => a.datum.localeCompare(b.datum)).slice(-6).map(e => ({ datum: e.datum, name: e.name, saetze: satzZahl(e) })),
    balance4Wochen: balance(einheiten, plusTage(heute, -28)),
    uebungen: ids.map(id => ({ uebung: uebung(id).name, trendProzent: trend(verlauf(einheiten, id), heute), ohneBestwertSeit: stillstand(verlauf(einheiten, id)) })).filter(x => x.trendProzent != null),
    leichteWochen: (plan.entlastungen ?? []).map(x => x.id).slice(-3),
  };
}
export const muskelNamen = l => l.map(m => MUSKELN[m]).join(', ');
