// Base chiffrée de l'iPhone : même format que server/crypto-store.js (AES-256-GCM, clé enveloppée par scrypt).
// Un fichier exporté depuis la version ordinateur s'importe ici, et inversement.
import { scrypt } from './scrypt.js';
import * as S from './stockage.js';

const FORMAT = 'cabinet-v1';
const KDF = { N: 32768, r: 8, p: 1 };
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CLE_FICHIER = 'cabinet.enc';
const enc = new TextEncoder(), dec = new TextDecoder();

export class ErreurStore extends Error { constructor(code, message) { super(message); this.code = code; } }

export function b64(octets) { let s = ''; const u = new Uint8Array(octets); for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); }
export function deb64(s) { const t = atob(String(s)); const u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return u; }
export const aleatoire = (n) => crypto.getRandomValues(new Uint8Array(n));

export function deriver(secret, sel, params = KDF) { return scrypt(enc.encode(String(secret)), sel, 32, params); }
async function cleAes(octets) { return crypto.subtle.importKey('raw', octets, 'AES-GCM', false, ['encrypt', 'decrypt']); }
// Node range le chiffré et l'étiquette à part ; WebCrypto les colle : on découpe et on recolle.
export async function chiffrer(cle, clair) {
  const iv = aleatoire(12);
  const tout = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cleAes(cle), clair));
  return { iv: b64(iv), tag: b64(tout.subarray(tout.length - 16)), ct: b64(tout.subarray(0, tout.length - 16)) };
}
export async function dechiffrer(cle, o) {
  const ct = deb64(o.ct), tag = deb64(o.tag);
  const tout = new Uint8Array(ct.length + tag.length); tout.set(ct); tout.set(tag, ct.length);
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deb64(o.iv) }, await cleAes(cle), tout));
}
export function normaliserCleSecours(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function genererCleSecours() {
  const o = aleatoire(24); let s = '';
  for (let i = 0; i < 24; i++) s += ALPHABET[o[i] % ALPHABET.length];
  return s.match(/.{4}/g).join('-');
}
export const motDePasseValide = (m) => typeof m === 'string' && m.length >= 8;

export class Store {
  constructor(entete, cle, db) { this.entete = entete; this.cle = cle; this.db = db; this.ferme = false; }

  static async existe() { return (await S.lire(CLE_FICHIER)) !== null; }
  static async lireEntete() {
    const t = await S.lire(CLE_FICHIER);
    if (t === null) throw new ErreurStore('ABSENT', 'Aucun compte');
    const o = JSON.parse(t);
    if (o.format !== FORMAT) throw new ErreurStore('FORMAT', 'Fichier de données non reconnu');
    return o;
  }

  static async creer({ email, motDePasse, dbInitiale }) {
    if (await Store.existe()) throw new ErreurStore('EXISTE', 'Un compte existe déjà');
    if (!motDePasseValide(motDePasse)) throw new ErreurStore('MDP', 'Le mot de passe doit avoir au moins 8 caractères');
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErreurStore('EMAIL', 'Adresse e-mail invalide');
    const cle = aleatoire(32), cleSecours = genererCleSecours();
    const saltMdp = aleatoire(16), saltSec = aleatoire(16);
    const entete = {
      format: FORMAT, email: email.trim().toLowerCase(), kdf: { algo: 'scrypt', ...KDF },
      saltMdp: b64(saltMdp), enveloppeMdp: await chiffrer(await deriver(motDePasse, saltMdp), cle),
      saltSecours: b64(saltSec), enveloppeSecours: await chiffrer(await deriver(normaliserCleSecours(cleSecours), saltSec), cle)
    };
    const s = new Store(entete, cle, dbInitiale);
    await s.sauver();
    return { store: s, cleSecours };
  }

  static async ouvrir({ email, motDePasse }) {
    const e = await Store.lireEntete();
    if (String(email || '').trim().toLowerCase() !== e.email) throw new ErreurStore('IDENTIFIANTS', 'Identifiant ou mot de passe incorrect');
    let cle;
    try { cle = await dechiffrer(await deriver(motDePasse, deb64(e.saltMdp), e.kdf), e.enveloppeMdp); } catch { throw new ErreurStore('IDENTIFIANTS', 'Identifiant ou mot de passe incorrect'); }
    return Store._depuisCle(e, cle);
  }
  static async ouvrirAvecCleSecours(cleSecours) {
    const e = await Store.lireEntete();
    let cle;
    try { cle = await dechiffrer(await deriver(normaliserCleSecours(cleSecours), deb64(e.saltSecours), e.kdf), e.enveloppeSecours); } catch { throw new ErreurStore('SECOURS', 'Clé de secours incorrecte'); }
    return Store._depuisCle(e, cle);
  }
  static async _depuisCle(entete, cle) {
    let db;
    try { db = JSON.parse(dec.decode(await dechiffrer(cle, entete.corps))); } catch { throw new ErreurStore('CORPS', 'Fichier de données illisible ou abîmé'); }
    return new Store(entete, cle, db);
  }

  // Une seule transaction : la nouvelle version et la copie de l'ancienne sont écrites ensemble.
  async sauver() {
    if (this.ferme) throw new ErreurStore('FERME', 'Données verrouillées');
    this.entete.corps = await chiffrer(this.cle, enc.encode(JSON.stringify(this.db)));
    const ancien = await S.lire(CLE_FICHIER);
    await S.ecrire(ancien === null ? { [CLE_FICHIER]: JSON.stringify(this.entete) } : { [CLE_FICHIER]: JSON.stringify(this.entete), [CLE_FICHIER + '.prev']: ancien });
  }
  async changerMotDePasse(nouveau) {
    if (!motDePasseValide(nouveau)) throw new ErreurStore('MDP', 'Le mot de passe doit avoir au moins 8 caractères');
    const salt = aleatoire(16);
    this.entete.saltMdp = b64(salt);
    this.entete.enveloppeMdp = await chiffrer(await deriver(nouveau, salt), this.cle);
    await this.sauver();
  }
  fermer() { if (this.cle) this.cle.fill(0); this.cle = null; this.db = null; this.ferme = true; }
}

export async function exporter(db, motDePasseExport) {
  if (!motDePasseValide(motDePasseExport)) throw new ErreurStore('MDP', "Le mot de passe d'export doit avoir au moins 8 caractères");
  const salt = aleatoire(16);
  return JSON.stringify({ format: FORMAT + '-export', kdf: { algo: 'scrypt', ...KDF }, salt: b64(salt), corps: await chiffrer(await deriver(motDePasseExport, salt), enc.encode(JSON.stringify(db))) });
}
export async function importer(texte, motDePasseExport) {
  let o;
  try { o = JSON.parse(texte); } catch { throw new ErreurStore('FORMAT', "Ce fichier n'est pas une sauvegarde du cabinet"); }
  if (!o || o.format !== FORMAT + '-export') throw new ErreurStore('FORMAT', "Ce fichier n'est pas un export du cabinet");
  try { return JSON.parse(dec.decode(await dechiffrer(await deriver(motDePasseExport, deb64(o.salt), o.kdf), o.corps))); } catch { throw new ErreurStore('IMPORT', "Mot de passe d'export incorrect ou fichier abîmé"); }
}
