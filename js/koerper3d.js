// Der drehbare 3D-Körper (WebGL 2, ohne Bibliothek): als Muskelkarte und als bewegte Übung.
// Modell und Bewegungen rechnet werkzeuge/figuren aus, dieselben wie für die Bilder. So passt beides genau übereinander.

import { istStill, nachRuhe } from './geste.js';

const DATEN = new URL('../daten/', import.meta.url);
let geladen;
/** Modell und Bewegungen einmal laden und für alle Ansichten behalten. */
export function laden() {
  return geladen ??= (async () => {
    const [bin, bew] = await Promise.all([fetch(new URL('modell.bin', DATEN)), fetch(new URL('bewegungen.json', DATEN))].map(async a => { const r = await a; if (!r.ok) throw new Error('3D-Daten fehlen'); return r; }));
    const puffer = await bin.arrayBuffer(), b = await bew.json(), [n, anzahl] = new Uint32Array(puffer, 0, 2);
    let o = 8;
    const nimm = len => { const a = new Uint8Array(puffer, o, len); o += len; return a; };
    const punkte = nimm(n * 6 + (n % 2 ? 2 : 0)), normalen = nimm(n * 4), werte = nimm(n * 8), knochen = nimm(n * 4), gewichte = nimm(n * 4), dreiecke = nimm(anzahl * 2);
    return { ...b, n, anzahl, punkte, normalen, werte, knochen, gewichte, dreiecke, fertig: {} };
  })().catch(e => { geladen = null; throw e; });
}
/** Hockey-Schleifen (daten/hockey.json) nachladen, erst wenn jemand „Fürs Hockey“ antippt. */
let hockeyDa;
export function ladeHockey() {
  return hockeyDa ??= (async () => {
    const [m, r] = await Promise.all([laden(), fetch(new URL('hockey.json', DATEN))]);
    if (!r.ok) throw new Error('Hockey-Daten fehlen');
    const h = await r.json();
    for (const [id, s] of Object.entries(h.szenen)) m.uebungen['hockey_' + id] = { ...s, ablauf: 'runde', fest: h };
    return m;
  })().catch(e => { hockeyDa = null; throw e; });
}
const quatMal = ([a, b, c, d], [e, f, g, h]) => [d * e + a * h + b * g - c * f, d * f - a * g + b * h + c * e, d * g + a * f - b * e + c * h, d * h - a * e - b * f - c * g];
/** Aus den knappen Hockey-Daten alle Knochen rechnen: Finger aus Faust und lockerer Hand, Orte aus den Gelenken. Das letzte Bild ist wieder das erste. */
function entpacke(m, u) {
  const { namen, teile, eltern, finger } = u.fest, N = u.bilder + 1, n = m.ruhe.length, nr = Object.fromEntries(namen.map((k, i) => [k, i])), q = i16(u.q), p = i16(u.p), s = i16(u.s), ba = i16(u.ball), kr = Uint8Array.from(atob(u.kraft), c => c.charCodeAt(0));
  const Q = new Float32Array(N * n * 4), P = new Float32Array(N * n * 3), folge = [], drin = new Set(); while (folge.length < n) for (let k = 0; k < n; k++) if (!drin.has(k) && (eltern[k] < 0 || drin.has(eltern[k]))) { folge.push(k); drin.add(k); }
  for (let b = 0; b < N; b++) {
    const z = b % u.bilder, R = [], hin = b === u.bilder ? 1 : 0;
    namen.forEach((_, k) => { R[k] = [0, 0, 0, 1]; });
    teile.forEach((name, i) => { R[nr[name]] = [0, 1, 2, 3].map(c => q[(z * teile.length + i) * 4 + c] / 32767); });
    for (const name of Object.keys(finger.faust)) { const l = name.endsWith('_l'), zu = (kr[z * 3 + (l ? 0 : 1)] / 255 - .35) / .65, a = finger.locker[name], e = finger.faust[name], v = a[0] * e[0] + a[1] * e[1] + a[2] * e[2] + a[3] * e[3] < 0 ? -1 : 1; R[nr[name]] = norm(quatMal(R[nr[l ? 'hand_l' : 'hand_r']], norm(a.map((x, c) => x + (e[c] * v - x) * zu)))); }
    if (hin) R.forEach((r, k) => { const o = ((b - 1) * n + k) * 4; if (r[0] * Q[o] + r[1] * Q[o + 1] + r[2] * Q[o + 2] + r[3] * Q[o + 3] < 0) R[k] = r.map(x => -x); });
    else if (b) R.forEach((r, k) => { const o = ((b - 1) * n + k) * 4; if (r[0] * Q[o] + r[1] * Q[o + 1] + r[2] * Q[o + 2] + r[3] * Q[o + 3] < 0) R[k] = r.map(x => -x); });
    const O = [];
    for (const k of folge) {
      const e = eltern[k];
      if (namen[k] === 'pelvis') O[k] = [0, 1, 2].map(c => p[z * 3 + c] / 1e4);
      else if (e < 0) O[k] = [...m.ruhe[k]];
      else { const M = quatM(R[e]), d = minus(m.ruhe[k], m.ruhe[e]); O[k] = [0, 1, 2].map(c => O[e][c] + M[0][c] * d[0] + M[1][c] * d[1] + M[2][c] * d[2]); }
      Q.set(R[k], (b * n + k) * 4); P.set(O[k].map(x => x * 1e4), (b * n + k) * 3);
    }
  }
  const S = [], B = [], F = [];
  for (let b = 0; b < N; b++) { const z = b % u.bilder; S.push([...[0, 1, 2].map(c => s[z * 7 + c] / 1e4), ...[3, 4, 5, 6].map(c => s[z * 7 + c] / 32767)]); B.push([0, 1, 2, 3].map(c => ba[z * 4 + c] / 8000)); F.push(kr[z * 3 + 2] / 255); }
  const l = S.at(-2), e = S.at(-1); if (l[3] * e[3] + l[4] * e[4] + l[5] * e[5] + l[6] * e[6] < 0) for (let c = 3; c < 7; c++) e[c] *= -1;
  return { ...u, Q, P, S, B, F, bilder: N, geraete: [['s', 'schlaegergriff', 0], ['s', 'schlaeger', 1], ['s', 'schlaegerband', 2], ['ba', 'hockeyball', u.fest.ball], ...(u.linien ?? []).map(l => ['li', 'linie', l])] };
}
const i16 = s => { const r = atob(s), a = new Uint8Array(r.length); for (let i = 0; i < r.length; i++) a[i] = r.charCodeAt(i); return new Int16Array(a.buffer); };
function bewegung(m, id) {
  const u = m.uebungen[id];
  if (!u) return null;
  return m.fertig[id] ??= u.fest ? entpacke(m, u) : { ...u, bilder: m.bilder, Q: i16(u.q), P: i16(u.p) };
}

export const kann3d = (() => { let k; return () => { if (k == null) { try { const c = document.createElement('canvas'), g = c.getContext('webgl2'); k = !!g; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { k = false; } } return k; }; })();

const KNOCHEN = 64, GRUPPEN = 21;
const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aOrt; layout(location=1) in vec4 aNormale; layout(location=2) in vec4 aWert; layout(location=3) in vec4 aWert2; layout(location=4) in uvec4 aKnochen; layout(location=5) in vec4 aGewicht;
uniform vec4 uK[${KNOCHEN * 3}]; uniform mat4 uSicht; uniform vec4 uGlut[${GRUPPEN}]; uniform highp int uFlach; uniform float uBeide[${GRUPPEN}];
out vec3 vRuhe; out float vBeide; out vec3 vOrt, vN; out vec4 vGlut; out vec3 vRand; flat out ivec2 vArt; out float vTief;
void main(){
  vec4 r0=vec4(0.),r1=vec4(0.),r2=vec4(0.);
  for(int i=0;i<4;i++){int k=int(aKnochen[i])*3;float g=aGewicht[i];r0+=uK[k]*g;r1+=uK[k+1]*g;r2+=uK[k+2]*g;}
  vec4 p=vec4(aOrt*3.2767,1.);
  vec3 q=vec3(dot(r0,p),dot(r1,p),dot(r2,p)), n=aNormale.xyz;
  vN=vec3(dot(r0.xyz,n),dot(r1.xyz,n),dot(r2.xyz,n)); vOrt=q;
  int g=int(aWert.x*255.+.5); vGlut=uGlut[g]; vBeide=uBeide[g]; vRuhe=p.xyz; vArt=ivec2(g,int(aWert.z*255.+.5));
  vRand=vec3((aWert.y*255.-128.)/8000.,(aWert.w*255.-128.)/8000.,aWert2.y); vTief=aWert2.x;
  gl_Position=uSicht*vec4(q,1.);
}`;
const LICHT = `
uniform vec3 uAuge, uL1, uL2, uL3, uL4;
vec3 schein(vec3 n, vec3 v, vec3 l, vec3 farbe, vec3 grund, float glanz, float menge){
  float d=max(0.,dot(n,l)); vec3 h=normalize(l+v); float s=pow(max(0.,dot(n,h)),glanz)*(glanz+8.)/25.*menge;
  float f=pow(1.-max(0.,dot(h,v)),5.); return farbe*d*(grund+(menge>0.?vec3(s*(.045+.955*f)):vec3(0.)));
}
vec3 beleuchte(vec3 grund, vec3 n, vec3 v, float glanz, float menge, float offen){
  vec3 c=grund*mix(vec3(.055,.06,.07),vec3(.34,.37,.44),n.z*.5+.5)*offen;
  c+=schein(n,v,uL1,vec3(1.55,1.53,1.50)*mix(offen,1.,.4),grund,glanz,menge);
  c+=schein(n,v,uL2,vec3(1.7,2.05,2.5),grund,glanz,menge);
  c+=schein(n,v,uL3,vec3(.72,.85,.98),grund,glanz,menge);
  c+=schein(n,v,uL4,vec3(.16),grund,glanz,0.);
  float rand=pow(1.-max(0.,dot(n,v)),4.); c+=vec3(.05,.06,.08)*rand*offen; return c;
}
vec3 ton(vec3 x){ x*=.92; x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14); return pow(clamp(x,0.,1.),vec3(1./2.2)); }`;
const FS = `#version 300 es
precision highp float;
in vec3 vRuhe; in float vBeide; in vec3 vOrt, vN; in vec4 vGlut; in vec3 vRand; flat in ivec2 vArt; in float vTief; uniform highp int uFlach; uniform float uPuls; uniform float uWahl; uniform int uGewaehlt; out vec4 aus;
${LICHT}
void main(){
  if(uFlach==1){aus=vec4(0.,0.,0.,1.);return;}
  float ma=smoothstep(-.0012,.0018,vRand.x), st=smoothstep(0.,.0025,vRand.y);
  if(uFlach==2){aus=vec4(ma*(1.-st*float(vArt.y>0?1:0))>.3?float(vArt.x)/255.:0.,0.,0.,1.);return;}
  vec3 n=normalize(vN), v=normalize(uAuge-vOrt);
  vec3 grund=mix(vec3(.085,.088,.100),vec3(.124,.128,.143),ma);
  vec3 stoff=vArt.y==1?vec3(.012,.013,.016):vArt.y==2?vec3(.018,.019,.024):vArt.y==3?vec3(.22,.22,.24):grund;
  if(vArt.y>0) grund=mix(grund,stoff,st);
  float an=ma*vGlut.a*(vArt.y>0?1.-st*.30:1.), tief=.66+.34*vTief;
  // Trainiert und im Hockey gebraucht: grün mit blauen Schrägstreifen
  float wo=(vRuhe.z+abs(vRuhe.x)*.8)/.042, br=fwidth(wo)*.75+.02, st2=abs(fract(wo)-.5)*2.; vec3 glut=mix(vGlut.rgb,vec3(.03,.30,1.),vBeide*smoothstep(.5-br,.5+br,st2));
  float furche=1.-.35*clamp(vRand.z,0.,1.);
  grund=mix(grund,glut*.42,an)*mix(1.,tief,an)*furche;
  vec3 c=beleuchte(grund,n,v,vArt.y==1?14.:26.,vArt.y==1?.25:.8,.75+.25*vTief);
  float kern=.55+.45*max(0.,dot(n,v)); c+=glut*an*tief*kern*(.34+.14*uPuls);
  if(uWahl>0.&&vArt.x==uGewaehlt) c+=vec3(.32,.36,.42)*ma*uWahl*(1.-st);
  aus=vec4(ton(c),1.);
}`;
const VS_G = `#version 300 es
precision highp float;
layout(location=0) in vec3 aOrt; layout(location=1) in vec3 aNormale; uniform mat4 uModell, uSicht; out vec3 vOrt, vN;
void main(){ vec4 p=uModell*vec4(aOrt,1.); vOrt=p.xyz; vN=mat3(uModell)*aNormale; gl_Position=uSicht*p; }`;
const FS_G = `#version 300 es
precision highp float;
in vec3 vOrt, vN; uniform vec3 uFarbe; uniform vec2 uGlanz; uniform int uFlach; out vec4 aus;
${LICHT}
void main(){ if(uFlach==1){aus=vec4(0.,0.,0.,1.);return;} if(uFlach==2){aus=vec4(0.,0.,0.,1.);return;}
  vec3 n=normalize(vN), v=normalize(uAuge-vOrt); if(!gl_FrontFacing) n=-n;
  vec3 r=reflect(-v,n); float himmel=smoothstep(-.3,1.,r.z); vec3 c=beleuchte(uFarbe*(1.-uGlanz.y*.7),n,v,uGlanz.x,.9,1.);
  c+=uFarbe*uGlanz.y*mix(.12,1.15,himmel*himmel); aus=vec4(ton(c),1.); }`;
const VS_B = `#version 300 es
precision highp float; layout(location=0) in vec2 aOrt; uniform mat4 uSicht; uniform vec4 uFeld; out vec2 vUV; void main(){ vUV=aOrt*.5+.5; gl_Position=uSicht*vec4(uFeld.xy+aOrt*uFeld.zw,.0,1.); }`;
const FS_B = `#version 300 es
precision highp float; in vec2 vUV; uniform sampler2D uBild; uniform float uStark; out vec4 aus;
void main(){ float s=0.; for(int i=0;i<12;i++){ float w=float(i)*2.39996, r=sqrt((float(i)+.5)/12.); s+=textureLod(uBild,vUV+vec2(cos(w),sin(w))*r*.030,2.6).a; }
  s=s/12.*.55+textureLod(uBild,vUV,1.2).a*.45; vec2 d=abs(vUV-.5)*2.; float weg=smoothstep(1.,.75,max(d.x,d.y)); aus=vec4(0.,0.,0.,s*uStark*weg); }`;

function programm(g, vs, fs) {
  const p = g.createProgram();
  for (const [t, q] of [[g.VERTEX_SHADER, vs], [g.FRAGMENT_SHADER, fs]]) {
    const s = g.createShader(t); g.shaderSource(s, q); g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(s));
    g.attachShader(p, s);
  }
  g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(p));
  const u = {};
  for (let i = 0; i < g.getProgramParameter(p, g.ACTIVE_UNIFORMS); i++) { const n = g.getActiveUniform(p, i).name.replace('[0]', ''); u[n] = g.getUniformLocation(p, n); }
  return { p, u };
}

// ── kleine Mathematik (Spalten zuerst, wie WebGL) ─────────
const minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const laenge = a => Math.hypot(...a), norm = a => { const l = laenge(a) || 1; return a.map(x => x / l); }, punkt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const mal = (a, b) => { const r = new Float32Array(16); for (let s = 0; s < 4; s++) for (let z = 0; z < 4; z++) r[s * 4 + z] = a[z] * b[s * 4] + a[4 + z] * b[s * 4 + 1] + a[8 + z] * b[s * 4 + 2] + a[12 + z] * b[s * 4 + 3]; return r; };
function quatM([x, y, z, w]) { return [[1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)], [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)], [2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y)]]; }

// ── Geräteformen ──────────────────────────────────────────
function drehkoerper(profil, n) {
  const o = [], N = [], I = [];
  for (const [r, z, nr, nz] of profil) for (let i = 0; i <= n; i++) { const w = i / n * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w); o.push(r * c, r * s, z); N.push(nr * c, nr * s, nz); }
  for (let k = 0; k + 1 < profil.length; k++) for (let i = 0; i < n; i++) { const a = k * (n + 1) + i, b = a + n + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  return [o, N, I];
}
const zylinder = (r, l) => { const k = Math.min(.006, r * .3, l * .3), h = l / 2, s = Math.SQRT1_2; return drehkoerper([[0, -h, 0, -1], [r - k, -h, 0, -1], [r - k * .3, -h + k * .3, s, -s], [r, -h + k, 1, 0], [r, h - k, 1, 0], [r - k * .3, h - k * .3, s, s], [r - k, h, 0, 1], [0, h, 0, 1]], r > .03 ? 56 : 20); };
const kugel = r => { const p = []; for (let i = 0; i <= 24; i++) { const w = -Math.PI / 2 + i / 24 * Math.PI; p.push([r * Math.cos(w), r * Math.sin(w), Math.cos(w), Math.sin(w)]); } return drehkoerper(p, 40); };
/** Hockeyschläger in einem Stück: Schaft nach oben (z), Haken nach +x, flache Spielseite nach +y, hinten rund. teil: 0 Griffband, 1 Schaft und Keule, 2 Zierstreifen */
function schlaegerForm({ lang, haken, halb, dicke }, teil) {
  const P = [], griff = lang - .36, mix = (a, b, t) => a + (b - a) * t, voll = z => Math.min(1, Math.max(0, (griff - z) / .16));
  const punkt_ = z => { const t = voll(z); return { m: [0, z], r: [1, 0], a: mix(.0155, halb, t), h: mix(.0145, dicke, t), e: t }; };
  if (teil === 0) for (let i = 0; i <= 14; i++) { const q = punkt_(mix(lang, griff, i / 14)); q.a += .0012; q.h += .0012; if (i === 0) { P.push({ ...q, a: q.a * .72, h: q.h * .72, m: [0, lang + .004] }); } P.push(q); }
  else if (teil === 2) for (const z of [.30, .262]) { const q = punkt_(z); q.a += .0007; q.h += .0007; P.push(q); }
  else {
    for (let i = 0; i <= 12; i++) P.push(punkt_(mix(griff, 0, i / 12)));
    for (let i = 1; i <= 16; i++) { const w = i / 16 * 186 * Math.PI / 180, dick = 1 - .10 * i / 16; P.push({ m: [haken - haken * Math.cos(w), -haken * Math.sin(w)], r: [Math.cos(w), Math.sin(w)], a: halb * dick, h: dicke, e: 1 }); }
    const l = P.at(-1), t = 186 * Math.PI / 180; for (const [d, f] of [[.006, .86], [.0105, .55]]) P.push({ ...l, m: [l.m[0] + Math.sin(t) * d, l.m[1] - Math.cos(t) * d], a: l.a * f, h: l.h * f });
  }
  const n = 24, o = [], I = [];
  for (const q of P) for (let i = 0; i < n; i++) { const w = i / n * 2 * Math.PI, c = Math.cos(w), s = Math.sin(w), kx = Math.sign(c) * Math.abs(c) ** mix(1, .72, q.e), ky = s > 0 ? mix(s, Math.min(1, s * 2.6) * .86, q.e) : s; o.push([q.m[0] - q.r[0] * kx * q.a, ky * q.h, q.m[1] - q.r[1] * kx * q.a]); }
  for (let k = 0; k + 1 < P.length; k++) for (let i = 0; i < n; i++) { const a = k * n + i, b = k * n + (i + 1) % n; I.push(a, b, a + n, a + n, b, b + n); }
  for (const [k, dreh] of [[0, 1], [P.length - 1, 0]]) { const m = o.length; o.push([P[k].m[0], 0, P[k].m[1]]); for (let i = 0; i < n; i++) I.push(m, ...(dreh ? [k * n + (i + 1) % n, k * n + i] : [k * n + i, k * n + (i + 1) % n])); }
  const N = o.map(() => [0, 0, 0]);
  for (let i = 0; i < I.length; i += 3) { const [a, b, c] = [I[i], I[i + 1], I[i + 2]], f = kreuz(minus(o[b], o[a]), minus(o[c], o[a])); for (const x of [a, b, c]) for (let j = 0; j < 3; j++) N[x][j] += f[j]; }
  let innen = 0; o.forEach((p, i) => { if (Math.floor(i / n) < P.length) { const m = P[Math.floor(i / n)].m; innen += Math.sign(N[i][0] * (p[0] - m[0]) + N[i][1] * p[1] + N[i][2] * (p[2] - m[1])); } });
  return [o.flat(), N.flatMap(x => norm(innen < 0 ? x.map(y => -y) : x)), I];
}
function kasten(g, k) {
  const o = [], N = [], I = [], S = 5, sp = [], br = [];
  for (let q = 0; q < 4; q++) for (let i = 0; i <= S; i++) sp.push([q * Math.PI / 2 + i / S * Math.PI / 2, [1, -1, -1, 1][q], [1, 1, -1, -1][q]]);
  sp.push([2 * Math.PI, 1, 1]);
  for (let q = 0; q < 2; q++) for (let i = 0; i <= S; i++) br.push([-Math.PI / 2 + (q + i / S) * Math.PI / 2, [-1, 1][q]]);
  for (const [b, sz] of br) for (const [w, sx, sy] of sp) { const n = [Math.cos(b) * Math.cos(w), Math.cos(b) * Math.sin(w), Math.sin(b)]; N.push(...n); o.push(n[0] * k + sx * (g[0] / 2 - k), n[1] * k + sy * (g[1] / 2 - k), n[2] * k + sz * (g[2] / 2 - k)); }
  const m = sp.length;
  for (let z = 0; z + 1 < br.length; z++) for (let i = 0; i + 1 < m; i++) { const a = z * m + i, b = a + m; I.push(a, a + 1, b, b, a + 1, b + 1); }
  // Boden und Deckel
  for (const z of [0, br.length - 1]) for (let i = 1; i + 1 < m; i++) I.push(z * m, z * m + i, z * m + i + 1);
  return [o, N, I];
}
const STOFF = { stahl: [[.55, .56, .60], 60, 1], scheibe: [[.026, .027, .032], 22, 0], scheibenring: [[.075, .077, .085], 24, 0], polster: [[.036, .037, .044], 16, 0], gestell: [[.11, .113, .125], 28, .4], seil: [[.09, .09, .10], 14, 0], griff: [[.04, .04, .045], 14, 0], holz: [[.17, .125, .085], 14, 0], ball: [[.05, .051, .06], 14, 0], matte: [[.042, .047, .062], 6, 0], band: [[.62, .22, .04], 14, 0], schlaeger: [[.40, .42, .47], 40, 0], schlaegergriff: [[.045, .048, .060], 12, 0], schlaegerband: [[.75, .20, .02], 30, 0], linie: [[.10, .11, .13], 4, 0], hockeyball: [[.72, .72, .70], 40, 0] };

/** Farben für die Muskeln, in linearen Werten. */
export const GLUT = { gruen: [.030, .82, .16], gruen2: [.022, .27, .085], orange: [1.0, .36, .03], blau: [.05, .38, 1.0], blau2: [.03, .16, .46], rot: [1.0, .13, .08] };

/**
 * Eine 3D-Ansicht in einem Canvas.
 * uebung: Kennung aus bewegungen.json (ohne: ruhiger Stand). muskeln: { gruppe: { farbe:[r,g,b], wert:0…1 } }
 * bewegt: läuft die Bewegung? drehbar: mit dem Finger drehen. beiMuskel(gruppe): beim Antippen.
 */
export async function ansicht(canvas, { uebung = null, muskeln = {}, bewegt = false, drehbar = true, az = null, beiMuskel, hoehe = 2.02, mitteZ = .915, beiBild } = {}) {
  const m = uebung?.startsWith('hockey_') ? await ladeHockey() : await laden();
  await nachRuhe();
  const g = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
  if (!g) throw new Error('kein WebGL');
  let koerper, geraet, boden, vao, ebene, schatten, treffer, formen = [], wegGL = false;
  const K = new Float32Array(KNOCHEN * 12);
  let b = null, start = performance.now(), anhalten = !bewegt, u = 0, phase = 0, drehung = 0, tempo = 0, kipp = 0, id = 0, wahl = -1, wahlStaerke = 0, letztes = 0, soll = null, aktiv = true;
  const glut = new Float32Array(GRUPPEN * 4), glutZiel = new Float32Array(GRUPPEN * 4), beide = new Float32Array(GRUPPEN);
  const kamera = { az: 0, hoch: .06, mitte: [0, 0, mitteZ], groesse: hoehe };

  function baue() {
    koerper = programm(g, VS, FS); geraet = programm(g, VS_G, FS_G); boden = programm(g, VS_B, FS_B);
    vao = g.createVertexArray(); g.bindVertexArray(vao);
    const feld = (i, d, n, t, normiert, breite, ab = 0, ganz = false) => { if (d) { g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, d, g.STATIC_DRAW); } g.enableVertexAttribArray(i); if (ganz) g.vertexAttribIPointer(i, n, t, breite, ab); else g.vertexAttribPointer(i, n, t, normiert, breite, ab); };
    feld(0, m.punkte, 3, g.SHORT, true, 6); feld(1, m.normalen, 4, g.BYTE, true, 4); feld(2, m.werte, 4, g.UNSIGNED_BYTE, true, 8); feld(3, null, 4, g.UNSIGNED_BYTE, true, 8, 4);
    feld(4, m.knochen, 4, g.UNSIGNED_BYTE, false, 4, 0, true); feld(5, m.gewichte, 4, g.UNSIGNED_BYTE, true, 4);
    g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, m.dreiecke, g.STATIC_DRAW);
    ebene = g.createVertexArray(); g.bindVertexArray(ebene); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    g.bindVertexArray(null);
    schatten = ziel(256, true); treffer = null;
    baueGeraete();
  }
  function ziel(px, stufen) {
    const t = g.createTexture(), f = g.createFramebuffer(), d = g.createRenderbuffer();
    g.bindTexture(g.TEXTURE_2D, t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, px, px, 0, g.RGBA, g.UNSIGNED_BYTE, null);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, stufen ? g.LINEAR_MIPMAP_LINEAR : g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, stufen ? g.LINEAR : g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
    g.bindRenderbuffer(g.RENDERBUFFER, d); g.renderbufferStorage(g.RENDERBUFFER, g.DEPTH_COMPONENT16, px, px);
    g.bindFramebuffer(g.FRAMEBUFFER, f); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.RENDERBUFFER, d); g.bindFramebuffer(g.FRAMEBUFFER, null);
    return { t, f, px };
  }
  function baueGeraete() {
    for (const x of formen) { g.deleteVertexArray(x.v); x.p.forEach(p => g.deleteBuffer(p)); }
    formen = [];
    for (const f of b?.geraete ?? []) {
      const art = f[0], fest = art === 'z' ? f[3].length === 3 : true;
      const S = b.fest?.schlaeger, l = art === 'z' ? laenge(minus(f[4].slice(0, 3), f[3].slice(0, 3))) : 0;
      const [o, N, I] = art === 's' ? schlaegerForm(S, f[2]) : art === 'ba' ? kugel(f[2]) : art === 'li' ? kasten([f[2][0], f[2][1], .004], .0015) : art === 'z' ? zylinder(f[2], l) : art === 'k' ? kugel(f[2]) : kasten(f[2], Math.min(f[1] === 'polster' ? .022 : .008, Math.min(...f[2]) * .42));
      const v = g.createVertexArray(), p = [0, 1, 2].map(() => g.createBuffer());
      g.bindVertexArray(v);
      g.bindBuffer(g.ARRAY_BUFFER, p[0]); g.bufferData(g.ARRAY_BUFFER, new Float32Array(o), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0);
      g.bindBuffer(g.ARRAY_BUFFER, p[1]); g.bufferData(g.ARRAY_BUFFER, new Float32Array(N), g.STATIC_DRAW); g.enableVertexAttribArray(1); g.vertexAttribPointer(1, 3, g.FLOAT, false, 0, 0);
      g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, p[2]); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(I), g.STATIC_DRAW);
      formen.push({ f, v, p, n: I.length, l, fest });
    }
    g.bindVertexArray(null);
  }
  const zwischen = (a, n, i, t) => a.length === n ? a : a.slice(i * n, i * n + n).map((x, k) => x + (a[(i + 1) * n + k] - x) * t);
  function lage(x, i, t) {
    const f = x.f;
    if (f[0] === 's') { const a = b.S[i], e = b.S[i + 1], w = a.map((v, k) => v + (e[k] - v) * t), [r, h, z] = quatM(norm(w.slice(3))); return new Float32Array([...r, 0, ...h, 0, ...z, 0, w[0], w[1], w[2], 1]); }
    if (f[0] === 'ba') { const a = b.B[i], e = b.B[i + 1], da = a[3] > 0 && e[3] > 0, w = da ? a.map((v, k) => v + (e[k] - v) * t) : a[3] > 0 ? a : e, s = Math.max(.001, da ? w[3] : a[3] > 0 ? a[3] * (1 - t) : e[3] * t); return new Float32Array([s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, w[0], w[1], w[2], 1]); }
    // Feldlinien ziehen unter der Figur durch: [Länge, Breite, Laufrichtung x/y, Abstand, Versatz längs, quer]. Am Rand schrumpfen sie weg.
    if (f[0] === 'li') { const [, , fx, fy, weit, vor, quer] = f[2], a = b.weg[i], e = b.weg[i + 1], w = [a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t], l = vor - w[0] * fx - w[1] * fy, s0 = ((l + 50.5 * weit) % weit) - weit / 2, s = Math.max(.001, Math.min(1, (weit / 2 - Math.abs(s0)) / .35)); return new Float32Array([fx * s, fy * s, 0, 0, -fy * s, fx * s, 0, 0, 0, 0, 1, 0, s0 * fx - quer * fy, s0 * fy + quer * fx, .0005, 1]); }
    if (f[0] === 'z') {
      const a = zwischen(f[3], 3, i, t), e = zwischen(f[4], 3, i, t), d = minus(e, a), l = laenge(d) || 1, z = d.map(v => v / l), q = Math.abs(z[2]) > .9 ? [1, 0, 0] : [0, 0, 1], sx = norm(kreuz(q, z)), sy = kreuz(z, sx), s = l / x.l;
      return new Float32Array([...sx, 0, ...sy, 0, ...z.map(v => v * s), 0, (a[0] + e[0]) / 2, (a[1] + e[1]) / 2, (a[2] + e[2]) / 2, 1]);
    }
    const mi = zwischen(f[3], 3, i, t);
    if (f[0] === 'k') { return new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, ...mi, 1]); }
    const [a, c, d] = quatM(norm(zwischen(f[4], 4, i, t)));
    return new Float32Array([...a, 0, ...c, 0, ...d, 0, ...mi, 1]);
  }
  function stelle(i, t) {
    const n = m.ruhe.length, q = [0, 0, 0, 0];
    for (let k = 0; k < n; k++) {
      let s = 0;
      for (let c = 0; c < 4; c++) { const a = b.Q[(i * n + k) * 4 + c], e = b.Q[((i + 1) * n + k) * 4 + c]; q[c] = a + (e - a) * t; s += q[c] * q[c]; }
      s = 1 / Math.sqrt(s);
      const [x, y, z] = quatM(q.map(v => v * s)), h = m.ruhe[k];
      const p = [0, 1, 2].map(c => { const a = b.P[(i * n + k) * 3 + c] / 1e4; return a + (b.P[((i + 1) * n + k) * 3 + c] / 1e4 - a) * t; });
      for (let c = 0; c < 3; c++) { K[k * 12 + c * 4] = x[c]; K[k * 12 + c * 4 + 1] = y[c]; K[k * 12 + c * 4 + 2] = z[c]; K[k * 12 + c * 4 + 3] = p[c] - (x[c] * h[0] + y[c] * h[1] + z[c] * h[2]); }
    }
  }
  function kameraMatrix(seite) {
    const a = kamera.az + drehung, h = kamera.hoch + kipp, blick = [Math.sin(a) * Math.cos(h), -Math.cos(a) * Math.cos(h), Math.sin(h)], s = kamera.groesse, ab = s * 85 / 36, auge = kamera.mitte.map((x, i) => x + blick[i] * ab);
    const r = norm(kreuz([0, 0, 1], blick)), o = kreuz(blick, r), f = 85 / 18, nah = ab - 3, fern = ab + 4;
    const sicht = new Float32Array([r[0], o[0], blick[0], 0, r[1], o[1], blick[1], 0, r[2], o[2], blick[2], 0, -punkt(r, auge), -punkt(o, auge), -punkt(blick, auge), 1]);
    // Stehender Körper im Hochformat: Höhe ausnutzen, solange er in der Breite passt
    const zoom = seite < 1 && kamera.breite ? Math.max(1, s / Math.max(s * seite, kamera.breite)) : 1;
    const n = Math.max(.1, nah), sx = (seite > 1 ? 1 / seite : 1) * zoom, sy = (seite > 1 ? 1 : seite) * zoom;
    return { auge, blick, r, o, M: mal(new Float32Array([f * sx, 0, 0, 0, 0, f * sy, 0, 0, 0, 0, (fern + n) / (n - fern), -1, 0, 0, 2 * fern * n / (n - fern), 0]), sicht) };
  }
  function zeichneAlles(M, k, flach, i, t) {
    for (const [pr, tun] of [[koerper, () => { g.uniform4fv(pr0.u.uK, K); g.uniform4fv(pr0.u.uGlut, glut); g.uniform1fv(pr0.u.uBeide, beide); g.uniform1f(pr0.u.uPuls, puls); g.uniform1f(pr0.u.uWahl, wahlStaerke); g.uniform1i(pr0.u.uGewaehlt, wahl); g.bindVertexArray(vao); g.drawElements(g.TRIANGLES, m.anzahl, g.UNSIGNED_SHORT, 0); }],
      [geraet, () => { for (const x of formen) { const [f, gl, me] = STOFF[x.f[1]] ?? STOFF.gestell; g.uniformMatrix4fv(pr0.u.uModell, false, lage(x, i, t)); g.uniform3fv(pr0.u.uFarbe, f); g.uniform2f(pr0.u.uGlanz, gl, me); g.bindVertexArray(x.v); g.drawElements(g.TRIANGLES, x.n, g.UNSIGNED_SHORT, 0); } }]]) {
      if (pr === geraet && !formen.length) continue;
      pr0 = pr; g.useProgram(pr.p); g.uniformMatrix4fv(pr.u.uSicht, false, M); g.uniform1i(pr.u.uFlach, flach);
      if (k && !flach) { g.uniform3fv(pr.u.uAuge, k.auge); lichter(pr, k); }
      tun();
    }
  }
  let pr0, puls = 0, gewollt = null;
  function lichter(pr, k) {
    const vo = norm([k.blick[0], k.blick[1], 0]), q = k.r, r = (a, c, z) => norm([0, 1, 2].map(i => vo[i] * a + q[i] * c + (i === 2 ? z : 0)));
    g.uniform3fv(pr.u.uL1, r(1.6, -1.7, 2.3)); g.uniform3fv(pr.u.uL2, r(-1.9, 1.5, 1.7)); g.uniform3fv(pr.u.uL3, r(-1.6, -2.0, .9)); g.uniform3fv(pr.u.uL4, r(2.2, 1.8, .5));
  }
  let neueGroesse = true;
  function groesseAnpassen() {
    if (!neueGroesse) return;
    neueGroesse = false;
    const d = Math.min(2, devicePixelRatio || 1), w = Math.max(2, Math.round(canvas.clientWidth * d)), h = Math.max(2, Math.round(canvas.clientHeight * d));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  let jetztI = 0, jetztT = 0;
  function bild(zeit) {
    id = 0;
    if (!aktiv || wegGL || !canvas.isConnected) return;
    // Gleitet gerade ein Fenster, hält die Figur kurz still und macht danach an derselben Stelle weiter
    if (letztes && istStill()) { start += zeit - letztes; letztes = zeit; id = requestAnimationFrame(bild); return; }
    groesseAnpassen();
    const dt = Math.min(.05, (zeit - letztes) / 1000 || .016);
    letztes = zeit;
    let weiter = false;
    if (Math.abs(tempo) > .02) { drehung += tempo * dt; tempo *= Math.exp(-dt * 3.2); weiter = true; } else tempo = 0;
    if (soll != null) { const w = Math.atan2(Math.sin(soll - drehung), Math.cos(soll - drehung)); if (Math.abs(w) < .004) { drehung = soll; soll = null; } else { drehung += w * (1 - Math.exp(-dt * 7)); weiter = true; } }
    for (let i = 0; i < glut.length; i++) { const w = glutZiel[i] - glut[i]; if (Math.abs(w) > .003) { glut[i] += w * (1 - Math.exp(-dt * 8)); weiter = true; } else glut[i] = glutZiel[i]; }
    const wz = wahl >= 0 ? 1 : 0; if (Math.abs(wz - wahlStaerke) > .01) { wahlStaerke += (wz - wahlStaerke) * (1 - Math.exp(-dt * 10)); weiter = true; } else wahlStaerke = wz;
    if (!anhalten && b) { phase = (Math.max(0, zeit - start) / 1000 / b.dauer) % 1; u = b.ablauf === 'runde' ? phase : .5 - .5 * Math.cos(2 * Math.PI * phase); weiter = true; }
    const f = Math.min(b.bilder - 1.0001, u * (b.bilder - 1)), i = jetztI = Math.floor(f), t = jetztT = f - i;
    puls = b.F ? b.F[i] + (b.F[i + 1] - b.F[i]) * t : u;
    stelle(i, t);
    const k = kameraMatrix(canvas.width / canvas.height), c = kamera.mitte, w = Math.max(1.1, kamera.groesse * .72);
    // Schatten: von oben gesehen, weich gezeichnet
    g.bindFramebuffer(g.FRAMEBUFFER, schatten.f); g.viewport(0, 0, schatten.px, schatten.px); g.clearColor(0, 0, 0, 0); g.disable(g.CULL_FACE); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    const neig = .16, V = new Float32Array([1 / w, 0, 0, 0, 0, 1 / w, 0, 0, neig * k.r[0] / w, neig * k.r[1] / w, -.2, 0, -c[0] / w, -c[1] / w, 0, 1]);
    zeichneAlles(V, null, 1, i, t);
    g.bindTexture(g.TEXTURE_2D, schatten.t); g.generateMipmap(g.TEXTURE_2D);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, canvas.width, canvas.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE_MINUS_SRC_ALPHA); g.disable(g.DEPTH_TEST);
    g.useProgram(boden.p); g.uniformMatrix4fv(boden.u.uSicht, false, k.M); g.uniform4f(boden.u.uFeld, c[0], c[1], w, w); g.uniform1i(boden.u.uBild, 0); g.uniform1f(boden.u.uStark, .62); g.bindVertexArray(ebene); if (k.blick[2] > 0) g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    g.disable(g.BLEND); g.enable(g.DEPTH_TEST);
    zeichneAlles(k.M, k, 0, i, t);
    g.bindVertexArray(null);
    beiBild?.(u); beiBild = null;
    if (weiter) nochmal();
  }
  const nochmal = () => { if (!id && aktiv && !wegGL) id = requestAnimationFrame(bild); };
  /** Muskel unter einem Punkt (0…1) oder null */
  function muskelBei(x, y) {
    treffer ??= ziel(384, false);
    const k = kameraMatrix(canvas.width / canvas.height);
    g.bindFramebuffer(g.FRAMEBUFFER, treffer.f); g.viewport(0, 0, treffer.px, treffer.px); g.clearColor(0, 0, 0, 0); g.disable(g.BLEND); g.enable(g.DEPTH_TEST); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
    zeichneAlles(k.M, null, 2, jetztI, jetztT);
    const p = new Uint8Array(4), sicht = (dx, dy) => { g.readPixels(Math.round(x * treffer.px + dx), Math.round((1 - y) * treffer.px + dy), 1, 1, g.RGBA, g.UNSIGNED_BYTE, p); return p[0]; };
    let r = 0;
    for (const [dx, dy] of [[0, 0], [5, 0], [-5, 0], [0, 5], [0, -5], [8, 8], [-8, 8], [8, -8], [-8, -8]]) if ((r = sicht(dx, dy))) break;
    g.bindFramebuffer(g.FRAMEBUFFER, null);
    return r ? m.gruppen[r] : null;
  }
  const a = {
    /** Muskeln leuchten lassen: { brust: { farbe, wert } } */
    muskeln(x, sofort) { glutZiel.fill(0); beide.fill(0); for (const [n, v] of Object.entries(x)) { const i = m.gruppen.indexOf(n); if (i > 0) glutZiel.set([...v.farbe, v.wert], i * 4); if (i > 0 && v.beide) beide[i] = 1; } for (let i = 0; i < GRUPPEN; i++) if (!glut[i * 4 + 3]) glut.set(glutZiel.subarray(i * 4, i * 4 + 3), i * 4); if (sofort) glut.set(glutZiel); nochmal(); },
    uebung(n) {
      gewollt = n;
      // Hockey-Bewegung noch nicht geladen: so lange läuft die Übung weiter
      if (n?.startsWith('hockey_') && !m.uebungen[n]) return ladeHockey().then(() => { if (gewollt === n) a.uebung(n); });
      b = bewegung(m, n ?? 'stand') ?? bewegung(m, 'hampelmann');
      if (n && m.uebungen[n]) Object.assign(kamera, { breite: 0, az: b.az * Math.PI / 180, hoch: b.hoch * Math.PI / 180, mitte: b.mitte, groesse: b.groesse }); else { kamera.breite = 1.12; kamera.az = (az ?? 24) * Math.PI / 180; }
      drehung = 0; tempo = 0; kipp = 0; start = performance.now(); u = 0; phase = 0; baueGeraete(); nochmal();
    },
    /** Eine Stelle der Bewegung (0…1) anhalten und zeigen, für die Bild-für-Bild-Kontrolle */
    zeige(p) { anhalten = true; phase = p; u = b.ablauf === 'runde' ? p : .5 - .5 * Math.cos(2 * Math.PI * p); nochmal(); },
    laufe(an) { anhalten = !an; if (an) start = performance.now() - phase * b.dauer * 1000; nochmal(); },
    get laeuft() { return !anhalten; },
    drehe(grad) { soll = grad * Math.PI / 180 - kamera.az; tempo = 0; nochmal(); },
    waehle(n) { wahl = n ? m.gruppen.indexOf(n) : -1; nochmal(); },
    neu: nochmal, muskelBei,
    /** Blick in Grad, 0 = von vorn */
    get grad() { return ((kamera.az + drehung) * 180 / Math.PI % 360 + 360) % 360; },
    weg() { aktiv = false; cancelAnimationFrame(id); beob.disconnect(); sichtbar.disconnect(); setTimeout(() => g.getExtension('WEBGL_lose_context')?.loseContext(), 500); },
  };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); wegGL = true; });
  canvas.addEventListener('webglcontextrestored', () => { if (!aktiv) return; wegGL = false; baue(); nochmal(); });
  const beob = new ResizeObserver(() => { neueGroesse = true; nochmal(); }), sichtbar = new IntersectionObserver(([e]) => { const an = e.isIntersecting; if (an && !aktiv) { aktiv = true; nochmal(); } else if (!an && canvas.isConnected) { aktiv = false; cancelAnimationFrame(id); id = 0; } });
  baue(); a.uebung(uebung); a.muskeln(muskeln, true);
  beob.observe(canvas); sichtbar.observe(canvas);

  if (drehbar) {
    let z = null;
    canvas.classList.add('dreh');
    canvas.addEventListener('pointerdown', e => { if (!e.isPrimary) return; z = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, v: 0 }; tempo = 0; soll = null; });
    canvas.addEventListener('pointermove', e => {
      if (!z || !e.isPrimary) return;
      if (!z.an) { const dx = Math.abs(e.clientX - z.x0), dy = Math.abs(e.clientY - z.y0); if (dx < 6 || dx < dy) return; z.an = true; try { canvas.setPointerCapture(e.pointerId); } catch { /* weg */ } z.x = e.clientX; }
      const dx = e.clientX - z.x, w = -dx / Math.max(160, canvas.clientWidth) * Math.PI * 1.15, dt = Math.max(1, e.timeStamp - z.t);
      drehung += w; z.v = z.v * .5 + w / dt * 1000 * .5; z.x = e.clientX; z.t = e.timeStamp; nochmal();
    });
    const los = e => { if (!z) return; if (z.an) tempo = e.type === 'pointerup' && e.timeStamp - z.t < 60 ? Math.max(-9, Math.min(9, z.v)) : 0; else if (e.type === 'pointerup' && beiMuskel && Math.hypot(e.clientX - z.x0, e.clientY - z.y0) < 8) { const r = canvas.getBoundingClientRect(); beiMuskel(muskelBei((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height)); } z = null; nochmal(); };
    canvas.addEventListener('pointerup', los); canvas.addEventListener('pointercancel', los);
  }
  return a;
}
