const test = require('node:test');
const assert = require('node:assert');
const C = require('../core/calendars.js');
const S = require('../core/saints.js');

test('Pâques et jours fériés mobiles', () => {
  assert.strictEqual(C.paques(2026), '2026-04-05');
  assert.strictEqual(C.paques(2027), '2027-03-28');
  assert.strictEqual(C.paques(2028), '2028-04-16');
  const f = C.joursFeries(2027);
  assert.strictEqual(f['2027-03-29'], 'Lundi de Pâques');
  assert.strictEqual(f['2027-05-06'], 'Ascension');
  assert.strictEqual(f['2027-05-17'], 'Lundi de Pentecôte');
  assert.strictEqual(Object.keys(f).length, 11);
  assert.strictEqual(C.nomJourFerie('2026-12-25'), 'Noël');
  assert.strictEqual(C.nomJourFerie('2026-11-26'), null);
});
test('vacances zone C : périodes et recherche', () => {
  const p = C.periodesVacances([]);
  assert.strictEqual(C.vacancesDuJour('2026-12-24', p).nom, 'Noël 2026');
  assert.strictEqual(C.vacancesDuJour('2027-01-03', p).nom, 'Noël 2026');
  assert.strictEqual(C.vacancesDuJour('2027-01-04', p), null);
  assert.strictEqual(C.prochaineVacance('2026-11-26', p).nom, 'Noël 2026');
  assert.strictEqual(C.prochaineVacance('2026-11-01', p).nom, 'Toussaint 2026');
});
test('vacances saisies dans Réglages', () => {
  const p = C.periodesVacances([{ nom: 'Hiver 2028', debut: '2028-02-12', fin: '2028-02-27' }, { debut: 'x', fin: 'y' }]);
  assert.strictEqual(C.vacancesDuJour('2028-02-20', p).nom, 'Hiver 2028');
  assert.strictEqual(p.length, C.VACANCES_PAR_DEFAUT.length + 1);
});
test("avertissement quand l'année scolaire à venir manque", () => {
  const p = C.periodesVacances([]);
  const w = C.avertissementsVacances('2026-11-26', p);
  assert.ok(w.includes("Vacances d'hiver 2028"));
  assert.ok(!w.includes("Vacances d'hiver 2027"));
});
test('saint du jour : 366 jours', () => {
  assert.strictEqual(S.PAR_MOIS.length, 12);
  const jours = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  S.PAR_MOIS.forEach((m, i) => assert.strictEqual(m.length, jours[i], 'mois ' + (i + 1)));
  assert.strictEqual(S.PAR_MOIS.flat().length, 366);
  assert.ok(S.PAR_MOIS.flat().every(n => n && n.trim() === n));
  assert.strictEqual(S.saintDuJour('2026-11-26'), 'Delphine');
  assert.strictEqual(S.saintDuJour('2028-02-29'), 'Auguste');
});
