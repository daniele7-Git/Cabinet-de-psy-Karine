'use strict';
// Dates en texte « AAAA-MM-JJ », calculées en UTC pour éviter tout décalage d'heure d'été.
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const JOURS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
const JOURS_COURTS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];

function pad(n, l = 2) { return String(n).padStart(l, '0'); }
function estDate(s) {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const [y, m, d] = s.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  return t.getUTCFullYear() === y && t.getUTCMonth() === m - 1 && t.getUTCDate() === d;
}
function parse(s) {
  if (!estDate(s)) throw new Error('Date invalide : ' + s);
  const [y, m, d] = s.split('-').map(Number);
  return { y, m, d };
}
function vers(y, m, d) { return `${pad(y, 4)}-${pad(m)}-${pad(d)}`; }
function utc(s) { const { y, m, d } = parse(s); return Date.UTC(y, m - 1, d); }
function depuisUtc(t) { const x = new Date(t); return vers(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); }
function ajouterJours(s, n) { return depuisUtc(utc(s) + n * 86400000); }
function ecartJours(a, b) { return Math.round((utc(b) - utc(a)) / 86400000); }
// 0 = lundi … 6 = dimanche
function jourSemaine(s) { return (new Date(utc(s)).getUTCDay() + 6) % 7; }
function lundiDe(s) { return ajouterJours(s, -jourSemaine(s)); }
// Lundi à samedi
// Lundi de la semaine de travail : le dimanche (jour fermé), c'est la semaine qui commence le lendemain.
function lundiDeTravail(s) { return jourSemaine(s) === 6 ? ajouterJours(s, 1) : lundiDe(s); }
// Jour affiché par défaut dans « Consultations du jour » : le lundi suivant si l'on est dimanche.
function jourDeTravail(s) { return jourSemaine(s) === 6 ? ajouterJours(s, 1) : s; }
function joursDeSemaine(lundi) { return [0, 1, 2, 3, 4, 5].map(i => ajouterJours(lundi, i)); }
function aujourdhui(maintenant = new Date()) {
  return vers(maintenant.getFullYear(), maintenant.getMonth() + 1, maintenant.getDate());
}
function ajouterMois(s, n) {
  const { y, m, d } = parse(s);
  const total = y * 12 + (m - 1) + n;
  const ny = Math.floor(total / 12), nm = total % 12 + 1;
  const dernier = new Date(Date.UTC(ny, nm, 0)).getUTCDate();
  return vers(ny, nm, Math.min(d, dernier));
}
function majuscule(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
// « Lundi 23 novembre 2026 »
function dateLongue(s) {
  const { y, m, d } = parse(s);
  return `${majuscule(JOURS[jourSemaine(s)])} ${d === 1 ? '1er' : d} ${MOIS[m - 1]} ${y}`;
}
// « 23/11 »
function jourMois(s) { const { m, d } = parse(s); return `${pad(d)}/${pad(m)}`; }
// « 23/11/2026 »
function dateCourte(s) { const { y, m, d } = parse(s); return `${pad(d)}/${pad(m)}/${y}`; }
// « 23 novembre 2026 »
function dateSansJour(s) { const { y, m, d } = parse(s); return `${d === 1 ? '1er' : d} ${MOIS[m - 1]} ${y}`; }

// Heures « HH:MM »
function estHeure(h) { return typeof h === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(h); }
function enMinutes(h) { const [a, b] = h.split(':').map(Number); return a * 60 + b; }
function depuisMinutes(n) { return `${pad(Math.floor(n / 60))}:${pad(n % 60)}`; }
// Créneaux de 20 minutes : lundi-vendredi 07:00→21:40, samedi 07:00→11:40.
function creneaux(jourSem) {
  const fin = jourSem === 5 ? 12 * 60 : 22 * 60;
  const liste = [];
  for (let m = 7 * 60; m < fin; m += 20) liste.push(depuisMinutes(m));
  return liste;
}

module.exports = {
  MOIS, JOURS, JOURS_COURTS, estDate, parse, vers, ajouterJours, ecartJours, jourSemaine, lundiDe, lundiDeTravail, jourDeTravail,
  joursDeSemaine, aujourdhui, ajouterMois, dateLongue, jourMois, dateCourte, dateSansJour,
  estHeure, enMinutes, depuisMinutes, creneaux, pad, majuscule
};
