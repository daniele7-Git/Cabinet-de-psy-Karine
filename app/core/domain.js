'use strict';
// Règles métier du cabinet. Fonctions pures qui travaillent sur l'objet `db`
// (la base en mémoire). Aucune entrée/sortie ici : tout est testable.
const D = require('./dates.js');
const C = require('./calendars.js');

const CODES_JOURS = ['L', 'Ma', 'Me', 'J', 'V', 'S'];
const FREQUENCES = { '1 semaine': 1, '15 jours': 2, '3 semaines': 3, '1 mois': 4 };
const DUREE_SEANCE = 20; // minutes
const ERREUR = (code, message) => Object.assign(new Error(message), { code });

function nouvelleBase() {
  return {
    version: 1,
    compteurs: { patient: 0, rdv: 0, serie: 0, paiement: 0, reglement: 0 },
    reglages: { taux: 0.37, vacancesPerso: [] },
    patients: [], series: [], rdvs: [], paiements: []
  };
}
function prochainId(db, type) { db.compteurs[type] += 1; return db.compteurs[type]; }
function arrondi2(x) { return Math.round((x + Number.EPSILON) * 100) / 100; }
function codeJour(dateIso) { return CODES_JOURS[D.jourSemaine(dateIso)]; } // undefined le dimanche
const collateur = new Intl.Collator('fr', { sensitivity: 'base', ignorePunctuation: true });
function comparerPatients(a, b) { return collateur.compare(a.nom, b.nom) || collateur.compare(a.prenom, b.prenom) || a.id - b.id; }

// ---------- Patients ----------
function cleSecuValide(nss) {
  if (!/^[12478]\d{2}(0[1-9]|1[0-2]|[2-9]\d)(\d{2}|2A|2B)\d{6}\d{2}$/.test(nss)) return false;
  const base = nss.slice(0, 13).replace('2A', '19').replace('2B', '18');
  const cle = 97 - Number(BigInt(base) % 97n);
  return cle === Number(nss.slice(13));
}
function telephoneNormalise(t) {
  const c = String(t || '').replace(/[\s.\-()]/g, '');
  const m = /^(?:\+33|0033|0)([1-9]\d{8})$/.exec(c);
  if (!m) return null;
  const n = '0' + m[1];
  return n.replace(/(\d{2})(?=\d)/g, '$1 ');
}
function texte(v, max = 500) { return String(v == null ? '' : v).trim().slice(0, max); }

// Valide et nettoie les champs d'une fiche. Retourne { erreurs: [{champ, message}], patient }.
// Nombre entier (ex. « 15 » ou 15) ou chaîne vide ; toute autre saisie reste telle quelle pour être refusée à la validation.
function entierOuVide(v) {
  const t = String(v === undefined || v === null ? '' : v).trim();
  if (t === '') return '';
  return /^[0-9]+$/.test(t) ? Number(t) : t;
}
function validerPatient(d) {
  const erreurs = [];
  const err = (champ, message) => erreurs.push({ champ, message });
  const p = {
    nom: texte(d.nom, 80).toLocaleUpperCase('fr'),
    prenom: texte(d.prenom, 80),
    tel: telephoneNormalise(d.tel),
    nss: texte(d.nss, 20).replace(/\s/g, '').toUpperCase(),
    mutuelle: d.mutuelle === 'oui' || d.mutuelle === 'non' ? d.mutuelle : '',
    email: texte(d.email, 120),
    jours: [...new Set((Array.isArray(d.jours) ? d.jours : []).filter(j => CODES_JOURS.includes(j)))],
    zoneC: d.zoneC === true,
    tarif: Number(String(d.tarif).replace(',', '.')),
    frequence: texte(d.frequence, 20),
    distanciel: texte(d.distanciel, 20),
    heure: texte(d.heure, 5),
    pathologies: [0, 1, 2].map(i => texte((d.pathologies || [])[i], 120)),
    antecedents: texte(d.antecedents, 2000), // champ retiré de la fiche (01/12/2026) : l'existant est conservé
    traitements: [0, 1, 2, 3].map(i => texte((d.traitements || [])[i], 300)),
    notes: texte(d.notes, 4000),
    autres: texte(d.autres, 300),
    arretDate: texte(d.arretDate, 10),
    arretFrequence: entierOuVide(d.arretFrequence),
    arretFinDroits: entierOuVide(d.arretFinDroits)
  };
  if (!p.nom) err('nom', 'Le nom est obligatoire');
  if (!p.prenom) err('prenom', 'Le prénom est obligatoire');
  if (!p.tel) err('tel', 'Téléphone invalide (format français, 10 chiffres)');
  if (!p.nss) err('nss', 'Le numéro de Sécurité sociale est obligatoire');
  else if (!cleSecuValide(p.nss)) err('nss', 'Numéro de Sécurité sociale invalide (15 caractères, clé incorrecte)');
  if (!p.mutuelle) err('mutuelle', 'Indiquez si le patient a une mutuelle');
  if (p.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) err('email', 'Adresse e-mail invalide');
  if (!p.jours.length) err('jours', 'Choisissez au moins un jour de consultation');
  if (!Number.isFinite(p.tarif) || p.tarif <= 0 || p.tarif > 1000) err('tarif', 'Tarif invalide');
  else p.tarif = arrondi2(p.tarif);
  if (!FREQUENCES[p.frequence]) err('frequence', 'Choisissez une fréquence');
  if (p.heure && !(D.estHeure(p.heure) && D.creneaux(0).includes(p.heure))) err('heure', 'Heure hors des créneaux de 20 minutes du cabinet');
  if (p.distanciel && !FREQUENCES[p.distanciel]) err('distanciel', 'Choisissez une durée pour « En distanciel »');
  if (p.arretDate !== '' && !D.estDate(p.arretDate)) err('arret-date', 'Date du 1er arrêt invalide');
  if (p.arretFrequence !== '' && !(Number.isInteger(p.arretFrequence) && p.arretFrequence >= 1 && p.arretFrequence <= 365)) err('arret-frequence', 'Fréquence : un nombre de jours entre 1 et 365');
  if (p.arretFinDroits !== '' && !(Number.isInteger(p.arretFinDroits) && p.arretFinDroits >= 0 && p.arretFinDroits <= 120)) err('arret-fin', 'Fin des droits : un nombre de mois entre 0 et 120');
  return { erreurs, patient: p };
}
function trouverPatient(db, id) {
  const p = db.patients.find(x => x.id === Number(id));
  if (!p) throw ERREUR('INCONNU', 'Patient introuvable');
  return p;
}
function creerPatient(db, donnees) {
  const { erreurs, patient } = validerPatient(donnees);
  if (erreurs.length) throw Object.assign(ERREUR('VALIDATION', 'Fiche incomplète ou invalide'), { erreurs });
  patient.id = prochainId(db, 'patient');
  patient.archive = false;
  db.patients.push(patient);
  return patient;
}
function modifierPatient(db, id, donnees) {
  const ancien = trouverPatient(db, id);
  const { erreurs, patient } = validerPatient(donnees);
  if (erreurs.length) throw Object.assign(ERREUR('VALIDATION', 'Fiche incomplète ou invalide'), { erreurs });
  if (donnees.autres === undefined) patient.autres = ancien.autres || ''; // champ « Autres » (2e) absent d'une ancienne fiche : on garde la valeur
  if (donnees.antecedents === undefined) patient.antecedents = ancien.antecedents || ''; // la fiche n'a plus ce champ : on garde la valeur existante
  Object.assign(ancien, patient);
  // Le tarif de la fiche s'applique aussi aux séances déjà faites mais pas encore réglées (aucun règlement, même partiel) ;
  // les séances réglées gardent le tarif auquel elles ont été payées.
  for (const r of db.rdvs) {
    if (r.patientId === ancien.id && r.tarif && !aRegle(r) && payeDuRdv(db, r) === 0) r.tarif = ancien.tarif;
  }
  return ancien;
}
function archiverPatient(db, id, archive) { const p = trouverPatient(db, id); p.archive = archive === true; return p; }

// ---------- Rendez-vous ----------
function trouverRdv(db, id) {
  const r = db.rdvs.find(x => x.id === Number(id));
  if (!r) throw ERREUR('INCONNU', 'Rendez-vous introuvable');
  return r;
}
function creneauPris(db, date, heure, sauf) {
  return db.rdvs.some(r => !r.annule && r.date === date && r.heure === heure && r.id !== sauf);
}
function verifierCreneau(date, heure) {
  if (!D.estDate(date)) throw ERREUR('DATE', 'Date invalide');
  const js = D.jourSemaine(date);
  if (js === 6) throw ERREUR('DATE', 'Le cabinet est fermé le dimanche');
  if (!D.estHeure(heure) || !D.creneaux(js).includes(heure)) throw ERREUR('HEURE', 'Heure hors des créneaux de 20 minutes du cabinet');
}
function nouveauRdv(db, o) {
  const r = {
    id: prochainId(db, 'rdv'), patientId: o.patientId, date: o.date, heure: o.heure,
    lieuPrevu: o.lieuPrevu, serieId: o.serieId || null, indexSemaine: o.indexSemaine == null ? null : o.indexSemaine,
    annule: false, presence: null, paiement: null, tarif: null
  };
  db.rdvs.push(r);
  return r;
}
// Ajoute un rendez-vous seul ou le début d'une série hebdomadaire.
function ajouterRdv(db, { patientId, date, heure, lieu, repeter }, aujourdhui) {
  const patient = trouverPatient(db, patientId);
  verifierCreneau(date, heure);
  if (lieu !== 'cabinet' && lieu !== 'distanciel') throw ERREUR('LIEU', 'Choisissez le cabinet ou la distance');
  if (creneauPris(db, date, heure)) throw ERREUR('PRIS', 'Ce créneau est déjà pris');
  if (!repeter) return { rdv: nouveauRdv(db, { patientId: patient.id, date, heure, lieuPrevu: lieu }), serie: null };
  const serie = { id: prochainId(db, 'serie'), patientId: patient.id, jourSem: D.jourSemaine(date), heure, debut: date, pas: FREQUENCES[patient.frequence] || 1, arret: null, genereJusqua: null };
  db.series.push(serie);
  // La première séance est au cabinet, puis le rythme s'applique (règle 13.6).
  prolongerSeries(db, aujourdhui || date);
  const premier = db.rdvs.find(r => r.serieId === serie.id && r.indexSemaine === 0);
  if (!premier) { db.series.pop(); throw ERREUR('DATE', 'Choisissez une date dans les 6 prochains mois pour une série'); }
  return { serie, rdv: premier };
}
// Crée les séances manquantes de chaque série, jusqu'à 6 mois après `aujourdhui`.
function prolongerSeries(db, aujourdhui) {
  const horizon = D.ajouterMois(aujourdhui, 6);
  for (const s of db.series) {
    const pt = db.patients.find(x => x.id === s.patientId);
    if (s.arret || !pt || pt.archive) continue; // pas de nouvelles séances pour un patient archivé
    const dejaFaits = new Set(db.rdvs.filter(r => r.serieId === s.id).map(r => r.indexSemaine));
    for (let k = 0; ; k++) {
      const date = D.ajouterJours(s.debut, 7 * k);
      if (date > horizon) break;
      if (dejaFaits.has(k)) continue;
      let heure = s.heure;
      let lieuPrevu = k % s.pas === 0 ? 'cabinet' : 'distanciel';
      if (s.auto) {
        // Fréquence de la fiche : une séance toutes les « pas » semaines ; « En distanciel » : une séance sur N (en semaines) a lieu à distance.
        if (k % s.pas !== 0) continue;
        lieuPrevu = s.dist && (k + 1) % s.dist === 0 ? 'distanciel' : 'cabinet';
        // Jour de consultation de la fiche : pas de doublon si le patient a déjà un rendez-vous ce jour-là ; heure = premier créneau libre.
        if (date < s.debut || db.rdvs.some(r => r.patientId === s.patientId && r.date === date && !r.annule)) continue;
        // Heure de la fiche si ce créneau est libre ce jour-là ; sinon (ou sans heure) premier créneau libre.
        const libres = D.creneaux(D.jourSemaine(date)).filter(hh => !creneauPris(db, date, hh));
        heure = s.heureFiche && libres.includes(s.heureFiche) ? s.heureFiche : libres[0];
        if (!heure) continue; // journée complète : on réessaiera plus tard
      } else if (creneauPris(db, date, s.heure)) continue; // créneau déjà occupé : on saute
      nouveauRdv(db, { patientId: s.patientId, date, heure, lieuPrevu, serieId: s.id, indexSemaine: k });
    }
    s.genereJusqua = horizon;
  }
  cocherPresencesAuto(db, aujourdhui);
}
function serieAuto(db, r) { return Boolean(r.serieId) && db.series.some(s => s.id === r.serieId && s.auto); }
// Case pré-cochée (« Au cabinet » / « En distanciel ») pour une consultation issue des jours de la fiche, tant qu'on n'y a pas touché.
function presenceParDefaut(db, r, periodes) {
  if (r.annule || r.presence || r.presenceManuelle || !serieAuto(db, r)) return null;
  return lieuAffiche(db, r, periodes || C.periodesVacances(db.reglages && db.reglages.vacancesPerso));
}
// Une fois la journée passée, la case pré-cochée est enregistrée (elle compte alors dans l'Accueil, la Rétrospective…).
function cocherPresencesAuto(db, aujourdhui) {
  const per = C.periodesVacances(db.reglages && db.reglages.vacancesPerso);
  for (const r of db.rdvs) {
    if (r.date >= aujourdhui || !visibleAgenda(db, r, per)) continue; // aujourd'hui et après : seulement affichée, comptée une fois la journée passée
    const v = presenceParDefaut(db, r, per);
    if (!v) continue;
    const p = db.patients.find(x => x.id === r.patientId);
    r.presence = v;
    if (!r.tarif && p) r.tarif = p.tarif;
  }
}
// Jours de consultation de la fiche (L., Ma., …) → une série par jour coché, à partir d'aujourd'hui, sur 6 mois glissants.
// Un jour décoché arrête sa série (les séances à venir sans statut sont annulées, l'historique est gardé).
function synchroniserJours(db, patientId, aujourdhui) {
  const p = trouverPatient(db, patientId);
  const pas = FREQUENCES[p.frequence] || 1;
  const dist = FREQUENCES[p.distanciel] || 0; // « En distanciel » : 0 = jamais, sinon une semaine sur N
  const heureFiche = p.heure || '';
  // La fiche fait foi : toute série (automatique ou créée à la main) sur un jour qui n'est plus coché s'arrête.
  const actives = db.series.filter(s => s.patientId === p.id && !s.arret);
  for (const s of actives) {
    if (!p.jours.includes(CODES_JOURS[s.jourSem]) || p.archive) annulerSerie(db, s.id, aujourdhui);
    else if (s.auto && (s.pas !== pas || (s.dist || 0) !== dist || (s.heureFiche || '') !== heureFiche)) {
      // Fréquence, heure ou « En distanciel » modifiés : les consultations à venir encore intactes sont recalculées.
      s.pas = pas; s.dist = dist; s.heureFiche = heureFiche;
      db.rdvs = db.rdvs.filter(r => !(r.serieId === s.id && r.date >= aujourdhui && !r.presence && !r.paiement && !r.presenceManuelle));
    }
  }
  if (!p.archive) {
    for (const code of p.jours) {
      const jourSem = CODES_JOURS.indexOf(code);
      if (jourSem < 0 || actives.some(s => s.jourSem === jourSem && !s.arret)) continue;
      const debut = D.ajouterJours(aujourdhui, (jourSem - D.jourSemaine(aujourdhui) + 7) % 7);
      db.series.push({ id: prochainId(db, 'serie'), patientId: p.id, jourSem, heure: null, heureFiche, debut, pas, dist, arret: null, genereJusqua: null, auto: true });
    }
  }
  prolongerSeries(db, aujourdhui);
}
function annulerRdv(db, id) {
  const r = trouverRdv(db, id);
  if (r.presence || r.paiement) throw ERREUR('STATUT', 'Cette consultation a déjà un statut : décochez-le avant de l\'annuler');
  r.annule = true;
  return r;
}
// Annule la série à partir de `aPartirDe` : les séances à venir sont annulées, l'historique est gardé.
function annulerSerie(db, serieId, aPartirDe) {
  const s = db.series.find(x => x.id === Number(serieId));
  if (!s) throw ERREUR('INCONNU', 'Série introuvable');
  s.arret = aPartirDe;
  for (const r of db.rdvs) if (r.serieId === s.id && r.date >= aPartirDe && !r.presence && !r.paiement) r.annule = true;
  return s;
}
function deplacerRdv(db, id, date, heure) {
  const r = trouverRdv(db, id);
  if (r.presence || r.paiement) throw ERREUR('STATUT', 'Cette consultation a déjà un statut : elle ne peut plus être déplacée');
  verifierCreneau(date, heure);
  if (creneauPris(db, date, heure, r.id)) throw ERREUR('PRIS', 'Ce créneau est déjà pris');
  r.date = date; r.heure = heure;
  // La date d'arrêt doit rester entre le jour de la consultation et 2 mois après : sinon elle est retirée.
  if (r.arret && (r.arret < date || r.arret > D.ajouterMois(date, 2))) r.arret = null;
  return r;
}

// Un rendez-vous de série est masqué pendant les vacances zone C, sauf pour un patient « Zone C » (voir 5).
function visibleAgenda(db, r, periodes) {
  if (r.annule) return false;
  const p = db.patients.find(x => x.id === r.patientId);
  if (!p) return false;
  if (r.serieId && C.vacancesDuJour(r.date, periodes)) return p.zoneC === true && p.jours.includes(codeJour(r.date));
  return true;
}
function lieuAffiche(db, r, periodes) {
  if (r.serieId && C.vacancesDuJour(r.date, periodes)) return 'distanciel';
  return r.lieuPrevu;
}

// ---------- Paiements, statuts, solde ----------
// Chaque séance a deux cases indépendantes : « Réglé » et « En sus » (r.paiement : null, 'regle', 'sus' ou 'regle+sus').
//  - « En sus » : la séance s'ajoute au solde du patient (+1 séance) ; elle reste due tant qu'un règlement saisi en Comptabilité ne la couvre pas.
//  - « Réglé » : la séance du jour a été payée ; cette case ne diminue jamais le solde (seul un règlement saisi en Comptabilité le diminue).
function aRegle(r) { return r.paiement === 'regle' || r.paiement === 'regle+sus'; }
function aSus(r) { return r.paiement === 'sus' || r.paiement === 'regle+sus'; }
function composerPaiement(regle, sus) { return regle && sus ? 'regle+sus' : (regle ? 'regle' : (sus ? 'sus' : null)); }

function paiementsDuRdv(db, rdvId) { return db.paiements.filter(x => x.rdvId === rdvId); }
function payeDuRdv(db, r) { return arrondi2(paiementsDuRdv(db, r.id).reduce((s, x) => s + x.montant, 0)); }
// Somme qui réduit réellement la dette d'une séance « En sus » : les règlements de la Comptabilité (pas la case « Réglé »).
function couvertDuRdv(db, r) { return arrondi2(paiementsDuRdv(db, r.id).filter(x => x.source !== 'regle').reduce((s, x) => s + x.montant, 0)); }
function dueDuRdv(db, r) {
  if (r.annule || !aSus(r) || !r.tarif) return 0;
  return Math.max(0, arrondi2(r.tarif - couvertDuRdv(db, r)));
}
// Cases affichées : « En sus » entièrement couvert plus tard par la Comptabilité s'affiche « Réglé ».
function paiementsAffiches(db, r) {
  const sus = aSus(r) && dueDuRdv(db, r) > 0;
  const regle = aRegle(r) || (aSus(r) && !sus && Boolean(r.tarif));
  return { regle, sus };
}
// Valeur unique (ancien affichage) : « En sus » prime sur « Réglé ».
function paiementAffiche(db, r) {
  const a = paiementsAffiches(db, r);
  return a.sus ? 'sus' : (a.regle ? 'regle' : null);
}
function soldePatientEuros(db, patientId) {
  return arrondi2(db.rdvs.filter(r => r.patientId === patientId).reduce((s, r) => s + dueDuRdv(db, r), 0));
}
// Solde exprimé en séances (euros ÷ tarif), 2 décimales ; 0 si rien n'est dû.
// Dette « En sus » exprimée en séances (sert aux tests et aux calculs internes ; ne fait plus le Solde affiché).
function detteEnSusEnSeances(db, patientId) {
  const p = db.patients.find(x => x.id === patientId);
  if (!p || !p.tarif) return 0;
  return arrondi2(soldePatientEuros(db, patientId) / p.tarif);
}
// Solde affiché dans Consultations du jour, en séances avec 2 décimales (Danny, 08/12/2026) :
//  - consultation avec une somme dans « Perçu € » : (tarif − perçu) ÷ tarif (60 € pour 60 € → 0 ; 30 € → +0,5 ; 0 € → +1 ; 120 € → −1) ;
//  - sinon, consultation « En sus » encore due : + (somme due ÷ tarif), soit +1 dès que « En sus » est coché ;
//  - « Réglé » n'agit pas sur le solde.
function soldeEnSeances(db, patientId) {
  const p = db.patients.find(x => x.id === patientId);
  if (!p) return 0;
  let s = 0;
  for (const r of db.rdvs) {
    if (r.patientId !== patientId || r.annule) continue;
    const tarif = r.tarif || p.tarif;
    if (!(tarif > 0)) continue;
    if (r.percu != null) s += (tarif - r.percu) / tarif;        // somme saisie dans « Perçu € »
    s += dueDuRdv(db, r) / tarif;                               // et, en plus, séance « En sus » encore due : +1 dès que la case est cochée (moins si réglée en partie en Comptabilité) (Danny, 08/12/2026)
  }
  return arrondi2(s);
}
// Nombre de consultations « En sus » encore non réglées du patient (une astérisque par consultation dans l'Agenda).
function consultationsSusNonReglees(db, patientId) {
  return db.rdvs.filter(r => r.patientId === patientId && dueDuRdv(db, r) > 0).length;
}
function honoree(r) { return r.presence === 'cabinet' || r.presence === 'distanciel'; }

function retirerPaiements(db, rdvId, source) { db.paiements = db.paiements.filter(x => x.rdvId !== rdvId || (source && x.source !== source)); }

// Applique une case de Consultations du jour. champ : 'presence', 'regle', 'sus' (valeur vraie/fausse) ou, pour l'ancien format, 'paiement' (null, 'regle', 'sus').
// « Réglé » et « En sus » s'excluent : l'une cochée, l'autre n'est pas cochable. Elles sont disponibles pour toutes les consultations, quelle que soit la date ou la présence.
function appliquerStatut(db, rdvId, champ, valeur) {
  const r = trouverRdv(db, rdvId);
  const p = trouverPatient(db, r.patientId);
  if (r.annule) throw ERREUR('ANNULE', 'Cette consultation est annulée');
  if (champ === 'presence') {
    if (![null, 'cabinet', 'distanciel', 'indisponible'].includes(valeur)) throw ERREUR('VALEUR', 'Statut inconnu');
    r.presence = valeur;
    r.presenceManuelle = true;
    if (valeur === 'cabinet' || valeur === 'distanciel') { if (!r.tarif) r.tarif = p.tarif; }
    return r;
  }
  if (champ === 'regle' || champ === 'sus') {
    if (valeur !== true && valeur !== false) throw ERREUR('VALEUR', 'Statut de paiement inconnu');
    if (valeur && champ === 'regle' && aSus(r)) throw ERREUR('EXCLUSIF', 'Décochez « En sus » avant de cocher « Réglé »');
    if (valeur && champ === 'sus' && aRegle(r)) throw ERREUR('EXCLUSIF', 'Décochez « Réglé » avant de cocher « En sus »');
    const regle = champ === 'regle' ? valeur : aRegle(r);
    const sus = champ === 'sus' ? valeur : aSus(r);
    if (champ === 'sus' && !valeur && paiementsDuRdv(db, r.id).some(x => x.source === 'comptabilite')) throw ERREUR('REGLEMENT', 'Un règlement a été saisi en Comptabilité pour cette séance : supprimez-le d\'abord');
    if (regle || sus) { if (!r.tarif) r.tarif = p.tarif; }
    r.paiement = composerPaiement(regle, sus);
    // La case « Réglé » enregistre l'encaissement de la séance du jour (il n'abaisse pas le solde).
    retirerPaiements(db, r.id, 'regle');
    if (regle) db.paiements.push({ id: prochainId(db, 'paiement'), reglementId: null, rdvId: r.id, patientId: r.patientId, date: r.date, montant: r.tarif, source: 'regle' });
    return r;
  }
  // Arrêt de travail : date choisie dans Consultations du jour (au plus 2 mois après la consultation) ; null = aucun.
  if (champ === 'arret') {
    if (valeur === null || valeur === '') { r.arret = null; return r; }
    if (!D.estDate(valeur) || valeur < r.date || valeur > D.ajouterMois(r.date, 2)) throw ERREUR('VALEUR', "Date d'arrêt invalide : entre le jour de la consultation et 2 mois après");
    r.arret = valeur;
    return r;
  }
  // « Perçu € » : somme reçue pour cette consultation (vide = rien de saisi).
  if (champ === 'percu') {
    if (valeur === null || valeur === '') { r.percu = null; return r; }
    const m = arrondi2(Number(String(valeur).replace(',', '.').replace(/\s|€/g, '')));
    if (!Number.isFinite(m) || m < 0 || m > 10000) throw ERREUR('MONTANT', 'Somme perçue invalide');
    r.percu = m;
    if (!r.tarif) r.tarif = p.tarif;
    return r;
  }
  if (champ === 'paiement') {
    if (![null, 'regle', 'sus'].includes(valeur)) throw ERREUR('VALEUR', 'Statut de paiement inconnu');
    if (valeur === paiementAffiche(db, r)) return r;
    if (valeur === 'sus') { appliquerStatut(db, rdvId, 'regle', false); return appliquerStatut(db, rdvId, 'sus', true); }
    appliquerStatut(db, rdvId, 'sus', false);
    return appliquerStatut(db, rdvId, 'regle', valeur === 'regle');
  }
  throw ERREUR('CHAMP', 'Champ inconnu');
}

// Règlement saisi en Comptabilité : réglé d'abord la séance impayée la plus ancienne.
function enregistrerReglement(db, patientId, montant, dateJour) {
  const m = arrondi2(Number(String(montant).replace(',', '.')));
  if (!Number.isFinite(m) || m <= 0) throw ERREUR('MONTANT', 'Montant invalide');
  if (!D.estDate(dateJour)) throw ERREUR('DATE', 'Date invalide');
  trouverPatient(db, patientId);
  const dues = db.rdvs.filter(r => r.patientId === Number(patientId) && dueDuRdv(db, r) > 0)
    .sort((a, b) => a.date.localeCompare(b.date) || a.heure.localeCompare(b.heure));
  const total = arrondi2(dues.reduce((s, r) => s + dueDuRdv(db, r), 0));
  if (!dues.length) throw ERREUR('RIEN_DU', 'Ce patient ne doit rien');
  if (m > total) throw ERREUR('TROP', `Le montant dépasse la somme due (${total.toFixed(2).replace('.', ',')} €)`);
  const reglementId = prochainId(db, 'reglement');
  let reste = m;
  for (const r of dues) {
    if (reste <= 0) break;
    const part = Math.min(reste, dueDuRdv(db, r));
    db.paiements.push({ id: prochainId(db, 'paiement'), reglementId, rdvId: r.id, patientId: r.patientId, date: dateJour, montant: arrondi2(part), source: 'comptabilite' });
    reste = arrondi2(reste - part);
  }
  return { reglementId, montant: m };
}

module.exports = {
  CODES_JOURS, FREQUENCES, DUREE_SEANCE, nouvelleBase, arrondi2, codeJour, comparerPatients,
  cleSecuValide, telephoneNormalise, validerPatient, trouverPatient, creerPatient, modifierPatient, archiverPatient,
  trouverRdv, ajouterRdv, prolongerSeries, synchroniserJours, presenceParDefaut, serieAuto, annulerRdv, annulerSerie, deplacerRdv, visibleAgenda, lieuAffiche,
  paiementsDuRdv, payeDuRdv, couvertDuRdv, dueDuRdv, paiementAffiche, paiementsAffiches, soldePatientEuros, soldeEnSeances, detteEnSusEnSeances, consultationsSusNonReglees, honoree,
  appliquerStatut, enregistrerReglement, ERREUR
};
