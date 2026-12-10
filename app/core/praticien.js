'use strict';
// Identité de la praticienne : le seul fichier à modifier pour changer le nom, la signature ou l'en-tête d'ordonnance.
// Les champs encore vides (adresse, téléphone, RPPS, AM) apparaissent « à compléter » sur l'ordonnance.
const PRATICIEN = {
  prenom: 'Karine',
  nom: 'LAMBOULEY',
  titre: 'Dr Karine LAMBOULEY',
  feminin: true,
  cabinet: 'Cabinet de Psychiatrie & Psychanalyse',
  devise: 'Écouter • Explorer • Mettre en sens • Transformer',
  slogan: 'Un espace pour penser, se comprendre et évoluer',
  citation: 'Aux maux, les mots de la guérison.',   // citation en haut du menu
  ordonnance: {
    entete: 'Docteur Karine LAMBOULEY',
    mention: '',                       // ex. « Ancienne interne des Hôpitaux de Paris »
    specialite: 'PSYCHIATRE - PSYCHANALYSTE',
    adresse: ['', ''],                 // ex. ['32 Bis, Rue de Paris', '94470 BOISSY-SAINT-LÉGER']
    rendezVous: 'Sur Rendez-vous',
    telephone: '',                     // ex. '01 45 69 00 04'
    rpps: '',                          // numéro RPPS (11 chiffres)
    am: ''                             // numéro AM (Assurance Maladie)
  }
};

const SIGNATURE = `${PRATICIEN.prenom} ${PRATICIEN.nom}`;

// Message SMS d'origine (envoyé quand un patient est « Indisponible → SMS »).
const SMS_DEFAUT = [
  'Bonjour.',
  "J'ai tenté de vous joindre aujourd'hui, dans la perspective de notre rendez-vous habituel prévu ce jour.",
  `Je vous serais ${PRATICIEN.feminin ? 'reconnaissante' : 'reconnaissant'} de bien vouloir me confirmer, par retour de message, si notre rendez-vous est bien maintenu.`,
  "Dans l'attente de votre retour.",
  'Bien cordialement,',
  '',
  SIGNATURE
].join('\n');

module.exports = { PRATICIEN, SIGNATURE, SMS_DEFAUT };
