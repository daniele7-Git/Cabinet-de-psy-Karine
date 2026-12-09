const test = require('node:test');
const assert = require('node:assert');
const Dm = require('../core/domain.js');
const { ancienReglement } = require('./outils-tests.cjs');
const V = require('../core/views.js');

function nss(base13) { return base13 + String(97 - Number(BigInt(base13) % 97n)).padStart(2, '0'); }
const N = nss('1540250025005');
function pat(nom, prenom, extra = {}) {
  return { nom, prenom, tel: '06 12 34 56 78', nss: N, mutuelle: 'non', jours: ['L'], zoneC: false, tarif: 60, frequence: '1 semaine', ...extra };
}
// Semaine du 23/11/2026 : 3 patients, quelques statuts.
function scenario() {
  const db = Dm.nouvelleBase();
  const a = Dm.creerPatient(db, pat('MARTIN', 'Claire')).id;
  const b = Dm.creerPatient(db, pat('DUPONT', 'Paul', { tarif: 50 })).id;
  const c = Dm.creerPatient(db, pat('BERNARD', 'Anne')).id;
  const r = (p, date, heure, lieu) => Dm.ajouterRdv(db, { patientId: p, date, heure, lieu }).rdv.id;
  const r1 = r(a, '2026-11-23', '09:00', 'cabinet');
  const r2 = r(b, '2026-11-23', '09:20', 'cabinet');
  const r3 = r(a, '2026-11-24', '10:00', 'distanciel');
  const r4 = r(c, '2026-11-24', '11:00', 'cabinet');
  const r5 = r(c, '2026-11-25', '11:00', 'cabinet');
  Dm.appliquerStatut(db, r1, 'presence', 'cabinet'); Dm.appliquerStatut(db, r1, 'paiement', 'regle'); // 60
  Dm.appliquerStatut(db, r2, 'presence', 'cabinet'); Dm.appliquerStatut(db, r2, 'paiement', 'sus'); // 50 dus
  Dm.appliquerStatut(db, r3, 'presence', 'distanciel'); Dm.appliquerStatut(db, r3, 'paiement', 'regle'); // 60
  Dm.appliquerStatut(db, r4, 'presence', 'indisponible');
  return { db, a, b, c, r1, r2, r3, r4, r5 };
}

test('rétrospective : cartes, pourcentages et net perçu à 0,37', () => {
  const { db } = scenario();
  const R = V.retrospective(db, '2026-11-23');
  assert.strictEqual(R.cartes.percu.valeur, 120);
  assert.strictEqual(R.cartes.enSus.valeur, 50);
  assert.strictEqual(R.cartes.percu.pourcentage, 71); // 120 / 170
  assert.strictEqual(R.cartes.enSus.pourcentage, 29);
  assert.strictEqual(R.cartes.net, 44.4); // 120 × 0,37
  assert.strictEqual(R.cartes.honorees.valeur, 3);
  assert.strictEqual(R.cartes.annulees.valeur, 1);
  assert.strictEqual(R.cartes.honorees.pourcentage, 75); // 3 / 4 séances traitées
  assert.strictEqual(R.cartes.moyenneSeance, 60);
});
test('rétrospective : le taux est modifiable', () => {
  const { db } = scenario();
  db.reglages.taux = 0.33;
  assert.strictEqual(V.retrospective(db, '2026-11-23').cartes.net, 39.6);
});
test('rétrospective : répartition par jour et honoraires bruts', () => {
  const { db } = scenario();
  const R = V.retrospective(db, '2026-11-23');
  const lun = R.jours[0], mar = R.jours[1], mer = R.jours[2];
  assert.deepStrictEqual([lun.cabinet, lun.distanciel], [2, 0]);
  assert.deepStrictEqual([mar.cabinet, mar.distanciel], [0, 1]);
  // Lundi : 60 € (Réglé, au cabinet) ; la séance « En sus » n'est pas encaissée
  assert.deepStrictEqual([lun.honorairesCabinet, lun.honorairesDistanciel], [60, 0]);
  // Mardi : séance en distanciel réglée 60 €
  assert.deepStrictEqual([mar.honorairesCabinet, mar.honorairesDistanciel], [0, 60]);
  assert.deepStrictEqual([mer.honorairesCabinet, mer.honorairesDistanciel], [0, 0]);
});
test('honoraires bruts : « Perçu € » remplace « Réglé », un règlement de Comptabilité compte le jour où il est reçu', () => {
  const { db, b } = scenario();
  const lun = () => V.retrospective(db, '2026-11-23').jours[0];
  const r1 = db.rdvs.find(r => r.date === '2026-11-23' && r.heure === '09:00').id;
  Dm.appliquerStatut(db, r1, 'percu', '45');
  assert.strictEqual(lun().honorairesCabinet, 45); // 45 € saisis dans « Perçu € » (et non 60 € de « Réglé »)
  ancienReglement(db, b, 50, '2026-11-27');
  assert.strictEqual(lun().honorairesCabinet, 45);
  assert.strictEqual(V.retrospective(db, '2026-11-23').jours[4].honorairesCabinet, 50); // vendredi 27 : règlement reçu
  // il compte aussi dans les honoraires perçus de la semaine du paiement
  assert.strictEqual(V.retrospective(db, '2026-11-23').cartes.enSus.valeur, 0);
});
test('consultations du jour : cases, solde en séances et astérisques', () => {
  const { db } = scenario();
  const J = V.consultationsDuJour(db, '2026-11-23');
  assert.strictEqual(J.sousTitre, 'Lundi 23 novembre 2026 · cases de statut exclusives');
  assert.deepStrictEqual(J.boutonsJours.map(b => b.libelle), ['Lun 23', 'Mar 24', 'Mer 25', 'Jeu 26', 'Ven 27', 'Sam 28']);
  assert.strictEqual(J.boutonsJours.filter(b => b.actif).length, 1);
  const dupont = J.lignes.find(l => l.nom === 'DUPONT');
  assert.strictEqual(dupont.paiement, 'sus');
  assert.strictEqual(dupont.solde, 1); // une séance « En sus » due = +1 au solde
  assert.strictEqual(J.lignes.find(l => l.nom === 'MARTIN').solde, null);
  assert.deepStrictEqual(J.lignes.map(l => l.heure), ['09:00', '09:20']);
});
test('solde en séances selon « Perçu € » : 30 € perçus pour un tarif de 60 € = 0,5 ; 120 € = rattrapage', () => {
  const { db, a } = scenario();
  const r6 = Dm.ajouterRdv(db, { patientId: a, date: '2026-11-26', heure: '10:00', lieu: 'cabinet' }).rdv.id;
  Dm.appliquerStatut(db, r6, 'percu', '30');
  assert.strictEqual(V.consultationsDuJour(db, '2026-11-26').lignes[0].solde, 0.5);
  assert.strictEqual(V.consultationsDuJour(db, '2026-11-26').lignes[0].percu, 30);
  const r7 = Dm.ajouterRdv(db, { patientId: a, date: '2026-11-27', heure: '10:00', lieu: 'cabinet' }).rdv.id;
  Dm.appliquerStatut(db, r7, 'percu', '90,00 €');
  assert.strictEqual(V.consultationsDuJour(db, '2026-11-27').lignes[0].solde, null); // 0,5 + (60 − 90) / 60 = 0
  Dm.appliquerStatut(db, r6, 'paiement', 'sus'); Dm.appliquerStatut(db, r6, 'paiement', 'regle');
  assert.strictEqual(V.consultationsDuJour(db, '2026-11-27').lignes[0].solde, null); // Réglé / En sus ne changent pas le solde
  Dm.appliquerStatut(db, r6, 'percu', null);
  assert.strictEqual(V.consultationsDuJour(db, '2026-11-27').lignes[0].solde, -0.5); // case vidée : seule la 2e compte
  assert.throws(() => Dm.appliquerStatut(db, r6, 'percu', '-5'), (e) => e.code === 'MONTANT');
});
test('accueil : tuiles de la semaine, saint du jour, vacances', () => {
  const { db } = scenario();
  const A = V.accueil(db, '2026-11-26');
  assert.strictEqual(A.semaine.consultations, 5);
  assert.strictEqual(A.semaine.distanciel, 1);
  assert.strictEqual(A.semaine.heures, 1.33); // 4 consultations prévues (hors « Indisponible ») × 20 min = 80 min
  assert.strictEqual(A.semaine.heuresTexte, '1 h 20');
  assert.strictEqual(A.dateDuJour.saint, 'Sainte Delphine');
  assert.strictEqual(A.dateDuJour.numero, 26);
  assert.strictEqual(A.dateDuJour.moisAnnee, 'novembre 2026');
  assert.strictEqual(A.vacances.nom, 'Noël 2026');
  assert.strictEqual(A.vacances.texte, 'du 19 décembre 2026 au 3 janvier 2027 inclus');
  assert.strictEqual(A.vacances.nombre, 0);
});
test('accueil : « Règlements en sus » = patients du jour qui ont une dette', () => {
  const { db } = scenario();
  const A = V.accueil(db, '2026-11-23');
  assert.strictEqual(A.aujourdhui.reglementsEnSus, 1);
  assert.strictEqual(A.aujourdhui.dettes[0].nom, 'DUPONT');
  assert.strictEqual(A.aujourdhui.dettes[0].du, 50);
});
test('comptabilité : règlement en attente et consultations réglées', () => {
  const { db } = scenario();
  const K = V.compta(db, 'semaine', '2026-11-25');
  assert.strictEqual(K.attente.total, 50);
  assert.strictEqual(K.attente.lignes[0].nom, 'DUPONT');
  assert.deepStrictEqual(K.attente.lignes[0].seances.map(s => s.date), ['23/11']);
  assert.deepStrictEqual(K.attente.lignes[0].lieuxListe.map(x => x.libelle), ['Au cabinet']);
  assert.strictEqual(K.regles.total, 120);
  assert.strictEqual(K.regles.lignes.length, 1);
  assert.deepStrictEqual(K.regles.lignes[0].seances.map(s => s.date), ['23/11', '24/11']);
  // Distanciel en italique : chaque date et chaque lieu savent s'ils sont « en distanciel ».
  assert.deepStrictEqual(K.regles.lignes[0].seances, [{ date: '23/11', distanciel: false }, { date: '24/11', distanciel: true }]);
  assert.deepStrictEqual(K.regles.lignes[0].lieuxListe, [{ libelle: 'Au cabinet', distanciel: false }, { libelle: 'En distanciel', distanciel: true }]);
  assert.deepStrictEqual(K.attente.lignes[0].seances, [{ date: '23/11', distanciel: false }]);
  // Détail des paiements reçus (fenêtre ouverte en cliquant sur le nom)
  const P = K.regles.lignes[0].paiements;
  assert.ok(P.length >= 1);
  assert.strictEqual(Dm.arrondi2(P.reduce((s, p) => s + p.montant, 0)), K.regles.lignes[0].montant);
  for (const p of P) { assert.match(p.date, /^\d\d\/\d\d\/\d{4}$/); assert.ok(['regle', 'comptabilite'].includes(p.source)); assert.ok(p.seances.length >= 1); }
  assert.ok(K.options.length >= 15);
});
test('comptabilité : les anciennes dettes restent visibles dans les semaines suivantes', () => {
  const { db } = scenario();
  const K = V.compta(db, 'semaine', '2026-12-02');
  assert.strictEqual(K.attente.total, 50);
  assert.strictEqual(K.regles.total, 0);
});
test('comptabilité : périodes', () => {
  assert.deepStrictEqual(V.plage('semaine', '2026-11-26'), { debut: '2026-11-23', fin: '2026-11-29', titre: 'Cette semaine' });
  assert.deepStrictEqual(V.plage('semaine-derniere', '2026-11-26'), { debut: '2026-11-16', fin: '2026-11-22', titre: 'Semaine dernière' });
  assert.strictEqual(V.plage('mois', '2026-11-26').fin, '2026-11-30');
  assert.deepStrictEqual(V.plage('2028-02', '2026-11-26'), { debut: '2028-02-01', fin: '2028-02-29', titre: 'Février 2028' });
});
test('patients : tri, recherche sans accent, filtre alphabétique, archivage', () => {
  const db = Dm.nouvelleBase();
  Dm.creerPatient(db, pat('ÉLIE', 'Zoé')); Dm.creerPatient(db, pat('ELIE', 'Alain')); Dm.creerPatient(db, pat('MARTIN', 'Claire'));
  const tous = V.patientsListe(db).patients.map(p => p.prenom);
  assert.deepStrictEqual(tous, ['Alain', 'Zoé', 'Claire']);
  assert.strictEqual(V.patientsListe(db, { q: 'elie' }).total, 2);
  assert.strictEqual(V.patientsListe(db, { q: 'zoe' }).total, 1);
  assert.strictEqual(V.patientsListe(db, { lettre: 'm' }).total, 1);
  Dm.archiverPatient(db, 3, true);
  assert.strictEqual(V.patientsListe(db).total, 2);
  assert.strictEqual(V.patientsListe(db, { archives: true }).total, 1);
});
test('agenda : étiquettes, jour férié, vacances', () => {
  const { db } = scenario();
  const A = V.agenda(db, '2026-11-23', '2026-11-26');
  assert.strictEqual(A.jours.length, 6);
  assert.strictEqual(A.jours[0].titre, 'LUN 23/11');
  assert.strictEqual(A.jours[0].etiquettes['09:00'][0].nom, 'MARTIN');
  assert.strictEqual(A.jours[1].etiquettes['10:00'][0].lieu, 'distanciel');
  assert.strictEqual(A.jours[1].etiquettes['11:00'][0].indisponible, true);
  assert.strictEqual(A.jours[5].creneaux.at(-1), '11:40');
  const noel = V.agenda(db, '2026-12-21', '2026-11-26');
  assert.strictEqual(noel.jours[3].ferie, null);
  assert.strictEqual(noel.jours[0].vacances, 'Noël 2026');
  const j25 = V.agenda(db, '2026-12-21', '2026-11-26').jours[4];
  assert.strictEqual(j25.date, '2026-12-25');
  assert.strictEqual(j25.ferie, 'Noël');
});
test('créneaux libres : enlève les créneaux pris, vide le dimanche, 15 créneaux le samedi', () => {
  const { db } = scenario();
  const libres = V.creneauxLibres(db, '2026-11-23');
  assert.ok(!libres.includes('09:00') && !libres.includes('09:20'));
  assert.ok(libres.includes('09:40'));
  assert.strictEqual(libres.length, 45 - 2);
  assert.strictEqual(V.creneauxLibres(db, '2026-11-29').length, 0);
  assert.strictEqual(V.creneauxLibres(db, '2026-11-28').length, 15);
  assert.strictEqual(V.creneauxLibres(db, 'pas-une-date').length, 0);
  // un rendez-vous annulé libère son créneau
  assert.ok(!V.creneauxLibres(db, '2026-11-25').includes('11:00'));
  Dm.annulerRdv(db, 5);
  assert.ok(V.creneauxLibres(db, '2026-11-25').includes('11:00'));
});
test('dimanche : la semaine de travail est celle qui commence le lendemain', () => {
  const { db } = scenario();
  assert.strictEqual(require('../core/dates.js').lundiDeTravail('2026-11-29'), '2026-11-30');
  assert.strictEqual(require('../core/dates.js').lundiDeTravail('2026-11-28'), '2026-11-23');
  assert.strictEqual(require('../core/dates.js').jourDeTravail('2026-11-29'), '2026-11-30');
  assert.strictEqual(require('../core/dates.js').jourDeTravail('2026-11-26'), '2026-11-26');
  const A = V.accueil(db, '2026-11-29');
  assert.strictEqual(A.semaine.debut, '2026-11-30');
  assert.strictEqual(A.dateDuJour.jourSemaine, 'Dimanche');
  assert.deepStrictEqual(V.plage('semaine', '2026-11-29'), { debut: '2026-11-30', fin: '2026-12-06', titre: 'Cette semaine' });
  assert.strictEqual(V.plage('semaine-derniere', '2026-11-29').debut, '2026-11-23');
});

test("agenda : autant d'astérisques que de consultations « En sus » non réglées ; aucune dans Consultations du jour", () => {
  const db = Dm.nouvelleBase();
  const a = Dm.creerPatient(db, pat('MARTIN', 'Claire')).id;
  const r = (date, heure) => Dm.ajouterRdv(db, { patientId: a, date, heure, lieu: 'cabinet' }).rdv.id;
  const r1 = r('2026-11-23', '09:00'), r2 = r('2026-11-24', '09:00'), r3 = r('2026-11-25', '09:00'), r4 = r('2026-11-26', '09:00');
  Dm.appliquerStatut(db, r1, 'paiement', 'sus'); Dm.appliquerStatut(db, r2, 'paiement', 'sus'); Dm.appliquerStatut(db, r3, 'paiement', 'regle');
  const etiquette = V.agenda(db, '2026-11-23', '2026-11-26').jours.find(j => j.date === '2026-11-26').etiquettes['09:00'][0];
  assert.strictEqual(etiquette.etoiles, 2); // deux consultations « En sus » non réglées
  assert.strictEqual(V.consultationsDuJour(db, '2026-11-26').lignes[0].etoiles, undefined);
});

test("comptabilité : colonne Lieu = lieu réel de la consultation, sans doublon (présence non cochée)", () => {
  const db = Dm.nouvelleBase();
  const a = Dm.creerPatient(db, pat('MARTIN', 'Claire')).id;
  const r1 = Dm.ajouterRdv(db, { patientId: a, date: '2026-11-23', heure: '09:00', lieu: 'cabinet' }).rdv.id;
  const r2 = Dm.ajouterRdv(db, { patientId: a, date: '2026-11-24', heure: '09:00', lieu: 'cabinet' }).rdv.id;
  Dm.appliquerStatut(db, r1, 'paiement', 'sus'); Dm.appliquerStatut(db, r2, 'paiement', 'sus'); // présence non cochée
  const l = V.compta(db, 'semaine', '2026-11-25').attente.lignes[0];
  assert.deepStrictEqual(l.lieuxListe, [{ libelle: 'Au cabinet', distanciel: false }]); // un seul lieu, sans doublon
});

test("un règlement saisi un dimanche compte dans la semaine (Comptabilité et Rétrospective)", () => {
  const db = Dm.nouvelleBase();
  const a = Dm.creerPatient(db, pat('MARTIN', 'Claire')).id;
  const r1 = Dm.ajouterRdv(db, { patientId: a, date: '2026-12-01', heure: '09:00', lieu: 'cabinet' }).rdv.id;
  Dm.appliquerStatut(db, r1, 'presence', 'cabinet'); Dm.appliquerStatut(db, r1, 'paiement', 'sus');
  ancienReglement(db, a, 60, '2026-12-06'); // dimanche
  assert.strictEqual(V.compta(db, 'semaine-derniere', '2026-12-06').regles.total, 60);
  assert.strictEqual(V.compta(db, 'semaine', '2026-12-05').regles.total, 60);
  assert.ok(V.retrospective(db, '2026-11-30', '2026-12-06').sousTitre.includes('passée'));
});

test("solde : les séances « En sus » dues comptent (+1 chacune) en plus des sommes « Perçu € »", () => {
  const db = Dm.nouvelleBase();
  const a = Dm.creerPatient(db, pat('MARTIN', 'Claire')).id; // tarif 60
  const r = (d) => Dm.ajouterRdv(db, { patientId: a, date: d, heure: '09:00', lieu: 'cabinet' }).rdv.id;
  const r1 = r('2026-11-23'), r2 = r('2026-11-24'), r3 = r('2026-11-25');
  const solde = () => V.consultationsDuJour(db, '2026-11-25').lignes[0].solde;
  Dm.appliquerStatut(db, r1, 'paiement', 'sus'); assert.strictEqual(solde(), 1);      // clic sur « En sus » : +1
  Dm.appliquerStatut(db, r2, 'percu', '30'); assert.strictEqual(solde(), 1.5);       // 30 € sur 60 € : +0,5
  ancienReglement(db, a, 30, '2026-11-25'); assert.strictEqual(solde(), 1);  // moitié de la séance en sus réglée en Comptabilité
  Dm.appliquerStatut(db, r3, 'percu', '120'); assert.strictEqual(solde(), null);     // 120 € : rattrape une séance → 0
  Dm.appliquerStatut(db, r1, 'percu', '60'); assert.strictEqual(solde(), null);      // 60 € perçus (0) + « En sus » encore dû pour moitié (+0,5) + 0,5 − 1 = 0
  // « En sus » ajoute +1 même quand une somme est saisie dans « Perçu € » (Danny, 08/12/2026)
  Dm.appliquerStatut(db, r3, 'percu', '60'); assert.strictEqual(solde(), 1);         // 0,5 + 0,5 + 0
  Dm.appliquerStatut(db, r3, 'paiement', 'sus'); assert.strictEqual(solde(), 2);     // clic sur « En sus » : +1
  Dm.appliquerStatut(db, r3, 'paiement', null); assert.strictEqual(solde(), 1);      // décoché : −1
});

test("comptabilité : détail d'un paiement reçu, les créances les plus anciennes réglées d'abord", () => {
  const db = Dm.nouvelleBase();
  const a = Dm.creerPatient(db, pat('MARTIN', 'Claire')).id; // tarif 60
  for (const d of ['2026-12-01', '2026-12-02']) { const id = Dm.ajouterRdv(db, { patientId: a, date: d, heure: '09:00', lieu: 'cabinet' }).rdv.id; Dm.appliquerStatut(db, id, 'paiement', 'sus'); }
  ancienReglement(db, a, 90, '2026-12-03');
  const P = V.compta(db, 'semaine', '2026-12-03').regles.lignes[0].paiements;
  assert.deepStrictEqual(P, [{ date: '03/12/2026', montant: 90, source: 'comptabilite', seances: [
    { date: '01/12/2026', montant: 60, distanciel: false }, { date: '02/12/2026', montant: 30, distanciel: false }] }]);
});
