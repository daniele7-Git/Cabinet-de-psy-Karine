// Version iPhone du serveur (server/app.js) : les mêmes routes, exécutées dans la page.
// Les règles métier (core/) sont exactement celles de la version ordinateur, regroupées dans noyau.js.
import { requireCabinet } from './noyau.js';
import { Store, ErreurStore, exporter, importer, deriver, aleatoire, b64, deb64, CLE_FICHIER } from './coffre.js';
import * as S from './stockage.js';

const D = requireCabinet('core/dates.js');
const M = requireCabinet('core/domain.js');
const V = requireCabinet('core/views.js');
const N = requireCabinet('core/notifications.js');
const Backup = requireCabinet('server/backup.js');
const { remplirDemo } = requireCabinet('server/seed-demo.js');
const { creerActualites } = requireCabinet('server/actualites.js');
const { PRATICIEN, SMS_DEFAUT } = requireCabinet('core/praticien.js');

const DELAI_VERROUILLAGE_MS = 30 * 60 * 1000;
const DUREES_MIN = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
const DEMO = { email: 'demo@exemple.fr', motDePasse: 'demo-demo-2026' };
const PREFIXE_SAUV = 'sauvegarde/';
const INTERVALLE_SAUV = 30 * 60 * 1000;
const MSG_DEJA_UTILISE = 'Ce mot de passe a déjà été utilisé : saisissez un mot de passe différent des trois derniers.';

class ErreurHttp extends Error { constructor(statut, message, extra) { super(message); this.statut = statut; this.extra = extra || {}; } }

// Mode démonstration : adresse « …?demo » ; ses données sont dans une autre base (préfixe « demo: »).
const demo = new URLSearchParams(location.search).has('demo');
if (demo) S.utiliserPrefixe('demo:');

const horloge = () => new Date();
const aujourdhui = () => D.aujourdhui(horloge());
const maintenant = () => Date.now();
const etat = { store: null, session: null, echecs: 0, bloqueJusqua: 0, delaiMs: DELAI_VERROUILLAGE_MS, versionPages: null };
const actus = creerActualites({ dossier: demo ? '/cabinet-demo' : '/cabinet', aujourdhui, actif: true });

// ----- Historique des 3 derniers mots de passe (empreintes salées dans les données chiffrées) -----
async function empreinteMdp(mdp, sel) { return b64(await deriver(mdp, sel, { N: 16384, r: 8, p: 1 })); }
async function dansHistorique(db, mdp) {
  for (const e of db.reglages.historiqueMdp || []) if (await empreinteMdp(mdp, deb64(e.sel)) === e.hash) return true;
  return false;
}
async function ajouterHistorique(db, mdp) {
  const sel = aleatoire(16);
  const liste = db.reglages.historiqueMdp || [];
  liste.push({ sel: b64(sel), hash: await empreinteMdp(mdp, sel) });
  db.reglages.historiqueMdp = liste.slice(-3);
}

// ----- Session et verrouillage -----
async function verrouiller() {
  if (etat.store && !etat.store.ferme) { try { await etat.store.sauver(); } catch { /* déjà verrouillé */ } etat.store.fermer(); }
  etat.store = null; etat.session = null;
}
async function ouvrirSession(store) {
  etat.store = store;
  const minutes = Number(store.db.reglages.delaiVerrouillageMin);
  etat.delaiMs = DUREES_MIN.includes(minutes) ? minutes * 60000 : DELAI_VERROUILLAGE_MS;
  const ref = aujourdhui();
  for (const p of store.db.patients) if (!p.archive) M.synchroniserJours(store.db, p.id, ref);
  M.prolongerSeries(store.db, ref);
  await store.sauver();
  etat.session = { derniere: maintenant(), reference: ref };
  return etat.session;
}
// Version des pages publiée (version.json) : si elle change, la page propose « Actualiser maintenant ».
async function versionPages() {
  try { const r = await fetch('version.json', { cache: 'no-store' }); if (r.ok) etat.versionPages = (await r.json()).version; } catch { /* hors ligne : on garde la dernière connue */ }
  return etat.versionPages || 'locale';
}
async function etatPublic() {
  const base = { praticien: PRATICIEN, versionPages: await versionPages(), demo, delaiVerrouillage: etat.delaiMs, identifiantsDemo: demo ? DEMO : undefined, miseAJour: false, redemarrageAuto: false, iphone: true };
  if (!(await Store.existe())) return { ...base, etat: 'creation' };
  const email = (await Store.lireEntete()).email;
  if (etat.session && etat.store) return { ...base, etat: 'ouvert', email, reference: etat.session.reference };
  return { ...base, etat: 'verrouille', email };
}

// Sauvegardes : copies du fichier chiffré gardées dans l'iPhone (mêmes règles de conservation que l'ordinateur).
async function sauvegardeAuto(force = false) {
  const derniere = Number(await S.lire('derniere-sauvegarde')) || 0;
  if (!force && maintenant() - derniere < INTERVALLE_SAUV) return;
  const contenu = await S.lire(CLE_FICHIER);
  if (contenu === null) return;
  const nom = 'cabinet-' + Backup.horodatage(horloge()) + '.enc';
  await S.ecrire({ [PREFIXE_SAUV + nom]: contenu, 'derniere-sauvegarde': String(maintenant()) });
  const noms = (await S.cles(PREFIXE_SAUV)).map(c => c.slice(PREFIXE_SAUV.length)).map(n => ({ nom: n, date: Backup.dateDuNom(n) })).filter(x => x.date);
  const aEnlever = Backup.aSupprimer(noms, horloge());
  if (aEnlever.length) await S.ecrire(Object.fromEntries(aEnlever.map(n => [PREFIXE_SAUV + n, null])));
}
async function listeSauvegardes() {
  return (await S.cles(PREFIXE_SAUV)).map(c => c.slice(PREFIXE_SAUV.length)).map(n => ({ nom: n, date: Backup.dateDuNom(n) })).filter(x => x.date).sort((a, b) => b.date - a.date);
}

setInterval(() => {
  if (etat.session && maintenant() - etat.session.derniere > etat.delaiMs) file = file.then(verrouiller).catch(() => {});
  file = file.then(() => sauvegardeAuto()).catch(() => {});
}, 5000);

function exigerSession() {
  const s = etat.session;
  if (!s || !etat.store) throw new ErreurHttp(401, 'Session verrouillée', { verrouille: true });
  if (maintenant() - s.derniere > etat.delaiMs) { verrouiller(); throw new ErreurHttp(401, 'Session verrouillée', { verrouille: true }); }
  s.derniere = maintenant();
  return etat.store;
}
const dateOuRef = (v) => (v && D.estDate(v) ? v : etat.session.reference);
const lundiOuRef = (v) => (v && D.estDate(v) ? D.lundiDe(v) : D.lundiDeTravail(etat.session.reference));
const jourOuRef = (v) => (v && D.estDate(v) ? v : D.jourDeTravail(etat.session.reference));
const num = (v) => { const n = Number(v); if (!Number.isInteger(n)) throw new ErreurHttp(400, 'Identifiant invalide'); return n; };
const storeVersHttp = (e) => { if (e instanceof ErreurStore) throw new ErreurHttp(400, e.message); throw e; };

// ----- Routes (mêmes chemins que server/app.js) -----
const routes = [];
const route = (methode, motif, fn) => routes.push({ methode, re: new RegExp('^' + motif + '$'), fn });
const lire = (fn) => (c, u, m) => fn(exigerSession(), c, u, m);
const ecrire = (fn) => async (c, u, m) => { const st = exigerSession(); const out = fn(st, c, u, m); await st.sauver(); return out; };

route('GET', '/api/etat', () => etatPublic());
route('POST', '/api/ping', () => { exigerSession(); return { ok: true }; });

route('POST', '/api/creer', async (corps) => {
  if (await Store.existe()) throw new ErreurHttp(409, 'Un compte existe déjà');
  if (corps.motDePasse !== corps.confirmation) throw new ErreurHttp(400, 'Les deux mots de passe ne sont pas identiques');
  try {
    const { store, cleSecours } = await Store.creer({ email: corps.email, motDePasse: corps.motDePasse, dbInitiale: M.nouvelleBase() });
    await ajouterHistorique(store.db, corps.motDePasse);
    if (demo) remplirDemo(store.db, aujourdhui());
    await store.sauver();
    const s = await ouvrirSession(store);
    await sauvegardeAuto(true);
    return { cleSecours, reference: s.reference };
  } catch (e) { return storeVersHttp(e); }
});
route('POST', '/api/connexion', async (corps) => {
  if (!(await Store.existe())) throw new ErreurHttp(409, 'Aucun compte : créez-le d\'abord');
  if (maintenant() < etat.bloqueJusqua) throw new ErreurHttp(429, 'Trop d\'essais. Patientez quelques secondes.', { attente: Math.ceil((etat.bloqueJusqua - maintenant()) / 1000) });
  try {
    const store = await Store.ouvrir({ email: corps.email, motDePasse: String(corps.motDePasse || '') });
    etat.echecs = 0;
    if (etat.store && !etat.store.ferme) etat.store.fermer();
    const s = await ouvrirSession(store);
    return { reference: s.reference };
  } catch (e) {
    if (e instanceof ErreurStore) {
      etat.echecs += 1;
      if (etat.echecs >= 5) etat.bloqueJusqua = maintenant() + Math.min(60, 2 ** (etat.echecs - 4)) * 1000;
      throw new ErreurHttp(401, 'Identifiant ou mot de passe incorrect');
    }
    throw e;
  }
});
route('POST', '/api/verrouiller', async () => { exigerSession(); await verrouiller(); return { ok: true }; });
route('POST', '/api/secours', async (corps) => {
  if (!(await Store.existe())) throw new ErreurHttp(409, 'Aucun compte');
  if (maintenant() < etat.bloqueJusqua) throw new ErreurHttp(429, 'Trop d\'essais. Patientez quelques secondes.');
  try {
    const store = await Store.ouvrirAvecCleSecours(corps.cleSecours);
    const nouveau = String(corps.nouveauMotDePasse || '');
    if (await dansHistorique(store.db, nouveau)) { store.fermer(); throw new ErreurHttp(400, MSG_DEJA_UTILISE); }
    await store.changerMotDePasse(nouveau);
    await ajouterHistorique(store.db, nouveau); await store.sauver();
    etat.echecs = 0;
    const s = await ouvrirSession(store);
    return { reference: s.reference };
  } catch (e) {
    if (e instanceof ErreurStore) {
      if (e.code === 'SECOURS') { etat.echecs += 1; if (etat.echecs >= 5) etat.bloqueJusqua = maintenant() + 30000; }
      throw new ErreurHttp(e.code === 'SECOURS' ? 401 : 400, e.message);
    }
    throw e;
  }
});
route('POST', '/api/mot-de-passe', async (corps) => {
  const st = exigerSession();
  try { (await Store.ouvrir({ email: st.entete.email, motDePasse: String(corps.ancien || '') })).fermer(); } catch { throw new ErreurHttp(401, 'Mot de passe actuel incorrect'); }
  const nouveau = String(corps.nouveau || '');
  if (!(st.db.reglages.historiqueMdp || []).length) await ajouterHistorique(st.db, String(corps.ancien || ''));
  if (await dansHistorique(st.db, nouveau)) throw new ErreurHttp(400, MSG_DEJA_UTILISE);
  try { await st.changerMotDePasse(nouveau); } catch (e) { return storeVersHttp(e); }
  await ajouterHistorique(st.db, nouveau); await st.sauver();
  return { ok: true };
});

route('GET', '/api/actualites', lire(() => actus.vue()));
route('GET', '/api/accueil', lire((st, c, u) => V.accueil(st.db, dateOuRef(u.searchParams.get('date')))));
route('GET', '/api/agenda', lire((st, c, u) => { M.prolongerSeries(st.db, etat.session.reference); return V.agenda(st.db, lundiOuRef(u.searchParams.get('lundi')), etat.session.reference); }));
route('GET', '/api/creneaux-libres', lire((st, c, u) => { const d = u.searchParams.get('date'); if (!D.estDate(d)) throw new ErreurHttp(400, 'Date invalide'); return { date: d, libres: V.creneauxLibres(st.db, d) }; }));
route('GET', '/api/consultations', lire((st, c, u) => V.consultationsDuJour(st.db, jourOuRef(u.searchParams.get('date')))));
route('GET', '/api/patients', lire((st, c, u) => V.patientsListe(st.db, { q: u.searchParams.get('q') || '', lettre: (u.searchParams.get('lettre') || '').slice(0, 1), archives: u.searchParams.get('archives') === '1' })));
route('GET', '/api/patients/(\\d+)', lire((st, c, u, m) => V.patientFiche(st.db, num(m[1]), etat.session.reference)));
route('POST', '/api/patients', ecrire((st, c) => { const p = M.creerPatient(st.db, c); M.synchroniserJours(st.db, p.id, etat.session.reference); return { patient: p }; }));
route('PUT', '/api/patients/(\\d+)', ecrire((st, c, u, m) => { const p = M.modifierPatient(st.db, num(m[1]), c); M.synchroniserJours(st.db, p.id, etat.session.reference); return { patient: p }; }));
route('POST', '/api/patients/(\\d+)/archiver', ecrire((st, c, u, m) => { const p = M.archiverPatient(st.db, num(m[1]), c.archive === true); M.synchroniserJours(st.db, p.id, etat.session.reference); return { patient: p }; }));

route('POST', '/api/rdv', ecrire((st, c) => { const r = M.ajouterRdv(st.db, { patientId: num(c.patientId), date: c.date, heure: c.heure, lieu: c.lieu, repeter: c.repeter === true }, etat.session.reference); return { rdvId: r.rdv && r.rdv.id }; }));
route('POST', '/api/rdv/(\\d+)/annuler', ecrire((st, c, u, m) => { M.annulerRdv(st.db, num(m[1])); return { ok: true }; }));
route('POST', '/api/rdv/(\\d+)/deplacer', ecrire((st, c, u, m) => { M.deplacerRdv(st.db, num(m[1]), c.date, c.heure); return { ok: true }; }));
route('POST', '/api/statut', ecrire((st, c) => { M.appliquerStatut(st.db, num(c.rdvId), c.champ, c.valeur === undefined ? null : c.valeur); return { ok: true }; }));

route('GET', '/api/compta', lire((st, c, u) => V.compta(st.db, u.searchParams.get('periode') || 'semaine', etat.session.reference)));
route('GET', '/api/retrospective', lire((st, c, u) => V.retrospective(st.db, lundiOuRef(u.searchParams.get('lundi')), etat.session.reference)));
route('POST', '/api/reglages/taux', ecrire((st, c) => {
  const t = Number(String(c.taux).replace(',', '.'));
  if (!Number.isFinite(t) || t <= 0 || t > 1) throw new ErreurHttp(400, 'Taux invalide (entre 0 et 1)');
  st.db.reglages.taux = M.arrondi2(t * 100) / 100; return { taux: st.db.reglages.taux };
}));
route('GET', '/api/reglages/sms', lire((st) => ({ message: st.db.reglages.messageSms || SMS_DEFAUT, defaut: SMS_DEFAUT })));
route('POST', '/api/reglages/sms', ecrire((st, c) => {
  const m = String(c.message == null ? '' : c.message).replace(/\r\n/g, '\n').trim();
  if (!m) throw new ErreurHttp(400, 'Le message ne peut pas être vide.');
  if (m.length > 600) throw new ErreurHttp(400, 'Le message est trop long (600 caractères au maximum).');
  st.db.reglages.messageSms = m === SMS_DEFAUT ? null : m;
  return { message: st.db.reglages.messageSms || SMS_DEFAUT };
}));
route('GET', '/api/notifications', lire((st) => ({ categories: N.listeNotifications(st.db.reglages.notifications), max: N.MAX_CARACTERES })));
route('POST', '/api/notifications/([a-z-]+)', ecrire((st, c, u, m) => {
  const modele = N.trouverMessage(m[1]);
  if (!modele) throw new ErreurHttp(404, 'Message inconnu.');
  const t = String(c.texte == null ? '' : c.texte).replace(/\r\n/g, '\n').trim();
  if (!t) throw new ErreurHttp(400, 'Le message ne peut pas être vide.');
  if (t.length > N.MAX_CARACTERES) throw new ErreurHttp(400, `Le message est trop long (${N.MAX_CARACTERES} caractères au maximum).`);
  if (!st.db.reglages.notifications || typeof st.db.reglages.notifications !== 'object') st.db.reglages.notifications = {};
  if (t === modele.texte) delete st.db.reglages.notifications[modele.id]; else st.db.reglages.notifications[modele.id] = t;
  return { id: modele.id, texte: t, modifie: t !== modele.texte };
}));
route('POST', '/api/reglages/verrouillage', ecrire((st, c) => {
  const minutes = Number(c.minutes);
  if (!DUREES_MIN.includes(minutes)) throw new ErreurHttp(400, 'Durée de verrouillage invalide : de 10 minutes à 1 heure, de 5 en 5.');
  st.db.reglages.delaiVerrouillageMin = minutes;
  etat.delaiMs = minutes * 60000;
  if (etat.session) etat.session.derniere = maintenant();
  return { minutes, delaiVerrouillage: etat.delaiMs };
}));

route('GET', '/api/sauvegardes', async () => { exigerSession(); return { dossier: 'Dans cet iPhone', iphone: true, liste: (await listeSauvegardes()).slice(0, 50).map(x => x.nom), dernierExport: Number(await S.lire('dernier-export')) || null }; });
route('POST', '/api/export', async (c) => {
  const st = exigerSession();
  try {
    const contenu = await exporter(st.db, c.motDePasseExport);
    await S.ecrire({ 'dernier-export': String(maintenant()) });
    return { contenu, nom: `cabinet-export-${aujourdhui()}.cabinet` };
  } catch (e) { return storeVersHttp(e); }
});
route('POST', '/api/import', async (c) => {
  if (await Store.existe()) throw new ErreurHttp(409, 'Un compte existe déjà sur cet iPhone : l\'import ne remplace jamais des données existantes');
  let db;
  try { db = await importer(c.contenu, c.motDePasseExport); } catch (e) { return storeVersHttp(e); }
  if (!db || !Array.isArray(db.patients) || !Array.isArray(db.rdvs) || !db.compteurs) throw new ErreurHttp(400, 'Fichier d\'export invalide');
  try {
    db.reglages = db.reglages || {};
    const { store, cleSecours } = await Store.creer({ email: c.email, motDePasse: c.motDePasse, dbInitiale: db });
    await ajouterHistorique(store.db, c.motDePasse); await store.sauver();
    const s = await ouvrirSession(store);
    return { cleSecours, reference: s.reference, patients: db.patients.length };
  } catch (e) { return storeVersHttp(e); }
});

const CODES_METIER = ['INCONNU', 'DATE', 'HEURE', 'PRIS', 'LIEU', 'STATUT', 'PRESENCE', 'REGLEMENT', 'MONTANT', 'VALEUR', 'CHAMP', 'ANNULE', 'EXCLUSIF'];

// Une seule requête à la fois : les écritures ne se chevauchent jamais (comme sur le serveur Node).
let file = Promise.resolve();
export function traiter(methode, chemin, corps) {
  const tache = file.then(() => executer(methode, chemin, corps));
  file = tache.catch(() => {});
  return tache;
}
async function executer(methode, chemin, corps) {
  try {
    const u = new URL(chemin, 'https://cabinet.local');
    let trouvee = null, m = null;
    for (const r of routes) { if (r.methode !== methode) continue; m = r.re.exec(u.pathname); if (m) { trouvee = r; break; } }
    if (!trouvee) throw new ErreurHttp(404, 'Page inconnue');
    const copie = corps === undefined ? {} : JSON.parse(JSON.stringify(corps));
    return { statut: 200, donnees: await trouvee.fn(copie, u, m) };
  } catch (e) {
    if (e instanceof ErreurHttp) return { statut: e.statut, donnees: { erreur: e.message, ...e.extra } };
    if (e && e.code && e.message && (e.erreurs || CODES_METIER.includes(e.code))) return { statut: e.code === 'INCONNU' ? 404 : 400, donnees: { erreur: e.message, code: e.code, erreurs: e.erreurs || [] } };
    console.error(e);
    return { statut: 500, donnees: { erreur: 'Erreur inattendue. Vos données sont intactes.' } };
  }
}

// Au démarrage : stockage durable, et compte de démonstration prêt à l'emploi.
export async function demarrer() {
  await S.rendrePersistant();
  if (demo && !(await Store.existe())) {
    const { store } = await Store.creer({ email: DEMO.email, motDePasse: DEMO.motDePasse, dbInitiale: M.nouvelleBase() });
    remplirDemo(store.db, aujourdhui()); await store.sauver(); store.fermer();
  }
  actus.verifier();
}
