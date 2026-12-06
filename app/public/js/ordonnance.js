// Ordonnance A4 : en-tête du docteur, date, patient, traitements cochés.
import { h } from './dom.js';
import { get, put } from './api.js';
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
  const apercu = h('div', { class: 'ordonnance-apercu' });

  // Une ligne de l'ordonnance : une case à cocher + son texte. Si le texte est vide dans la fiche santé,
  // un encart « Écrire ici… » permet de l'écrire directement ; dès qu'on écrit, la case se coche.
  function element(titre, texteFiche, cocheeAuDepart, ecriture = true) {
    const valeurFiche = (texteFiche || '').trim();
    const saisie = valeurFiche || !ecriture ? null : h('textarea', { class: 'entree', rows: 1, placeholder: 'Écrire ici…', 'aria-label': `${titre} : texte pour cette ordonnance`, style: { height: '34px', minHeight: '34px', padding: '6px 10px', resize: 'vertical' } });
    const caseACocher = h('input', { type: 'checkbox', checked: Boolean(valeurFiche) && cocheeAuDepart, disabled: !valeurFiche, on: { change: maj } });
    if (saisie) saisie.addEventListener('input', () => { const plein = saisie.value.trim() !== ''; caseACocher.disabled = !plein; caseACocher.checked = plein; maj(); });
    const texte = () => valeurFiche || (saisie ? saisie.value.trim() : '');
    const bloc = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
      h('label', { class: 'cb' }, caseACocher,
        h('span', { class: 'cb-texte' }, h('span', { class: 'cb-titre', texte: titre }), valeurFiche || !ecriture ? h('span', { class: 'cb-nom', texte: valeurFiche || '(vide)' }) : null)),
      saisie);
    return { bloc, texte, cochee: () => caseACocher.checked && texte() !== '', ecritIci: () => (saisie ? saisie.value.trim() : '') };
  }
  const textes = p.traitements || [];
  const coches = new Set(selection || [0, 1, 2, 3]);
  const traitements = [0, 1, 2, 3].map(i => element(`Traitement n°${i + 1}`, textes[i], coches.has(i), false)); // pas d'encart « Écrire ici… » sous les traitements (Danny, 06/12/2026)
  const autres1 = element('Autres', p.notes, true);   // 1re case « Autres » de la fiche
  const autres2 = element('Autres', p.autres, true);  // 2e case « Autres » de la fiche
  const elements = [...traitements, autres1, autres2];

  function lignes() { return elements.filter(e => e.cochee()).map(e => e.texte()); }
  function page() { return construireOrdonnance({ date: etat.reference, nom: p.nom, prenom: p.prenom, lignes: lignes() }); }
  function maj() { apercu.replaceChildren(page()); }
  maj();

  // Tout ce qui est écrit ici (traitements et « Autres ») est aussi enregistré dans la fiche santé (à l'impression ou à la fermeture),
  // seulement dans les cases encore vides de la fiche : un texte déjà présent n'est jamais écrasé.
  let enregistre = false;
  async function enregistrerAutres() {
    const ecrits = traitements.map(t => t.ecritIci()), n1 = autres1.ecritIci(), n2 = autres2.ecritIci();
    if (enregistre || (!n1 && !n2 && !ecrits.some(Boolean))) return;
    try {
      const { patient } = await get('/api/patients/' + patientId); // fiche à jour, pour ne rien écraser
      const donnees = { ...patient, traitements: [0, 1, 2, 3].map(i => (patient.traitements || [])[i] || '') };
      ecrits.forEach((t, i) => { if (t && !donnees.traitements[i].trim()) donnees.traitements[i] = t; });
      if (n1 && !(patient.notes || '').trim()) donnees.notes = n1;
      if (n2 && !(patient.autres || '').trim()) donnees.autres = n2;
      await put("/api/patients/" + patientId, donnees);
      enregistre = true;
      toast('Enregistré dans la fiche santé');
    } catch (e) { toast('Non enregistré dans la fiche santé : ' + e.message, true); }
  }

  let f = null;
  const actions = h('div', { class: 'ordonnance-actions' },
    h('button', { class: 'btn vert', type: 'button', texte: 'Imprimer / PDF', on: { click: async () => { await enregistrerAutres(); imprimer(page(), { pleinePage: true }); } } }),
    h('button', { class: 'btn blanc', type: 'button', texte: 'Fermer', on: { click: () => f.fermer() } }));
  f = fenetre({
    titre: `Ordonnance — ${p.nom} ${p.prenom}`, classe: 'ordonnance-fenetre',
    onFermer: () => { enregistrerAutres(); },
    corps: h('div', { class: 'ordonnance-zone' }, apercu,
      h('div', { class: 'ordonnance-cote' },
        h('p', { class: 'info-semaine', texte: 'Cochez les lignes à imprimer. Les « Autres » vides peuvent être écrits ici ; ils sont aussi enregistrés dans la fiche santé. La signature se fait à la main.' }),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } }, elements.map(e => e.bloc)),
        actions))
  });
}
