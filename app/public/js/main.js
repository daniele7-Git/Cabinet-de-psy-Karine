// Démarrage, navigation et verrouillage.
import { h, monter } from './dom.js';
import { get, post, surVerrouillage, surCodeObsolete } from './api.js';
import { menu, toast, fenetre } from './ui.js';
import { ecranConnexion } from './connexion.js';

const PAGES = {
  accueil: () => import('./pages/accueil.js'),
  agenda: () => import('./pages/agenda.js'),
  consultations: () => import('./pages/consultations.js'),
  patients: () => import('./pages/patients.js'),
  comptabilite: () => import('./pages/comptabilite.js'),
  retrospective: () => import('./pages/retrospective.js'),
  reglages: () => import('./pages/reglages.js'),
  messages: () => import('./pages/messages.js')
};
const racine = document.getElementById('app');
let etat = null;
let pageCourante = null;
let jeton = 0;
let derniereActivite = Date.now();
let activiteDepuisPing = false;

function idPage() {
  const m = /^#\/([a-z]+)/.exec(location.hash);
  return m && PAGES[m[1]] ? m[1] : 'accueil';
}

export async function afficher(conserverDefilement = true) {
  if (!etat || etat.etat !== 'ouvert') return;
  const id = idPage();
  const moi = ++jeton;
  const defil = conserverDefilement && pageCourante === id ? [...racine.querySelectorAll('.cadre-tableau, .graphiques, .reglages-grille')].map(e => e.scrollTop) : [];
  try {
    const module = await PAGES[id]();
    const contexte = { etat, rafraichir: () => afficher(true), aller: (hash) => { location.hash = hash; } };
    const noeud = await module.rendre(contexte);
    if (moi !== jeton) return;
    const m = menu(id === 'reglages' || id === 'messages' ? '' : id, etat);
    monter(racine, h('div', { class: 'coque' }, m, noeud));
    m.querySelector('#bouton-verrouiller').addEventListener('click', verrouiller);
    [...racine.querySelectorAll('.cadre-tableau, .graphiques, .reglages-grille')].forEach((e, i) => { if (defil[i]) e.scrollTop = defil[i]; });
    pageCourante = id;
    if (module.apresAffichage) module.apresAffichage(racine, contexte);
  } catch (err) {
    if (err && err.statut === 401) return;
    toast(err.message || 'Erreur inattendue', true);
  }
}

let versionPagesChargee = null;
let pagesObsoletesAffichees = false;
// Les fichiers des pages ont changé depuis l'ouverture de cet onglet : proposer d'actualiser.
function verifierVersionPages(e) {
  if (!e || !e.versionPages) return;
  if (versionPagesChargee === null) { versionPagesChargee = e.versionPages; return; }
  if (e.versionPages === versionPagesChargee || pagesObsoletesAffichees) return;
  if (!e.etat || e.etat !== 'ouvert') { location.reload(); return; }
  pagesObsoletesAffichees = true;
  fenetre({
    titre: 'Pages mises à jour', classe: 'confirmation', onFermer: () => { pagesObsoletesAffichees = false; },
    corps: [h('p', { texte: 'Les pages du site ont été mises à jour. Actualisez pour afficher la dernière version.' })],
    boutons: (fermer) => [
      h('button', { class: 'btn blanc', type: 'button', texte: 'Plus tard', on: { click: fermer } }),
      h('button', { class: 'btn vert', type: 'button', texte: 'Actualiser maintenant', on: { click: () => location.reload() } })
    ]
  });
}

let miseAJourAffichee = false;
// Le code du serveur a changé : il faut le redémarrer pour qu'il soit synchronisé avec les pages.
function afficherMiseAJour() {
  if (miseAJourAffichee) return;
  miseAJourAffichee = true;
  const auto = !!(etat && etat.redemarrageAuto);
  const msg = h('div', { class: 'msg-ok', role: 'status' });
  const f = fenetre({
    titre: 'Mise à jour installée', classe: 'confirmation', onFermer: () => { miseAJourAffichee = false; },
    corps: [
      h('p', { texte: 'Le site a été mis à jour. Il doit redémarrer pour que toutes les pages fonctionnent ensemble.' }),
      auto ? null : h('p', { texte: 'Fermez la fenêtre noire du lanceur, puis relancez-le.' }), msg
    ],
    boutons: (fermer) => auto ? [
      h('button', { class: 'btn blanc', type: 'button', texte: 'Plus tard', on: { click: fermer } }),
      h('button', { class: 'btn vert', type: 'button', texte: 'Redémarrer maintenant', on: { click: async (e) => {
        e.target.disabled = true; msg.textContent = 'Redémarrage en cours…';
        try { await post('/api/redemarrer'); } catch { /* le serveur s'arrête pendant la réponse */ }
        const attendre = async () => { try { const r = await fetch('/api/etat'); if (r.ok) { location.reload(); return; } } catch { /* pas encore reparti */ } setTimeout(attendre, 800); };
        setTimeout(attendre, 1800);
      } } })
    ] : [h('button', { class: 'btn', type: 'button', texte: 'Fermer', on: { click: fermer } })]
  });
  return f;
}
surCodeObsolete(() => afficherMiseAJour());

async function ouvrirSession() {
  etat = await get('/api/etat');
  verifierVersionPages(etat);
  if (etat.etat !== 'ouvert') afficherConnexion();
  else {
    if (!location.hash) location.hash = '#/accueil';
    derniereActivite = Date.now();
    afficher(false);
  }
  if (etat.miseAJour) afficherMiseAJour();
}
function afficherConnexion() {
  jeton++; pageCourante = null; miseAJourAffichee = false;
  monter(document.getElementById('impression'));
  for (const v of document.querySelectorAll('.voile, .toast')) v.remove();
  ecranConnexion(racine, etat || { etat: 'verrouille' }, { surOuvert: ouvrirSession });
}
async function verrouiller() {
  try { await post('/api/verrouiller'); } catch { /* déjà verrouillé */ }
  etat = await get('/api/etat');
  afficherConnexion();
}
surVerrouillage(async () => { try { etat = await get('/api/etat'); } catch { /* serveur arrêté */ } afficherConnexion(); });

window.addEventListener('hashchange', () => { if (etat && etat.etat === 'ouvert') afficher(false); });
for (const evt of ['pointerdown', 'keydown', 'wheel', 'touchstart']) window.addEventListener(evt, () => { derniereActivite = Date.now(); activiteDepuisPing = true; }, { passive: true });

// Vérifie toutes les minutes si le site a été mis à jour.
setInterval(async () => { try { const e = await get('/api/etat'); verifierVersionPages(e); if (e.miseAJour) { if (etat) { etat.miseAJour = true; etat.redemarrageAuto = e.redemarrageAuto; } afficherMiseAJour(); } } catch { /* serveur arrêté ou verrouillé */ } }, 20000);

// Verrouillage côté écran : l'écran est vidé dès que le délai est écoulé.
setInterval(async () => {
  if (!etat || etat.etat !== 'ouvert') return;
  if (Date.now() - derniereActivite > etat.delaiVerrouillage) { await verrouiller(); return; }
  if (activiteDepuisPing && Date.now() - derniereActivite < 60000) { activiteDepuisPing = false; try { await post('/api/ping'); } catch { /* sera géré au prochain appel */ } }
}, 15000);

ouvrirSession().catch((e) => { monter(racine, h('div', { class: 'vide-message', texte: e.message })); });
