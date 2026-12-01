'use strict';
// Jeu de démonstration : uniquement des noms fictifs préfixés « DÉMO ».
const D = require('../core/dates.js');
const M = require('../core/domain.js');

function nssFictif(base13) {
  return base13 + String(97 - Number(BigInt(base13) % 97n)).padStart(2, '0');
}

function remplirDemo(db, aujourdhui) {
  const lundi = D.lundiDe(aujourdhui);
  const modeles = [
    ['A', 'L', '09:00', '1 semaine', 60], ['B', 'L', '09:20', '15 jours', 60], ['C', 'Ma', '10:00', '1 semaine', 50],
    ['D', 'Ma', '09:40', '3 semaines', 65], ['E', 'Me', '10:00', '1 mois', 60], ['F', 'J', '09:00', '1 semaine', 55],
    ['G', 'L', '07:40', '1 semaine', 50], ['H', 'J', '11:20', '15 jours', 60], ['I', 'V', '12:00', '1 semaine', 70], ['J', 'S', '07:20', '1 mois', 60]
  ];
  modeles.forEach(([lettre, jour, heure, frequence, tarif], i) => {
    const base = '1' + String(70 + i).padStart(2, '0') + '0' + String(1 + (i % 9)) + '75' + String(100 + i) + String(200 + i);
    const p = M.creerPatient(db, {
      nom: 'DÉMO', prenom: 'Patient ' + lettre, tel: '06 00 00 00 0' + i, nss: nssFictif(base), mutuelle: i % 2 ? 'oui' : 'non',
      jours: [jour], zoneC: i % 3 === 0, tarif, frequence, pathologies: ['', '', ''], traitements: ['', '', '', ''], antecedents: '', notes: ''
    });
    const decalage = M.CODES_JOURS.indexOf(jour);
    // La série démarre 3 semaines avant la semaine en cours : il y a donc un historique.
    M.ajouterRdv(db, { patientId: p.id, date: D.ajouterJours(lundi, decalage - 21), heure, lieu: 'cabinet', repeter: true }, aujourdhui);
  });
  // Statuts sur les séances déjà passées (jusqu'à aujourd'hui).
  const passes = db.rdvs.filter(r => r.date <= aujourdhui && !r.annule).sort((a, b) => a.date.localeCompare(b.date));
  passes.forEach((r, i) => {
    if (i % 17 === 5) { M.appliquerStatut(db, r.id, 'presence', 'indisponible'); return; }
    M.appliquerStatut(db, r.id, 'presence', r.lieuPrevu);
    try { M.appliquerStatut(db, r.id, 'paiement', i % 7 === 3 ? 'sus' : 'regle'); } catch (e) { if (e.code !== 'VERROU') throw e; } // séance déjà « En sus » d'office (dette antérieure)
  });
}

module.exports = { remplirDemo, nssFictif };
