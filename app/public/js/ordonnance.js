// Ordonnance A4 : en-tête de la praticienne (core/praticien.js), date, patient, traitements cochés.
import { h } from './dom.js';
import { get, put } from './api.js';
import { fenetre, imprimer, toast } from './ui.js';

function dateOrdonnance(iso) { return `${iso.slice(8, 10)} / ${iso.slice(5, 7)} / ${iso.slice(0, 4)}`; }

// Construit la page. `lignes` = textes des traitements cochés, dans l'ordre de leur numéro, sans chiffre devant.
// Un champ encore vide dans core/praticien.js apparaît « à compléter » (en rouge à l'écran, jamais imprimé).
const aCompleter = (v, libelle) => (v ? h('span', { texte: v }) : h('span', { class: 'o-a-completer', texte: libelle + ' à compléter' }));
function entete(o) {
  const adresse = (o.adresse || []).filter(Boolean);
  return h('div', { class: 'o-entete o-entete-texte' },
    h('div', { class: 'o-nom', texte: o.entete }),
    o.mention ? h('div', { class: 'o-mention', texte: o.mention }) : null,
    h('div', { class: 'o-specialite', texte: o.specialite }),
    h('div', { class: 'o-trait' }),
    adresse.length ? adresse.map(l => h('div', { texte: l })) : h('div', {}, aCompleter('', 'Adresse')),
    h('div', { class: 'o-trait' }),
    h('div', { class: 'o-petit', texte: o.rendezVous }),
    h('div', {}, 'Tél. : ', aCompleter(o.telephone, 'Téléphone')));
}
function construireOrdonnance({ date, nom, prenom, lignes, praticien }) {
  const o = (praticien && praticien.ordonnance) || {};
  return h('div', { class: 'ordonnance' },
    entete(o),
    h('div', { class: 'o-date' }, h('div', { class: 'jour', texte: dateOrdonnance(date) }), h('div', {}, ' '), h('div', {}, ' '), h('div', {}, h('strong', { texte: nom }), ' ' + prenom)),
    h('div', { class: 'o-titre' }, h('span', { texte: 'Ordonnance' })),
    h('div', { class: 'o-traitements' }, h('ul', {}, lignes.map(l => h('li', { texte: l })))),
    h('div', { class: 'o-rpps o-numero' }, 'N° RPPS', h('br'), aCompleter(o.rpps, 'RPPS')),
    h('div', { class: 'o-am o-numero' }, 'N° AM : ', aCompleter(o.am, 'AM')));
}

export async function ouvrirOrdonnance(patientId, { selection } = {}) {
  let fiche, etat;
  try { [fiche, etat] = await Promise.all([get('/api/patients/' + patientId), get('/api/etat')]); } catch (e) { toast(e.message, true); return; }
  const p = fiche.patient;
  const apercu = h('div', { class: 'ordonnance-apercu' });

  // Une ligne de l'ordonnance : une case à cocher + son texte. Si le texte est vide dans la fiche santé,
  // un encart « Écrire ici… » permet de l'écrire directement ; dès qu'on écrit, la case se coche.
  function element(titre, texteFiche, cocheeAuDepart) {
    const valeurFiche = (texteFiche || '').trim();
    const saisie = valeurFiche ? null : h('textarea', { class: 'entree', rows: 1, placeholder: 'Écrire ici…', 'aria-label': `${titre} : texte pour cette ordonnance`, style: { height: '34px', minHeight: '34px', padding: '6px 10px', resize: 'vertical' } });
    const caseACocher = h('input', { type: 'checkbox', checked: Boolean(valeurFiche) && cocheeAuDepart, disabled: !valeurFiche, on: { change: maj } });
    if (saisie) saisie.addEventListener('input', () => { const plein = saisie.value.trim() !== ''; caseACocher.disabled = !plein; caseACocher.checked = plein; maj(); });
    const texte = () => valeurFiche || (saisie ? saisie.value.trim() : '');
    const bloc = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '6px' } },
      h('label', { class: 'cb' }, caseACocher,
        h('span', { class: 'cb-texte' }, h('span', { class: 'cb-titre', texte: titre }), valeurFiche ? h('span', { class: 'cb-nom', texte: valeurFiche }) : null)),
      saisie);
    return { bloc, texte, cochee: () => caseACocher.checked && texte() !== '', ecritIci: () => (saisie ? saisie.value.trim() : '') };
  }
  // Traitement n°1 à 4 : une case à remplir, pré-remplie avec le nom du traitement de la fiche, que le docteur peut modifier ici.
  function traitementModifiable(titre, texteFiche, cocheeAuDepart) {
    const valeurFiche = (texteFiche || '').trim();
    const champ = h('input', { class: 'entree', type: 'text', value: valeurFiche, placeholder: 'Nom du traitement', maxlength: 300, 'aria-label': `${titre} : nom du traitement`, style: { height: '32px', padding: '4px 10px' } });
    const caseACocher = h('input', { type: 'checkbox', checked: Boolean(valeurFiche) && cocheeAuDepart, disabled: !valeurFiche, on: { change: maj } });
    let avant = valeurFiche;
    champ.addEventListener('input', () => {
      const v = champ.value.trim();
      caseACocher.disabled = !v;
      if (!v) caseACocher.checked = false; else if (!avant) caseACocher.checked = true; // un traitement écrit dans une case vide se coche
      avant = v; maj();
    });
    const texte = () => champ.value.trim();
    const bloc = h('div', { style: { display: 'flex', flexDirection: 'column', gap: '4px' } },
      h('label', { class: 'cb' }, caseACocher, h('span', { class: 'cb-texte' }, h('span', { class: 'cb-titre', texte: titre }))),
      champ);
    return { bloc, texte, cochee: () => caseACocher.checked && texte() !== '', modifie: () => texte() !== valeurFiche };
  }
  const textes = p.traitements || [];
  const coches = new Set(selection || [0, 1, 2, 3]);
  const traitements = [0, 1, 2, 3].map(i => traitementModifiable(`Traitement n°${i + 1}`, textes[i], coches.has(i)));
  const autres1 = element('Autres', p.notes, true);   // 1re case « Autres » de la fiche
  const autres2 = element('Autres', p.autres, true);  // 2e case « Autres » de la fiche
  const elements = [...traitements, autres1, autres2];

  function lignes() { return elements.filter(e => e.cochee()).map(e => e.texte()); }
  function page() { return construireOrdonnance({ date: etat.reference, nom: p.nom, prenom: p.prenom, lignes: lignes(), praticien: etat.praticien }); }
  function maj() { apercu.replaceChildren(page()); }
  maj();

  // Enregistré dans la fiche santé (à l'impression ou à la fermeture) :
  //  - les traitements modifiés ici remplacent ceux de la fiche (le docteur les a changés volontairement) ;
  //  - les « Autres » écrits ici remplissent seulement les cases encore vides de la fiche.
  let enregistre = false;
  async function enregistrerAutres() {
    const n1 = autres1.ecritIci(), n2 = autres2.ecritIci();
    const changes = traitements.map(t => t.modifie());
    if (enregistre || (!n1 && !n2 && !changes.some(Boolean))) return;
    try {
      const { patient } = await get('/api/patients/' + patientId); // fiche à jour
      const donnees = { ...patient, traitements: [0, 1, 2, 3].map(i => (patient.traitements || [])[i] || '') };
      traitements.forEach((t, i) => { if (changes[i]) donnees.traitements[i] = t.texte(); });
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
        h('p', { class: 'info-semaine', texte: 'Cochez les lignes à imprimer. Les traitements peuvent être modifiés ici et les « Autres » vides écrits ici : tout est aussi enregistré dans la fiche santé. La signature se fait à la main.' }),
        h('div', { style: { display: 'flex', flexDirection: 'column', gap: '8px' } }, elements.map(e => e.bloc)),
        actions))
  });
}
