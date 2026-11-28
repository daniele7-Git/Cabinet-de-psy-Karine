'use strict';
const D = require('./dates.js');

// Dimanche de Pâques (algorithme de Meeus/Jones/Butcher)
function paques(annee) {
  const a = annee % 19, b = Math.floor(annee / 100), c = annee % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mois = Math.floor((h + l - 7 * m + 114) / 31), jour = ((h + l - 7 * m + 114) % 31) + 1;
  return D.vers(annee, mois, jour);
}

// Jours fériés de France métropolitaine : { 'AAAA-MM-JJ': 'Nom' }
function joursFeries(annee) {
  const p = paques(annee);
  const f = {};
  f[D.vers(annee, 1, 1)] = "Jour de l'An";
  f[D.ajouterJours(p, 1)] = 'Lundi de Pâques';
  f[D.vers(annee, 5, 1)] = 'Fête du Travail';
  f[D.vers(annee, 5, 8)] = 'Victoire 1945';
  f[D.ajouterJours(p, 39)] = 'Ascension';
  f[D.ajouterJours(p, 50)] = 'Lundi de Pentecôte';
  f[D.vers(annee, 7, 14)] = 'Fête nationale';
  f[D.vers(annee, 8, 15)] = 'Assomption';
  f[D.vers(annee, 11, 1)] = 'Toussaint';
  f[D.vers(annee, 11, 11)] = 'Armistice 1918';
  f[D.vers(annee, 12, 25)] = 'Noël';
  return f;
}
function nomJourFerie(dateIso) {
  const f = joursFeries(Number(dateIso.slice(0, 4)));
  return f[dateIso] || null;
}

// Vacances scolaires zone C (Île-de-France). `debut` et `fin` sont INCLUS :
// le samedi de départ et le dimanche qui précède la reprise des cours.
// verifie : true = dates communes à toutes les zones et concordantes ;
// 'indicatif' = zone C concordante sur 2 sites, non confirmée par le ministère.
// L'hiver et le printemps 2028 manquent volontairement : à saisir dans Réglages.
const VACANCES_PAR_DEFAUT = [
  { nom: 'Toussaint 2026', debut: '2026-10-17', fin: '2026-11-01', verifie: true },
  { nom: 'Noël 2026', debut: '2026-12-19', fin: '2027-01-03', verifie: true },
  { nom: 'Hiver 2027', debut: '2027-02-06', fin: '2027-02-21', verifie: 'indicatif' },
  { nom: 'Printemps 2027', debut: '2027-04-03', fin: '2027-04-18', verifie: 'indicatif' },
  { nom: 'Été 2027', debut: '2027-07-03', fin: '2027-09-01', verifie: true },
  { nom: 'Toussaint 2027', debut: '2027-10-23', fin: '2027-11-07', verifie: true },
  { nom: 'Noël 2027', debut: '2027-12-18', fin: '2028-01-02', verifie: true }
];

// Fusionne les périodes par défaut et celles saisies dans Réglages.
function periodesVacances(personnalisees) {
  const liste = [...VACANCES_PAR_DEFAUT];
  for (const p of personnalisees || []) {
    if (p && D.estDate(p.debut) && D.estDate(p.fin) && p.debut <= p.fin) {
      liste.push({ nom: String(p.nom || 'Vacances'), debut: p.debut, fin: p.fin, verifie: 'saisi' });
    }
  }
  return liste.sort((a, b) => a.debut.localeCompare(b.debut));
}
function vacancesDuJour(dateIso, periodes) {
  return periodes.find(p => dateIso >= p.debut && dateIso <= p.fin) || null;
}
// Prochaine période de vacances qui n'est pas déjà finie à `dateIso`.
function prochaineVacance(dateIso, periodes) {
  return periodes.find(p => p.fin >= dateIso) || null;
}
// Les réglages des vacances ne portent que sur 2 années civiles : l'année en cours et la suivante.
function fenetreVacances(dateIso) {
  const y = Number(dateIso.slice(0, 4));
  return { debut: D.vers(y, 1, 1), fin: D.vers(y + 1, 12, 31) };
}
// Avertit quand l'hiver ou le printemps manque, sur ces 2 années seulement.
function avertissementsVacances(dateIso, periodes) {
  const y = Number(dateIso.slice(0, 4));
  const manquantes = [];
  for (const a of [y, y + 1]) {
    const entre = (mois) => periodes.some(p => p.debut >= D.vers(a, mois, 1) && p.debut <= D.vers(a, mois, 28));
    if (D.vers(a, 2, 28) >= dateIso && !entre(2)) manquantes.push("Vacances d'hiver " + a);
    if (D.vers(a, 4, 30) >= dateIso && !entre(4) && !entre(3)) manquantes.push('Vacances de printemps ' + a);
  }
  return manquantes;
}

module.exports = { paques, joursFeries, nomJourFerie, VACANCES_PAR_DEFAUT, periodesVacances, vacancesDuJour, prochaineVacance, avertissementsVacances, fenetreVacances };
