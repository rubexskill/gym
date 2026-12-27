// Verschlüsselung (AES-256-GCM). Das Gym-Passwort und das Gesundheits-Passwort verlassen das Gerät nie, hier liegen nur abgeleitete Schlüssel.
// Dasselbe Verfahren benutzt der geplante Claude-Auftrag: zentrale/gym-daten/werkzeug.mjs (Vorlage: werkzeuge/auftrag/werkzeug.mjs).
import { geraet } from './speicher.js';
import { zentrale } from './github.js';

const b = s => new TextEncoder().encode(s);
const zu64 = x => { let s = ''; const a = new Uint8Array(x); for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
const von64 = s => Uint8Array.from(atob(s), z => z.charCodeAt(0));

async function pbkdf2(passwort, salz) {
  const roh = await crypto.subtle.importKey('raw', b(passwort.normalize('NFC')), 'PBKDF2', false, ['deriveBits']);
  return crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', iterations: 600_000, salt: b(salz) }, roh, 256);
}
/** Schlüssel aus dem Gym-Passwort. */
export const leiteGym = async (passwort, repo = zentrale()) => zu64(await pbkdf2(passwort, 'gym-app:' + repo.toLowerCase()));
/** Schlüssel für dashboard-daten/gesundheit.json aus dem Gesundheits-Passwort, genau wie im Dashboard. */
export async function leiteGesundheit(passwort, repo = zentrale()) {
  const haupt = await crypto.subtle.importKey('raw', await pbkdf2(passwort, 'steuerzentrale-gesundheit:' + repo.toLowerCase()), 'HKDF', false, ['deriveBits']);
  return zu64(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: new Uint8Array(32), info: b('gesundheit') }, haupt, 256));
}
export const tresor = () => geraet.hole('tresor');
export const gesundheitsTresor = () => geraet.hole('tresorGesundheit');
export const istHuelle = x => !!x && typeof x.daten === 'string' && typeof x.iv === 'string';

const schluessel = (s, wozu) => crypto.subtle.importKey('raw', von64(s), 'AES-GCM', false, [wozu]);
/** extra: offen lesbare Angaben in der Hülle, z. B. wie viele Nachrichten warten. Nie Inhalte. */
export async function verschluessle(name, objekt, extra = {}, t = tresor()) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const daten = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: b('gym-daten/' + name) }, await schluessel(t, 'encrypt'), b(JSON.stringify(objekt)));
  return { hinweis: 'Verschlüsselt mit dem Gym-Passwort.', verschluesselt: 1, ...extra, iv: zu64(iv), daten: zu64(daten) };
}
export async function entschluessle(name, huelle, t = tresor(), zusatz = 'gym-daten/' + name) {
  let klar;
  try { klar = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: von64(huelle.iv), additionalData: b(zusatz) }, await schluessel(t, 'decrypt'), von64(huelle.daten)); }
  catch { throw new Error(zusatz === 'gesundheit' ? 'Das Gesundheits-Passwort passt nicht' : 'Das Gym-Passwort passt nicht'); }
  return JSON.parse(new TextDecoder().decode(klar));
}
