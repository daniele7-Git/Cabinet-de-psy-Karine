// Contrôles automatiques du code de l'interface : sécurité des rendus et dépendances externes.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

function fichiers(dossier) {
  return fs.readdirSync(dossier, { withFileTypes: true }).flatMap(e => e.isDirectory() ? fichiers(path.join(dossier, e.name)) : [path.join(dossier, e.name)]);
}
const PUBLIC = path.join(__dirname, '..', 'public');
const SOURCES = fichiers(PUBLIC).filter(f => /\.(js|html|css)$/.test(f));

test('aucun innerHTML ni autre insertion de HTML brut dans l\'interface', () => {
  const interdit = /(innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function\s*\()/;
  for (const f of SOURCES.filter(x => x.endsWith('.js'))) {
    const t = fs.readFileSync(f, 'utf8');
    assert.ok(!interdit.test(t), 'HTML brut interdit dans ' + path.relative(PUBLIC, f));
  }
});
test('aucune ressource externe (tout fonctionne hors ligne)', () => {
  for (const f of SOURCES) {
    const t = fs.readFileSync(f, 'utf8').replace(/https?:\/\/(shs\.cairn\.info|onlinelibrary\.wiley\.com|www\.w3\.org)[^\s'"`)]*/g, '');
    assert.ok(!/(src|href)\s*=\s*["']https?:/.test(t) && !/url\(\s*["']?https?:/.test(t) && !/@import/.test(t), 'ressource externe dans ' + path.relative(PUBLIC, f));
  }
});
test('aucun script ni style en ligne dans index.html (CSP)', () => {
  const t = fs.readFileSync(path.join(PUBLIC, 'index.html'), 'utf8');
  assert.ok(!/<script(?![^>]*src=)/.test(t));
  assert.ok(!/<style/.test(t));
  assert.ok(!/\sstyle\s*=/.test(t));
  assert.ok(!/\son[a-z]+\s*=/.test(t));
});
test('les images référencées existent', () => {
  for (const f of SOURCES) {
    const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/\/assets\/([\w.\-]+)/g)) assert.ok(fs.existsSync(path.join(PUBLIC, 'assets', m[1])), 'image manquante : ' + m[1]);
  }
});
test('les modules importés existent', () => {
  for (const f of SOURCES.filter(x => x.endsWith('.js'))) {
    const t = fs.readFileSync(f, 'utf8');
    for (const m of t.matchAll(/(?:from|import\()\s*['"](\.[^'"]+)['"]/g)) {
      // Les modules de la version iPhone (pwa/) sont copiés à côté de js/ lors de la construction.
      const ici = path.resolve(path.dirname(f), m[1]);
      const pwa = path.join(__dirname, '..', 'pwa', path.basename(m[1]));
      assert.ok(fs.existsSync(ici) || (path.dirname(ici) === path.join(PUBLIC, 'js') && fs.existsSync(pwa)), `${path.relative(PUBLIC, f)} importe un fichier absent : ${m[1]}`);
    }
  }
});
test('chaque fichier JavaScript de l\'interface est syntaxiquement valide', () => {
  const { execFileSync } = require('node:child_process');
  for (const f of SOURCES.filter(x => x.endsWith('.js'))) {
    const copie = path.join(require('node:os').tmpdir(), 'verif-' + path.basename(f) + '.mjs');
    fs.copyFileSync(f, copie);
    execFileSync(process.execPath, ['--check', copie], { stdio: 'pipe' });
    fs.unlinkSync(copie);
  }
});
test('téléphone : chiffres 2 par 2 séparés par un espace', async () => {
  const { formaterTelephone, positionCurseur } = await import(require('node:url').pathToFileURL(path.join(PUBLIC, 'js', 'format.js')).href);
  assert.strictEqual(formaterTelephone('0612345678'), '06 12 34 56 78');
  assert.strictEqual(formaterTelephone('06'), '06');
  assert.strictEqual(formaterTelephone('061'), '06 1');
  assert.strictEqual(formaterTelephone('0612'), '06 12');
  assert.strictEqual(formaterTelephone('06-12.34 56 78'), '06 12 34 56 78');
  assert.strictEqual(formaterTelephone('+33 6 12 34 56 78'), '06 12 34 56 78');
  assert.strictEqual(formaterTelephone('+33 (0)6 12 34 56 78'), '06 12 34 56 78');
  assert.strictEqual(formaterTelephone('0033612345678'), '06 12 34 56 78');
  assert.strictEqual(formaterTelephone('061234567899999'), '06 12 34 56 78');
  // frappe caractère par caractère d'un numéro international
  let saisie = '';
  for (const c of '+33 6 98 76 54 32') saisie = formaterTelephone(saisie + c);
  assert.strictEqual(saisie, '06 98 76 54 32');
  saisie = '';
  for (const c of '0033698765432') saisie = formaterTelephone(saisie + c);
  assert.strictEqual(saisie, '06 98 76 54 32');
  saisie = '';
  for (const c of '0698765432') saisie = formaterTelephone(saisie + c);
  assert.strictEqual(saisie, '06 98 76 54 32');
  assert.strictEqual(formaterTelephone('abc'), '');
  assert.strictEqual(formaterTelephone(''), '');
  assert.strictEqual(formaterTelephone(null), '');
  assert.strictEqual(positionCurseur('06 12 34', 3), 4);
  assert.strictEqual(positionCurseur('06 12 34', 0), 0);
  assert.strictEqual(positionCurseur('06 12 34', 6), 8);
});
