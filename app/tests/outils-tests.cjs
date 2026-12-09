'use strict';
// Outil réservé aux tests : recrée un ancien règlement saisi en Comptabilité (source « comptabilite »),
// comme il en existe dans les données enregistrées avant la suppression de cette saisie (Danny, 09/12/2026).
// Il règle d'abord les séances « En sus » les plus anciennes.
const Dm = require('../core/domain.js');
function ancienReglement(db, patientId, montant, date) {
  const id = (type) => { db.compteurs[type] = (db.compteurs[type] || 0) + 1; return db.compteurs[type]; };
  const dues = db.rdvs.filter(r => r.patientId === Number(patientId) && Dm.dueDuRdv(db, r) > 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.heure.localeCompare(b.heure));
  const reglementId = id('reglement');
  let reste = Dm.arrondi2(montant);
  for (const r of dues) {
    if (reste <= 0) break;
    const part = Math.min(reste, Dm.dueDuRdv(db, r));
    db.paiements.push({ id: id('paiement'), reglementId, rdvId: r.id, patientId: r.patientId, date, montant: Dm.arrondi2(part), source: 'comptabilite' });
    reste = Dm.arrondi2(reste - part);
  }
}
module.exports = { ancienReglement };
