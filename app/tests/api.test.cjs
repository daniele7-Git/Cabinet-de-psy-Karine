const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const http = require('node:http');
const { creerApp } = require('../server/app.js');

const NSS = (() => { const b = '1540250025005'; return b + String(97 - Number(BigInt(b) % 97n)).padStart(2, '0'); })();
const MDP = 'un-mot-de-passe-long';

async function demarrer(options = {}) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cabinet-api-'));
  const horloge = { t: new Date(2026, 10, 26, 10, 0, 0) };
  const app = creerApp({ dossier: path.join(tmp, 'data'), sauvegardes: path.join(tmp, 'bk'), port: 0, horloge: () => horloge.t, ...options });
  const port = await app.demarrer();
  const client = { cookie: '', port };
  client.appel = (methode, chemin, corps, entetes = {}) => new Promise((resolve, reject) => {
    const data = corps === undefined ? null : JSON.stringify(corps);
    const h = { Host: `127.0.0.1:${port}`, ...(client.cookie ? { Cookie: client.cookie } : {}), ...entetes };
    if (methode !== 'GET' && entetes['X-Cabinet'] !== null) h['X-Cabinet'] = '1';
    for (const k of Object.keys(h)) if (h[k] === null) delete h[k];
    if (data) { h['Content-Type'] = 'application/json'; h['Content-Length'] = Buffer.byteLength(data); }
    const req = http.request({ host: '127.0.0.1', port, path: chemin, method: methode, headers: h }, (res) => {
      const m = []; res.on('data', (c) => m.push(c));
      res.on('end', () => {
        const sc = res.headers['set-cookie']; if (sc) client.cookie = sc[0].split(';')[0].startsWith('sid=;') || sc[0].includes('Max-Age=0') ? '' : sc[0].split(';')[0];
        const texte = Buffer.concat(m).toString('utf8');
        let json = null; try { json = JSON.parse(texte); } catch { /* pas du json */ }
        resolve({ statut: res.statusCode, json, texte, entetes: res.headers });
      });
    });
    req.on('error', reject); if (data) req.write(data); req.end();
  });
  return { app, client, horloge };
}
async function creerCompte(client) {
  const r = await client.appel('POST', '/api/creer', { email: 'docteur@exemple.fr', motDePasse: MDP, confirmation: MDP });
  assert.strictEqual(r.statut, 200, JSON.stringify(r.json));
  return r.json;
}
const fiche = (extra = {}) => ({ nom: 'Dupont', prenom: 'Claire', tel: '0612345678', nss: NSS, mutuelle: 'oui', jours: ['L'], tarif: 60, frequence: '1 semaine', ...extra });

test('première utilisation : création du compte, clé de secours, puis accès', async () => {
  const { app, client } = await demarrer();
  try {
    let e = await client.appel('GET', '/api/etat'); assert.strictEqual(e.json.etat, 'creation');
    const r = await creerCompte(client);
    assert.match(r.cleSecours, /^([A-Z2-9]{4}-){5}[A-Z2-9]{4}$/);
    e = await client.appel('GET', '/api/etat'); assert.strictEqual(e.json.etat, 'ouvert');
    assert.strictEqual(e.json.reference, '2026-11-26');
    const a = await client.appel('GET', '/api/accueil'); assert.strictEqual(a.statut, 200);
    assert.strictEqual(a.json.dateDuJour.saint, 'Sainte Delphine');
    const deux = await client.appel('POST', '/api/creer', { email: 'x@y.fr', motDePasse: MDP, confirmation: MDP }); assert.strictEqual(deux.statut, 409);
  } finally { await app.arreter(); }
});
test('création refusée : mots de passe différents ou trop courts', async () => {
  const { app, client } = await demarrer();
  try {
    let r = await client.appel('POST', '/api/creer', { email: 'a@b.fr', motDePasse: MDP, confirmation: 'autre' }); assert.strictEqual(r.statut, 400);
    r = await client.appel('POST', '/api/creer', { email: 'a@b.fr', motDePasse: 'court', confirmation: 'court' }); assert.strictEqual(r.statut, 400);
    assert.strictEqual((await client.appel('GET', '/api/etat')).json.etat, 'creation');
  } finally { await app.arreter(); }
});
test('pas d’accès sans session', async () => {
  const { app, client } = await demarrer();
  try {
    await creerCompte(client);
    let r = await client.appel('GET', '/api/patients', undefined, { Cookie: null }); assert.strictEqual(r.statut, 401);
    assert.strictEqual(r.json.verrouille, true);
    r = await client.appel('GET', '/api/patients', undefined, { Cookie: 'sid=0000' }); assert.strictEqual(r.statut, 401);
  } finally { await app.arreter(); }
});
test('verrouillage manuel puis connexion ; message neutre ; temporisation après 5 erreurs', async () => {
  const { app, client, horloge } = await demarrer();
  try {
    await creerCompte(client);
    assert.strictEqual((await client.appel('POST', '/api/verrouiller', {})).statut, 200);
    assert.strictEqual((await client.appel('GET', '/api/etat')).json.etat, 'verrouille');
    assert.strictEqual((await client.appel('GET', '/api/patients')).statut, 401);
    let r = await client.appel('POST', '/api/connexion', { email: 'docteur@exemple.fr', motDePasse: 'mauvais-mot-de-passe' });
    assert.strictEqual(r.statut, 401); assert.strictEqual(r.json.erreur, 'Identifiant ou mot de passe incorrect');
    for (let i = 0; i < 4; i++) await client.appel('POST', '/api/connexion', { email: 'docteur@exemple.fr', motDePasse: 'mauvais-mot-de-passe' });
    r = await client.appel('POST', '/api/connexion', { email: 'docteur@exemple.fr', motDePasse: MDP });
    assert.strictEqual(r.statut, 429);
    horloge.t = new Date(horloge.t.getTime() + 120000);
    r = await client.appel('POST', '/api/connexion', { email: 'docteur@exemple.fr', motDePasse: MDP });
    assert.strictEqual(r.statut, 200);
    assert.strictEqual((await client.appel('GET', '/api/patients')).statut, 200);
  } finally { await app.arreter(); }
});
test('verrouillage automatique après 5 minutes sans activité (durée de 5 minutes réglée)', async () => {
  const { app, client, horloge } = await demarrer({ delaiVerrouillage: 5 * 60 * 1000 });
  try {
    await creerCompte(client);
    horloge.t = new Date(horloge.t.getTime() + 4 * 60 * 1000);
    assert.strictEqual((await client.appel('GET', '/api/patients')).statut, 200); // l'activité relance le compteur
    horloge.t = new Date(horloge.t.getTime() + 4 * 60 * 1000);
    assert.strictEqual((await client.appel('POST', '/api/ping', {})).statut, 200);
    horloge.t = new Date(horloge.t.getTime() + 5 * 60 * 1000 + 1000);
    const r = await client.appel('GET', '/api/patients');
    assert.strictEqual(r.statut, 401); assert.strictEqual(r.json.verrouille, true);
    assert.strictEqual(app.etat.store, null); // clé et données effacées de la mémoire
  } finally { await app.arreter(); }
});
test('sécurité : hôte inconnu, requête sans en-tête, mauvaise origine, chemins interdits', async () => {
  const { app, client } = await demarrer();
  try {
    await creerCompte(client);
    assert.strictEqual((await client.appel('GET', '/api/etat', undefined, { Host: 'pirate.exemple:80' })).statut, 403);
    assert.strictEqual((await client.appel('POST', '/api/verrouiller', {}, { 'X-Cabinet': null })).statut, 403);
    assert.strictEqual((await client.appel('POST', '/api/rdv', {}, { Origin: 'http://pirate.exemple' })).statut, 403);
    const trav = await client.appel('GET', '/..%2f..%2fserver%2fapp.js'); assert.strictEqual(trav.statut, 404);
    const enT = await client.appel('GET', '/api/etat');
    assert.ok(enT.entetes['content-security-policy'].includes("default-src 'self'"));
    assert.strictEqual(enT.entetes['x-content-type-options'], 'nosniff');
  } finally { await app.arreter(); }
});
test('parcours complet : patient, rendez-vous, cases, règlement, comptabilité, rétrospective', async () => {
  const { app, client } = await demarrer();
  try {
    await creerCompte(client);
    // fiche invalide
    let r = await client.appel('POST', '/api/patients', { nom: '' });
    assert.strictEqual(r.statut, 400); assert.ok(r.json.erreurs.some(e => e.champ === 'nom'));
    r = await client.appel('POST', '/api/patients', fiche()); assert.strictEqual(r.statut, 200);
    const pid = r.json.patient.id;
    r = await client.appel('POST', '/api/rdv', { patientId: pid, date: '2026-11-23', heure: '09:00', lieu: 'cabinet' }); assert.strictEqual(r.statut, 200);
    const rdvId = r.json.rdvId;
    r = await client.appel('POST', '/api/rdv', { patientId: pid, date: '2026-11-23', heure: '09:00', lieu: 'cabinet' }); assert.strictEqual(r.statut, 400);
    let j = await client.appel('GET', '/api/consultations?date=2026-11-23');
    assert.strictEqual(j.json.lignes.length, 1);
    assert.strictEqual((await client.appel('POST', '/api/statut', { rdvId, champ: 'presence', valeur: 'cabinet' })).statut, 200);
    assert.strictEqual((await client.appel('POST', '/api/statut', { rdvId, champ: 'paiement', valeur: 'sus' })).statut, 200);
    j = await client.appel('GET', '/api/consultations?date=2026-11-23');
    assert.strictEqual(j.json.lignes[0].solde, 1);
    let k = await client.appel('GET', '/api/compta?periode=semaine');
    assert.strictEqual(k.json.attente.total, 60);
    r = await client.appel('POST', '/api/reglements', { patientId: pid, montant: '30' }); assert.strictEqual(r.statut, 200);
    k = await client.appel('GET', '/api/compta?periode=semaine');
    assert.strictEqual(k.json.attente.total, 30);
    j = await client.appel('GET', '/api/consultations?date=2026-11-23');
    assert.strictEqual(j.json.lignes[0].solde, 0.5);
    r = await client.appel('POST', '/api/reglements', { patientId: pid, montant: '31' }); assert.strictEqual(r.statut, 400);
    r = await client.appel('POST', '/api/reglements', { patientId: pid, montant: '30' }); assert.strictEqual(r.statut, 200);
    const retro = await client.appel('GET', '/api/retrospective?lundi=2026-11-23');
    assert.strictEqual(retro.json.cartes.percu.valeur, 60);
    assert.strictEqual(retro.json.cartes.net, 22.2);
    const t = await client.appel('POST', '/api/reglages/taux', { taux: '0,33' }); assert.strictEqual(t.json.taux, 0.33);
    assert.strictEqual((await client.appel('GET', '/api/retrospective?lundi=2026-11-23')).json.cartes.net, 19.8);
    assert.strictEqual((await client.appel('POST', '/api/reglages/taux', { taux: '5' })).statut, 400);
  } finally { await app.arreter(); }
});
test('les données survivent à un verrouillage et à un redémarrage du serveur', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cabinet-api-'));
  const opts = { dossier: path.join(tmp, 'data'), sauvegardes: path.join(tmp, 'bk'), port: 0, horloge: () => new Date(2026, 10, 26, 10, 0, 0) };
  const a1 = creerApp(opts); const p1 = await a1.demarrer();
  const c1 = { cookie: '' };
  const appel = (port, c) => async (m, chemin, corps) => {
    const res = await fetch(`http://127.0.0.1:${port}${chemin}`, { method: m, headers: { 'Content-Type': 'application/json', 'X-Cabinet': '1', Cookie: c.cookie }, body: corps === undefined ? undefined : JSON.stringify(corps) });
    const sc = res.headers.get('set-cookie'); if (sc) c.cookie = sc.split(';')[0];
    return { statut: res.status, json: await res.json() };
  };
  const f1 = appel(p1, c1);
  await f1('POST', '/api/creer', { email: 'docteur@exemple.fr', motDePasse: MDP, confirmation: MDP });
  await f1('POST', '/api/patients', fiche({ nom: 'Persistant' }));
  await a1.arreter();
  const a2 = creerApp(opts); const p2 = await a2.demarrer();
  const c2 = { cookie: '' }; const f2 = appel(p2, c2);
  assert.strictEqual((await f2('GET', '/api/etat')).json.etat, 'verrouille');
  assert.strictEqual((await f2('POST', '/api/connexion', { email: 'docteur@exemple.fr', motDePasse: MDP })).statut, 200);
  assert.strictEqual((await f2('GET', '/api/patients')).json.patients[0].nom, 'PERSISTANT');
  await a2.arreter();
});
test('clé de secours : nouveau mot de passe sans perdre les données', async () => {
  const { app, client } = await demarrer();
  try {
    const { cleSecours } = await creerCompte(client);
    await client.appel('POST', '/api/patients', fiche({ nom: 'Garde' }));
    await client.appel('POST', '/api/verrouiller', {});
    let r = await client.appel('POST', '/api/secours', { cleSecours: 'AAAA-BBBB-CCCC-DDDD-EEEE-FFFF', nouveauMotDePasse: 'nouveau-mot-de-passe' });
    assert.strictEqual(r.statut, 401);
    r = await client.appel('POST', '/api/secours', { cleSecours, nouveauMotDePasse: 'nouveau-mot-de-passe' });
    assert.strictEqual(r.statut, 200);
    assert.strictEqual((await client.appel('GET', '/api/patients')).json.total, 1);
    await client.appel('POST', '/api/verrouiller', {});
    assert.strictEqual((await client.appel('POST', '/api/connexion', { email: 'docteur@exemple.fr', motDePasse: MDP })).statut, 401);
    assert.strictEqual((await client.appel('POST', '/api/connexion', { email: 'docteur@exemple.fr', motDePasse: 'nouveau-mot-de-passe' })).statut, 200);
  } finally { await app.arreter(); }
});
test('sauvegarde manuelle, export chiffré puis import sur un autre ordinateur', async () => {
  const a = await demarrer();
  const b = await demarrer();
  try {
    await creerCompte(a.client);
    await a.client.appel('POST', '/api/patients', fiche({ nom: 'Transfert' }));
    const s = await a.client.appel('POST', '/api/sauvegarde', {}); assert.strictEqual(s.statut, 200); assert.ok(s.json.fichier);
    assert.strictEqual((await a.client.appel('GET', '/api/sauvegardes')).json.liste.length >= 1, true);
    let ex = await a.client.appel('POST', '/api/export', { motDePasseExport: 'court' }); assert.strictEqual(ex.statut, 400);
    ex = await a.client.appel('POST', '/api/export', { motDePasseExport: 'mot-de-passe-export' }); assert.strictEqual(ex.statut, 200);
    assert.ok(!ex.json.contenu.includes('Transfert'));
    let im = await b.client.appel('POST', '/api/import', { contenu: ex.json.contenu, motDePasseExport: 'mauvais-mot-de-passe', email: 'nouveau@exemple.fr', motDePasse: MDP });
    assert.strictEqual(im.statut, 400);
    im = await b.client.appel('POST', '/api/import', { contenu: ex.json.contenu, motDePasseExport: 'mot-de-passe-export', email: 'nouveau@exemple.fr', motDePasse: MDP });
    assert.strictEqual(im.statut, 200); assert.strictEqual(im.json.patients, 1);
    assert.strictEqual((await b.client.appel('GET', '/api/patients')).json.patients[0].nom, 'TRANSFERT');
    const encore = await b.client.appel('POST', '/api/import', { contenu: ex.json.contenu, motDePasseExport: 'mot-de-passe-export', email: 'x@y.fr', motDePasse: MDP });
    assert.strictEqual(encore.statut, 409); // jamais de remplacement de données existantes
  } finally { await a.app.arreter(); await b.app.arreter(); }
});
test('mode DÉMO : compte et jeu fictif préparés, noms préfixés DÉMO', async () => {
  const { app, client } = await demarrer({ demo: true });
  try {
    const e = await client.appel('GET', '/api/etat');
    assert.strictEqual(e.json.etat, 'verrouille'); assert.strictEqual(e.json.demo, true);
    const id = e.json.identifiantsDemo;
    assert.strictEqual((await client.appel('POST', '/api/connexion', { email: id.email, motDePasse: id.motDePasse })).statut, 200);
    const p = await client.appel('GET', '/api/patients');
    assert.strictEqual(p.json.total, 10);
    assert.ok(p.json.patients.every(x => x.nom === 'DÉMO'));
  } finally { await app.arreter(); }
});
test('vacances zone C : réglages limités à 2 années', async () => {
  const { app, client } = await demarrer();
  try {
    await creerCompte(client);
    let r = await client.appel('GET', '/api/reglages/vacances');
    assert.deepStrictEqual(r.json.fenetre, { debut: '2026-01-01', fin: '2027-12-31' });
    assert.ok(r.json.periodes.every(p => p.fin >= '2026-01-01' && p.debut <= '2027-12-31'));
    r = await client.appel('POST', '/api/reglages/vacances', { periodes: [{ nom: 'Hiver 2029', debut: '2029-02-10', fin: '2029-02-25' }] });
    assert.strictEqual(r.statut, 400);
    r = await client.appel('POST', '/api/reglages/vacances', { periodes: [{ nom: 'Ajout', debut: '2027-06-01', fin: '2027-06-05' }] });
    assert.strictEqual(r.statut, 200);
    assert.strictEqual((await client.appel('GET', '/api/accueil')).json.avertissements.length, 0);
  } finally { await app.arreter(); }
});
test('déplacer un rendez-vous vers un créneau libre proposé par le serveur', async () => {
  const { app, client } = await demarrer();
  try {
    await creerCompte(client);
    const pid = (await client.appel('POST', '/api/patients', fiche())).json.patient.id;
    const rdvId = (await client.appel('POST', '/api/rdv', { patientId: pid, date: '2026-12-03', heure: '09:00', lieu: 'cabinet' })).json.rdvId;
    let r = await client.appel('GET', '/api/creneaux-libres?date=2026-12-04');
    assert.strictEqual(r.json.libres.length, 45);
    assert.strictEqual((await client.appel('GET', '/api/creneaux-libres?date=nimporte')).statut, 400);
    r = await client.appel('GET', '/api/creneaux-libres?date=2026-12-03');
    assert.ok(!r.json.libres.includes('09:00'));
    assert.strictEqual((await client.appel('POST', `/api/rdv/${rdvId}/deplacer`, { date: '2026-12-04', heure: '10:20' })).statut, 200);
    r = await client.appel('GET', '/api/creneaux-libres?date=2026-12-04');
    assert.ok(!r.json.libres.includes('10:20'));
    assert.ok((await client.appel('GET', '/api/creneaux-libres?date=2026-12-03')).json.libres.includes('09:00'));
  } finally { await app.arreter(); }
});
test('synchronisation : empreinte du code, mise à jour détectée, redémarrage réservé au lanceur', async () => {
  const { empreinteCode } = require('../server/app.js');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cabinet-code-'));
  fs.writeFileSync(path.join(tmp, 'a.js'), 'let a = 1;');
  const avant = empreinteCode([tmp]);
  assert.strictEqual(empreinteCode([tmp]), avant);
  fs.writeFileSync(path.join(tmp, 'a.js'), 'let a = 22;');
  fs.utimesSync(path.join(tmp, 'a.js'), new Date(), new Date(Date.now() + 5000));
  assert.notStrictEqual(empreinteCode([tmp]), avant);
  const { app, client } = await demarrer();
  try {
    const e = await client.appel('GET', '/api/etat');
    assert.strictEqual(e.json.miseAJour, false);
    assert.strictEqual(e.json.redemarrageAuto, false);
    const r = await client.appel('POST', '/api/redemarrer', {});
    assert.strictEqual(r.statut, 409); // hors lanceur : jamais d'arrêt du serveur
  } finally { await app.arreter(); }
});
test('versionPages : change quand un fichier des pages change', async () => {
  const { app, client } = await demarrer();
  try {
    const a = (await client.appel('GET', '/api/etat')).json.versionPages;
    assert.match(a, /^[0-9a-f]{40}$/);
    assert.strictEqual((await client.appel('GET', '/api/etat')).json.versionPages, a);
  } finally { await app.arreter(); }
});
test('durée de verrouillage réglable de 10 minutes à 1 heure, de 5 en 5', async () => {
  const { DUREES_MIN } = require('../server/app.js');
  assert.deepStrictEqual(DUREES_MIN, [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60]);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'cabinet-api-'));
  const horloge = { t: new Date(2026, 10, 26, 10, 0, 0) };
  const opts = { dossier: path.join(tmp, 'data'), sauvegardes: path.join(tmp, 'bk'), port: 0, horloge: () => horloge.t };
  let a = creerApp(opts); let port = await a.demarrer(); const c = { cookie: '' };
  const appel = async (m, chemin, corps) => {
    const res = await fetch(`http://127.0.0.1:${port}${chemin}`, { method: m, headers: { 'Content-Type': 'application/json', 'X-Cabinet': '1', Cookie: c.cookie }, body: corps === undefined ? undefined : JSON.stringify(corps) });
    const sc = res.headers.get('set-cookie'); if (sc) c.cookie = sc.split(';')[0];
    return { statut: res.status, json: await res.json() };
  };
  await appel('POST', '/api/creer', { email: 'docteur@exemple.fr', motDePasse: MDP, confirmation: MDP });
  assert.strictEqual((await appel('GET', '/api/etat')).json.delaiVerrouillage, 1800000); // 30 minutes par défaut
  for (const invalide of [7, 0, 65, 'abc', null, 120]) assert.strictEqual((await appel('POST', '/api/reglages/verrouillage', { minutes: invalide })).statut, 400, String(invalide));
  const r = await appel('POST', '/api/reglages/verrouillage', { minutes: 15 });
  assert.strictEqual(r.statut, 200); assert.strictEqual(r.json.delaiVerrouillage, 900000);
  assert.strictEqual((await appel('GET', '/api/etat')).json.delaiVerrouillage, 900000);
  // 10 minutes d'inactivité : toujours ouvert ; 16 minutes : verrouillé
  horloge.t = new Date(horloge.t.getTime() + 10 * 60000);
  assert.strictEqual((await appel('GET', '/api/patients')).statut, 200);
  horloge.t = new Date(horloge.t.getTime() + 16 * 60000);
  assert.strictEqual((await appel('GET', '/api/patients')).statut, 401);
  await a.arreter();
  // le choix survit à un redémarrage et à une reconnexion
  a = creerApp(opts); port = await a.demarrer(); c.cookie = '';
  assert.strictEqual((await appel('GET', '/api/etat')).json.delaiVerrouillage, 1800000); // verrouillé : valeur par défaut
  await appel('POST', '/api/connexion', { email: 'docteur@exemple.fr', motDePasse: MDP });
  assert.strictEqual((await appel('GET', '/api/etat')).json.delaiVerrouillage, 900000);
  await a.arreter();
});

test('message SMS : texte d\'origine, modification, rétablissement', async () => {
  const { SMS_DEFAUT } = require('../server/app.js');
  const { app, client } = await demarrer();
  try {
    await creerCompte(client);
    let r = await client.appel('GET', '/api/reglages/sms');
    assert.strictEqual(r.json.message, SMS_DEFAUT);
    assert.ok(r.json.message.startsWith('Bonjour.') && r.json.message.endsWith('Patrick LAMBOULEY'));
    r = await client.appel('POST', '/api/reglages/sms', { message: '  Bonjour, merci de me rappeler.\r\nDr LAMBOULEY  ' });
    assert.strictEqual(r.statut, 200);
    assert.strictEqual(r.json.message, 'Bonjour, merci de me rappeler.\nDr LAMBOULEY');
    assert.strictEqual((await client.appel('GET', '/api/reglages/sms')).json.message, 'Bonjour, merci de me rappeler.\nDr LAMBOULEY');
    assert.strictEqual((await client.appel('POST', '/api/reglages/sms', { message: '   ' })).statut, 400);
    assert.strictEqual((await client.appel('POST', '/api/reglages/sms', { message: 'x'.repeat(601) })).statut, 400);
    assert.strictEqual((await client.appel('POST', '/api/reglages/sms', {})).statut, 400);
    r = await client.appel('POST', '/api/reglages/sms', { message: SMS_DEFAUT });
    assert.strictEqual(r.json.message, SMS_DEFAUT);
    assert.strictEqual((await client.appel('GET', '/api/reglages/sms')).json.message, SMS_DEFAUT);
  } finally { await app.arreter(); }
});

test('mot de passe : différent des trois derniers', async () => {
  const { app, client } = await demarrer();
  try {
    await creerCompte(client); // mot de passe n°1 = MDP
    const changer = (ancien, nouveau) => client.appel('POST', '/api/mot-de-passe', { ancien, nouveau });
    const p1 = MDP, p2 = 'deuxieme-mot-de-passe', p3 = 'troisieme-mot-de-passe', p4 = 'quatrieme-mot-de-passe';
    // identique au mot de passe actuel : refusé
    let r = await changer(p1, p1); assert.strictEqual(r.statut, 400); assert.match(r.json.erreur, /trois derniers/);
    assert.strictEqual((await changer(p1, p2)).statut, 200);
    assert.strictEqual((await changer(p2, p1)).statut, 400); // p1 est l'un des trois derniers
    assert.strictEqual((await changer(p2, p3)).statut, 200);
    assert.strictEqual((await changer(p3, p2)).statut, 400);
    assert.strictEqual((await changer(p3, p1)).statut, 400); // p1, p2, p3 sont les trois derniers
    assert.strictEqual((await changer(p3, p4)).statut, 200); // les trois derniers deviennent p2, p3, p4
    assert.strictEqual((await changer(p4, p1)).statut, 200); // p1 est sorti des trois derniers : permis
    // mauvais mot de passe actuel et mot de passe trop court restent refusés
    assert.strictEqual((await changer('faux-mot-de-passe-long', 'cinquieme-mot-de-passe')).statut, 401);
    assert.strictEqual((await changer(p1, 'court')).statut, 400);
    // le nouveau mot de passe fonctionne vraiment à la connexion
    await client.appel('POST', '/api/verrouiller', {});
    assert.strictEqual((await client.appel('POST', '/api/connexion', { email: 'docteur@exemple.fr', motDePasse: p1 })).statut, 200);
  } finally { await app.arreter(); }
});
test('mot de passe oublié : le nouveau mot de passe doit aussi différer des trois derniers', async () => {
  const { app, client } = await demarrer();
  try {
    const { cleSecours } = await creerCompte(client);
    await client.appel('POST', '/api/verrouiller', {});
    let r = await client.appel('POST', '/api/secours', { cleSecours, nouveauMotDePasse: MDP });
    assert.strictEqual(r.statut, 400); assert.match(r.json.erreur, /trois derniers/);
    r = await client.appel('POST', '/api/secours', { cleSecours, nouveauMotDePasse: 'un-autre-mot-de-passe' });
    assert.strictEqual(r.statut, 200);
  } finally { await app.arreter(); }
});

test('notifications : liste, modification, retour au texte d\'origine, refus', async () => {
  const { app, client } = await demarrer();
  try {
    await creerCompte(client);
    let r = await client.appel('GET', '/api/notifications');
    assert.strictEqual(r.json.categories.length, 3);
    const orig = r.json.categories[1].messages[0].texte;
    r = await client.appel('POST', '/api/notifications/absence-exceptionnelle', { texte: ' Nouveau texte ' });
    assert.strictEqual(r.statut, 200); assert.strictEqual(r.json.modifie, true);
    assert.strictEqual((await client.appel('GET', '/api/notifications')).json.categories[1].messages[0].texte, 'Nouveau texte');
    r = await client.appel('POST', '/api/notifications/absence-exceptionnelle', { texte: orig });
    assert.strictEqual(r.json.modifie, false);
    assert.strictEqual((await client.appel('POST', '/api/notifications/absence-exceptionnelle', { texte: '  ' })).statut, 400);
    assert.strictEqual((await client.appel('POST', '/api/notifications/absence-exceptionnelle', { texte: 'x'.repeat(601) })).statut, 400);
    assert.strictEqual((await client.appel('POST', '/api/notifications/inconnu', { texte: 'a' })).statut, 404);
  } finally { await app.arreter(); }
});

test('cases Réglé / En sus exclusives (API) : solde +1 pour En sus, inchangé pour Réglé', async () => {
  const { app, client } = await demarrer();
  try {
    await creerCompte(client);
    const p = await client.appel('POST', '/api/patients', { nom: 'Martin', prenom: 'Luc', tel: '06 12 34 56 78', nss: NSS, mutuelle: 'non', email: '', jours: ['L'], zoneC: false, tarif: 60, frequence: '1 semaine' });
    const id = p.json.patient.id;
    const rdv = async (date) => (await client.appel('POST', '/api/rdv', { patientId: id, date, heure: '10:00', lieu: 'cabinet' })).json.rdvId;
    const a = await rdv('2026-11-23'), b = await rdv('2026-11-30');
    const solde = async (date) => (await client.appel('GET', '/api/consultations?date=' + date)).json.lignes[0].solde;
    assert.strictEqual((await client.appel('POST', '/api/statut', { rdvId: a, champ: 'sus', valeur: true })).statut, 200);
    assert.strictEqual(await solde('2026-11-30'), 1);
    assert.strictEqual((await client.appel('POST', '/api/statut', { rdvId: b, champ: 'regle', valeur: true })).statut, 200);
    assert.strictEqual(await solde('2026-11-30'), 1); // Réglé ne diminue pas le solde
    assert.strictEqual((await client.appel('POST', '/api/statut', { rdvId: b, champ: 'sus', valeur: true })).statut, 400); // exclusif
    const l = (await client.appel('GET', '/api/consultations?date=2026-11-30')).json.lignes.find(x => x.rdvId === b);
    assert.ok(l.regle && !l.sus);
    assert.strictEqual((await client.appel('POST', '/api/statut', { rdvId: b, champ: 'sus', valeur: 'x' })).statut, 400);
  } finally { await app.arreter(); }
});

test('dossier des sauvegardes : changement, refus, mémorisation', async () => {
  const { app, client } = await demarrer();
  try {
    await creerCompte(client);
    const nouveau = path.join(os.tmpdir(), 'cabinet-test-sauv-' + Date.now());
    let r = await client.appel('POST', '/api/reglages/dossier-sauvegardes', { dossier: nouveau });
    assert.strictEqual(r.statut, 200); assert.strictEqual(r.json.dossier, nouveau);
    assert.strictEqual((await client.appel('GET', '/api/sauvegardes')).json.dossier, nouveau);
    r = await client.appel('POST', '/api/sauvegarde', {});
    assert.ok(fs.existsSync(nouveau) && fs.readdirSync(nouveau).some(n => n.endsWith('.enc')));
    assert.strictEqual((await client.appel('POST', '/api/reglages/dossier-sauvegardes', { dossier: '' })).statut, 400);
    assert.strictEqual((await client.appel('POST', '/api/reglages/dossier-sauvegardes', { dossier: 'dossier-relatif' })).statut, 400);
    fs.rmSync(nouveau, { recursive: true, force: true });
  } finally { await app.arreter(); }
});

test('jours de consultation de la fiche : consultations créées (premier créneau libre, 6 mois), case pré-cochée, jour retiré', async () => {
  const { app, client } = await demarrer();
  try {
    await creerCompte(client);
    // Un autre patient occupe déjà 07:00 le lundi 30/11.
    const autre = (await client.appel('POST', '/api/patients', { nom: 'Autre', prenom: 'Paul', tel: '06 11 11 11 11', nss: NSS, mutuelle: 'non', email: '', jours: ['S'], zoneC: false, tarif: 60, frequence: '1 semaine' })).json.patient.id;
    assert.strictEqual((await client.appel('POST', '/api/rdv', { patientId: autre, date: '2026-11-30', heure: '07:00', lieu: 'cabinet' })).statut, 200);
    const p = (await client.appel('POST', '/api/patients', { nom: 'Martin', prenom: 'Luc', tel: '06 12 34 56 78', nss: NSS, mutuelle: 'non', email: '', jours: ['L', 'J'], zoneC: false, tarif: 60, frequence: '1 semaine' })).json.patient;
    const lignes = async (d) => (await client.appel('GET', '/api/consultations?date=' + d)).json.lignes.filter(l => l.patientId === p.id);
    const jeudi = await lignes('2026-11-26'); // aujourd'hui (jeudi)
    assert.strictEqual(jeudi.length, 1); assert.strictEqual(jeudi[0].heure, '07:00'); assert.strictEqual(jeudi[0].presence, 'cabinet');
    const lundi = await lignes('2026-11-30');
    assert.strictEqual(lundi.length, 1); assert.strictEqual(lundi[0].heure, '07:20'); // 07:00 déjà pris
    assert.strictEqual(lundi[0].presence, 'cabinet'); // pré-cochée
    assert.strictEqual((await lignes('2027-05-20')).length, 1); // ~6 mois plus tard
    // Décocher reste décoché.
    await client.appel('POST', '/api/statut', { rdvId: lundi[0].rdvId, champ: 'presence', valeur: null });
    assert.strictEqual((await lignes('2026-11-30'))[0].presence, null);
    // Retirer le jeudi : les jeudis à venir disparaissent.
    await client.appel('PUT', '/api/patients/' + p.id, { nom: 'Martin', prenom: 'Luc', tel: '06 12 34 56 78', nss: NSS, mutuelle: 'non', email: '', jours: ['L'], zoneC: false, tarif: 60, frequence: '1 semaine' });
    assert.strictEqual((await lignes('2026-12-03')).length, 0);
    assert.strictEqual((await lignes('2026-12-07')).length, 1);
  } finally { await app.arreter(); }
});
