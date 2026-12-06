// Ordonnance A4 : en-tête du docteur, date, patient, traitements cochés.
import { h } from './dom.js';
import { get } from './api.js';
import { fenetre, imprimer, toast } from './ui.js';

function dateOrdonnance(iso) { return `${iso.slice(8, 10)} / ${iso.slice(5, 7)} / ${iso.slice(0, 4)}`; }

// Construit la page. `lignes` = textes des traitements cochés, dans l'ordre de leur numéro, sans chiffre devant.
export function construireOrdonnance({ date, nom, prenom, lignes }) {
  return h('div', { class: 'ordonnance' },
    h('img', { class: 'o-entete', src: '/assets/ordo-entete.png', alt: 'En-tête du Dr Patrick LAMBOULEY' }),
    h('div', { class: 'o-date' }, h('div', { class: 'jour', texte: dateOrdonnance(date) }), h('div', {}, ' '), h('div', {}, ' '), h('div', {}, h('strong', { texte: nom }), ' ' + prenom)),
    h('div', { class: 'o-titre' }, h('span', { texte: 'Ordonnance' })),
    h('div', { class: 'o-traitements' }, h('ul', {}, lignes.map(l => h('li', { texte: l })))),
    h('img', { class: 'o-rpps', src: '/assets/ordo-rpps.png', alt: 'N° RPPS' }),
    h('img', { class: 'o-am', src: '/assets/ordo-am.png', alt: 'N° AM et cachet' }));
}

export async function ouvrirOrdonnance(patientId, { selection } = {}) {
  let fiche, etat;
  try { [fiche, etat] = await Promise.all([get('/api/patients/' + patientId), get('/api/etat')]); } catch (e) { toast(e.message, true); return; }
  const p = fiche.patient;
  const textes = p.traitements || [];
  const coches = new Set(selection || textes.map((t, i) => (t.trim() ? i : -1)).filter(i => i >= 0));
  const apercu = h('div', { class: 'ordonnance-apercu' });
  // « Autres » : texte de la fiche (Suivi thérapeutique) ; s'il est vide, une case permet de l'écrire ici (non enregistré dans la fiche).
  const autresFiche = (p.notes || '').trim();
  const saisieAutres = autresFiche ? null : h('textarea', { class: 'entree', rows: 2, placeholder: 'Écrire ici…', 'aria-label': 'Autres : texte libre pour cette ordonnance', style: { height: '56px', resize: 'vertical' } });
  const caseAutres = h('input', { type: 'checkbox', checked: Boolean(autresFiche), disabled: !autresFiche, on: { change: maj } });
  if (saisieAutres) saisieAutres.addEventListener('input', () => { const plein = saisieAutres.value.trim() !== ''; caseAutres.disabled = !plein; caseAutres.checked = plein; maj(); });
  const textAutres = () => autresFiche || (saisieAutres ? saisieAutres.value.trim() : '');
  const cases = [0, 1, 2, 3].map(i => h('label', { class: 'cb' },
    h('input', { type: 'checkbox', checked: coches.has(i), disabled: !textes[i] || !textes[i].trim(), on: { change: maj } }),
    h('span', { class: 'cb-texte' },
      h('span', { class: 'cb-titre', texte: `Traitement n°${i + 1}` }),
      h('span', { class: 'cb-nom', texte: textes[i] && textes[i].trim() ? textes[i].trim() : '(vide)' }))));
  const blocAutres = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
    h('label', { class: 'cb' }, caseAutres,
      h('span', { class: 'cb-texte' }, h('span', { class: 'cb-titre', texte: 'Autres' }), autresFiche ? h('span', { class: 'cb-nom', texte: autresFiche }) : null)),
    saisieAutres);
  // 2e « Autres » de la fiche (case à la place de l'ancien bouton « Imprimer Ordonnance »).
  // Comme le 1er : s'il est vide dans la fiche, un encart « Écrire ici… » permet de l'écrire pour cette ordonnance (non enregistré dans la fiche).
  const autres2Fiche = (p.autres || '').trim();
  const saisieAutres2 = autres2Fiche ? null : h('textarea', { class: 'entree', rows: 2, placeholder: 'Écrire ici…', 'aria-label': 'Autres (2e) : texte libre pour cette ordonnance', style: { height: '56px', resize: 'vertical' } });
  const caseAutres2 = h('input', { type: 'checkbox', checked: Boolean(autres2Fiche), disabled: !autres2Fiche, on: { change: maj } });
  if (saisieAutres2) saisieAutres2.addEventListener('input', () => { const plein = saisieAutres2.value.trim() !== ''; caseAutres2.disabled = !plein; caseAutres2.checked = plein; maj(); });
  const textAutres2 = () => autres2Fiche || (saisieAutres2 ? saisieAutres2.value.trim() : '');
  const blocAutres2 = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
    h('label', { class: 'cb' }, caseAutres2,
      h('span', { class: 'cb-texte' }, h('span', { class: 'cb-titre', texte: 'Autres' }), autres2Fiche ? h('span', { class: 'cb-nom', texte: autres2Fiche }) : null)),
    saisieAutres2);
  function lignes() {
    const l = textes.map((t, i) => (cases[i].querySelector('input').checked && t.trim() ? t.trim() : null)).filter(Boolean);
    if (caseAutres.checked && textAutres()) l.push(textAutres());
    if (caseAutres2.checked && textAutres2()) l.push(textAutres2());
    return l;
  }
  function page() { return construireOrdonnance({ date: etat.reference, nom: p.nom, prenom: p.prenom, lignes: lignes() }); }
  function maj() { apercu.replaceChildren(page()); }
  maj();
  let f = null;
  // Les deux boutons sont à côté de l'ordonnance, à mi-hauteur de la page, pour ne pas avoir à descendre.
  const actions = h('div', { class: 'ordonnance-actions' },
    h('button', { class: 'btn vert', type: 'button', texte: 'Imprimer / PDF', on: { click: () => imprimer(page(), { pleinePage: true }) } }),
    h('button', { class: 'btn blanc', type: 'button', texte: 'Fermer', on: { click: () => f.fermer() } }));
  f = fenetre({
    titre: `Ordonnance — ${p.nom} ${p.prenom}`, classe: 'ordonnance-fenetre',
    corps: h('div', { class: 'ordonnance-zone' }, apercu,
      h('div', { class: 'ordonnance-cote' },
        h('p', { class: 'info-semaine', texte: 'Cochez les traitements et « Autres » à imprimer. Ils sont écrits dans l\'ordre, précédés d\'un rond noir. La signature se fait à la main.' }),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '10px' } }, cases, blocAutres, blocAutres2),
        actions))
  });
}
