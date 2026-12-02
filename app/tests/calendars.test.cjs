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
  // En novembre 2026 : 2027 est complet et 2028 est hors de la fenêtre de 2 ans (2026-2027).
  assert.deepStrictEqual(C.avertissementsVacances('2026-11-26', p), []);
  assert.deepStrictEqual(C.fenetreVacances('2026-11-26'), { debut: '2026-01-01', fin: '2027-12-31' });
  // Une fois 2027 bien entamé, la fenêtre passe à 2027-2028 et 2028 manque.
  const w = C.avertissementsVacances('2027-03-01', p);
  assert.ok(w.includes("Vacances d'hiver 2028"));
  assert.ok(w.includes('Vacances de printemps 2028'));
  assert.ok(!w.includes("Vacances d'hiver 2027"));
  // Sans les périodes indicatives, 2027 serait signalé.
  assert.ok(C.avertissementsVacances('2026-11-26', []).includes("Vacances d'hiver 2027"));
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

test('saint du jour affiché avec « Saint » / « Sainte » (fêtes sans préfixe)', () => {
  assert.strictEqual(S.saintDuJourAffiche('2026-12-02'), 'Sainte Viviane');
  assert.strictEqual(S.saintDuJourAffiche('2026-12-06'), 'Saint Nicolas');
  assert.strictEqual(S.saintDuJourAffiche('2026-12-25'), 'Noël');
  assert.strictEqual(S.saintDuJourAffiche('2026-11-01'), 'Toussaint');
  assert.strictEqual(S.saintDuJourAffiche('2026-06-29'), 'Saints Pierre et Paul');
});
