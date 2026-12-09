'use strict';
// Données calculées pour chaque page, à partir de la même base (une seule source de vérité).
const D = require('./dates.js');
const C = require('./calendars.js');
const S = require('./saints.js');
const M = require('./domain.js');

const collateur = new Intl.Collator('fr', { sensitivity: 'base' });
function periodes(db) { return C.periodesVacances(db.reglages.vacancesPerso); }
function patientDe(db, id) { return db.patients.find(p => p.id === id); }

// Séances visibles et non annulées d'une date.
function rdvsDuJour(db, date) {
  const per = periodes(db);
  return db.rdvs
    .filter(r => r.date === date && M.visibleAgenda(db, r, per))
    .sort((a, b) => a.heure.localeCompare(b.heure) || a.id - b.id);
}
function rdvsEntre(db, debut, fin) {
  const per = periodes(db);
  return db.rdvs.filter(r => r.date >= debut && r.date <= fin && M.visibleAgenda(db, r, per));
}
// Lieu réel quand la séance a eu lieu, sinon lieu prévu.
function lieuEffectif(db, r) {
  if (M.honoree(r)) return r.presence;
  return M.lieuAffiche(db, r, periodes(db));
}

// ---------- Agenda ----------
function agenda(db, lundi, aujourdhui) {
  const per = periodes(db);
  const jours = D.joursDeSemaine(lundi).map((date, i) => {
    const ferie = C.nomJourFerie(date);
    const vac = C.vacancesDuJour(date, per);
    const etiquettes = {};
    for (const r of rdvsDuJour(db, date)) {
      const p = patientDe(db, r.patientId);
      (etiquettes[r.heure] = etiquettes[r.heure] || []).push({
        rdvId: r.id, patientId: p.id, nom: p.nom, prenom: p.prenom,
        lieu: M.lieuAffiche(db, r, per), indisponible: r.presence === 'indisponible',
        etoiles: M.consultationsSusNonReglees(db, p.id),
        serieId: r.serieId, statut: r.presence || null
      });
    }
    return {
      date, jourSem: i, titre: `${D.JOURS_COURTS[i].toUpperCase()} ${D.jourMois(date)}`,
      ferie, vacances: vac ? vac.nom : null, creneaux: D.creneaux(i), etiquettes
    };
  });
  return { lundi, titre: `Agenda — semaine du ${D.dateLongue(lundi)}`, sousTitre: `Du ${D.dateLongue(lundi)} au ${D.dateLongue(D.ajouterJours(lundi, 5))} · créneaux de 20 minutes`, heures: D.creneaux(0), jours };
}

// ---------- Consultations du jour ----------
function consultationsDuJour(db, date) {
  const lundi = D.lundiDe(date);
  const lignes = rdvsDuJour(db, date).map(r => {
    const p = patientDe(db, r.patientId);
    const seances = M.soldeEnSeances(db, p.id);
    return {
      rdvId: r.id, patientId: p.id, heure: r.heure, nom: p.nom, prenom: p.prenom,
      presence: r.presence || M.presenceParDefaut(db, r, periodes(db)), paiement: M.paiementAffiche(db, r), regle: M.paiementsAffiches(db, r).regle, sus: M.paiementsAffiches(db, r).sus,
      lieuPrevu: M.lieuAffiche(db, r, periodes(db)),
      arret: r.arret || null, arretMax: D.ajouterMois(r.date, 2),
      percu: r.percu == null ? null : r.percu,
      solde: seances !== 0 ? seances : null,
      telephone: p.tel
    };
  });
  return {
    date, titre: 'Consultations du jour',
    sousTitre: `${D.dateLongue(date)} · cases de statut exclusives`,
    boutonsJours: D.joursDeSemaine(lundi).map((d, i) => ({ date: d, libelle: `${D.JOURS_COURTS[i]} ${Number(d.slice(8))}`, actif: d === date })),
    lignes
  };
}

// ---------- Patients ----------
function sansAccent(t) { return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
function patientsListe(db, { q = '', lettre = '', archives = false } = {}) {
  const terme = sansAccent(q.trim());
  const liste = db.patients
    .filter(p => p.archive === archives)
    .filter(p => !lettre || sansAccent(p.nom).startsWith(sansAccent(lettre)))
    .filter(p => !terme || sansAccent(p.nom + ' ' + p.prenom).includes(terme) || sansAccent(p.prenom + ' ' + p.nom).includes(terme))
    .sort(M.comparerPatients)
    .map(p => ({ id: p.id, nom: p.nom, prenom: p.prenom, tel: p.tel, email: p.email }));
  return { total: liste.length, patients: liste };
}
function patientFiche(db, id, aujourdhui) {
  const p = M.trouverPatient(db, id);
  const per = periodes(db);
  const dernieres = db.rdvs
    .filter(r => r.patientId === p.id && !r.annule && r.date <= aujourdhui && (r.presence || r.paiement))
    .sort((a, b) => b.date.localeCompare(a.date) || b.heure.localeCompare(a.heure)).slice(0, 9)
    .map(r => ({ date: r.date, lieu: r.presence || M.lieuAffiche(db, r, per), statut: r.presence === 'indisponible' ? 'Indisponible → SMS' : (M.paiementAffiche(db, r) === 'sus' ? 'En sus' : (M.paiementAffiche(db, r) === 'regle' ? 'Réglé' : '')) }));
  return { patient: p, dernieres };
}

// ---------- Accueil ----------
function accueil(db, ref) {
  const lundi = D.lundiDeTravail(ref), samedi = D.ajouterJours(lundi, 5);
  const semaine = rdvsEntre(db, lundi, samedi);
  const per = periodes(db);
  const proch = C.prochaineVacance(ref, per);
  let vacances = null;
  if (proch) {
    const nb = db.rdvs.filter(r => r.date >= proch.debut && r.date <= proch.fin && M.visibleAgenda(db, r, per)).length;
    vacances = { nom: proch.nom, debut: proch.debut, fin: proch.fin, nombre: nb, texte: `du ${D.dateSansJour(proch.debut)} au ${D.dateSansJour(proch.fin)} inclus`, verifie: proch.verifie };
  }
  const duJour = rdvsDuJour(db, ref);
  const dettes = [];
  const vus = new Set();
  for (const r of duJour) {
    if (vus.has(r.patientId)) continue;
    const du = M.soldePatientEuros(db, r.patientId);
    if (du > 0) { vus.add(r.patientId); const p = patientDe(db, r.patientId); dettes.push({ patientId: p.id, nom: p.nom, prenom: p.prenom, du }); }
  }
  const feries = [];
  for (const d of D.joursDeSemaine(lundi)) { const f = C.nomJourFerie(d); if (f) feries.push({ date: d, nom: f }); }
  const vacSemaine = D.joursDeSemaine(lundi).map(d => C.vacancesDuJour(d, per)).find(Boolean);
  const { d: jj, m: mm, y } = D.parse(ref);
  return {
    semaine: { debut: lundi, fin: samedi, titre: `du ${D.dateLongue(lundi)} au ${D.dateLongue(samedi)}`,
      consultations: semaine.length,
      distanciel: semaine.filter(r => !(r.presence === 'indisponible') && lieuEffectif(db, r) === 'distanciel').length,
      // Heures de consultation : toutes les consultations prévues de la semaine (20 min chacune), sauf « Indisponible » (Danny, 09/12/2026).
      ...dureeSemaine(semaine.filter(r => r.presence !== 'indisponible').length * M.DUREE_SEANCE) },
    dateDuJour: { jourSemaine: D.majuscule(D.JOURS[D.jourSemaine(ref)]), numero: jj, moisAnnee: `${D.MOIS[mm - 1]} ${y}`, saint: S.saintDuJourAffiche(ref) },
    vacances, feries, vacancesSemaine: vacSemaine ? vacSemaine.nom : null,
    avertissements: C.avertissementsVacances(ref, per),
    aujourdhui: {
      date: ref, titre: D.dateLongue(ref), consultations: duJour.length,
      distanciel: duJour.filter(r => r.presence !== 'indisponible' && lieuEffectif(db, r) === 'distanciel').length,
      reglementsEnSus: dettes.length, dettes
    }
  };
}

// ---------- Périodes (Comptabilité) ----------
function plage(cle, ref) {
  if (cle === 'semaine-derniere') { const l = D.ajouterJours(D.lundiDeTravail(ref), -7); return { debut: l, fin: D.ajouterJours(l, 6), titre: 'Semaine dernière' }; } // du lundi au dimanche : un règlement saisi le dimanche est compté
  if (cle === 'mois') { const { y, m } = D.parse(ref); return { debut: D.vers(y, m, 1), fin: D.vers(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate()), titre: 'Mois en cours' }; }
  const mm = /^(\d{4})-(\d{2})$/.exec(cle || '');
  if (mm) { const y = Number(mm[1]), m = Number(mm[2]); if (m >= 1 && m <= 12) return { debut: D.vers(y, m, 1), fin: D.vers(y, m, new Date(Date.UTC(y, m, 0)).getUTCDate()), titre: `${D.majuscule(D.MOIS[m - 1])} ${y}` }; }
  const l = D.lundiDeTravail(ref);
  return { debut: l, fin: D.ajouterJours(l, 6), titre: 'Cette semaine' };
}
function optionsPeriodes(ref, nbMois = 12) {
  const opts = [{ cle: 'semaine', libelle: 'Cette semaine' }, { cle: 'semaine-derniere', libelle: 'Semaine dernière' }, { cle: 'mois', libelle: 'Mois en cours' }];
  let d = ref;
  for (let i = 0; i < nbMois; i++) { const { y, m } = D.parse(d); opts.push({ cle: `${y}-${D.pad(m)}`, libelle: `${D.majuscule(D.MOIS[m - 1])} ${y}` }); d = D.ajouterMois(d, -1); }
  return opts;
}

// ---------- Comptabilité ----------
// Durée affichée dans la tuile : « 1 » (heure), « 1 h 20 », « 40 min ».
function dureeSemaine(minutes) {
  const hh = Math.floor(minutes / 60), mm = minutes % 60;
  return { heures: Math.round((minutes / 60) * 100) / 100, heuresTexte: mm ? (hh ? `${hh} h ${String(mm).padStart(2, '0')}` : `${mm} min`) : String(hh) };
}
function libelleLieu(l) { return l === 'cabinet' ? 'Au cabinet' : 'En distanciel'; }
// Comptabilité : dates (JJ/MM) et lieux avec l'indication « distanciel » pour l'affichage en italique (Danny, 08/12/2026).
function detailSeances(liste) { return liste.slice().sort((a, b) => a.date.localeCompare(b.date)).map(s => ({ date: D.jourMois(s.date), distanciel: s.lieu === 'distanciel' })); }
function listeLieux(lieux) { return [...new Set([...lieux].map(libelleLieu))].map(l => ({ libelle: l, distanciel: l === 'En distanciel' })); }
// Paiements reçus par un patient sur la période (Danny, 09/12/2026) : date, montant, origine (case « Réglé » ou règlement en Comptabilité) et séances réglées.
function detailPaiements(versements) {
  return [...versements.values()].sort((a, b) => a.date.localeCompare(b.date))
    .map(v => ({ date: D.dateCourte(v.date), montant: v.montant, source: v.source,
      seances: v.seances.sort((a, b) => a.iso.localeCompare(b.iso)).map(x => ({ date: D.dateCourte(x.iso), montant: x.montant, distanciel: x.distanciel })) }));
}
function compta(db, cle, ref) {
  const p = plage(cle, ref);
  const attente = new Map();
  for (const r of db.rdvs) {
    const du = M.dueDuRdv(db, r);
    if (du <= 0 || r.date > p.fin) continue;
    const e = attente.get(r.patientId) || { patientId: r.patientId, dates: [], detail: [], lieux: new Set(), montant: 0, solde: 0 };
    e.dates.push(r.date); e.detail.push({ date: r.date, lieu: lieuEffectif(db, r) }); e.lieux.add(lieuEffectif(db, r)); e.montant = M.arrondi2(e.montant + r.tarif); e.solde = M.arrondi2(e.solde + du);
    attente.set(r.patientId, e);
  }
  const lignesAttente = [...attente.values()].map(e => {
    const pt = patientDe(db, e.patientId);
    return { patientId: e.patientId, nom: pt.nom, prenom: pt.prenom, dates: e.dates.sort().map(D.jourMois), seances: detailSeances(e.detail), lieux: [...new Set([...e.lieux].map(libelleLieu))].join(' / '), lieuxListe: listeLieux(e.lieux), montant: e.montant, solde: e.solde };
  }).sort((a, b) => collateur.compare(a.nom, b.nom) || collateur.compare(a.prenom, b.prenom));
  const regles = new Map();
  for (const x of db.paiements) {
    if (x.date < p.debut || x.date > p.fin) continue;
    const r = M.trouverRdv(db, x.rdvId);
    const e = regles.get(x.patientId) || { patientId: x.patientId, seances: new Map(), lieux: new Set(), montant: 0, versements: new Map() };
    e.seances.set(r.id, { date: r.date, lieu: lieuEffectif(db, r) }); e.lieux.add(lieuEffectif(db, r)); e.montant = M.arrondi2(e.montant + x.montant);
    // Détail des paiements reçus : un règlement saisi en Comptabilité (reglementId) regroupe les séances qu'il a réglées, les plus anciennes d'abord.
    const cleV = x.reglementId ? 'c' + x.reglementId : 'r' + x.id;
    const v = e.versements.get(cleV) || { date: x.date, montant: 0, source: x.source, seances: [] };
    v.montant = M.arrondi2(v.montant + x.montant); v.seances.push({ iso: r.date, montant: x.montant, distanciel: lieuEffectif(db, r) === 'distanciel' });
    e.versements.set(cleV, v);
    regles.set(x.patientId, e);
  }
  const lignesRegles = [...regles.values()].map(e => {
    const pt = patientDe(db, e.patientId);
    return { patientId: e.patientId, nom: pt.nom, prenom: pt.prenom, dates: [...e.seances.values()].map(s => s.date).sort().map(D.jourMois), seances: detailSeances([...e.seances.values()]), lieux: [...new Set([...e.lieux].map(libelleLieu))].join(' / '), lieuxListe: listeLieux(e.lieux), montant: e.montant, paiements: detailPaiements(e.versements) };
  }).sort((a, b) => collateur.compare(a.nom, b.nom) || collateur.compare(a.prenom, b.prenom));
  return {
    periode: p, options: optionsPeriodes(ref), cle: cle || 'semaine',
    attente: { lignes: lignesAttente, total: M.arrondi2(lignesAttente.reduce((s, l) => s + l.solde, 0)) },
    regles: { lignes: lignesRegles, total: M.arrondi2(lignesRegles.reduce((s, l) => s + l.montant, 0)) }
  };
}

// ---------- Rétrospective ----------
function retrospective(db, lundi, aujourdhui) {
  const samedi = D.ajouterJours(lundi, 5);
  const jours = D.joursDeSemaine(lundi);
  const semaine = rdvsEntre(db, lundi, samedi);
  const percu = M.arrondi2(db.paiements.filter(x => x.date >= lundi && x.date <= D.ajouterJours(lundi, 6)).reduce((s, x) => s + x.montant, 0));
  const rdvsPayes = new Set(db.paiements.filter(x => x.date >= lundi && x.date <= D.ajouterJours(lundi, 6)).map(x => x.rdvId));
  const traitees = semaine.filter(r => r.presence);
  const honorees = traitees.filter(M.honoree);
  const annulees = traitees.filter(r => r.presence === 'indisponible');
  const enSus = M.arrondi2(semaine.reduce((s, r) => s + M.dueDuRdv(db, r), 0));
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);
  const taux = db.reglages.taux;
  const parJour = jours.map(date => {
    const j = semaine.filter(r => r.date === date);
    const cab = j.filter(r => r.presence === 'cabinet').length, dis = j.filter(r => r.presence === 'distanciel').length;
    // Honoraires bruts du jour (Danny, 09/12/2026) : sommes encaissées ce jour-là, réparties selon le lieu de la séance concernée.
    // Séance du jour : la somme de « Perçu € » si elle est saisie, sinon la case « Réglé » ; plus les règlements saisis ce jour-là en Comptabilité.
    const h = { cabinet: 0, distanciel: 0 };
    const lieu = (r) => (lieuEffectif(db, r) === 'distanciel' ? 'distanciel' : 'cabinet');
    for (const r of j) {
      if (r.annule) continue;
      const m = r.percu != null ? r.percu : db.paiements.filter(x => x.rdvId === r.id && x.source === 'regle').reduce((t, x) => t + x.montant, 0);
      if (m > 0) h[lieu(r)] += m;
    }
    for (const x of db.paiements) {
      if (x.source !== 'comptabilite' || x.date !== date) continue;
      const r = db.rdvs.find(y => y.id === x.rdvId);
      if (r) h[lieu(r)] += x.montant;
    }
    return { date, libelle: `${D.JOURS_COURTS[D.jourSemaine(date)]} ${D.jourMois(date)}`, cabinet: cab, distanciel: dis,
      honorairesCabinet: M.arrondi2(h.cabinet), honorairesDistanciel: M.arrondi2(h.distanciel), honoraires: M.arrondi2(h.cabinet + h.distanciel) };
  });
  const enSusParPatient = new Map();
  for (const r of semaine) {
    const du = M.dueDuRdv(db, r);
    if (du > 0) enSusParPatient.set(r.patientId, M.arrondi2((enSusParPatient.get(r.patientId) || 0) + du));
  }
  return {
    lundi, titre: 'Rétrospective hebdomadaire',
    sousTitre: `Synthèse de la semaine ${!aujourdhui || D.lundiDeTravail(aujourdhui) === lundi ? "en cours" : (lundi < D.lundiDeTravail(aujourdhui) ? "passée" : "à venir")} · du ${D.dateLongue(lundi)} au ${D.dateLongue(samedi)}`,
    taux,
    cartes: {
      percu: { valeur: percu, pourcentage: pct(percu, percu + enSus) },
      honorees: { valeur: honorees.length, pourcentage: pct(honorees.length, traitees.length) },
      moyenneSeance: rdvsPayes.size ? M.arrondi2(percu / rdvsPayes.size) : 0,
      net: M.arrondi2(percu * taux),
      enSus: { valeur: enSus, pourcentage: pct(enSus, percu + enSus) },
      annulees: { valeur: annulees.length, pourcentage: pct(annulees.length, traitees.length) }
    },
    jours: parJour,
    sommesDues: [...enSusParPatient.entries()].map(([id, du]) => { const p = patientDe(db, id); return { patientId: id, nom: p.nom, prenom: p.prenom, du }; })
      .sort((a, b) => collateur.compare(a.nom, b.nom))
  };
}

// Créneaux de 20 minutes encore libres un jour donné (pour déplacer un rendez-vous).
function creneauxLibres(db, date) {
  if (!D.estDate(date) || D.jourSemaine(date) === 6) return [];
  const pris = new Set(db.rdvs.filter(r => r.date === date && !r.annule).map(r => r.heure));
  return D.creneaux(D.jourSemaine(date)).filter(h => !pris.has(h));
}

module.exports = { creneauxLibres, agenda, consultationsDuJour, patientsListe, patientFiche, accueil, compta, retrospective, plage, optionsPeriodes, periodes, lieuEffectif, rdvsDuJour };
