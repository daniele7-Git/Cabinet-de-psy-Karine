const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const B = require('../server/backup.js');

const NOW = new Date(2026, 10, 28, 15, 0, 0);
function f(y, m, j, h, mi) { const d = new Date(y, m - 1, j, h, mi, 0); return { nom: `cabinet-${B.horodatage(d)}.enc`, date: d }; }

test('nom de fichier et lecture de la date', () => {
  const nom = `cabinet-${B.horodatage(NOW)}.enc`;
  assert.strictEqual(nom, 'cabinet-20261128-150000.enc');
  assert.deepStrictEqual(B.dateDuNom(nom), NOW);
  assert.strictEqual(B.dateDuNom('autre.txt'), null);
});
test('conservation : tout garder 7 jours, puis 1 par jour', () => {
  const liste = [
    f(2026, 11, 28, 14, 30), f(2026, 11, 28, 14, 0), f(2026, 11, 22, 10, 0), // dans les 7 jours : gardés
    f(2026, 11, 10, 9, 0), f(2026, 11, 10, 17, 0), f(2026, 11, 10, 12, 0), // même jour ancien : on garde le plus récent
    f(2026, 11, 9, 9, 0)
  ];
  const suppr = B.aSupprimer(liste, NOW);
  assert.deepStrictEqual(suppr.sort(), [liste[3].nom, liste[5].nom].sort());
});
test('conservation : au-delà de 2 ans, supprimé', () => {
  const vieux = f(2024, 11, 1, 10, 0), limite = f(2024, 12, 1, 10, 0);
  assert.deepStrictEqual(B.aSupprimer([vieux, limite], NOW), [vieux.nom]);
});
test('sauvegarde et purge sur de vrais fichiers', () => {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'cabinet-bk-'));
  const source = path.join(dossier, 'donnees.enc');
  fs.writeFileSync(source, 'contenu chiffré');
  const dest = path.join(dossier, 'sauvegardes');
  const c1 = B.sauvegarder(source, dest, new Date(2026, 9, 1, 10, 0, 0));
  const c2 = B.sauvegarder(source, dest, new Date(2026, 9, 1, 18, 0, 0));
  B.sauvegarder(source, dest, new Date(2026, 10, 28, 14, 0, 0));
  assert.strictEqual(fs.readFileSync(c1, 'utf8'), 'contenu chiffré');
  assert.strictEqual(B.liste(dest).length, 3);
  const supprimes = B.purger(dest, NOW);
  assert.deepStrictEqual(supprimes, [path.basename(c1)]);
  assert.ok(fs.existsSync(c2));
  assert.strictEqual(B.liste(dest).length, 2);
  assert.strictEqual(B.sauvegarder(path.join(dossier, 'absent.enc'), dest), null);
});
