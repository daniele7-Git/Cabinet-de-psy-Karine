'use strict';
const test = require('node:test');
const assert = require('node:assert');
const N = require('../core/notifications.js');

test('notifications : 3 catégories, 8 messages, identifiants uniques', () => {
  assert.strictEqual(N.CATEGORIES.length, 3);
  const tous = N.tousLesMessages();
  assert.strictEqual(tous.length, 8);
  assert.strictEqual(new Set(tous.map(m => m.id)).size, 8);
  for (const m of tous) assert.ok(m.texte.startsWith('Bonjour,') && m.texte.endsWith('Patrick LAMBOULEY') && m.texte.length <= N.MAX_CARACTERES, m.id);
});
test('notifications : texte modifié prioritaire', () => {
  const l = N.listeNotifications({ 'retard-leger': 'Autre texte' });
  const m = l[1].messages[0];
  assert.strictEqual(m.texte, 'Autre texte'); assert.strictEqual(m.modifie, true);
  assert.strictEqual(l[1].messages[1].modifie, false);
  assert.strictEqual(N.trouverMessage('inconnu'), null);
});
test('modeles : jetons, remplir, numéro', async () => {
  const M = await import('../public/js/modeles.js');
  assert.deepStrictEqual(M.jetons('du [date] au [date] à [heure]'), ['date', 'date', 'heure']);
  assert.strictEqual(M.remplir('du [date] au [date]', ['1er', '']), 'du 1er au [date]');
  assert.strictEqual(M.numeroInternational('06 12 34 56 78'), '+33612345678');
  assert.strictEqual(M.numeroInternational('12'), null);
});
