// Zugriff auf die GitHub-API. Der Zugangsschlüssel liegt nur im Gerät (localStorage) und geht nur an api.github.com.
import { geraet } from './speicher.js';

const API = 'https://api.github.com', ZEITLIMIT = 25e3;
export const schluessel = () => geraet.hole('token', '');
export const zentrale = () => geraet.hole('repo', '') || 'rubexskill/zentrale';
export const zweig = () => geraet.hole('zweig', '') || 'main';

export class GitHubFehler extends Error {
  constructor(status, text) { super(text); this.status = status; }
}

/** offen: Repo ist evtl. öffentlich und vom Schlüssel nicht erfasst → notfalls ohne Schlüssel fragen. */
export async function frage(pfad, { methode = 'GET', daten, offen = false, art = 'application/vnd.github+json', mit = schluessel() } = {}) {
  // Antwortet GitHub nicht, bricht die Anfrage ab, sonst stünde „Gleicht ab …“ oder „Prüfe …“ für immer da
  const halt = new AbortController(), uhr = setTimeout(() => halt.abort(), ZEITLIMIT);
  const rufe = t => fetch(API + pfad, {
    signal: halt.signal,
    method: methode,
    cache: 'no-store',
    headers: {
      Accept: art,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(t && { Authorization: 'Bearer ' + t }),
      ...(daten && { 'Content-Type': 'application/json' }),
    },
    body: daten && JSON.stringify(daten),
  });
  try {
    let a = await rufe(mit);
    if (offen && mit && [401, 403, 404].includes(a.status)) a = await rufe('');
    if (!a.ok) throw new GitHubFehler(a.status, (await a.json().catch(() => ({}))).message ?? 'GitHub antwortet mit ' + a.status);
    return await (art.includes('raw') ? a.text() : a.json());
  } catch (e) { throw halt.signal.aborted ? new TypeError('Zeitlimit') : e; } finally { clearTimeout(uhr); }
}

export function inBase64(text) {
  let s = '';
  for (const b of new TextEncoder().encode(text)) s += String.fromCharCode(b);
  return btoa(s);
}
