import { h, euro } from '../dom.js';
import { get } from '../api.js';
import { page, toast, imprimer, fenetre } from '../ui.js';
import { ouvrirDernieresConsultations } from '../fiche.js';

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

  // Règlements en attente : colonnes « Règlement » et « Solde » retirées (Danny, 09/12/2026).
  const attente = K.attente.lignes.map(l => h('tr', {},
    h('td', {}, h('button', { class: 'lien-patient', type: 'button', texte: `${l.nom} ${l.prenom}`, on: { click: () => ouvrirDernieresConsultations(l.patientId).catch(e => toast(e.message, true)) } })),
    h('td', {}, datesAffichees(l)), h('td', { class: 'c' }, lieuxAffiches(l)),
    h('td', { class: 'n montant-du', texte: euro(l.montant) })));
  const tabAttente = h('table', { class: 'tab tab-attente' },
    h('thead', {}, h('tr', {}, h('th', { texte: 'Patient' }), h('th', { texte: 'Consultations' }), h('th', { class: 'c', texte: 'Lieu' }), h('th', { class: 'n', texte: 'Montant' }))),
    h('tbody', {}, attente.length ? attente : h('tr', {}, h('td', { colspan: 4, class: 'vide-message', texte: 'Aucun règlement en attente.' }))));

  // Consultations réglées : clic sur le nom → paiements reçus (date, montant, séances réglées, les plus anciennes d'abord) (Danny, 09/12/2026).
  const ouvrirPaiements = (l) => {
    const seance = (x) => h('li', {}, 'Séance du ', x.distanciel ? h('em', { texte: x.date }) : x.date, x.distanciel ? ' (en distanciel)' : '', ' : ', h('strong', { texte: euro(x.montant) }));
    const bloc = (p) => p.source === 'comptabilite'
      ? h('div', { class: 'paiement-recu' },
        h('p', {}, h('strong', { texte: `Le ${p.date}` }), ' : paiement reçu de ', h('strong', { class: 'montant-regle', texte: euro(p.montant) }), '.'),
        h('p', { class: 'paiement-note', texte: p.seances.length > 1 ? 'Ce montant a d’abord réglé les créances les plus anciennes :' : 'Ce montant a réglé la créance la plus ancienne :' }),
        h('ul', {}, p.seances.map(seance)))
      : h('div', { class: 'paiement-recu' },
        h('p', {}, h('strong', { texte: `Le ${p.date}` }), ' : paiement reçu de ', h('strong', { class: 'montant-regle', texte: euro(p.montant) }), ' (case « Réglé » cochée), pour la séance du jour.'));
    fenetre({
      croix: true, classe: 'paiements-patient', titre: `${l.nom} ${l.prenom} — Règlements reçus`,
      corps: [
        h('p', { class: 'paiement-periode', texte: K.periode.titre }),
        (l.paiements || []).map(bloc),
        h('p', { class: 'total-bas', texte: `Total reçu : ${euro(l.montant)}` })
      ]
    });
  };
  const regles = K.regles.lignes.map(l => h('tr', {},
    h('td', {}, h('button', { class: 'lien-patient', type: 'button', texte: `${l.nom} ${l.prenom}`, on: { click: () => ouvrirPaiements(l) } })), h('td', {}, datesAffichees(l)), h('td', {}, lieuxAffiches(l)), h('td', { class: 'n montant-regle', texte: euro(l.montant) })));
  const tabRegles = h('table', { class: 'tab' },
    h('thead', {}, h('tr', {}, h('th', { texte: 'Patient' }), h('th', { texte: 'Consultations' }), h('th', { texte: 'Lieu' }), h('th', { class: 'n', texte: 'Montant' }))),
    h('tbody', {}, regles.length ? regles : h('tr', {}, h('td', { colspan: 4, class: 'vide-message', texte: 'Aucune consultation réglée sur cette période.' }))));

  const impAttente = () => imprimer(tableImpression('Règlements en attente', K.periode.titre, [
    { lib: 'Patient', nom: true, val: l => `${l.nom} ${l.prenom}` }, { lib: 'Consultations', noeud: datesAffichees }, { lib: 'Lieu', noeud: lieuxAffiches },
    { lib: 'Montant', val: l => euro(l.montant) }], K.attente.lignes, `Total : ${euro(K.attente.total)}`, false));
  const impRegles = async () => {
    // Le PDF des sommes perçues est imprimé sans les noms des patients.
    imprimer(tableImpression('Sommes perçues', K.periode.titre, [
      { lib: 'Patient', nom: true, val: l => `${l.nom} ${l.prenom}` }, { lib: 'Consultations', noeud: datesAffichees }, { lib: 'Lieu', noeud: lieuxAffiches }, { lib: 'Montant', val: l => euro(l.montant) }], K.regles.lignes, `Total perçu : ${euro(K.regles.total)}`, true));
  };

  // aide : petit texte à gauche de la ligne Total (Danny, 09/12/2026).
  const carte = (titre, tableau, total, imp, aide) => h('section', { class: 'carte compta-carte', 'aria-label': titre },
    h('div', { class: 'haut' }, h('h2', { texte: titre }), h('button', { class: 'btn vert petit', type: 'button', texte: 'Imprimer / Export PDF', on: { click: imp } })),
    h('div', { class: 'cadre-tableau' }, tableau),
    h('div', { class: 'total' + (aide ? ' avec-aide' : '') }, aide ? h('span', { class: 'aide-total', texte: aide }) : null, h('span', { texte: total })));

  return page({
    titre: 'Comptabilité', icone: 'euro', sousTitre: 'Règlements reçus et sommes restant à percevoir',
    actions: selection,
    contenu: h('div', { class: 'compta-corps' }, carte('Règlement en attente', tabAttente, `Total : ${euro(K.attente.total)}`, impAttente, 'Cliquez sur le nom du patient pour voir ses dernières consultations.'), carte('Consultations réglées', tabRegles, `Total perçu : ${euro(K.regles.total)}`, impRegles, 'Cliquez sur le nom du patient pour voir le détail de ses paiements.')),
    bas: null
  });
}
