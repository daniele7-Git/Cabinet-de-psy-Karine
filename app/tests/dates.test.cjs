const test = require('node:test');
const assert = require('node:assert');
const D = require('../core/dates.js');

test('jour de la semaine et lundi', () => {
  assert.strictEqual(D.jourSemaine('2026-11-23'), 0); // lundi
  assert.strictEqual(D.jourSemaine('2026-11-28'), 5); // samedi
  assert.strictEqual(D.lundiDe('2026-11-27'), '2026-11-23');
  assert.strictEqual(D.lundiDe('2026-11-29'), '2026-11-23'); // dimanche
  assert.deepStrictEqual(D.joursDeSemaine('2026-11-23').map(D.jourMois), ['23/11', '24/11', '25/11', '26/11', '27/11', '28/11']);
});
test('ajouts de jours et de mois', () => {
  assert.strictEqual(D.ajouterJours('2026-12-31', 1), '2027-01-01');
  assert.strictEqual(D.ajouterJours('2026-03-29', 1), '2026-03-30'); // changement d'heure
  assert.strictEqual(D.ajouterMois('2026-08-31', 6), '2027-02-28');
  assert.strictEqual(D.ajouterMois('2026-11-26', 6), '2027-05-26');
  assert.strictEqual(D.ecartJours('2026-11-23', '2026-12-07'), 14);
});
test('validité des dates', () => {
  assert.ok(D.estDate('2028-02-29'));
  assert.ok(!D.estDate('2027-02-29'));
  assert.ok(!D.estDate('2026-13-01'));
  assert.ok(!D.estDate('26-11-2026'));
  assert.throws(() => D.parse('abc'));
});
test('libellés français', () => {
  assert.strictEqual(D.dateLongue('2026-11-23'), 'Lundi 23 novembre 2026');
  assert.strictEqual(D.dateLongue('2026-12-01'), 'Mardi 1er décembre 2026');
  assert.strictEqual(D.dateCourte('2026-11-23'), '23/11/2026');
});
test('créneaux de 20 minutes', () => {
  const sem = D.creneaux(0);
  assert.strictEqual(sem[0], '07:00');
  assert.strictEqual(sem[sem.length - 1], '21:40');
  const sam = D.creneaux(5);
  assert.strictEqual(sam[sam.length - 1], '11:40');
  assert.strictEqual(sem.length, 45);
  assert.strictEqual(sam.length, 15);
});
test('heures', () => {
  assert.ok(D.estHeure('09:40'));
  assert.ok(!D.estHeure('24:00'));
  assert.strictEqual(D.depuisMinutes(D.enMinutes('09:40') + 20), '10:00');
});
