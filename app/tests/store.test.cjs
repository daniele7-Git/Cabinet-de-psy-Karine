const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { Store, ErreurStore, exporter, importer, genererCleSecours } = require('../server/crypto-store.js');

function dossier() { return fs.mkdtempSync(path.join(os.tmpdir(), 'cabinet-test-')); }

test('créer, fermer, rouvrir avec le bon mot de passe', () => {
  const f = path.join(dossier(), 'c.enc');
  const { store, cleSecours } = Store.creer(f, { email: 'Doc@Exemple.fr', motDePasse: 'un-mot-de-passe-long', dbInitiale: { patients: [{ nom: 'DUPONT' }] } });
  assert.match(cleSecours, /^([A-Z2-9]{4}-){5}[A-Z2-9]{4}$/);
  store.fermer();
  const s2 = Store.ouvrir(f, { email: 'doc@exemple.fr', motDePasse: 'un-mot-de-passe-long' });
  assert.strictEqual(s2.db.patients[0].nom, 'DUPONT');
});
test('les données ne sont pas lisibles dans le fichier', () => {
  const f = path.join(dossier(), 'c.enc');
  Store.creer(f, { email: 'a@b.fr', motDePasse: 'un-mot-de-passe-long', dbInitiale: { patients: [{ nom: 'MARTINEZ-SECRET' }] } });
  const brut = fs.readFileSync(f, 'utf8');
  assert.ok(!brut.includes('MARTINEZ'));
  assert.ok(!brut.includes('un-mot-de-passe-long'));
});
test('mauvais mot de passe ou mauvais identifiant : message neutre', () => {
  const f = path.join(dossier(), 'c.enc');
  Store.creer(f, { email: 'a@b.fr', motDePasse: 'un-mot-de-passe-long', dbInitiale: {} });
  for (const essai of [{ email: 'a@b.fr', motDePasse: 'faux-faux-faux' }, { email: 'x@b.fr', motDePasse: 'un-mot-de-passe-long' }]) {
    assert.throws(() => Store.ouvrir(f, essai), (e) => e instanceof ErreurStore && e.code === 'IDENTIFIANTS' && e.message === 'Identifiant ou mot de passe incorrect');
  }
});
test('mot de passe trop court et e-mail invalide refusés', () => {
  const f = path.join(dossier(), 'c.enc');
  assert.throws(() => Store.creer(f, { email: 'a@b.fr', motDePasse: 'court', dbInitiale: {} }), /10 caractères/);
  assert.throws(() => Store.creer(f, { email: 'pas-un-email', motDePasse: 'un-mot-de-passe-long', dbInitiale: {} }), /e-mail/);
});
test('sauver puis rouvrir garde les modifications, avec copie .prev', () => {
  const f = path.join(dossier(), 'c.enc');
  const { store } = Store.creer(f, { email: 'a@b.fr', motDePasse: 'un-mot-de-passe-long', dbInitiale: { n: 1 } });
  store.db.n = 2; store.sauver();
  store.db.n = 3; store.sauver();
  assert.ok(fs.existsSync(f + '.prev'));
  assert.strictEqual(Store.ouvrir(f, { email: 'a@b.fr', motDePasse: 'un-mot-de-passe-long' }).db.n, 3);
});
test('fichier modifié : refus (intégrité GCM)', () => {
  const f = path.join(dossier(), 'c.enc');
  Store.creer(f, { email: 'a@b.fr', motDePasse: 'un-mot-de-passe-long', dbInitiale: { n: 1 } });
  const o = JSON.parse(fs.readFileSync(f, 'utf8'));
  const ct = Buffer.from(o.corps.ct, 'base64'); ct[0] ^= 1; o.corps.ct = ct.toString('base64');
  fs.writeFileSync(f, JSON.stringify(o));
  assert.throws(() => Store.ouvrir(f, { email: 'a@b.fr', motDePasse: 'un-mot-de-passe-long' }), (e) => e.code === 'CORPS');
});
test('clé de secours : ouvre les données et permet de changer le mot de passe', () => {
  const f = path.join(dossier(), 'c.enc');
  const { store, cleSecours } = Store.creer(f, { email: 'a@b.fr', motDePasse: 'un-mot-de-passe-long', dbInitiale: { n: 7 } });
  store.fermer();
  assert.throws(() => Store.ouvrirAvecCleSecours(f, 'AAAA-BBBB-CCCC-DDDD-EEEE-FFFF'), (e) => e.code === 'SECOURS');
  const s = Store.ouvrirAvecCleSecours(f, cleSecours.toLowerCase().replace(/-/g, ' '));
  assert.strictEqual(s.db.n, 7);
  s.changerMotDePasse('nouveau-mot-de-passe');
  assert.throws(() => Store.ouvrir(f, { email: 'a@b.fr', motDePasse: 'un-mot-de-passe-long' }));
  assert.strictEqual(Store.ouvrir(f, { email: 'a@b.fr', motDePasse: 'nouveau-mot-de-passe' }).db.n, 7);
  const nouvelle = s.nouvelleCleSecours();
  assert.notStrictEqual(nouvelle, cleSecours);
  assert.throws(() => Store.ouvrirAvecCleSecours(f, cleSecours));
  assert.strictEqual(Store.ouvrirAvecCleSecours(f, nouvelle).db.n, 7);
});
test('verrouillage : après fermer(), plus aucune donnée en mémoire', () => {
  const f = path.join(dossier(), 'c.enc');
  const { store } = Store.creer(f, { email: 'a@b.fr', motDePasse: 'un-mot-de-passe-long', dbInitiale: { n: 1 } });
  store.fermer();
  assert.strictEqual(store.db, null);
  assert.throws(() => store.sauver(), (e) => e.code === 'FERME');
});
test('export et import chiffrés', () => {
  const t = exporter({ patients: [{ nom: 'SECRET-EXPORT' }] }, 'mot-de-passe-export');
  assert.ok(!t.includes('SECRET-EXPORT'));
  assert.deepStrictEqual(importer(t, 'mot-de-passe-export'), { patients: [{ nom: 'SECRET-EXPORT' }] });
  assert.throws(() => importer(t, 'mauvais-mot-de-passe'), (e) => e.code === 'IMPORT');
  assert.throws(() => importer('pas du json', 'x'), (e) => e.code === 'FORMAT');
});
test('clés de secours : uniques', () => {
  const s = new Set(Array.from({ length: 200 }, genererCleSecours));
  assert.strictEqual(s.size, 200);
});
