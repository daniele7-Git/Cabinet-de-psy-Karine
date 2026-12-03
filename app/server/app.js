'use strict';
// Serveur local : écoute uniquement sur 127.0.0.1, API JSON, fichiers statiques.
const http = require('node:http');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { Store, ErreurStore, exporter, importer } = require('./crypto-store.js');
const Backup = require('./backup.js');
const { remplirDemo } = require('./seed-demo.js');
const { creerActualites } = require('./actualites.js');
const D = require('../core/dates.js');
const C = require('../core/calendars.js');
const M = require('../core/domain.js');
const V = require('../core/views.js');
const N = require('../core/notifications.js');

const DELAI_VERROUILLAGE_MS = 30 * 60 * 1000; // 30 minutes par défaut (décision de Danny du 29/11/2026)
// Message SMS d'origine (envoyé quand un patient est « Indisponible → SMS »).
const SMS_DEFAUT = [
  'Bonjour.',
  "J'ai tenté de vous joindre aujourd'hui, dans la perspective de notre rendez-vous habituel prévu ce jour.",
  'Je vous serais reconnaissant de bien vouloir me confirmer, par retour de message, si notre rendez-vous est bien maintenu.',
  "Dans l'attente de votre retour.",
  'Bien cordialement,',
  '',
  'Patrick LAMBOULEY'
].join('\n');
// Durées de verrouillage proposées : de 5 minutes à 1 heure, de 5 en 5.
const DUREES_MIN = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
const MIMES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp' };
const DEMO = { email: 'demo@exemple.fr', motDePasse: 'demo-demo-2026' };

function dossierDonnees(demo) {
  if (process.env.CABINET_DATA_DIR) return process.env.CABINET_DATA_DIR;
  const nom = demo ? 'CabinetPsy-Demo' : 'CabinetPsy';
  if (process.platform === 'win32') return path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local'), nom);
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Application Support', nom);
  return path.join(os.homedir(), '.local', 'share', nom);
}
function dossierSauvegardes(demo) {
  if (process.env.CABINET_BACKUP_DIR) return process.env.CABINET_BACKUP_DIR;
  return path.join(os.homedir(), 'Documents', demo ? 'Cabinet-Sauvegardes-Demo' : 'Cabinet-Sauvegardes');
}

// Empreinte du code du serveur : change dès qu'un fichier de core/ ou server/ est modifié.
function empreinteCode(dossiers, extensions = ['.js']) {
  const h = crypto.createHash('sha1');
  const parcourir = (d) => {
    if (!fs.existsSync(d)) return;
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) parcourir(p);
      else if (extensions.some(x => e.name.endsWith(x))) { const st = fs.statSync(p); h.update(`${p}:${st.size}:${Math.round(st.mtimeMs)};`); }
    }
  };
  dossiers.forEach(parcourir);
  return h.digest('hex');
}
const DOSSIERS_CODE = [path.join(__dirname, '..', 'core'), __dirname];

// Historique des 3 derniers mots de passe (empreintes salées, stockées dans les données chiffrées).
const MSG_DEJA_UTILISE = 'Ce mot de passe a déjà été utilisé : saisissez un mot de passe différent des trois derniers.';
function empreinteMdp(mdp, sel) { return crypto.scryptSync(String(mdp), sel, 32).toString('base64'); }
function dansHistorique(db, mdp) {
  return (db.reglages.historiqueMdp || []).some((e) => {
    const a = Buffer.from(empreinteMdp(mdp, Buffer.from(e.sel, 'base64')));
    const b = Buffer.from(e.hash);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  });
}
function ajouterHistorique(db, mdp) {
  const sel = crypto.randomBytes(16);
  const liste = db.reglages.historiqueMdp || [];
  liste.push({ sel: sel.toString('base64'), hash: empreinteMdp(mdp, sel) });
  db.reglages.historiqueMdp = liste.slice(-3);
}

class ErreurHttp extends Error {
  constructor(statut, message, extra) { super(message); this.statut = statut; this.extra = extra || {}; }
}

function creerApp({ demo = false, dossier, sauvegardes, port = 0, horloge = () => new Date(), delaiVerrouillage = DELAI_VERROUILLAGE_MS, actualites = false } = {}) {
  dossier = dossier || dossierDonnees(demo);
  const fichierConfig = path.join(dossier, 'config.json'); // dossier des sauvegardes choisi (hors données chiffrées : utile même session verrouillée)
  if (!sauvegardes && !process.env.CABINET_BACKUP_DIR) {
    try { const c = JSON.parse(fs.readFileSync(fichierConfig, 'utf8')); if (c && typeof c.dossierSauvegardes === 'string' && path.isAbsolute(c.dossierSauvegardes)) sauvegardes = c.dossierSauvegardes; } catch { /* pas de configuration : dossier par défaut */ }
  }
  sauvegardes = sauvegardes || dossierSauvegardes(demo);
  const fichier = path.join(dossier, 'cabinet.enc');
  const publicDir = path.join(__dirname, '..', 'public');
  const etat = { store: null, session: null, echecs: 0, bloqueJusqua: 0, port, derniereSauvegarde: 0, codeDemarrage: empreinteCode(DOSSIERS_CODE), delaiMs: delaiVerrouillage };

  const aujourdhui = () => D.aujourdhui(horloge());
  // Articles des revues (Crossref / PubMed), actualisés une fois par jour ; désactivé dans les tests.
  const actus = creerActualites({ dossier, aujourdhui, actif: actualites });
  const maintenant = () => horloge().getTime();

  // ----- Session et verrouillage -----
  function verrouiller() {
    if (etat.store && !etat.store.ferme) { try { etat.store.sauver(); } catch { /* déjà verrouillé */ } etat.store.fermer(); }
    etat.store = null; etat.session = null;
  }
  function ouvrirSession(store) {
    etat.store = store;
    // Durée de verrouillage choisie dans Réglages (30 minutes par défaut).
    const minutes = Number(store.db.reglages.delaiVerrouillageMin);
    etat.delaiMs = DUREES_MIN.includes(minutes) ? minutes * 60000 : delaiVerrouillage;
    const ref = aujourdhui();
    // Les jours de consultation des fiches font foi pour l'Agenda et les Consultations du jour.
    for (const p of store.db.patients) if (!p.archive) M.synchroniserJours(store.db, p.id, ref);
    M.prolongerSeries(store.db, ref);
    store.sauver();
    etat.session = { id: crypto.randomBytes(32).toString('hex'), derniere: maintenant(), reference: ref };
    return etat.session;
  }
  function etatPublic() {
    const existe = Store.existe(fichier);
    // miseAJour : le code a changé depuis le démarrage du serveur ; il faut redémarrer pour rester synchronisé avec les pages.
    const base = { versionPages: empreinteCode([publicDir], ['.js', '.css', '.html', '.png', '.jpeg', '.jpg', '.webp']), demo, delaiVerrouillage: etat.delaiMs, port, identifiantsDemo: demo ? DEMO : undefined, miseAJour: empreinteCode(DOSSIERS_CODE) !== etat.codeDemarrage, redemarrageAuto: process.env.CABINET_RELANCE === '1' };
    if (!existe) return { ...base, etat: 'creation' };
    const email = Store.lireEntete(fichier).email;
    if (etat.session && etat.store) return { ...base, etat: 'ouvert', email, reference: etat.session.reference };
    return { ...base, etat: 'verrouille', email };
  }
  const minuteur = setInterval(() => {
    if (etat.session && maintenant() - etat.session.derniere > etat.delaiMs) verrouiller();
    const t = maintenant();
    if (t - etat.derniereSauvegarde > 30 * 60 * 1000) sauvegardeAuto();
  }, 5000);
  minuteur.unref();
  function sauvegardeAuto() {
    etat.derniereSauvegarde = maintenant();
    try { Backup.sauvegarder(fichier, sauvegardes, horloge()); Backup.purger(sauvegardes, horloge()); } catch (e) { console.error('Sauvegarde automatique impossible :', e.message); }
  }

  function cookies(req) {
    const o = {};
    for (const part of String(req.headers.cookie || '').split(';')) { const i = part.indexOf('='); if (i > 0) o[part.slice(0, i).trim()] = part.slice(i + 1).trim(); }
    return o;
  }
  function exigerSession(req) {
    const s = etat.session;
    if (!s || !etat.store || cookies(req).sid !== s.id) throw new ErreurHttp(401, 'Session verrouillée', { verrouille: true });
    if (maintenant() - s.derniere > etat.delaiMs) { verrouiller(); throw new ErreurHttp(401, 'Session verrouillée', { verrouille: true }); }
    s.derniere = maintenant();
    return etat.store;
  }
  const dateOuRef = (v) => (v && D.estDate(v) ? v : etat.session.reference);
  const lundiOuRef = (v) => (v && D.estDate(v) ? D.lundiDe(v) : D.lundiDeTravail(etat.session.reference));
  const jourOuRef = (v) => (v && D.estDate(v) ? v : D.jourDeTravail(etat.session.reference));
  const num = (v) => { const n = Number(v); if (!Number.isInteger(n)) throw new ErreurHttp(400, 'Identifiant invalide'); return n; };

  // ----- Routes -----
  const routes = [];
  const route = (methode, motif, ouvert, fn) => routes.push({ methode, re: new RegExp('^' + motif + '$'), ouvert, fn });

  route('GET', '/api/etat', true, () => etatPublic());
  route('POST', '/api/ping', false, (req) => { exigerSession(req); return { ok: true }; });
  // Redémarrage demandé depuis la page après une mise à jour : le lanceur relance le serveur (code 42).
  route('POST', '/api/redemarrer', true, (req, c, res) => {
    if (process.env.CABINET_RELANCE !== '1') throw new ErreurHttp(409, 'Redémarrage automatique indisponible : fermez la fenêtre noire du lanceur, puis relancez-le.');
    verrouiller();
    effacerCookie(res);
    setTimeout(() => process.exit(42), 400);
    return { ok: true };
  });

  route('POST', '/api/creer', true, (req, corps, res) => {
    if (Store.existe(fichier)) throw new ErreurHttp(409, 'Un compte existe déjà');
    if (corps.motDePasse !== corps.confirmation) throw new ErreurHttp(400, 'Les deux mots de passe ne sont pas identiques');
    const db = M.nouvelleBase();
    try {
      const { store, cleSecours } = Store.creer(fichier, { email: corps.email, motDePasse: corps.motDePasse, dbInitiale: db });
      ajouterHistorique(store.db, corps.motDePasse); store.sauver();
      if (demo) remplirDemo(store.db, aujourdhui());
      const s = ouvrirSession(store);
      poserCookie(res, s.id);
      sauvegardeAuto();
      return { cleSecours, reference: s.reference };
    } catch (e) { if (e instanceof ErreurStore) throw new ErreurHttp(400, e.message); throw e; }
  });

  route('POST', '/api/connexion', true, (req, corps, res) => {
    if (!Store.existe(fichier)) throw new ErreurHttp(409, 'Aucun compte : créez-le d\'abord');
    if (maintenant() < etat.bloqueJusqua) throw new ErreurHttp(429, 'Trop d\'essais. Patientez quelques secondes.', { attente: Math.ceil((etat.bloqueJusqua - maintenant()) / 1000) });
    try {
      const store = Store.ouvrir(fichier, { email: corps.email, motDePasse: String(corps.motDePasse || '') });
      etat.echecs = 0;
      if (etat.store && !etat.store.ferme) etat.store.fermer();
      const s = ouvrirSession(store);
      poserCookie(res, s.id);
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
  route('POST', '/api/verrouiller', false, (req, corps, res) => { exigerSession(req); verrouiller(); effacerCookie(res); return { ok: true }; });
  route('POST', '/api/secours', true, (req, corps, res) => {
    if (!Store.existe(fichier)) throw new ErreurHttp(409, 'Aucun compte');
    if (maintenant() < etat.bloqueJusqua) throw new ErreurHttp(429, 'Trop d\'essais. Patientez quelques secondes.');
    try {
      const store = Store.ouvrirAvecCleSecours(fichier, corps.cleSecours);
      if (dansHistorique(store.db, String(corps.nouveauMotDePasse || ''))) { store.fermer(); throw new ErreurHttp(400, MSG_DEJA_UTILISE); }
      store.changerMotDePasse(String(corps.nouveauMotDePasse || ''));
      ajouterHistorique(store.db, String(corps.nouveauMotDePasse || '')); store.sauver();
      etat.echecs = 0;
      const s = ouvrirSession(store);
      poserCookie(res, s.id);
      return { reference: s.reference };
    } catch (e) {
      if (e instanceof ErreurStore) {
        if (e.code === 'SECOURS') { etat.echecs += 1; if (etat.echecs >= 5) etat.bloqueJusqua = maintenant() + 30000; }
        throw new ErreurHttp(e.code === 'SECOURS' ? 401 : 400, e.message);
      }
      throw e;
    }
  });
  route('POST', '/api/mot-de-passe', false, (req, corps) => {
    const st = exigerSession(req);
    try { Store.ouvrir(fichier, { email: st.entete.email, motDePasse: String(corps.ancien || '') }).fermer(); } catch { throw new ErreurHttp(401, 'Mot de passe actuel incorrect'); }
    const nouveau = String(corps.nouveau || '');
    // Comptes créés avant l'historique : on y enregistre d'abord le mot de passe actuel.
    if (!(st.db.reglages.historiqueMdp || []).length) ajouterHistorique(st.db, String(corps.ancien || ''));
    if (dansHistorique(st.db, nouveau)) throw new ErreurHttp(400, MSG_DEJA_UTILISE);
    try { st.changerMotDePasse(nouveau); } catch (e) { throw new ErreurHttp(400, e.message); }
    ajouterHistorique(st.db, nouveau); st.sauver();
    return { ok: true };
  });

  const lire = (req, fn) => (r, c, s, u) => fn(exigerSession(r), c, u);
  const ecrire = (req, fn) => (r, c, s, u) => { const st = exigerSession(r); const out = fn(st, c, u); st.sauver(); return out; };

  route('GET', '/api/actualites', false, lire(null, () => actus.vue()));
  route('GET', '/api/accueil', false, lire(null, (st, c, u) => V.accueil(st.db, dateOuRef(u.searchParams.get('date')))));
  route('GET', '/api/agenda', false, lire(null, (st, c, u) => { M.prolongerSeries(st.db, etat.session.reference); return V.agenda(st.db, lundiOuRef(u.searchParams.get('lundi')), etat.session.reference); }));
  route('GET', '/api/creneaux-libres', false, lire(null, (st, c, u) => { const d = u.searchParams.get('date'); if (!D.estDate(d)) throw new ErreurHttp(400, 'Date invalide'); return { date: d, libres: V.creneauxLibres(st.db, d) }; }));
  route('GET', '/api/consultations', false, lire(null, (st, c, u) => V.consultationsDuJour(st.db, jourOuRef(u.searchParams.get('date')))));
  route('GET', '/api/patients', false, lire(null, (st, c, u) => V.patientsListe(st.db, { q: u.searchParams.get('q') || '', lettre: (u.searchParams.get('lettre') || '').slice(0, 1), archives: u.searchParams.get('archives') === '1' })));
  route('GET', '/api/patients/(\\d+)', false, (req, c, s, u, m) => V.patientFiche(exigerSession(req).db, num(m[1]), etat.session.reference));
  route('POST', '/api/patients', false, ecrire(null, (st, c) => { const p = M.creerPatient(st.db, c); M.synchroniserJours(st.db, p.id, etat.session.reference); return { patient: p }; }));
  route('PUT', '/api/patients/(\\d+)', false, (req, c, s, u, m) => { const st = exigerSession(req); const p = M.modifierPatient(st.db, num(m[1]), c); M.synchroniserJours(st.db, p.id, etat.session.reference); st.sauver(); return { patient: p }; });
  route('POST', '/api/patients/(\\d+)/archiver', false, (req, c, s, u, m) => { const st = exigerSession(req); const p = M.archiverPatient(st.db, num(m[1]), c.archive === true); if (!p.archive) M.synchroniserJours(st.db, p.id, etat.session.reference); st.sauver(); return { patient: p }; });

  route('POST', '/api/rdv', false, ecrire(null, (st, c) => { const r = M.ajouterRdv(st.db, { patientId: num(c.patientId), date: c.date, heure: c.heure, lieu: c.lieu, repeter: c.repeter === true }, etat.session.reference); return { rdvId: r.rdv && r.rdv.id }; }));
  route('POST', '/api/rdv/(\\d+)/annuler', false, (req, c, s, u, m) => { const st = exigerSession(req); M.annulerRdv(st.db, num(m[1])); st.sauver(); return { ok: true }; });
  route('POST', '/api/rdv/(\\d+)/deplacer', false, (req, c, s, u, m) => { const st = exigerSession(req); M.deplacerRdv(st.db, num(m[1]), c.date, c.heure); st.sauver(); return { ok: true }; });
  route('POST', '/api/series/(\\d+)/annuler', false, (req, c, s, u, m) => { const st = exigerSession(req); M.annulerSerie(st.db, num(m[1]), dateOuRef(c.aPartirDe)); st.sauver(); return { ok: true }; });
  route('POST', '/api/statut', false, ecrire(null, (st, c) => { M.appliquerStatut(st.db, num(c.rdvId), c.champ, c.valeur === undefined ? null : c.valeur); return { ok: true }; }));

  route('GET', '/api/compta', false, lire(null, (st, c, u) => V.compta(st.db, u.searchParams.get('periode') || 'semaine', etat.session.reference)));
  route('POST', '/api/reglements', false, ecrire(null, (st, c) => M.enregistrerReglement(st.db, num(c.patientId), c.montant, etat.session.reference)));
  route('POST', '/api/reglements/(\\d+)/supprimer', false, (req, c, s, u, m) => { const st = exigerSession(req); M.supprimerReglement(st.db, num(m[1])); st.sauver(); return { ok: true }; });

  route('GET', '/api/retrospective', false, lire(null, (st, c, u) => V.retrospective(st.db, lundiOuRef(u.searchParams.get('lundi')), etat.session.reference)));
  route('POST', '/api/reglages/taux', false, ecrire(null, (st, c) => {
    const t = Number(String(c.taux).replace(',', '.'));
    if (!Number.isFinite(t) || t <= 0 || t > 1) throw new ErreurHttp(400, 'Taux invalide (entre 0 et 1)');
    st.db.reglages.taux = M.arrondi2(t * 100) / 100; return { taux: st.db.reglages.taux };
  }));
  route('POST', '/api/retrospective/reporter', false, ecrire(null, (st, c) => {
    const lundi = D.lundiDe(dateOuRef(c.lundi)); const id = num(c.patientId);
    const liste = new Set(st.db.reglages.reportes[lundi] || []);
    if (c.reporte === true) liste.add(id); else liste.delete(id);
    st.db.reglages.reportes[lundi] = [...liste]; return { ok: true };
  }));
  route('GET', '/api/reglages/sms', false, lire(null, (st) => ({ message: st.db.reglages.messageSms || SMS_DEFAUT, defaut: SMS_DEFAUT })));
  route('POST', '/api/reglages/sms', false, ecrire(null, (st, c) => {
    const m = String(c.message == null ? '' : c.message).replace(/\r\n/g, '\n').trim();
    if (!m) throw new ErreurHttp(400, 'Le message ne peut pas être vide.');
    if (m.length > 600) throw new ErreurHttp(400, 'Le message est trop long (600 caractères au maximum).');
    st.db.reglages.messageSms = m === SMS_DEFAUT ? null : m;
    return { message: st.db.reglages.messageSms || SMS_DEFAUT };
  }));
  route('GET', '/api/notifications', false, lire(null, (st) => ({ categories: N.listeNotifications(st.db.reglages.notifications), max: N.MAX_CARACTERES })));
  route('POST', '/api/notifications/([a-z-]+)', false, (req, c, s, u, m) => {
    const st = exigerSession(req);
    const modele = N.trouverMessage(m[1]);
    if (!modele) throw new ErreurHttp(404, 'Message inconnu.');
    const t = String(c.texte == null ? '' : c.texte).replace(/\r\n/g, '\n').trim();
    if (!t) throw new ErreurHttp(400, 'Le message ne peut pas être vide.');
    if (t.length > N.MAX_CARACTERES) throw new ErreurHttp(400, `Le message est trop long (${N.MAX_CARACTERES} caractères au maximum).`);
    if (!st.db.reglages.notifications || typeof st.db.reglages.notifications !== 'object') st.db.reglages.notifications = {};
    if (t === modele.texte) delete st.db.reglages.notifications[modele.id]; else st.db.reglages.notifications[modele.id] = t;
    st.sauver();
    return { id: modele.id, texte: t, modifie: t !== modele.texte };
  });
  route('POST', '/api/reglages/verrouillage', false, ecrire(null, (st, c) => {
    const minutes = Number(c.minutes);
    if (!DUREES_MIN.includes(minutes)) throw new ErreurHttp(400, 'Durée de verrouillage invalide : de 10 minutes à 1 heure, de 5 en 5.');
    st.db.reglages.delaiVerrouillageMin = minutes;
    etat.delaiMs = minutes * 60000;
    if (etat.session) etat.session.derniere = maintenant();
    return { minutes, delaiVerrouillage: etat.delaiMs };
  }));
  route('GET', '/api/reglages/vacances', false, lire(null, (st) => {
    const fen = C.fenetreVacances(etat.session.reference);
    return { fenetre: fen, periodes: V.periodes(st.db).filter(p => p.fin >= fen.debut && p.debut <= fen.fin), perso: st.db.reglages.vacancesPerso };
  }));
  route('POST', '/api/reglages/vacances', false, ecrire(null, (st, c) => {
    const fen = C.fenetreVacances(etat.session.reference);
    const liste = (Array.isArray(c.periodes) ? c.periodes : []).map(p => ({ nom: String(p.nom || 'Vacances').slice(0, 60), debut: p.debut, fin: p.fin }));
    for (const p of liste) if (!D.estDate(p.debut) || !D.estDate(p.fin) || p.debut > p.fin) throw new ErreurHttp(400, 'Dates de vacances invalides');
    for (const p of liste) if (p.debut < fen.debut || p.fin > fen.fin) throw new ErreurHttp(400, `Les vacances se règlent sur 2 années seulement : du ${fen.debut.slice(8)}/${fen.debut.slice(5, 7)}/${fen.debut.slice(0, 4)} au ${fen.fin.slice(8)}/${fen.fin.slice(5, 7)}/${fen.fin.slice(0, 4)}.`);
    st.db.reglages.vacancesPerso = liste; return { ok: true };
  }));

  route('POST', '/api/sauvegarde', false, (req) => { const st = exigerSession(req); st.sauver(); const f = Backup.sauvegarder(fichier, sauvegardes, horloge()); return { fichier: f ? path.basename(f) : null, dossier: sauvegardes }; });
  // Changer le dossier des sauvegardes : chemin absolu, créé au besoin et vérifié en écriture.
  route('POST', '/api/reglages/dossier-sauvegardes', false, (req, c) => {
    exigerSession(req);
    const d = String(c.dossier == null ? '' : c.dossier).trim().replace(/^"|"$/g, '');
    if (!d) throw new ErreurHttp(400, 'Indiquez le dossier des sauvegardes.');
    if (d.length > 260 || !path.isAbsolute(d)) throw new ErreurHttp(400, 'Indiquez un chemin complet, par exemple C:\\Users\\Nom\\Documents\\Cabinet-Sauvegardes');
    try {
      fs.mkdirSync(d, { recursive: true });
      const essai = path.join(d, '.essai-ecriture'); fs.writeFileSync(essai, 'ok'); fs.unlinkSync(essai);
    } catch { throw new ErreurHttp(400, 'Ce dossier est introuvable ou inaccessible en écriture. Choisissez un autre dossier.'); }
    try { fs.mkdirSync(dossier, { recursive: true }); fs.writeFileSync(fichierConfig, JSON.stringify({ dossierSauvegardes: d })); } catch { throw new ErreurHttp(500, "Le choix du dossier n'a pas pu être enregistré."); }
    sauvegardes = d;
    return { dossier: d };
  });
  route('GET', '/api/sauvegardes', false, (req) => { exigerSession(req); return { dossier: sauvegardes, liste: Backup.liste(sauvegardes).slice(0, 50).map(x => x.nom) }; });
  route('POST', '/api/export', false, (req, c) => { const st = exigerSession(req); try { return { contenu: exporter(st.db, c.motDePasseExport), nom: `cabinet-export-${aujourdhui()}.cabinet` }; } catch (e) { if (e instanceof ErreurStore) throw new ErreurHttp(400, e.message); throw e; } });
  route('POST', '/api/import', true, (req, c, res) => {
    if (Store.existe(fichier)) throw new ErreurHttp(409, 'Un compte existe déjà sur cet ordinateur : l\'import ne remplace jamais des données existantes');
    let db;
    try { db = importer(c.contenu, c.motDePasseExport); } catch (e) { if (e instanceof ErreurStore) throw new ErreurHttp(400, e.message); throw e; }
    if (!db || !Array.isArray(db.patients) || !Array.isArray(db.rdvs) || !db.compteurs) throw new ErreurHttp(400, 'Fichier d\'export invalide');
    try {
      const { store, cleSecours } = Store.creer(fichier, { email: c.email, motDePasse: c.motDePasse, dbInitiale: db });
      db.reglages = db.reglages || {}; ajouterHistorique(store.db, c.motDePasse); store.sauver();
      const s = ouvrirSession(store); poserCookie(res, s.id);
      return { cleSecours, reference: s.reference, patients: db.patients.length };
    } catch (e) { if (e instanceof ErreurStore) throw new ErreurHttp(400, e.message); throw e; }
  });

  // ----- Réponses -----
  function poserCookie(res, id) { res.setHeader('Set-Cookie', `sid=${id}; HttpOnly; SameSite=Strict; Path=/`); }
  function effacerCookie(res) { res.setHeader('Set-Cookie', 'sid=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0'); }
  const ENTETES = {
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'",
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer', 'X-Frame-Options': 'DENY', 'Cache-Control': 'no-store'
  };
  function envoyerJson(res, statut, obj) {
    const t = JSON.stringify(obj);
    res.writeHead(statut, { ...ENTETES, 'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(t) });
    res.end(t);
  }
  function lireCorps(req, limite) {
    return new Promise((resolve, reject) => {
      const morceaux = []; let taille = 0;
      req.on('data', (c) => { taille += c.length; if (taille > limite) { reject(new ErreurHttp(413, 'Requête trop grande')); req.destroy(); return; } morceaux.push(c); });
      req.on('end', () => {
        if (!taille) return resolve({});
        try { const o = JSON.parse(Buffer.concat(morceaux).toString('utf8')); resolve(o && typeof o === 'object' ? o : {}); } catch { reject(new ErreurHttp(400, 'Requête illisible')); }
      });
      req.on('error', reject);
    });
  }
  function hoteAutorise(req) {
    const h = String(req.headers.host || '').toLowerCase();
    const p = etat.port;
    return h === `127.0.0.1:${p}` || h === `localhost:${p}`;
  }
  function servirStatique(req, res, u) {
    let rel = decodeURIComponent(u.pathname);
    if (rel === '/' || !path.extname(rel)) rel = '/index.html';
    const chemin = path.normalize(path.join(publicDir, rel));
    if (!chemin.startsWith(publicDir + path.sep) || !fs.existsSync(chemin) || !fs.statSync(chemin).isFile()) { res.writeHead(404, ENTETES); res.end('Introuvable'); return; }
    const type = MIMES[path.extname(chemin).toLowerCase()] || 'application/octet-stream';
    res.writeHead(200, { ...ENTETES, 'Content-Type': type, 'Cache-Control': 'no-cache' });
    fs.createReadStream(chemin).pipe(res);
  }
  async function traiter(req, res) {
    try {
      if (!hoteAutorise(req)) { res.writeHead(403, ENTETES); res.end('Hôte refusé'); return; }
      const u = new URL(req.url, `http://127.0.0.1:${etat.port}`);
      if (!u.pathname.startsWith('/api/')) { if (req.method !== 'GET') { res.writeHead(405, ENTETES); res.end(); return; } servirStatique(req, res, u); return; }
      if (req.method !== 'GET') {
        if (req.headers['x-cabinet'] !== '1') throw new ErreurHttp(403, 'Requête refusée');
        const origine = req.headers.origin;
        if (origine && origine !== `http://${req.headers.host}`) throw new ErreurHttp(403, 'Origine refusée');
      }
      let trouvee = null, m = null;
      for (const r of routes) { if (r.methode !== req.method) continue; m = r.re.exec(u.pathname); if (m) { trouvee = r; break; } }
      if (!trouvee) throw new ErreurHttp(404, 'Page inconnue');
      const corps = req.method === 'GET' ? {} : await lireCorps(req, u.pathname === '/api/import' ? 60 * 1024 * 1024 : 2 * 1024 * 1024);
      const out = trouvee.fn(req, corps, res, u, m);
      envoyerJson(res, 200, out);
    } catch (e) {
      if (e instanceof ErreurHttp) return envoyerJson(res, e.statut, { erreur: e.message, ...e.extra });
      if (e && e.code && e.message && (e.erreurs || ['INCONNU', 'DATE', 'HEURE', 'PRIS', 'LIEU', 'STATUT', 'PRESENCE', 'REGLEMENT', 'MONTANT', 'TROP', 'RIEN_DU', 'VALEUR', 'CHAMP', 'ANNULE', 'EXCLUSIF'].includes(e.code))) {
        return envoyerJson(res, e.code === 'INCONNU' ? 404 : 400, { erreur: e.message, code: e.code, erreurs: e.erreurs || [] });
      }
      console.error(e);
      envoyerJson(res, 500, { erreur: 'Erreur inattendue. Vos données sont intactes.' });
    }
  }

  const serveur = http.createServer((req, res) => { traiter(req, res); });
  function demarrer() {
    return new Promise((resolve, reject) => {
      serveur.once('error', reject);
      if (demo && !Store.existe(fichier)) { const { store } = Store.creer(fichier, { email: DEMO.email, motDePasse: DEMO.motDePasse, dbInitiale: M.nouvelleBase() }); remplirDemo(store.db, aujourdhui()); store.sauver(); store.fermer(); }
      serveur.listen(port, '127.0.0.1', () => { etat.port = serveur.address().port; sauvegardeAuto(); actus.verifier(); resolve(etat.port); });
    });
  }
  function arreter() { clearInterval(minuteur); verrouiller(); return new Promise((r) => serveur.close(() => r())); }

  return { serveur, demarrer, arreter, fichier, etat, verrouiller, demoIdentifiants: demo ? DEMO : null };
}

module.exports = { SMS_DEFAUT, DUREES_MIN, creerApp, DEMO, dossierDonnees, dossierSauvegardes, empreinteCode };
