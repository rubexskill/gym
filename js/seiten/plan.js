// Seite „Plan“: die nächsten zwei Wochen, die Einheiten zum Bearbeiten, Spiele und Prioritäten.
import { $, html, zeige, ICON, PFEIL, neueId } from '../hilfe.js';
import { aktionen } from '../akt.js';
import { blatt, formular, meldung, menue } from '../blatt.js';
import { figur, tagArt } from '../bausteine.js';
import { uebung, kurzName, bereiche, istAusdauer, istLauf } from '../uebungen.js';
import { zielText, dauerS } from '../logik.js';
import { grund, istBeine } from '../planer.js';
import { sortierbar } from '../sortieren.js';
import { waehleUebung, zeigeSzene } from '../uebungsblatt.js';
import { TAGE, datumVon, plusTage, kurzesDatum, kurzZeit, montag } from '../zeit.js';
import { ersetze } from '../speicher.js';
import { belege, planWarum, quellenFuer } from '../quellen.js';
import { POSITIONEN, ROLLEN, position, saison } from '../profil.js';
import { SZENEN } from '../hockey.js';
import { rang } from '../ratgeber.js';
import * as S from '../stand.js';

function wochenListe(start, titel) {
  const h = S.heute(), l = S.woche(start).filter(x => x.datum >= h || S.getanAm(x.datum).kraft.length || S.getanAm(x.datum).sport.length), leicht = S.istEntlastung(start);
  return html`<section class="karte" data-akt="mehr" data-was="woche" data-id="${montag(start)}" data-karte><div class="kopfzeile"><h2 class="titel">${titel}</h2>${leicht ? html`<button class="textknopf gross" data-akt="leichtWeg" data-w="${montag(start)}">Leichte Woche ✓</button>` : html`<button class="textknopf gross" data-akt="leichtAn" data-w="${montag(start)}">Leichte Woche</button>`}</div>
    <div class="tagliste">${l.map(x => { const g = S.getanAm(x.datum), a = tagArt(x, g), s = x.sport[0], w = !x.vorbei && !g.kraft.length ? grund(x, S.sport) : ''; return html`<button class="tagzl ${a.k} ${x.datum === h ? 'heute' : ''}" data-akt="${g.kraft.length ? 'einheitZeigen' : 'tagMenue'}" data-id="${g.kraft[0]?.id ?? ''}" data-tag="${x.datum}"><span class="wann"><b>${TAGE[datumVon(x.datum).getDay()]}</b><small>${datumVon(x.datum).getDate()}.</small></span><span class="wkreis">${a.i || html`<i></i>`}</span><span class="links"><b>${s?.spiel ? s.titel : a.lang ?? (a.t || 'Pause')}${x.sport.length && x.einheit ? ` + ${x.einheit.name}` : x.einheit?.dazu && !g.kraft.length ? ' + Laufen' : ''}</b><small>${[s?.zeit && !g.kraft.length ? kurzZeit(s.zeit) + ' Uhr' : '', g.kraft.length ? 'geschafft' : w].filter(Boolean).join(' · ').replace(' · Zählt', ' · zählt')}</small></span>${x.fest ? html`<em>fest</em>` : ''}</button>`; })}</div>
    ${S.woche(start).ausgelassen?.length && start === h ? html`<p class="hinweis">Diese Woche ist kein guter Platz mehr für ${S.woche(start).ausgelassen.map(e => e.name).join(' und ')}. Nächste Woche geht es damit weiter.</p>` : ''}</section>`;
}
/** Worum es geht: Muskeln, bei Beintagen auch Sprünge und Rumpf, damit nicht zweimal dasselbe dasteht. */
const worum = e => { const g = new Set(e.uebungen.map(x => uebung(x.uebung).gruppe)), b = bereiche(e.uebungen.map(x => x.uebung)); return [...(g.has('Explosiv') ? ['Sprünge'] : []), ...b, ...(g.has('Rumpf') && !b.includes('Rumpf') && b.length < 2 ? ['Rumpf'] : [])].join(', '); };
export function zeichne(el) {
  const h = S.heute(), p = S.plan(), sp = [...p.spiele].filter(s => s.datum >= h).sort((a, b) => a.datum.localeCompare(b.datum)), prio = S.prioritaeten();
  zeige(el, html`<header class="kopf"><div><p class="datum">Passt sich Hockey an</p><h1>Plan</h1></div><div class="kopfrechts"><button class="pill glas" data-akt="spielNeu">${ICON.spiel}Spiel</button></div></header>
    ${S.istBeispiel() ? html`<div class="einladung schmal" data-akt="mehr" data-was="beispiel" data-karte><b>Das ist ein Beispielplan</b><p>Ändere ihn, wie du willst. Deinen echten Plan bringt dein Trainer.</p></div>` : ''}
    <div class="spalten"><div class="spalte">${wochenListe(h, 'Diese Woche')}${wochenListe(plusTage(h, 7), 'Nächste Woche')}</div>
    <div class="spalte"><section class="karte" data-akt="mehr" data-was="warum" data-karte><div class="kopfzeile"><h2 class="titel">Einheiten</h2><button class="textknopf gross" data-akt="einheitNeu">Neu</button></div>
      <div class="einheiten">${p.einheiten.map(e => html`<button class="einheitkarte" data-akt="einheitBearbeiten" data-id="${e.id}">${figur(e.bild ?? e.uebungen[0]?.uebung ?? '')}<b>${e.name}</b><small>${istAusdauer(e) ? e.hinweis ?? 'Ausdauer' : worum(e)}</small><em>${istAusdauer(e) ? '' : `${e.uebungen.length} Übungen · `}${S.minutenVon(e)} Min</em></button>`)}</div></section>
    <section class="karte" data-akt="mehr" data-was="prios" data-karte><div class="kopfzeile"><h2 class="titel">Meine Prioritäten</h2><button class="textknopf gross" data-akt="prioNeu">Dazu</button></div>
      ${prio.length ? html`<div class="prios">${prio.map((x, i) => html`<div class="priozl" data-zeile="${x.id}"><span class="nr">${i + 1}</span><button class="links" data-akt="prioWeg" data-id="${x.id}"><b class="eine">${x.name}</b></button><span class="griff" aria-label="Verschieben">${ICON.griff}</span></div>`)}</div>` : ''}<p class="hinweis">Zieh sie in deine Reihenfolge. Plan und Vorschläge richten sich danach, und Hockey gibt immer den Rahmen vor.</p>${rang(prio, 'ausdauer') === 9 ? html`<button class="knopf zweit" data-akt="prioVorschlag">Ausdauer, Sprungkraft, Aussehen</button>` : ''}</section>
    ${sp.length ? html`<section class="karte" data-akt="mehr" data-was="spiele" data-karte><div class="kopfzeile"><h2 class="titel">Spiele</h2></div><div class="tagliste">${sp.map(s => html`<button class="tagzl spiel" data-akt="spielZeigen" data-id="${s.id}"><span class="wann"><b>${TAGE[datumVon(s.datum).getDay()]}</b><small>${datumVon(s.datum).getDate()}.</small></span><span class="wkreis">${ICON.spiel}</span><span class="links"><b class="eine">${s.titel || 'Spiel'}</b><small>${kurzesDatum(s.datum)}${s.zeit ? ` · ${kurzZeit(s.zeit)} Uhr` : ''}</small></span>${PFEIL}</button>`)}</div></section>` : ''}</div></div>
    <section class="karte" data-akt="mehr" data-was="warum" data-karte><div class="kopfzeile"><h2 class="titel">Warum dieser Plan?</h2></div>
      <button class="posknopf" data-akt="position"><span class="wkreis">${ICON.hockey}</span><span class="links"><b>${posName(position(p.regeln, S.heute())) || 'Deine Position im Hockey'}</b><small>${position(p.regeln, S.heute())?.text ?? 'Sag mir, wo du spielst. Dann passen Läufe und Beinübungen dazu.'}</small></span>${PFEIL}</button>${planWarum()}</section>`);
  const box = $('.prios', el);
  if (box && !box.dataset.an) { box.dataset.an = 1; sortierbar(box, ids => ersetze('ziele', { prioritaeten: ids.map(id => S.prioritaeten().find(x => x.id === id)) })); }
}

aktionen.leichtAn = b => { S.aenderePlan([{ op: 'entlastung', woche: b.dataset.w }]); meldung('Leichte Woche: weniger Sätze und Gewicht'); };
aktionen.leichtWeg = b => S.setzePlan({ entlastungen: S.plan().entlastungen.filter(x => x.id !== b.dataset.w) }, false);

// ── Spiele ────────────────────────────────────────────────
const SPORT = ['Hockey', 'Basketball', 'Fußball', 'Anderes'].map(x => [x, x]);
export function spielForm(s = null, datum = S.heute()) {
  formular({ titel: s ? 'Spiel' : 'Neues Spiel', werte: { titel: s?.titel ?? '', art: s?.art || 'Hockey', datum: s?.datum ?? datum, zeit: s?.zeit ?? '' },
    felder: [{ art: 'wahl', name: 'art', text: 'Sport', optionen: SPORT }, { name: 'titel', text: 'Gegner oder Name', platz: 'freiwillig' }, { name: 'datum', text: 'Tag', art: 'date' }, { name: 'zeit', text: 'Uhrzeit', art: 'time' }],
    speichern: w => { if (!w.datum) return 'An welchem Tag?'; const art = w.art === 'Anderes' ? '' : w.art; S.speichere('plan', 'spiele', { ...s, datum: w.datum, zeit: w.zeit, art, titel: w.titel || (art ? art + '-Spiel' : 'Spiel') }); meldung('Der Plan rückt drumherum'); },
    loeschen: s && (() => { const z = S.entferne('plan', 'spiele', s.id); meldung('Spiel gelöscht', { text: 'Rückgängig', tu: z }); }) });
}
aktionen.spielNeu = () => spielForm();
aktionen.spielZeigen = b => spielForm(S.plan().spiele.find(s => s.id === b.dataset.id));

// ── Prioritäten ───────────────────────────────────────────
aktionen.prioNeu = () => formular({ titel: 'Priorität', felder: [{ name: 'name', text: 'z. B. Ausdauer' }], speichern: w => { if (!w.name) return 'Was ist dir wichtig?'; S.festePrioritaeten(); S.speichere('ziele', 'prioritaeten', { name: w.name }); } });
aktionen.prioVorschlag = () => ersetze('ziele', { prioritaeten: ['Ausdauer', 'Sprungkraft', 'Aussehen (Muskeln)'].map(name => ({ id: neueId(), name })) });
aktionen.prioWeg = b => { const r = b.getBoundingClientRect(), p = S.prioritaeten().find(x => x.id === b.dataset.id); menue(r.left, r.bottom, p.name, [{ text: 'Umbenennen', tu: () => formular({ titel: 'Priorität', felder: [{ name: 'name', text: 'Name' }], werte: p, speichern: w => { if (!w.name) return 'Bitte einen Namen.'; S.festePrioritaeten(); S.speichere('ziele', 'prioritaeten', { ...p, name: w.name }); } }) }, { text: 'Entfernen', rot: true, tu: () => { if (S.prioritaeten().length < 2) return meldung('Eine muss bleiben'); S.festePrioritaeten(); const z = S.entferne('ziele', 'prioritaeten', p.id); meldung('Entfernt', { text: 'Rückgängig', tu: z }); } }]); };

// ── Position ──────────────────────────────────────────────
const posName = q => q && q.name + (q.rolle ? `, ${q.rolle}` : '');
const meter = m => m.toLocaleString('de-DE');
const abwehrTeil = r => {
  const wo = saison(S.heute());
  return (wo === 'halle' ? ['halle', 'feld'] : ['feld', 'halle']).map(w => {
    const x = ROLLEN[w][r[w + 'Rolle']];
    return html`<h3>${w === 'halle' ? 'In der Halle, zu zweit hinten' : 'Auf dem Feld'}</h3><div class="reiter feldwahl" role="group">${Object.entries(ROLLEN[w]).map(([id, y]) => html`<button data-rolle="${id}" data-wo="${w}" aria-pressed="${y === x ? 'true' : 'false'}">${y.name}</button>`)}</div>
      ${x ? html`<p class="fliess">${x.text}</p><div class="gruppe">${x.szenen.map(z => html`<button class="gzl" data-szene="${z}"><span class="links">${SZENEN[z].name}</span>${PFEIL}</button>`)}</div>` : ''}`;
  });
};
aktionen.position = () => {
  const b = blatt({ titel: 'Deine Position', dateien: ['plan'], inhalt: () => { const r = S.plan().regeln ?? {}, k = r.position, q = POSITIONEN[k]; return html`<div class="auswahl zwei">${Object.entries(POSITIONEN).map(([id, x]) => html`<button data-pos="${id}" aria-pressed="${id === k ? 'true' : 'false'}">${x.name}</button>`)}</div>
      ${q ? html`<p class="fliess">${q.text}</p>${k === 'abwehr' ? abwehrTeil(r) : ''}${q.zahlen ? html`<h3>So viel laufen Profis dort pro Spiel</h3><div class="gruppe"><div class="gzl"><span class="links">Gesamt</span><b class="ziffern">${meter(q.zahlen.strecke)} m</b></div><div class="gzl"><span class="links">Davon schnell</span><b class="ziffern">${meter(q.zahlen.schnell)} m</b></div><div class="gzl"><span class="links">Davon Sprint</span><b class="ziffern">${meter(q.zahlen.sprint)} m</b></div></div>${belege(k === 'abwehr' ? ['james21', 'lin23'] : ['james21'])}` : ''}<p class="hinweis">${k === 'abwehr' ? 'Gemessen auf dem Feld. Für Verteidiger in der Halle haben wir keine Studie gefunden, das ist aus dem Spiel abgeleitet. Von November bis Februar richten sich die Vorschläge nach der Halle, sonst nach dem Feld.' : 'Passt etwas im Plan nicht dazu, steht ein Vorschlag auf „Heute“.'}</p>` : html`<p class="hinweis">Danach richten sich die Vorschläge für Läufe und Beine.</p>`}`; } });
  b.el.addEventListener('click', e => {
    const k = e.target.closest('[data-pos]')?.dataset.pos, r = e.target.closest('[data-rolle]')?.dataset, z = e.target.closest('[data-szene]')?.dataset.szene, alt = S.plan().regeln ?? {};
    if (z) return zeigeSzene(z);
    if (k) S.setzePlan({ regeln: { ...alt, position: alt.position === k ? null : k } }, false); else if (r) S.setzePlan({ regeln: { ...alt, [r.wo + 'Rolle']: alt[r.wo + 'Rolle'] === r.rolle ? null : r.rolle } }, false); else return;
    b.neu();
  });
};

// ── Einheit bearbeiten ────────────────────────────────────
const sichere = e => S.setzePlan({ einheiten: S.plan().einheiten.some(x => x.id === e.id) ? S.plan().einheiten.map(x => (x.id === e.id ? e : x)) : [...S.plan().einheiten, e] });
aktionen.einheitNeu = () => formular({ titel: 'Neue Einheit', felder: [{ name: 'name', text: 'Name' }], speichern: w => { if (!w.name) return 'Wie heißt sie?'; const e = { id: neueId(), name: w.name, uebungen: [] }; sichere(e); setTimeout(() => bearbeite(e.id), 300); } });
aktionen.einheitBearbeiten = b => bearbeite(b.dataset.id);
function bearbeite(id) {
  let auf = null;
  const e = () => S.einheit(id), setze = l => { sichere({ ...e(), uebungen: l }); };
  const b = blatt({ titel: e().name, dateien: ['plan'], art: 'planblatt', kopf: html`<button data-mehr aria-label="Mehr">${ICON.mehr}</button>`,
    inhalt: () => { const x = e(); if (!x) return ''; return html`<p class="hinweis">Etwa ${S.minutenVon(x, '2000-01-01')} Minuten${istBeine(x) ? '. Schwere Beine: nie am Tag vor Hockey oder einem Spiel' : ''}.</p>${belege(quellenFuer(x.uebungen.map(y => y.uebung)))}
      <div class="gruppe bearbeiten">${x.uebungen.map((y, i) => { const u = uebung(y.uebung), n = x.uebungen[i + 1], paar = y.super && n?.super === y.super, offen = auf === y.uebung; return html`<div class="bzl ${paar ? 'paar' : ''} ${offen ? 'offen' : ''}" data-zeile="${y.uebung}"><div class="bkopf"><button class="bauf" data-auf="${y.uebung}" aria-expanded="${offen ? 'true' : 'false'}"><span class="uebild">${figur(y.uebung)}</span><span class="links"><b class="name">${kurzName(y.uebung)}</b><small>${y.saetze} × ${zielText(u, y.wdh)}${(y.pause ?? u.pause) ? ` · Pause ${dauerS(y.pause ?? u.pause)}` : ''}</small></span></button><span class="griff">${ICON.griff}</span></div>
        ${offen ? html`<div class="bmehr">
          <div class="gzl"><span class="links">${istLauf(u) ? 'Runden' : 'Sätze'}</span>${zl('saetze', y.saetze)}</div>
          <div class="gzl spanne"><span class="links">${istLauf(u) ? 'Minuten' : u.art === 'zeit' ? 'Sekunden' : 'Wdh'}</span>${u.hart ? zl('gleich', y.wdh[0], Math.round(y.wdh[0] / 60)) : html`${zl('von', y.wdh[0], istLauf(u) ? Math.round(y.wdh[0] / 60) : y.wdh[0])}<span>–</span>${zl('bis', y.wdh[1], istLauf(u) ? Math.round(y.wdh[1] / 60) : y.wdh[1])}`}</div>
          <div class="gzl"><span class="links">Pause</span>${zl('pause', y.pause ?? u.pause, dauerS(y.pause ?? u.pause))}</div>
          ${n ? html`<label class="gzl"><span class="links">Supersatz mit ${uebung(n.uebung).name}</span><input class="schalter" type="checkbox" role="switch" data-super ${paar ? 'checked' : ''}></label>` : ''}
          <div class="knoepfe"><button class="knopf zweit" data-tausch>Tauschen</button><button class="knopf rot" data-weg>Entfernen</button></div></div>` : ''}</div>`; })}</div>
      <div class="gruppe"><button class="gzl tat" data-dazu>Übung dazu</button></div>`; } });
  const zl = (k, w, text = w) => html`<span class="zaehler"><button data-k="${k}" data-r="-1" aria-label="weniger">−</button><b class="ziffern">${text}</b><button data-k="${k}" data-r="1" aria-label="mehr">+</button></span>`;
  b.neu();
  const anbinden = () => { const g = $('.bearbeiten', b.el); if (g) sortierbar(g, ids => setze(ids.map(i => e().uebungen.find(y => y.uebung === i)))); };
  b.beiNeu = anbinden; anbinden();
  b.el.addEventListener('click', ev => {
    const h = s => ev.target.closest(s), l = e()?.uebungen ?? [], i = l.findIndex(y => y.uebung === auf), y = l[i];
    const a = h('[data-auf]'); if (a) { auf = auf === a.dataset.auf ? null : a.dataset.auf; return b.neu(); }
    const k = h('[data-k]');
    if (k && y) { const r = Number(k.dataset.r), u = uebung(y.uebung), st = u.art === 'zeit' ? (istLauf(u) || y.wdh[1] >= 120 ? 60 : 5) : 1, n = { ...y, wdh: [...y.wdh] };
      if (k.dataset.k === 'saetze') n.saetze = Math.max(1, Math.min(10, y.saetze + r)); if (k.dataset.k === 'pause') n.pause = Math.max(0, Math.min(300, (y.pause ?? u.pause) + r * 15));
      if (k.dataset.k === 'gleich') n.wdh = [0, 1].map(() => Math.max(60, y.wdh[0] + r * 60));
      if (k.dataset.k === 'von') { n.wdh[0] = Math.max(st, y.wdh[0] + r * st); n.wdh[1] = Math.max(n.wdh[0], n.wdh[1]); } if (k.dataset.k === 'bis') { n.wdh[1] = Math.max(1, y.wdh[1] + r * st); n.wdh[0] = Math.min(n.wdh[0], n.wdh[1]); }
      return setze(l.map(z => (z === y ? n : z))); }
    if (h('[data-weg]') && y) { const alt = l; setze(l.filter(z => z !== y)); return meldung(`${uebung(y.uebung).name} entfernt`, { text: 'Rückgängig', tu: () => setze(alt) }); }
    if (h('[data-tausch]') && y) return waehleUebung({ titel: 'Tauschen gegen', vorschlaege: uebung(y.uebung).tausch, beiWahl: id2 => { if (l.some(z => z.uebung === id2)) return meldung('Ist schon in der Einheit'); const u = uebung(id2); auf = id2; setze(l.map(z => (z === y ? { ...y, id: id2, uebung: id2, wdh: u.wdh, pause: u.pause } : z))); } });
    if (h('[data-dazu]')) return waehleUebung({ titel: 'Übung dazu', beiWahl: id2 => { if (l.some(z => z.uebung === id2)) return meldung('Ist schon in der Einheit'); const u = uebung(id2); auf = id2; setze([...l, { id: id2, uebung: id2, saetze: u.saetze, wdh: u.wdh, pause: u.pause }]); } });
    const m = h('[data-mehr]');
    if (m) { const r = m.getBoundingClientRect(); menue(r.left, r.bottom + 4, e().name, [{ text: 'Umbenennen', tu: () => formular({ titel: 'Umbenennen', felder: [{ name: 'name', text: 'Name' }], werte: { name: e().name }, speichern: w => { if (!w.name) return 'Bitte einen Namen.'; sichere({ ...e(), name: w.name }); $('h2', b.el).textContent = w.name; } }) }, { text: 'Einheit löschen', rot: true, tu: () => { if (S.plan().einheiten.length < 2) return meldung('Eine Einheit muss bleiben'); const alt = S.plan().einheiten; b.zu(); S.setzePlan({ einheiten: alt.filter(z => z.id !== id) }); meldung('Einheit gelöscht', { text: 'Rückgängig', tu: () => S.setzePlan({ einheiten: alt }) }); } }]); }
  });
  b.el.addEventListener('change', ev => { if (!ev.target.matches('[data-super]')) return; const l = e().uebungen, i = l.findIndex(y => y.uebung === auf), an = ev.target.checked, k = an ? l[i].super ?? l[i + 1].super ?? neueId() : null; setze(l.map((y, j) => { if (an) return j === i || j === i + 1 ? { ...y, super: k } : y; if (j !== i + 1 && j !== i) return y; const { super: _, ...rest } = y; const nochVor = j === i && l[i - 1]?.super === y.super, nochNach = j === i + 1 && l[i + 2]?.super === y.super; return nochVor || nochNach ? y : rest; })); });
}
