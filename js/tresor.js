// Die Schlüssel auf diesem Gerät. Das Gym-Passwort und das Gesundheits-Passwort verlassen das Gerät nie, gemerkt sind nur abgeleitete Schlüssel.
import { geraet } from './speicher.js';
import { zentrale } from './github.js';
import * as K from './krypto.js';

export { istHuelle, aussen } from './krypto.js';
export const leiteGym = (passwort, repo = zentrale()) => K.leiteGym(passwort, repo);
export const leiteGesundheit = (passwort, repo = zentrale()) => K.leiteGesundheit(passwort, repo);
export const tresor = () => geraet.hole('tresor');
export const gesundheitsTresor = () => geraet.hole('tresorGesundheit');
export const verschluessle = (name, objekt, extra = {}, t = tresor()) => K.verschluessle(name, objekt, extra, t);
export const entschluessle = (name, huelle, t = tresor(), zusatz) => K.entschluessle(name, huelle, t, zusatz);
