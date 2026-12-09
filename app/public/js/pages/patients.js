import { h, s } from '../dom.js';
import { get, post } from '../api.js';
import { page, toast, confirmer } from '../ui.js';
import { ouvrirFiche } from '../fiche.js';

const LETTRES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
let recherche = '';
let lettre = '';
let archives = false;

export async function rendre(ctx) {
  const P = await get(`/api/patients?q=${encodeURIComponent(recherche)}&lettre=${encodeURIComponent(lettre)}&archives=${archives ? 1 : 0}`);
  const champ = h('input', { class: 'entree', type: 'search', id: 'recherche', placeholder: 'Rechercher par nom ou prénom…', value: recherche, 'aria-label': 'Rechercher par nom ou prénom', style: { height: '48px', fontFamily: 'var(--serif)' } });
  let minuterie = null;
  champ.addEventListener('input', () => { clearTimeout(minuterie); minuterie = setTimeout(() => { recherche = champ.value; ctx.rafraichir().then(() => { const n = document.getElementById('recherche'); if (n) { n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); }, 250); });

  const filtre = h('div', { class: 'filtre-lettres', role: 'group', 'aria-label': 'Filtre alphabétique' },
    h('button', { class: 'pastille ronde' + (lettre === '' ? ' actif' : ''), type: 'button', style: { width: 'auto', padding: '0 12px', borderRadius: '19px' }, texte: 'Tous', 'aria-pressed': String(lettre === ''), on: { click: () => { lettre = ''; ctx.rafraichir(); } } }),
    LETTRES.map(l => h('button', { class: 'pastille ronde' + (lettre === l ? ' actif' : ''), type: 'button', texte: l, 'aria-pressed': String(lettre === l), on: { click: () => { lettre = l; ctx.rafraichir(); } } })));

  const icone = () => s('svg', { viewBox: '0 0 26 24', width: 28, height: 26, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, s('path', { d: 'M2 5h8l2 3h12v12H2z' }), s('path', { d: 'M2 10h22' }));
  const lignes = P.patients.map(p => {
    // Colonne « Action » : bouton « Archiver » (ou « Désarchiver » dans la liste des patients archivés).
    const bouton = h('button', { class: 'btn vert petit btn-archiver', type: 'button', texte: archives ? 'Désarchiver' : 'Archiver', 'aria-label': `${archives ? 'Désarchiver' : 'Archiver'} ${p.nom} ${p.prenom}`, on: { click: async () => {
      if (!archives && !await confirmer('Archiver ce patient ? Son historique est conservé et il pourra être désarchivé.', { oui: 'Archiver' })) return;
      try { await post(`/api/patients/${p.id}/archiver`, { archive: !archives }); toast(archives ? 'Patient désarchivé' : 'Patient archivé'); ctx.rafraichir(); } catch (e) { toast(e.message, true); }
    } } });
    return h('tr', {},
    h('td', { class: 'nom-gras', texte: p.nom }), h('td', { texte: p.prenom }), h('td', { texte: p.tel }), h('td', { texte: p.email }),
    h('td', { class: 'c' }, h('button', { class: 'btn lien', type: 'button', title: 'Ouvrir la fiche médicale', 'aria-label': `Dossier de ${p.nom} ${p.prenom}`, on: { click: () => ouvrirFiche({ id: p.id, surEnregistre: ctx.rafraichir }) } }, icone())),
      h('td', { class: 'c' }, bouton));
  });
  const tableau = h('table', { class: 'tab tab-patients' },
    h('thead', {}, h('tr', {}, h('th', { texte: 'Nom' }), h('th', { texte: 'Prénom' }), h('th', { texte: 'Téléphone' }), h('th', { texte: 'E-mail' }), h('th', { class: 'c', texte: 'Dossier' }), h('th', { class: 'c', texte: 'Archiver' }))),
    h('tbody', {}, lignes.length ? lignes : h('tr', {}, h('td', { colspan: 6, class: 'vide-message', texte: archives ? 'Aucun patient archivé.' : 'Aucun patient trouvé.' }))));

  return page({
    titre: archives ? 'Patients archivés' : 'Patients', icone: 'personne',
    sousTitre: `${P.total} patient${P.total > 1 ? 's' : ''} · classés par nom puis prénom`,
    actions: [
      h('button', { class: 'btn bascule-archives', type: 'button', texte: archives ? 'Patients actifs' : 'Patients archivés', on: { click: () => { archives = !archives; lettre = ''; ctx.rafraichir(); } } })
    ],
    contenu: [
      h('div', { style: { display: 'flex', justifyContent: 'flex-end' } }, h('button', { class: 'btn vert petit', type: 'button', texte: '+ Nouveau patient', on: { click: () => ouvrirFiche({ id: null, surEnregistre: ctx.rafraichir }) } })),
      champ, filtre, h('div', { class: 'cadre-tableau' }, tableau)
    ],
    // Aide à gauche, total à droite (Danny, 09/12/2026).
    bas: h('div', { class: 'total-bas avec-aide' }, h('span', { class: 'aide-total', texte: 'Cliquez sur l’icône « Dossier » pour accéder à la fiche santé du patient.' }), h('span', { texte: `${P.total} patient${P.total > 1 ? 's' : ''}` }))
  });
}
