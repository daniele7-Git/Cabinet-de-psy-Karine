// Éléments d'interface communs : menu, en-tête, fenêtres, messages.
import { h, s, monter } from './dom.js';

const PAGES = [
  ['accueil', 'Accueil', 'maison'], ['agenda', 'Agenda', 'agenda'], ['consultations', 'Consultations', 'liste'],
  ['patients', 'Patients', 'personne'], ['comptabilite', 'Comptabilité', 'euro'], ['retrospective', 'Rétrospective hebdo', 'horloge']
];

const TRACES = {
  maison: [['path', { d: 'M4 11l8-7 8 7v9H4z' }]],
  agenda: [['rect', { x: 4, y: 5, width: 16, height: 15, rx: 2 }], ['path', { d: 'M4 10h16M9 3v4M15 3v4' }]],
  liste: [['rect', { x: 5, y: 3, width: 14, height: 18, rx: 2 }], ['path', { d: 'M8.5 8h7M8.5 12h7M8.5 16h7' }]],
  personne: [['circle', { cx: 12, cy: 8, r: 4 }], ['path', { d: 'M4 21c0-4.5 3.5-7 8-7s8 2.5 8 7z' }]],
  euro: [['path', { d: 'M17 6.5A7 7 0 1 0 17 17.5M5 10h9M5 14h9' }]],
  horloge: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M12 7v5l3 2' }]]
};
export function icone(nom) {
  const svg = s('svg', { viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' });
  for (const [tag, attrs] of TRACES[nom]) svg.append(s(tag, attrs));
  return svg;
}
// Icône dorée du titre : sa hauteur est celle de la première lettre du titre (règle d'or).
const TITRES = {
  liste: { vb: '0 0 24 24', traces: TRACES.liste }, agenda: { vb: '0 0 24 24', traces: TRACES.agenda },
  personne: { vb: '0 0 24 24', traces: TRACES.personne }, euro: { vb: '0 0 24 24', traces: TRACES.euro }, horloge: { vb: '0 0 24 24', traces: TRACES.horloge }
};
function iconeTitre(nom) {
  const t = TITRES[nom];
  const svg = s('svg', { viewBox: t.vb, 'aria-hidden': 'true' });
  for (const [tag, attrs] of t.traces) svg.append(s(tag, attrs));
  return svg;
}

export function menu(actif, { demo, praticien }) {
  return h('aside', { class: 'menu' },
    h('div', { class: 'menu-haut' },
      h('img', { src: '/assets/icone-menu.png', alt: '' }),
      h('div', { class: 'menu-citation', texte: '« ' + ((praticien && praticien.citation) || 'Aux maux, les mots de la guérison.') + ' »' })),
    h('div', { class: 'trait-dore trait-haut' }),
    h('nav', { 'aria-label': 'Menu principal' }, PAGES.map(([id, libelle, ico]) => h('a', { href: '#/' + id, class: id === actif ? 'actif' : '', 'aria-current': id === actif ? 'page' : null }, icone(ico), libelle))),
    h('div', { class: 'trait-dore trait-bas' }),
    h('a', { class: 'menu-messages', href: '#/messages', texte: '« Messages »' }),
    h('div', { class: 'menu-bas' },
      demo ? h('div', { class: 'proto', texte: 'Mode démonstration · données fictives' }) : null,
      h('div', { class: 'menu-liens' },
        h('a', { href: '#/reglages', texte: 'Paramètres' }),
        h('button', { type: 'button', id: 'bouton-verrouiller', texte: 'Se déconnecter' }))));
}

// Page standard : en-tête (titre + sous-titre au-dessus du trait doré), contenu, zone basse.
export function page({ titre, icone: ico, sousTitre, actions, contenu, bas }) {
  return h('main', { class: 'principal' },
    h('header', { class: 'entete' },
      h('h1', { class: 'titre' }, ico ? iconeTitre(ico) : null, h('span', { texte: titre })),
      h('p', { class: 'sous-titre', texte: sousTitre || '' }),
      actions ? h('div', { class: 'actions' }, actions) : null),
    h('div', { class: 'contenu' }, contenu),
    h('div', { class: 'zone-bas' }, bas || null));
}

// ----- Fenêtres -----
export function fenetre({ titre, corps, boutons, classe = '', fermable = true, onFermer, croix = false }) {
  const voile = h('div', { class: 'voile', role: 'dialog', 'aria-modal': 'true', 'aria-label': titre });
  const boite = h('div', { class: 'fenetre ' + classe });
  const fermer = () => { document.removeEventListener('keydown', surTouche, true); voile.remove(); if (onFermer) onFermer(); };
  function surTouche(e) { if (e.key === 'Escape' && fermable && voile === document.body.lastElementChild) { e.stopPropagation(); fermer(); } }
  if (titre) boite.append(h('h2', { texte: titre }));
  if (corps) boite.append(...[corps].flat(Infinity).filter(Boolean));
  if (boutons) boite.append(h('div', { class: 'pied' }, boutons(fermer)));
  // Croix de fermeture posée sur le contour, en haut à droite (hors de la zone qui défile).
  if (croix) voile.append(h('div', { class: 'cadre-croix' }, boite, h('button', { class: 'croix-fermer', type: 'button', 'aria-label': 'Fermer', title: 'Fermer', texte: '×', on: { click: () => fermer() } })));
  else voile.append(boite);
  document.addEventListener('keydown', surTouche, true);
  document.body.append(voile);
  const premier = boite.querySelector('input:not([type=hidden]), select, textarea, button');
  if (premier) premier.focus();
  return { fermer, boite, voile };
}
export function confirmer(message, { oui = 'Confirmer', non = 'Annuler', danger = false } = {}) {
  return new Promise((resolve) => {
    fenetre({
      titre: 'Confirmation', classe: 'confirmation', corps: h('p', { texte: message }), fermable: true, croix: non === 'Annuler',
      onFermer: () => resolve(false),
      boutons: (fermer) => [
        // « Annuler » est remplacé par la croix de fermeture ; un autre libellé (ex. « Revenir à la fiche ») reste un bouton.
        non === 'Annuler' ? null : h('button', { class: 'btn ' + (/^Annuler/.test(non) ? 'annuler' : 'blanc'), type: 'button', texte: non, on: { click: () => fermer() } }),
        h('button', { class: 'btn ' + (/^Annuler/.test(oui) ? 'annuler' : (danger ? 'rouge' : 'vert')), type: 'button', texte: oui, on: { click: () => { resolve(true); fermer(); } } })
      ]
    });
  });
}
let minuterieToast = null;
export function toast(message, erreur = false) {
  const ancien = document.querySelector('.toast'); if (ancien) ancien.remove();
  const t = h('div', { class: 'toast' + (erreur ? ' erreur' : ''), role: 'status', texte: message });
  document.body.append(t);
  clearTimeout(minuterieToast);
  minuterieToast = setTimeout(() => t.remove(), erreur ? 6000 : 2600);
}

// Impression : on construit le contenu dans #impression, puis on lance l'impression du navigateur.
export function imprimer(noeud, { pleinePage = false } = {}) {
  const zone = document.getElementById('impression');
  monter(zone, noeud);
  zone.className = pleinePage ? 'pleine-page' : '';
  const nettoyer = () => { monter(zone); zone.className = ''; window.removeEventListener('afterprint', nettoyer); };
  window.addEventListener('afterprint', nettoyer);
  window.print();
}
