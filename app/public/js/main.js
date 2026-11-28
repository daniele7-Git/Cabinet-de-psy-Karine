// Démarrage, navigation et verrouillage.
import { h, monter } from './dom.js';
import { get, post, surVerrouillage } from './api.js';
import { menu, toast } from './ui.js';
import { ecranConnexion } from './connexion.js';

const PAGES = {
  accueil: () => import('./pages/accueil.js'),
  agenda: () => import('./pages/agenda.js'),
  consultations: () => import('./pages/consultations.js'),
  patients: () => import('./pages/patients.js'),
  comptabilite: () => import('./pages/comptabilite.js'),
  retrospective: () => import('./pages/retrospective.js'),
  reglages: () => import('./pages/reglages.js')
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
    const m = menu(id === 'reglages' ? '' : id, etat);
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

async function ouvrirSession() {
  etat = await get('/api/etat');
  if (etat.etat !== 'ouvert') return afficherConnexion();
  if (!location.hash) location.hash = '#/accueil';
  derniereActivite = Date.now();
  afficher(false);
}
function afficherConnexion() {
  jeton++; pageCourante = null;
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

// Verrouillage côté écran : l'écran est vidé dès que le délai est écoulé.
setInterval(async () => {
  if (!etat || etat.etat !== 'ouvert') return;
  if (Date.now() - derniereActivite > etat.delaiVerrouillage) { await verrouiller(); return; }
  if (activiteDepuisPing && Date.now() - derniereActivite < 60000) { activiteDepuisPing = false; try { await post('/api/ping'); } catch { /* sera géré au prochain appel */ } }
}, 15000);

ouvrirSession().catch((e) => { monter(racine, h('div', { class: 'vide-message', texte: e.message })); });
