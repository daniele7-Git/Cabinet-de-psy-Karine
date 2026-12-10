import { h, s } from '../dom.js';
import { get } from '../api.js';
import { fenetre } from '../ui.js';
import { euro } from '../dom.js';

const ACTUALITES = [
  {
    revue: 'Revue française de psychanalyse', lien: 'https://shs.cairn.info/revue-francaise-de-psychanalyse',
    articles: [
      { titre: 'Freud dans le texte', resume: 'Accès libre : cette lecture montre pourquoi l\'interprétation ne consiste pas seulement à expliquer un symptôme. Elle revient sur l\'écoute du patient, la reprise du matériel refoulé et le travail progressif de l\'analyse.' },
      { titre: 'L\'Irrationnel — présentation du numéro', resume: 'Accès libre : ce numéro explore la place de l\'irrationnel dans la vie psychique et la culture. La présentation met en avant les axes de réflexion, les auteurs et les résumés des contributions.' }
    ]
  },
  { revue: 'Recherches en psychanalyse', lien: 'https://shs.cairn.info/revue-recherches-en-psychanalyse', articles: [] },
  {
    revue: 'World Psychiatry', lien: 'https://onlinelibrary.wiley.com/journal/20515545',
    articles: [
      { titre: 'An etiological approach to psychosis', resume: 'Free access : l\'article propose de mieux relier les causes possibles de la psychose aux soins proposés. Il examine les facteurs neurodéveloppementaux, les substances et les difficultés sociales afin d\'améliorer le traitement, la recherche et la prévention.' },
      { titre: 'Innovations to improve outcomes', resume: 'Free access : cette synthèse passe en revue les nouvelles approches en psychothérapie, les outils numériques et la personnalisation des soins. Elle s\'intéresse aussi à la diffusion de traitements efficaces dans les contextes où les ressources sont limitées.' }
    ]
  }
];

export async function rendre(ctx) {
  const A = await get('/api/accueil');
  const tuile = (cls, ...enfants) => h('div', { class: 'tuile ' + cls }, ...enfants);
  const v = A.vacances;
  const tuiles = h('div', { class: 'tuiles' },
    tuile('', h('div', { class: 'grand', texte: String(A.semaine.consultations) }), h('div', { texte: 'Consultations' })),
    tuile('', h('div', { class: 'dont', texte: 'dont' }), h('div', { class: 'grand', texte: String(A.semaine.distanciel) }), h('div', { texte: 'Séances à distance' })),
    tuile('', h('div', { class: 'grand', texte: A.semaine.heuresTexte ?? String(A.semaine.heures) }), h('div', { texte: 'Heures de consultation' })),
    tuile('nuit', h('div', { texte: A.dateDuJour.jourSemaine }), h('div', { class: 'grand', texte: String(A.dateDuJour.numero) }), h('div', { class: 'gras', texte: A.dateDuJour.moisAnnee }), h('div', { class: 'petit', style: { color: '#fff' }, texte: A.dateDuJour.saint })),
    tuile('peche',
      h('div', {}, h('span', { class: 'grand', texte: v ? String(v.nombre) : '0' }), ' ', h('span', { class: 'rdv', texte: 'RDV' })),
      v ? h('div', { class: 'petit', texte: v.texte }) : null,
      v ? h('div', { class: 'petit', texte: `(Vacances scolaires de la Zone C)${v.verifie === 'indicatif' ? ' · dates à confirmer' : ''}` }) : h('div', { class: 'petit', texte: 'Aucune période de vacances connue' }))
  );
  const infos = [];
  for (const f of A.feries) infos.push(`Jour férié : ${f.nom} (${f.date.slice(8)}/${f.date.slice(5, 7)})`);
  if (A.vacancesSemaine) infos.push(`Vacances scolaires zone C cette semaine : ${A.vacancesSemaine}`);
  const carteSemaine = h('section', { class: 'carte carte-semaine', 'aria-label': 'Cette semaine' },
    h('div', { class: 't' }, h('h2', { texte: 'Cette semaine' }), h('span', { texte: A.semaine.titre })),
    tuiles,
    infos.length ? h('p', { class: 'info-semaine', texte: infos.join(' · ') }) : null,
    h('button', { class: 'lien-carte', type: 'button', texte: 'Voir l\'agenda de la semaine →', on: { click: () => ctx.aller('#/agenda') } }));

  // Articles du jour (Crossref / PubMed, changés chaque jour) ; à défaut, la sélection fixe ci-dessus.
  let duJour = null;
  try { duJour = await get('/api/actualites'); } catch { /* pas de réponse : sélection fixe */ }
  const revues = ACTUALITES.map((c, i) => {
    const x = duJour && duJour.revues && duJour.revues[i];
    return x && x.articles && x.articles.length ? { ...c, articles: x.articles } : c;
  });
  const lienSur = (u, defaut) => (typeof u === 'string' && /^https:\/\//.test(u) ? u : defaut);
  const colonne = (c) => h('div', { class: 'col' },
    h('h3', { title: c.revue },
      // Icône « journal » à gauche du nom de la revue
      s('svg', { class: 'icone-revue', viewBox: '0 0 24 24', width: 17, height: 17, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' },
        s('path', { d: 'M4 5h13v13a2 2 0 0 0 2 2H6a2 2 0 0 1-2-2z' }), s('path', { d: 'M17 9h3v9a2 2 0 0 1-2 2' }),
        s('path', { d: 'M7 9h7M7 12.5h7M7 16h4' })),
      h('span', { texte: `« ${c.revue} »`, style: { textDecoration: 'underline', textUnderlineOffset: '3px' } })),
    c.articles.length ? null : h('p', { class: 'info-semaine', texte: 'Articles affichés dès la prochaine connexion à Internet.' }),
    c.articles.map(a => h('div', { class: 'article' }, h('h4', { texte: a.titre, title: a.titre }), a.resume ? h('p', { texte: a.resume }) : null,
      h('a', { class: 'lire', href: lienSur(a.lien, c.lien), target: '_blank', rel: 'noopener noreferrer', texte: 'Lire l\'article →' }))));
  const actus = h('section', { class: 'carte actualites', 'aria-label': 'Actualités' }, h('h2', { texte: 'Actualités' }), h('div', { class: 'colonnes' }, revues.map(colonne)),
    navigator.onLine === false ? h('p', { class: 'info-semaine', texte: "Pas de connexion Internet : les liens ne s'ouvriront pas." }) : null);

  const aj = A.aujourdhui;
  const ouvrirDettes = () => fenetre({
    titre: 'Règlements en sus', classe: 'moyenne',
    corps: aj.dettes.length ? h('table', { class: 'tab' }, h('thead', {}, h('tr', {}, h('th', { texte: 'Patient' }), h('th', { class: 'n', texte: 'Montant dû' }))),
      h('tbody', {}, aj.dettes.map(d => h('tr', {}, h('td', {}, h('span', { class: 'nom-gras', texte: d.nom }), ' ' + d.prenom), h('td', { class: 'n montant-du', texte: euro(d.du) }))))) : h('p', { texte: 'Aucun règlement en sus pour les patients du jour.' }),
    boutons: (fermer) => [h('button', { class: 'btn', type: 'button', texte: 'Fermer', on: { click: fermer } })]
  });
  const carteAuj = h('section', { class: 'carte aujourdhui', 'aria-label': 'Aujourd\'hui' },
    h('h2', { texte: 'Aujourd\'hui ·' }), h('div', { class: 'jour', texte: aj.titre }),
    h('div', { class: 'mini' }, h('b', { texte: String(aj.consultations) }), 'Consultations'),
    h('div', { class: 'mini' }, h('span', { class: 'dont-mini', texte: 'dont' }), h('b', { class: 'apres-dont', texte: String(aj.distanciel) }), 'En distanciel'),
    h('button', { class: 'mini peche', type: 'button', on: { click: ouvrirDettes } }, h('b', { texte: String(aj.reglementsEnSus) }), 'Règlements en sus'),
    h('button', { class: 'lien-carte', type: 'button', texte: 'Voir les consultations du jour →', on: { click: () => { ctx.aller('#/consultations'); } } }));


  return h('main', { class: 'principal' },
    h('header', { class: 'accueil-bandeau' },
      h('h1', { texte: 'Bienvenue, ' + ((ctx.etat.praticien && ctx.etat.praticien.titre) || 'Docteur') }),
      h('div', { class: 'filet-dore' }),
      h('p', { class: 'cabinet', texte: (ctx.etat.praticien && ctx.etat.praticien.cabinet) || 'Cabinet de Psychiatrie & Psychanalyse' }),
      h('img', { src: '/assets/bandeau-accueil.png', alt: '' })),
    h('div', { class: 'contenu contenu-accueil' }, carteSemaine, h('div', { class: 'rangee-basse' }, actus, carteAuj)),
    h('div', { class: 'zone-bas' }));
}
