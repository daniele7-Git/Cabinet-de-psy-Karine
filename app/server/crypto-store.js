'use strict';
// Base de données locale chiffrée : un seul fichier, AES-256-GCM.
// - une clé de données aléatoire chiffre tout le contenu ;
// - cette clé est « enveloppée » deux fois : par le mot de passe et par la clé de secours ;
// - le mot de passe n'est jamais stocké : un mauvais mot de passe échoue à l'ouverture.
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const FORMAT = 'cabinet-v1';
const KDF = { N: 32768, r: 8, p: 1 };
const MAXMEM = 128 * 1024 * 1024;
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // sans 0, O, 1, I

const b64 = (buf) => Buffer.from(buf).toString('base64');
const deb64 = (s) => Buffer.from(String(s), 'base64');

function deriver(secret, salt, params = KDF) {
  return crypto.scryptSync(Buffer.from(String(secret), 'utf8'), salt, 32, { N: params.N, r: params.r, p: params.p, maxmem: MAXMEM });
}
function chiffrer(cle, clair) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', cle, iv);
  const ct = Buffer.concat([c.update(clair), c.final()]);
  return { iv: b64(iv), tag: b64(c.getAuthTag()), ct: b64(ct) };
}
function dechiffrer(cle, o) {
  const d = crypto.createDecipheriv('aes-256-gcm', cle, deb64(o.iv));
  d.setAuthTag(deb64(o.tag));
  return Buffer.concat([d.update(deb64(o.ct)), d.final()]);
}
function normaliserCleSecours(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function genererCleSecours() {
  const octets = crypto.randomBytes(24);
  let s = '';
  for (let i = 0; i < 24; i++) s += ALPHABET[octets[i] % ALPHABET.length];
  return s.match(/.{4}/g).join('-');
}
function motDePasseValide(mdp) {
  return typeof mdp === 'string' && mdp.length >= 10;
}

class ErreurStore extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

class Store {
  constructor(fichier, entete, cleDonnees, db) {
    this.fichier = fichier;
    this.entete = entete;
    this.cle = cleDonnees;
    this.db = db;
    this.ferme = false;
  }

  static existe(fichier) { return fs.existsSync(fichier); }

  static lireEntete(fichier) {
    const o = JSON.parse(fs.readFileSync(fichier, 'utf8'));
    if (o.format !== FORMAT) throw new ErreurStore('FORMAT', 'Fichier de données non reconnu');
    return o;
  }

  static creer(fichier, { email, motDePasse, dbInitiale }) {
    if (fs.existsSync(fichier)) throw new ErreurStore('EXISTE', 'Un compte existe déjà');
    if (!motDePasseValide(motDePasse)) throw new ErreurStore('MDP', 'Le mot de passe doit avoir au moins 10 caractères');
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ErreurStore('EMAIL', 'Adresse e-mail invalide');
    const cleDonnees = crypto.randomBytes(32);
    const cleSecours = genererCleSecours();
    const saltMdp = crypto.randomBytes(16), saltSec = crypto.randomBytes(16);
    const entete = {
      format: FORMAT,
      email: email.trim().toLowerCase(),
      kdf: { algo: 'scrypt', ...KDF },
      saltMdp: b64(saltMdp),
      enveloppeMdp: chiffrer(deriver(motDePasse, saltMdp), cleDonnees),
      saltSecours: b64(saltSec),
      enveloppeSecours: chiffrer(deriver(normaliserCleSecours(cleSecours), saltSec), cleDonnees)
    };
    const s = new Store(fichier, entete, cleDonnees, dbInitiale);
    s.sauver();
    return { store: s, cleSecours };
  }

  static ouvrir(fichier, { email, motDePasse }) {
    const e = Store.lireEntete(fichier);
    if (String(email || '').trim().toLowerCase() !== e.email) throw new ErreurStore('IDENTIFIANTS', 'Identifiant ou mot de passe incorrect');
    let cle;
    try { cle = dechiffrer(deriver(motDePasse, deb64(e.saltMdp), e.kdf), e.enveloppeMdp); } catch { throw new ErreurStore('IDENTIFIANTS', 'Identifiant ou mot de passe incorrect'); }
    return Store._depuisCle(fichier, e, cle);
  }

  static ouvrirAvecCleSecours(fichier, cleSecours) {
    const e = Store.lireEntete(fichier);
    let cle;
    try { cle = dechiffrer(deriver(normaliserCleSecours(cleSecours), deb64(e.saltSecours), e.kdf), e.enveloppeSecours); } catch { throw new ErreurStore('SECOURS', 'Clé de secours incorrecte'); }
    return Store._depuisCle(fichier, e, cle);
  }

  static _depuisCle(fichier, entete, cle) {
    let db;
    try { db = JSON.parse(dechiffrer(cle, entete.corps).toString('utf8')); } catch { throw new ErreurStore('CORPS', 'Fichier de données illisible ou abîmé'); }
    return new Store(fichier, entete, cle, db);
  }

  // Écriture atomique : fichier temporaire, copie de l'ancien, puis remplacement.
  sauver() {
    if (this.ferme) throw new ErreurStore('FERME', 'Données verrouillées');
    this.entete.corps = chiffrer(this.cle, Buffer.from(JSON.stringify(this.db), 'utf8'));
    fs.mkdirSync(path.dirname(this.fichier), { recursive: true });
    const tmp = this.fichier + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(this.entete), { mode: 0o600 });
    if (fs.existsSync(this.fichier)) fs.copyFileSync(this.fichier, this.fichier + '.prev');
    fs.renameSync(tmp, this.fichier);
  }

  // Change le mot de passe (la clé de données ne change pas).
  changerMotDePasse(nouveau) {
    if (!motDePasseValide(nouveau)) throw new ErreurStore('MDP', 'Le mot de passe doit avoir au moins 10 caractères');
    const salt = crypto.randomBytes(16);
    this.entete.saltMdp = b64(salt);
    this.entete.enveloppeMdp = chiffrer(deriver(nouveau, salt), this.cle);
    this.sauver();
  }

  // Nouvelle clé de secours (l'ancienne cesse de marcher).
  nouvelleCleSecours() {
    const cle = genererCleSecours();
    const salt = crypto.randomBytes(16);
    this.entete.saltSecours = b64(salt);
    this.entete.enveloppeSecours = chiffrer(deriver(normaliserCleSecours(cle), salt), this.cle);
    this.sauver();
    return cle;
  }

  fermer() {
    if (this.cle) this.cle.fill(0);
    this.cle = null;
    this.db = null;
    this.ferme = true;
  }
}

// Export chiffré pour le transfert vers un autre ordinateur (mot de passe d'export).
function exporter(db, motDePasseExport) {
  if (!motDePasseValide(motDePasseExport)) throw new ErreurStore('MDP', "Le mot de passe d'export doit avoir au moins 10 caractères");
  const salt = crypto.randomBytes(16);
  return JSON.stringify({
    format: FORMAT + '-export',
    kdf: { algo: 'scrypt', ...KDF },
    salt: b64(salt),
    corps: chiffrer(deriver(motDePasseExport, salt), Buffer.from(JSON.stringify(db), 'utf8'))
  });
}
function importer(texte, motDePasseExport) {
  let o;
  try { o = JSON.parse(texte); } catch { throw new ErreurStore('FORMAT', "Ce fichier n'est pas une sauvegarde du cabinet"); }
  if (!o || o.format !== FORMAT + '-export') throw new ErreurStore('FORMAT', "Ce fichier n'est pas un export du cabinet");
  try { return JSON.parse(dechiffrer(deriver(motDePasseExport, deb64(o.salt), o.kdf), o.corps).toString('utf8')); } catch { throw new ErreurStore('IMPORT', "Mot de passe d'export incorrect ou fichier abîmé"); }
}

module.exports = { Store, ErreurStore, exporter, importer, genererCleSecours, normaliserCleSecours, motDePasseValide };
