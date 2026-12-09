const test = require('node:test');
const assert = require('node:assert');
const Dm = require('../core/domain.js');
// Dette « En sus » en séances (sommes dues ÷ tarif du patient).
const detteSeances = (db, id) => Dm.arrondi2(Dm.soldePatientEuros(db, id) / db.patients.find(p => p.id === id).tarif);
const C = require('../core/calendars.js');

// Fabrique un numéro de Sécurité sociale valide à partir de 13 chiffres.
function nssValide(base13) {
  const cle = 97 - Number(BigInt(base13) % 97n);
  return base13 + String(cle).padStart(2, '0');
}
const NSS = nssValide('1540250025005');
function donnees(extra = {}) {
  return { nom: 'dupont', prenom: 'Claire', tel: '06 12 34 56 78', nss: NSS, mutuelle: 'oui', email: '', jours: ['L'], zoneC: false, tarif: 60, frequence: '1 semaine', ...extra };
}
function base() { return Dm.nouvelleBase(); }
const PERIODES = C.periodesVacances([]);

test('numéro de Sécurité sociale : clé et Corse', () => {
  assert.ok(Dm.cleSecuValide(NSS));
  assert.ok(!Dm.cleSecuValide(NSS.slice(0, 14) + (NSS[14] === '0' ? '1' : '0')));
  assert.ok(!Dm.cleSecuValide('123'));
  const corse = '154' + '02' + '2A' + '025' + '005'; // sexe, année, mois, département 2A, commune, ordre
  const n = BigInt(corse.replace('2A', '19'));
  const avecCle = corse + String(97 - Number(n % 97n)).padStart(2, '0');
  assert.strictEqual(avecCle.length, 15);
  assert.ok(Dm.cleSecuValide(avecCle));
});
test('téléphone français normalisé', () => {
  assert.strictEqual(Dm.telephoneNormalise('0612345678'), '06 12 34 56 78');
  assert.strictEqual(Dm.telephoneNormalise('+33 6 12 34 56 78'), '06 12 34 56 78');
  assert.strictEqual(Dm.telephoneNormalise('12345'), null);
});
test('fiche patient : champs obligatoires', () => {
  const r = Dm.validerPatient({});
  const champs = r.erreurs.map(e => e.champ);
  for (const c of ['nom', 'prenom', 'tel', 'nss', 'mutuelle', 'jours', 'tarif', 'frequence']) assert.ok(champs.includes(c), c);
  const ok = Dm.validerPatient(donnees());
  assert.deepStrictEqual(ok.erreurs, []);
  assert.strictEqual(ok.patient.nom, 'DUPONT');
  assert.ok(Dm.validerPatient(donnees({ email: 'nimporte' })).erreurs.some(e => e.champ === 'email'));
  assert.ok(Dm.validerPatient(donnees({ tarif: 0 })).erreurs.some(e => e.champ === 'tarif'));
assert.strictEqual(Dm.validerPatient(donnees({ distanciel: '15 jours' })).erreurs.length, 0);  assert.strictEqual(Dm.validerPatient(donnees({ distanciel: '' })).erreurs.length, 0);  assert.ok(Dm.validerPatient(donnees({ distanciel: '2 ans' })).erreurs.some(e => e.champ === 'distanciel'));
});
test('créer, modifier, archiver un patient', () => {
  const db = base();
  const p = Dm.creerPatient(db, donnees());
  assert.strictEqual(p.id, 1);
  Dm.modifierPatient(db, 1, donnees({ prenom: 'Anne' }));
  assert.strictEqual(db.patients[0].prenom, 'Anne');
  Dm.archiverPatient(db, 1, true);
  assert.strictEqual(db.patients[0].archive, true);
  assert.throws(() => Dm.creerPatient(db, {}), (e) => e.code === 'VALIDATION' && e.erreurs.length > 0);
});
test('rendez-vous : créneaux, dimanche, doublon', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '09:20', lieu: 'cabinet' });
  assert.throws(() => Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '09:20', lieu: 'cabinet' }), (e) => e.code === 'PRIS');
  assert.throws(() => Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-24', heure: '09:25', lieu: 'cabinet' }), (e) => e.code === 'HEURE');
  assert.throws(() => Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-29', heure: '09:20', lieu: 'cabinet' }), (e) => e.code === 'DATE');
  assert.throws(() => Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-28', heure: '12:00', lieu: 'cabinet' }), (e) => e.code === 'HEURE');
  assert.throws(() => Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-24', heure: '09:20', lieu: 'ailleurs' }), (e) => e.code === 'LIEU');
});
test('récurrence : fréquence 1 mois = 1 semaine sur 4 au cabinet', () => {
  const db = base(); Dm.creerPatient(db, donnees({ frequence: '1 mois' }));
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet', repeter: true }, '2026-11-23');
  const lieux = db.rdvs.slice(0, 9).map(r => r.lieuPrevu);
  assert.deepStrictEqual(lieux, ['cabinet', 'distanciel', 'distanciel', 'distanciel', 'cabinet', 'distanciel', 'distanciel', 'distanciel', 'cabinet']);
  assert.strictEqual(db.rdvs[0].date, '2026-11-23');
  assert.strictEqual(db.rdvs[1].date, '2026-11-30');
  assert.ok(db.rdvs.every(r => r.heure === '10:00'));
  assert.ok(db.rdvs.at(-1).date <= '2027-05-23');
});
test('récurrence : 15 jours et 3 semaines', () => {
  const db = base();
  Dm.creerPatient(db, donnees({ frequence: '15 jours' }));
  Dm.creerPatient(db, donnees({ frequence: '3 semaines', nom: 'durand' }));
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '08:00', lieu: 'cabinet', repeter: true }, '2026-11-23');
  Dm.ajouterRdv(db, { patientId: 2, date: '2026-11-23', heure: '09:00', lieu: 'cabinet', repeter: true }, '2026-11-23');
  const l1 = db.rdvs.filter(r => r.patientId === 1).slice(0, 4).map(r => r.lieuPrevu);
  const l2 = db.rdvs.filter(r => r.patientId === 2).slice(0, 4).map(r => r.lieuPrevu);
  assert.deepStrictEqual(l1, ['cabinet', 'distanciel', 'cabinet', 'distanciel']);
  assert.deepStrictEqual(l2, ['cabinet', 'distanciel', 'distanciel', 'cabinet']);
});
test('2 jours habituels = 2 séries, chacune avec son rythme', () => {
  const db = base(); Dm.creerPatient(db, donnees({ jours: ['L', 'J'], frequence: '15 jours' }));
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet', repeter: true }, '2026-11-23');
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-26', heure: '10:00', lieu: 'cabinet', repeter: true }, '2026-11-23');
  assert.strictEqual(db.series.length, 2);
  for (const s of db.series) {
    const l = db.rdvs.filter(r => r.serieId === s.id).slice(0, 2).map(r => r.lieuPrevu);
    assert.deepStrictEqual(l, ['cabinet', 'distanciel']);
  }
});
test('prolongation automatique de la série, sans doublon', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet', repeter: true }, '2026-11-23');
  const n1 = db.rdvs.length;
  Dm.prolongerSeries(db, '2026-11-23');
  assert.strictEqual(db.rdvs.length, n1);
  Dm.prolongerSeries(db, '2027-01-04');
  assert.ok(db.rdvs.length > n1);
  const dates = db.rdvs.map(r => r.date);
  assert.strictEqual(new Set(dates).size, dates.length);
});
test('annuler un rendez-vous et une série : historique conservé', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet', repeter: true }, '2026-11-23');
  const total = db.rdvs.length;
  Dm.annulerRdv(db, 2);
  assert.strictEqual(db.rdvs.length, total);
  assert.ok(db.rdvs[1].annule);
  Dm.annulerSerie(db, 1, '2026-12-07');
  assert.ok(db.rdvs.filter(r => r.date >= '2026-12-07').every(r => r.annule));
  assert.ok(!db.rdvs[0].annule);
  Dm.prolongerSeries(db, '2028-01-01');
  assert.strictEqual(db.rdvs.length, total);
});
test('déplacer un rendez-vous', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet' });
  Dm.deplacerRdv(db, 1, '2026-11-24', '11:20');
  assert.strictEqual(db.rdvs[0].date, '2026-11-24');
  assert.throws(() => Dm.deplacerRdv(db, 1, '2026-11-29', '11:20'), (e) => e.code === 'DATE');
});
test('vacances zone C : masqué sauf patient « Zone C », alors à distance', () => {
  const db = base();
  Dm.creerPatient(db, donnees({ zoneC: false, jours: ['L'] }));
  Dm.creerPatient(db, donnees({ nom: 'durand', zoneC: true, jours: ['L'] }));
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-12-21', heure: '10:00', lieu: 'cabinet', repeter: true }, '2026-12-21');
  Dm.ajouterRdv(db, { patientId: 2, date: '2026-12-21', heure: '11:00', lieu: 'cabinet', repeter: true }, '2026-12-21');
  const r1 = db.rdvs.find(r => r.patientId === 1 && r.date === '2026-12-21');
  const r2 = db.rdvs.find(r => r.patientId === 2 && r.date === '2026-12-21');
  assert.strictEqual(Dm.visibleAgenda(db, r1, PERIODES), false);
  assert.strictEqual(Dm.visibleAgenda(db, r2, PERIODES), true);
  assert.strictEqual(Dm.lieuAffiche(db, r2, PERIODES), 'distanciel');
  const apres = db.rdvs.find(r => r.patientId === 1 && r.date === '2027-01-04');
  assert.strictEqual(Dm.visibleAgenda(db, apres, PERIODES), true);
  assert.strictEqual(Dm.lieuAffiche(db, apres, PERIODES), apres.lieuPrevu);
});
test('cases de statut : présence puis paiement, règles d’exclusion', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet' });
  Dm.appliquerStatut(db, 1, 'presence', 'cabinet');
  assert.strictEqual(db.rdvs[0].tarif, 60);
  Dm.appliquerStatut(db, 1, 'paiement', 'regle');
  assert.strictEqual(db.paiements.length, 1);
  assert.strictEqual(db.paiements[0].montant, 60);
  assert.strictEqual(db.paiements[0].date, '2026-11-23');
  Dm.appliquerStatut(db, 1, 'paiement', 'sus');
  assert.strictEqual(db.paiements.length, 0);
  assert.strictEqual(Dm.dueDuRdv(db, db.rdvs[0]), 60);
  Dm.appliquerStatut(db, 1, 'presence', 'indisponible'); // la présence ne commande plus les cases Réglé / En sus
  assert.strictEqual(db.rdvs[0].paiement, 'sus');
  assert.strictEqual(Dm.dueDuRdv(db, db.rdvs[0]), 60);
});
test('changement de tarif : suivi pour les séances non réglées, gardé pour les séances réglées ou partiellement réglées', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  const faire = (date, pay) => { const r = Dm.ajouterRdv(db, { patientId: 1, date, heure: '10:00', lieu: 'cabinet' }).rdv; Dm.appliquerStatut(db, r.id, 'presence', 'cabinet'); r.verrouSus = false; if (pay) Dm.appliquerStatut(db, r.id, 'paiement', pay); return r; };
  const sus = faire('2026-11-23', 'sus'), regle = faire('2026-11-24', 'regle'), partiel = faire('2026-11-25', 'sus'), sansStatut = faire('2026-11-26', null);
  Dm.enregistrerReglement(db, 1, 10, '2026-11-26'); // règlement partiel sur la plus ancienne (sus, 23/11)
  assert.strictEqual(sus.tarif, 60);
  Dm.modifierPatient(db, 1, donnees({ tarif: 70 }));
  assert.strictEqual(regle.tarif, 60);   // réglée : garde son tarif
  assert.strictEqual(sus.tarif, 60);     // règlement partiel : garde son tarif
  assert.strictEqual(partiel.tarif, 70); // en sus sans règlement : suit le tarif de la fiche
  assert.strictEqual(sansStatut.tarif, 70);
  assert.strictEqual(detteSeances(db, 1), Dm.arrondi2((50 + 70) / 70));
});
test('règlement : plus ancienne séance d’abord, paiement partiel, solde en séances', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet' });
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-26', heure: '10:00', lieu: 'cabinet' });
  for (const id of [1, 2]) { Dm.appliquerStatut(db, id, 'presence', 'cabinet'); Dm.appliquerStatut(db, id, 'paiement', 'sus'); }
  assert.strictEqual(Dm.soldePatientEuros(db, 1), 120);
  assert.strictEqual(detteSeances(db, 1), 2);
  Dm.enregistrerReglement(db, 1, 90, '2026-11-27');
  assert.strictEqual(Dm.dueDuRdv(db, db.rdvs[0]), 0);
  assert.strictEqual(Dm.dueDuRdv(db, db.rdvs[1]), 30);
  assert.strictEqual(Dm.paiementAffiche(db, db.rdvs[0]), 'regle');
  assert.strictEqual(Dm.paiementAffiche(db, db.rdvs[1]), 'sus');
  assert.strictEqual(detteSeances(db, 1), 0.5);
  assert.strictEqual(Dm.consultationsSusNonReglees(db, 1), 1);
  assert.throws(() => Dm.enregistrerReglement(db, 1, 31, '2026-11-27'), (e) => e.code === 'TROP');
  Dm.enregistrerReglement(db, 1, 30, '2026-11-28');
  assert.strictEqual(Dm.soldePatientEuros(db, 1), 0);
  assert.throws(() => Dm.enregistrerReglement(db, 1, 10, '2026-11-28'), (e) => e.code === 'RIEN_DU');
});
test('règlement saisi en Comptabilité : protégé contre une modification des cases', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet' });
  Dm.appliquerStatut(db, 1, 'presence', 'cabinet'); Dm.appliquerStatut(db, 1, 'paiement', 'sus');
  Dm.enregistrerReglement(db, 1, 60, '2026-11-27');
  assert.strictEqual(Dm.paiementAffiche(db, db.rdvs[0]), 'regle');
  Dm.appliquerStatut(db, 1, 'paiement', 'regle');
  assert.throws(() => Dm.appliquerStatut(db, 1, 'paiement', null), (e) => e.code === 'REGLEMENT');
  Dm.appliquerStatut(db, 1, 'presence', 'indisponible'); // la présence est indépendante des paiements
  assert.strictEqual(Dm.paiementAffiche(db, db.rdvs[0]), 'regle');
});
test('arrondis monétaires : pas de dérive flottante', () => {
  const db = base(); Dm.creerPatient(db, donnees({ tarif: 33.33 }));
  for (let i = 0; i < 3; i++) {
    Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-2' + (3 + i), heure: '10:00', lieu: 'cabinet' });
    Dm.appliquerStatut(db, i + 1, 'presence', 'cabinet'); Dm.appliquerStatut(db, i + 1, 'paiement', 'sus');
  }
  assert.strictEqual(Dm.soldePatientEuros(db, 1), 99.99);
  Dm.enregistrerReglement(db, 1, 0.1, '2026-11-27'); Dm.enregistrerReglement(db, 1, 0.2, '2026-11-27');
  assert.strictEqual(Dm.soldePatientEuros(db, 1), 99.69);
});

test('série trop éloignée refusée, sans laisser de série vide', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  assert.throws(() => Dm.ajouterRdv(db, { patientId: 1, date: '2027-12-06', heure: '10:00', lieu: 'cabinet', repeter: true }, '2026-11-23'), (e) => e.code === 'DATE');
  assert.strictEqual(db.series.length, 0);
  assert.strictEqual(db.rdvs.length, 0);
});
test('un patient archivé ne reçoit plus de nouvelles séances de série', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet', repeter: true }, '2026-11-23');
  const n = db.rdvs.length;
  Dm.archiverPatient(db, 1, true);
  Dm.prolongerSeries(db, '2027-06-01');
  assert.strictEqual(db.rdvs.length, n);
  Dm.archiverPatient(db, 1, false);
  Dm.prolongerSeries(db, '2027-06-01');
  assert.ok(db.rdvs.length > n);
});

test('Réglé / En sus : deux cases exclusives, disponibles quelle que soit la date et la présence', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  const a = Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet' }).rdv; // passée, sans présence cochée
  const b = Dm.ajouterRdv(db, { patientId: 1, date: '2027-03-02', heure: '10:00', lieu: 'cabinet' }).rdv;  // dans le futur
  // Règle 3 : « En sus » ajoute +1 au solde.
  Dm.appliquerStatut(db, a.id, 'sus', true);
  assert.strictEqual(detteSeances(db, 1), 1);
  Dm.appliquerStatut(db, b.id, 'sus', true);
  assert.strictEqual(detteSeances(db, 1), 2);
  // Règle 1 : « Réglé » et « En sus » s'excluent : l'une cochée, l'autre n'est pas cochable.
  assert.throws(() => Dm.appliquerStatut(db, a.id, 'regle', true), (e) => e.code === 'EXCLUSIF');
  Dm.appliquerStatut(db, a.id, 'sus', false);
  Dm.appliquerStatut(db, a.id, 'regle', true);
  assert.strictEqual(a.paiement, 'regle');
  assert.throws(() => Dm.appliquerStatut(db, a.id, 'sus', true), (e) => e.code === 'EXCLUSIF');
  assert.strictEqual(detteSeances(db, 1), 1);
  Dm.appliquerStatut(db, a.id, 'regle', false);
  Dm.appliquerStatut(db, a.id, 'sus', true);
  assert.strictEqual(a.paiement, 'sus');
  assert.strictEqual(detteSeances(db, 1), 2);
  assert.strictEqual(db.paiements.filter(x => x.rdvId === a.id).length, 0);
  assert.throws(() => Dm.appliquerStatut(db, a.id, 'sus', 'oui'), (e) => e.code === 'VALEUR');
});

test('fiche : encart Arrêts (date du 1er arrêt, fréquence en jours, fin des droits en mois)', () => {
  const ok = Dm.validerPatient(donnees({ arretDate: '2026-10-05', arretFrequence: '15', arretFinDroits: '6' }));
  assert.strictEqual(ok.erreurs.length, 0);
  assert.deepStrictEqual([ok.patient.arretDate, ok.patient.arretFrequence, ok.patient.arretFinDroits], ['2026-10-05', 15, 6]);
  const vide = Dm.validerPatient(donnees());
  assert.deepStrictEqual([vide.patient.arretDate, vide.patient.arretFrequence, vide.patient.arretFinDroits], ['', '', '']);
  const champs = (extra) => Dm.validerPatient(donnees(extra)).erreurs.map(e => e.champ);
  assert.ok(champs({ arretDate: '2026-13-45' }).includes('arret-date'));
  assert.ok(champs({ arretFrequence: '0' }).includes('arret-frequence'));
  assert.ok(champs({ arretFrequence: 'abc' }).includes('arret-frequence'));
  assert.ok(champs({ arretFinDroits: '-3' }).includes('arret-fin'));
  assert.ok(champs({ arretFinDroits: '200' }).includes('arret-fin'));
});

test('fiche sans champ Antécédents : la valeur déjà enregistrée est conservée', () => {
  const db = base(); Dm.creerPatient(db, donnees({ antecedents: 'Asthme' }));
  const sans = donnees(); delete sans.antecedents;
  Dm.modifierPatient(db, 1, { ...sans, nom: 'Durand' });
  assert.strictEqual(db.patients[0].antecedents, 'Asthme');
  assert.strictEqual(db.patients[0].nom, 'DURAND');
});

test('supprimer ou déplacer un rendez-vous ne change pas les jours de consultation de la fiche', () => {
  const db = base(); Dm.creerPatient(db, donnees({ jours: ['L', 'J'] }));
  const a = Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet' }).rdv;
  const b = Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-26', heure: '10:00', lieu: 'cabinet' }).rdv;
  Dm.deplacerRdv(db, a.id, '2026-11-24', '11:00'); // lundi -> mardi
  Dm.annulerRdv(db, b.id);
  assert.deepStrictEqual(db.patients[0].jours, ['L', 'J']);
});

test('Réglé / En sus : même règle que Au cabinet / En distanciel (bascule directe, recliquer décoche)', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  const a = Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-23', heure: '10:00', lieu: 'cabinet' }).rdv;
  Dm.appliquerStatut(db, a.id, 'paiement', 'regle');
  assert.strictEqual(a.paiement, 'regle'); assert.strictEqual(detteSeances(db, 1), 0);
  Dm.appliquerStatut(db, a.id, 'paiement', 'sus'); // bascule directe vers En sus
  assert.strictEqual(a.paiement, 'sus'); assert.strictEqual(detteSeances(db, 1), 1);
  assert.strictEqual(db.paiements.filter(x => x.rdvId === a.id).length, 0);
  Dm.appliquerStatut(db, a.id, 'paiement', 'regle'); // bascule directe vers Réglé
  assert.strictEqual(a.paiement, 'regle'); assert.strictEqual(detteSeances(db, 1), 0);
  Dm.appliquerStatut(db, a.id, 'paiement', null); // recliquer décoche
  assert.strictEqual(a.paiement, null);
});

test("jours de la fiche : une série créée à la main sur un jour non coché s'arrête ; un jour coché couvert par une série n'est pas doublé", () => {
  const db = base(); Dm.creerPatient(db, donnees({ jours: ['V'] }));
  Dm.ajouterRdv(db, { patientId: 1, date: '2026-11-27', heure: '12:00', lieu: 'cabinet', repeter: true }, '2026-11-27'); // vendredis 12:00
  Dm.synchroniserJours(db, 1, '2026-12-02');
  const vendredis = () => db.rdvs.filter(r => !r.annule && r.date >= '2026-12-02' && Dm.codeJour(r.date) === 'V');
  assert.ok(vendredis().every(r => r.heure === '12:00')); // pas de doublon automatique le vendredi
  db.patients[0].jours = ['Ma'];
  Dm.synchroniserJours(db, 1, '2026-12-02');
  assert.strictEqual(vendredis().length, 0); // vendredi décoché : la série s'arrête
  assert.ok(db.rdvs.some(r => !r.annule && r.date === '2026-12-08')); // mardi coché : consultations créées
  assert.ok(db.rdvs.some(r => r.date === '2026-11-27' && !r.annule)); // l'historique est gardé
});

test('jours de la fiche : « En distanciel 15 jours » = une séance sur deux à distance ; « Fréquence 15 jours » = une séance toutes les deux semaines', () => {
  const db = base(); Dm.creerPatient(db, donnees({ jours: ['Ma'], frequence: '1 semaine', distanciel: '15 jours' }));
  Dm.synchroniserJours(db, 1, '2026-12-02');
  const mardis = () => db.rdvs.filter(r => r.patientId === 1 && !r.annule && r.date >= '2026-12-08' && r.date <= '2026-12-29').sort((a, b) => a.date < b.date ? -1 : 1).map(r => r.date.slice(8) + ':' + r.lieuPrevu);
  assert.deepStrictEqual(mardis(), ['08:cabinet', '15:distanciel', '22:cabinet', '29:distanciel']);
  db.patients[0].frequence = '15 jours'; db.patients[0].distanciel = '';
  Dm.synchroniserJours(db, 1, '2026-12-02');
  assert.deepStrictEqual(mardis(), ['08:cabinet', '22:cabinet']);
});

test("fiche : l'heure choisie est utilisée pour les consultations automatiques (sinon premier créneau libre)", () => {
  const db = base(); Dm.creerPatient(db, donnees({ jours: ['Ma'], heure: '11:00' }));
  Dm.synchroniserJours(db, 1, '2026-12-02');
  assert.ok(db.rdvs.filter(r => !r.annule).every(r => r.heure === '11:00'));
  db.patients[0].heure = '';
  Dm.synchroniserJours(db, 1, '2026-12-02');
  assert.ok(db.rdvs.filter(r => !r.annule && r.date >= '2026-12-02').every(r => r.heure === '07:00'));
  assert.ok(Dm.validerPatient(donnees({ heure: '11:10' })).erreurs.some(e => e.champ === 'heure'));
});

test('Consultations du jour : date d\'arrêt entre le jour de la consultation et J + 2 mois', () => {
  const db = base(); Dm.creerPatient(db, donnees());
  const a = Dm.ajouterRdv(db, { patientId: 1, date: '2026-12-03', heure: '10:00', lieu: 'cabinet' }).rdv;
  Dm.appliquerStatut(db, a.id, 'arret', '2027-01-15');
  assert.strictEqual(a.arret, '2027-01-15');
  assert.throws(() => Dm.appliquerStatut(db, a.id, 'arret', '2027-02-04'), (e) => e.code === 'VALEUR'); // au-delà de J + 2 mois
  assert.throws(() => Dm.appliquerStatut(db, a.id, 'arret', '2026-12-02'), (e) => e.code === 'VALEUR'); // avant la consultation
  Dm.appliquerStatut(db, a.id, 'arret', null);
  assert.strictEqual(a.arret, null);
});

test("pré-coche automatique : affichée dès aujourd'hui, comptée seulement une fois la journée passée", () => {
  const db = base(); Dm.creerPatient(db, donnees({ jours: ['J'] }));
  Dm.synchroniserJours(db, 1, '2026-12-03'); // jeudi
  const r = db.rdvs.find(x => x.date === '2026-12-03');
  assert.strictEqual(r.presence, null); // pas encore comptée
  assert.strictEqual(Dm.presenceParDefaut(db, r), 'cabinet'); // mais affichée cochée
  Dm.prolongerSeries(db, '2026-12-04'); // le lendemain
  assert.strictEqual(r.presence, 'cabinet');
});

test("déplacer un rendez-vous : la date d'arrêt est gardée si elle reste valable, retirée sinon", () => {
  const db = base(); Dm.creerPatient(db, donnees());
  const r = Dm.ajouterRdv(db, { patientId: 1, date: '2026-12-08', heure: '10:00', lieu: 'cabinet' }).rdv;
  Dm.appliquerStatut(db, r.id, 'arret', '2026-12-20');
  Dm.deplacerRdv(db, r.id, '2026-12-10', '10:00');
  assert.strictEqual(r.arret, '2026-12-20'); // toujours entre le 10/12 et le 10/02
  Dm.deplacerRdv(db, r.id, '2026-12-22', '10:00');
  assert.strictEqual(r.arret, null); // le 20/12 est avant la nouvelle date : retiré
});
