'use strict';
// Sauvegardes : copies du fichier chiffré, dans un dossier « Cabinet-Sauvegardes ».
// Conservation : tout garder 7 jours, puis 1 sauvegarde par jour pendant 2 ans.
const fs = require('node:fs');
const path = require('node:path');

const PREFIXE = 'cabinet-';
const SUFFIXE = '.enc';

function p2(n) { return String(n).padStart(2, '0'); }
function horodatage(d) {
  return `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
}
// « cabinet-20261128-153000.enc » -> Date locale
function dateDuNom(nom) {
  const m = /^cabinet-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})\.enc$/.exec(nom);
  if (!m) return null;
  return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), Number(m[4]), Number(m[5]), Number(m[6]));
}
function liste(dossier) {
  if (!fs.existsSync(dossier)) return [];
  return fs.readdirSync(dossier)
    .map(nom => ({ nom, date: dateDuNom(nom) }))
    .filter(x => x.date)
    .sort((a, b) => b.date - a.date);
}
function sauvegarder(fichier, dossier, maintenant = new Date()) {
  if (!fs.existsSync(fichier)) return null;
  fs.mkdirSync(dossier, { recursive: true });
  const cible = path.join(dossier, PREFIXE + horodatage(maintenant) + SUFFIXE);
  fs.copyFileSync(fichier, cible);
  return cible;
}
// Fichiers à supprimer selon la règle de conservation. Fonction pure (testable).
function aSupprimer(noms, maintenant = new Date()) {
  const septJours = maintenant.getTime() - 7 * 86400000;
  const deuxAns = new Date(maintenant); deuxAns.setFullYear(deuxAns.getFullYear() - 2);
  const gardesParJour = new Set();
  const suppr = [];
  // du plus récent au plus ancien : on garde la première (la plus récente) de chaque jour
  const tries = noms.map(n => ({ ...n })).sort((a, b) => b.date - a.date);
  for (const f of tries) {
    if (f.date.getTime() >= septJours) continue;
    if (f.date < deuxAns) { suppr.push(f.nom); continue; }
    const jour = `${f.date.getFullYear()}-${p2(f.date.getMonth() + 1)}-${p2(f.date.getDate())}`;
    if (gardesParJour.has(jour)) suppr.push(f.nom); else gardesParJour.add(jour);
  }
  return suppr;
}
function purger(dossier, maintenant = new Date()) {
  const aEnlever = aSupprimer(liste(dossier), maintenant);
  for (const nom of aEnlever) { try { fs.unlinkSync(path.join(dossier, nom)); } catch { /* fichier déjà absent */ } }
  return aEnlever;
}

module.exports = { sauvegarder, purger, aSupprimer, liste, horodatage, dateDuNom };
