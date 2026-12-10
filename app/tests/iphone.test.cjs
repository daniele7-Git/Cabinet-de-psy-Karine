'use strict';
// Version iPhone : chiffrement identique à la version ordinateur, et construction de l'application.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const nodeCrypto = require('node:crypto');
const CS = require('../server/crypto-store.js');
const { url } = { url: (p) => require('node:url').pathToFileURL(path.join(__dirname, '..', p)).href };

test('iPhone : scrypt donne le même résultat que Node', async () => {
  const { scrypt } = await import(url('pwa/scrypt.js'));
  const enc = new TextEncoder();
  for (const [mdp, sel, N] of [['mot de passe é', 'sel-1', 1024], ['Karine2026!', 'autre sel', 32768]]) {
    const web = Buffer.from(await scrypt(enc.encode(mdp), enc.encode(sel), 32, { N, r: 8, p: 1 })).toString('hex');
    const node = nodeCrypto.scryptSync(mdp, sel, 32, { N, r: 8, p: 1, maxmem: 128 * 1024 * 1024 }).toString('hex');
    assert.strictEqual(web, node);
  }
});

test('iPhone : un export de l\'ordinateur s\'importe sur l\'iPhone, et inversement', async () => {
  const W = await import(url('pwa/coffre.js'));
  const db = { patients: [{ id: 1, nom: 'TEST', prenom: 'Éloïse' }], rdvs: [], compteurs: { patient: 1 } };
  const depuisOrdi = CS.exporter(db, 'export-1234');
  assert.deepStrictEqual(await W.importer(depuisOrdi, 'export-1234'), db);
  await assert.rejects(W.importer(depuisOrdi, 'mauvais-mdp'), /incorrect/);
  const depuisIphone = await W.exporter(db, 'export-5678');
  assert.deepStrictEqual(CS.importer(depuisIphone, 'export-5678'), db);
});

test('iPhone : construction de l\'application', () => {
  const { construire, DIST } = require('../outils/construire-iphone.cjs');
  const r = construire();
  assert.match(r.version, /^[0-9a-f]{16}$/);
  const index = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');
  assert.ok(index.includes('data-mode="iphone"') && index.includes('manifest.webmanifest') && !index.includes('href="/'));
  const noyau = fs.readFileSync(path.join(DIST, 'js', 'noyau.js'), 'utf8');
  assert.ok(noyau.includes('"core/domain.js"') && noyau.includes('"core/praticien.js"'));
  for (const f of ['sw.js', 'version.json', 'manifest.webmanifest', 'assets/icone-180.png', 'assets/scene-connexion.jpg', 'js/serveur-local.js']) assert.ok(fs.existsSync(path.join(DIST, f)), f);
  // Aucun chemin absolu restant vers les images (le site peut être publié dans un sous-dossier).
  for (const f of ['app.css', 'iphone.css', 'js/connexion.js', 'js/ui.js']) assert.ok(!/['"(]\/assets\//.test(fs.readFileSync(path.join(DIST, f), 'utf8')), f);
});

test('praticienne : nom de Mme LAMBOULEY partout', () => {
  const { PRATICIEN, SMS_DEFAUT } = require('../core/praticien.js');
  assert.strictEqual(PRATICIEN.titre, 'Dr Karine LAMBOULEY');
  assert.ok(SMS_DEFAUT.includes('reconnaissante') && SMS_DEFAUT.endsWith('Karine LAMBOULEY'));
  const racine = path.join(__dirname, '..');
  for (const d of ['public', 'core', 'pwa']) {
    for (const f of fs.readdirSync(path.join(racine, d), { recursive: true })) {
      const p = path.join(racine, d, f);
      if (/\.(js|html|css)$/.test(p)) assert.ok(!/Patrick/.test(fs.readFileSync(p, 'utf8')) || f.includes('saints'), p);
    }
  }
});
