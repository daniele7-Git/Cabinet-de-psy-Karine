import { h, euro } from '../dom.js';
import { get, post } from '../api.js';
import { page, toast, imprimer } from '../ui.js';
import { ouvrirFiche } from '../fiche.js';

let periode = 'semaine';

function tableImpression(titre, sousTitre, entetes, lignes, total, sansNoms) {
  const cols = entetes.filter(e => !(sansNoms && e.nom));
  return h('div', {},
    h('h1', { class: 'impr-titre', texte: titre }), h('p', { class: 'impr-sous', texte: sousTitre }),
    h('table', { class: 'tab' }, h('thead', {}, h('tr', {}, cols.map(c => h('th', { texte: c.lib })))),
      h('tbody', {}, lignes.map(l => h('tr', {}, cols.map(c => (c.noeud ? h('td', {}, c.noeud(l)) : h('td', { texte: c.val(l) }))))))),
    h('p', { class: 'total-bas', texte: total }));
}

export async function rendre(ctx) {
  const K = await get('/api/compta?periode=' + encodeURIComponent(periode));
  const selection = h('select', { class: 'entree', style: { width: '190px', fontFamily: 'var(--serif)', fontWeight: 'bold' }, 'aria-label': 'Période', on: { change: () => { periode = selection.value; ctx.rafraichir(); } } },
    K.options.map(o => h('option', { value: o.cle, texte: o.libelle, selected: o.cle === K.cle })));

  // Consultations en distanciel : date et lieu en italique.
  const separer = (elements) => elements.flatMap((e, i) => (i ? [', ', e] : [e]));
  const datesAffichees = (l) => separer((l.seances || []).map(s => (s.distanciel ? h('em', { texte: s.date }) : s.date)));
  const lieuxAffiches = (l) => (l.lieuxListe || []).flatMap((x, i) => (i ? [' / '] : []).concat(x.distanciel ? [h('em', { texte: x.libelle })] : [x.libelle]));

  async function enregistrerReglement(ligne, champ) {
    const v = champ.value.trim();
    if (!v) { toast('Saisissez la somme reçue.', true); return; }
    try { await post('/api/reglements', { patientId: ligne.patientId, montant: v }); toast('Règlement enregistré'); ctx.rafraichir(); } catch (e) { toast(e.message, true); }
  }
  const attente = K.attente.lignes.map(l => {
    const champ = h('input', { class: 'reglement', inputmode: 'decimal', 'aria-label': `Règlement de ${l.nom} ${l.prenom}`, placeholder: '0,00' });
    champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') enregistrerReglement(l, champ); });
    champ.addEventListener('blur', () => { if (champ.value.trim()) enregistrerReglement(l, champ); });
    return h('tr', {},
      h('td', {}, h('button', { class: 'lien-patient', type: 'button', texte: `${l.nom} ${l.prenom}`, on: { click: () => ouvrirFiche({ id: l.patientId, surEnregistre: ctx.rafraichir }) } })),
      h('td', {}, datesAffichees(l)), h('td', { class: 'c' }, lieuxAffiches(l)),
      h('td', { class: 'n montant-du', texte: euro(l.montant) }), h('td', { class: 'n' }, champ), h('td', { class: 'n montant-du', texte: euro(l.solde) }));
  });
  const tabAttente = h('table', { class: 'tab tab-attente' },
    h('thead', {}, h('tr', {}, h('th', { texte: 'Patient' }), h('th', { texte: 'Consultations' }), h('th', { class: 'c', texte: 'Lieu' }), h('th', { class: 'n', texte: 'Montant' }), h('th', { class: 'n', texte: 'Règlement' }), h('th', { class: 'n', texte: 'Solde' }))),
    h('tbody', {}, attente.length ? attente : h('tr', {}, h('td', { colspan: 6, class: 'vide-message', texte: 'Aucun règlement en attente.' }))));

  const regles = K.regles.lignes.map(l => h('tr', {},
    h('td', {}, h('span', { class: 'nom-gras', texte: l.nom }), ' ' + l.prenom), h('td', {}, datesAffichees(l)), h('td', {}, lieuxAffiches(l)), h('td', { class: 'n montant-regle', texte: euro(l.montant) })));
  const tabRegles = h('table', { class: 'tab' },
    h('thead', {}, h('tr', {}, h('th', { texte: 'Patient' }), h('th', { texte: 'Consultations' }), h('th', { texte: 'Lieu' }), h('th', { class: 'n', texte: 'Montant' }))),
    h('tbody', {}, regles.length ? regles : h('tr', {}, h('td', { colspan: 4, class: 'vide-message', texte: 'Aucune consultation réglée sur cette période.' }))));

  const impAttente = () => imprimer(tableImpression('Règlements en attente', K.periode.titre, [
    { lib: 'Patient', nom: true, val: l => `${l.nom} ${l.prenom}` }, { lib: 'Consultations', noeud: datesAffichees }, { lib: 'Lieu', noeud: lieuxAffiches },
    { lib: 'Montant', val: l => euro(l.montant) }, { lib: 'Solde', val: l => euro(l.solde) }], K.attente.lignes, `Total : ${euro(K.attente.total)}`, false));
  const impRegles = async () => {
    // Le PDF des sommes perçues est imprimé sans les noms des patients.
    imprimer(tableImpression('Sommes perçues', K.periode.titre, [
      { lib: 'Patient', nom: true, val: l => `${l.nom} ${l.prenom}` }, { lib: 'Consultations', noeud: datesAffichees }, { lib: 'Lieu', noeud: lieuxAffiches }, { lib: 'Montant', val: l => euro(l.montant) }], K.regles.lignes, `Total perçu : ${euro(K.regles.total)}`, true));
  };

  const carte = (titre, tableau, total, imp) => h('section', { class: 'carte compta-carte', 'aria-label': titre },
    h('div', { class: 'haut' }, h('h2', { texte: titre }), h('button', { class: 'btn vert petit', type: 'button', texte: 'Imprimer / Export PDF', on: { click: imp } })),
    h('div', { class: 'cadre-tableau' }, tableau), h('div', { class: 'total', texte: total }));

  return page({
    titre: 'Comptabilité', icone: 'euro', sousTitre: 'Règlements reçus et sommes restant à percevoir',
    actions: selection,
    contenu: h('div', { class: 'compta-corps' }, carte('Règlement en attente', tabAttente, `Total : ${euro(K.attente.total)}`, impAttente), carte('Consultations réglées', tabRegles, `Total perçu : ${euro(K.regles.total)}`, impRegles)),
    bas: null
  });
}
