import { h, s, decimal2 } from '../dom.js';
import { get, post } from '../api.js';
import { page, toast, fenetre } from '../ui.js';
import { ouvrirRendezVous } from '../rdv.js';
import { ouvrirFiche } from '../fiche.js';
import { ouvrirOrdonnance } from '../ordonnance.js';

let jourAffiche = null;


function numeroInternational(tel) {
  const c = String(tel || '').replace(/\D/g, '');
  return /^0[1-9]\d{8}$/.test(c) ? '+33' + c.slice(1) : null;
}

function iconeDossier() {
  return s('svg', { viewBox: '0 0 26 24', width: 26, height: 24, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linejoin': 'round', 'aria-hidden': 'true' }, s('path', { d: 'M2 5h8l2 3h12v12H2z' }), s('path', { d: 'M2 10h22' }));
}
function iconeCaducee() {
  return s('svg', { viewBox: '0 0 26 28', width: 24, height: 26, fill: 'none', stroke: 'currentColor', 'stroke-width': 1.8, 'stroke-linecap': 'round', 'aria-hidden': 'true' },
    s('path', { d: 'M13 3v23' }), s('path', { d: 'M13 3c-3 0-6 2-9 1 2 3 5 3 9 3M13 3c3 0 6 2 9 1-2 3-5 3-9 3' }), s('path', { d: 'M8 11c6 0 6 5 0 5s-1 5 5 5M18 11c-6 0-6 5 0 5' }));
}

// Le dimanche (jour fermé), on affiche le lundi suivant.
function jourDeTravail(iso) { const [y, m, d] = iso.split('-').map(Number); return (new Date(Date.UTC(y, m - 1, d)).getUTCDay() === 0) ? new Date(Date.UTC(y, m - 1, d + 1)).toISOString().slice(0, 10) : iso; }

// Le texte du SMS est celui des Réglages (« Message SMS »).
async function ouvrirSms(patient) {
  const numero = numeroInternational(patient.telephone);
  if (!numero) { toast('Numéro de téléphone manquant ou invalide : le SMS ne peut pas être préparé.', true); return; }
  let TEXTE_SMS;
  try { TEXTE_SMS = (await get('/api/reglages/sms')).message; } catch (e) { toast(e.message, true); return; }
  const lien = `sms:${numero}&body=${encodeURIComponent(TEXTE_SMS)}`;
  fenetre({
    croix: true,
    titre: `SMS à ${patient.nom} ${patient.prenom}`,
    corps: [
      h('p', { texte: `Numéro : ${patient.telephone}. Vérifiez le message, puis envoyez-le depuis l'application Messages.` }),
      h('div', { class: 'sms-bloc', texte: TEXTE_SMS }),
      h('p', { class: 'info-semaine', texte: 'Sur le Mac du docteur, « Envoyer » prépare le message avec le numéro. Ailleurs, recopiez le texte ci-dessus.' })
    ],
    boutons: () => [
      h('a', { class: 'btn vert', href: lien, role: 'button', style: { display: 'inline-flex', alignItems: 'center', textDecoration: 'none' }, texte: 'Envoyer' })
    ]
  });
}

// Rappel affiché quand on coche « Réglé » (Danny, 08/12/2026) ; « Ne plus afficher ce message » est mémorisé sur cet ordinateur.
const CLE_RAPPEL_PERCU = 'cabinet.rappelPercu.masque';
function rappelPercu() {
  try { if (localStorage.getItem(CLE_RAPPEL_PERCU) === '1') return; } catch { /* stockage indisponible */ }
  const caseMasquer = h('input', { type: 'checkbox', on: { change: (e) => { try { if (e.target.checked) localStorage.setItem(CLE_RAPPEL_PERCU, '1'); else localStorage.removeItem(CLE_RAPPEL_PERCU); } catch { /* stockage indisponible */ } } } });
  fenetre({
    croix: true, classe: 'rappel-percu',
    titre: 'Somme perçue',
    corps: [
      h('p', { class: 'rappel-percu-texte', texte: 'Veuillez notifier la somme perçue dans la colonne « Perçu € ».' }),
      h('label', { class: 'rappel-percu-masquer' }, caseMasquer, ' Ne plus afficher ce message')
    ]
  });
}

export async function rendre(ctx) {
  const ref = ctx.etat.reference;
  if (!jourAffiche) jourAffiche = jourDeTravail(ref);
  const C = await get('/api/consultations?date=' + jourAffiche);

  async function basculer(ligne, champ, valeur) {
    // « Réglé » / « En sus » suivent la même règle que « Au cabinet » / « En distanciel » : une seule case cochée,
    // cliquer sur l'autre bascule directement, recliquer sur la case cochée la décoche.
    const paiement = champ === 'regle' || champ === 'sus';
    const nouveau = paiement ? (ligne.paiement === champ ? null : champ) : (ligne.presence === valeur ? null : valeur);
    try {
      await post('/api/statut', { rdvId: ligne.rdvId, champ: paiement ? 'paiement' : champ, valeur: nouveau });
      await ctx.rafraichir();
      if (champ === 'presence' && nouveau === 'indisponible') ouvrirSms(ligne);
      if (champ === 'regle' && nouveau === 'regle') rappelPercu();
    } catch (e) { toast(e.message, true); ctx.rafraichir(); }
  }
  const rond = (ligne, champ, valeur, libelle, desactive) => h('input', {
    type: 'checkbox', class: 'rond', 'aria-label': `${libelle} — ${ligne.nom} ${ligne.prenom}`,
    checked: (champ === 'presence' ? ligne.presence === valeur : Boolean(ligne[champ])), disabled: desactive,
    on: { click: (e) => { e.preventDefault(); basculer(ligne, champ, valeur); } }
  });

  // Arrêt : liste des dates du jour de la consultation jusqu'à J + 2 mois, affichées JJ/MM.
  const datesArret = (debut, fin) => {
    const liste = [];
    for (let d = new Date(debut + 'T12:00:00Z'); d.toISOString().slice(0, 10) <= fin; d.setUTCDate(d.getUTCDate() + 1)) liste.push(d.toISOString().slice(0, 10));
    return liste;
  };
  const jjmm = (iso) => iso.slice(8, 10) + '/' + iso.slice(5, 7);
  const caseArret = (l) => h('select', {
    class: 'entree arret-date', 'aria-label': `Arrêt — ${l.nom} ${l.prenom}`, title: l.arret ? 'Arrêt jusqu\'au ' + jjmm(l.arret) : 'Aucun arrêt',
    on: { change: async (e) => { try { await post('/api/statut', { rdvId: l.rdvId, champ: 'arret', valeur: e.target.value || null }); await ctx.rafraichir(); } catch (err) { toast(err.message, true); ctx.rafraichir(); } } }
  }, h('option', { value: '', texte: '—', selected: !l.arret }), datesArret(C.date, l.arretMax || C.date).map(d => h('option', { value: d, texte: jjmm(d), selected: d === l.arret })));

  // « Perçu € » : somme reçue pour la consultation, saisie par le docteur ; le Solde (en séances) se recalcule aussitôt.
  const casePercu = (l) => {
    const champ = h('input', { class: 'entree percu', type: 'text', inputmode: 'decimal', placeholder: '—', value: l.percu == null ? '' : String(l.percu).replace('.', ','), 'aria-label': `Somme perçue en euros — ${l.nom} ${l.prenom}` });
    let envoye = champ.value;
    const envoyer = async () => {
      const v = champ.value.trim();
      if (v === envoye) return;
      envoye = v;
      try { await post('/api/statut', { rdvId: l.rdvId, champ: 'percu', valeur: v === '' ? null : v }); await ctx.rafraichir(); } catch (e) { toast(e.message, true); ctx.rafraichir(); }
    };
    champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); envoyer(); } });
    champ.addEventListener('change', envoyer);
    return champ;
  };

  const corps = C.lignes.map((l) => {
    const indispo = l.presence === 'indisponible';
    const honore = l.presence === 'cabinet' || l.presence === 'distanciel';
    return h('tr', {},
      h('td', { class: 'nom-gras', texte: l.heure }),
      h('td', {}, h('span', { class: 'nom-gras', texte: l.nom })),
      h('td', { texte: l.prenom, title: l.prenom }),
      h('td', { class: 'c' }, rond(l, 'presence', 'cabinet', 'Au cabinet', indispo)),
      h('td', { class: 'c' }, rond(l, 'presence', 'distanciel', 'En distanciel', indispo)),
      h('td', { class: 'c' }, rond(l, 'presence', 'indisponible', 'Indisponible → SMS', false)),
      h('td', { class: 'c' }, caseArret(l)),
      h('td', { class: 'c' }, rond(l, 'regle', true, 'Réglé', false)),
      h('td', { class: 'c' }, rond(l, 'sus', true, 'En sus', false)),
      h('td', { class: 'c' }, casePercu(l)),
      h('td', { class: 'c solde-seances', texte: l.solde ? decimal2(l.solde) : '' }),
      h('td', { class: 'c' }, h('button', { class: 'btn lien', type: 'button', title: 'Ouvrir la fiche médicale', 'aria-label': `Dossier de ${l.nom} ${l.prenom}`, on: { click: () => ouvrirFiche({ id: l.patientId, surEnregistre: ctx.rafraichir }) } }, iconeDossier())),
      h('td', { class: 'c' }, h('button', { class: 'btn lien', type: 'button', title: 'Ordonnance', 'aria-label': `Ordonnance de ${l.nom} ${l.prenom}`, on: { click: () => ouvrirOrdonnance(l.patientId) } }, iconeCaducee())));
  });
  const tableau = h('table', { class: 'tab consult' },
    h('thead', {}, h('tr', {}, ['HEURE', 'NOM', 'PRÉNOM'].map(t => h('th', { texte: t })), ['Au cabinet', 'En distanciel', 'Indisponible → SMS', 'Arrêt', 'Réglé', 'En sus', 'Perçu €', 'Solde', 'Dossier', 'Prescription'].map(t => t === 'Indisponible → SMS'
      // Titre « RDV barré → SMS » : le rendez-vous est annulé et un SMS est envoyé au patient.
      ? h('th', { class: 'c', title: 'Indisponible → SMS', 'aria-label': 'Indisponible → SMS' }, h('s', { class: 'rdv-barre', texte: 'RDV' }), ' → SMS')
      : h('th', { class: 'c', texte: t })))),
    h('tbody', {}, corps.length ? corps : h('tr', {}, h('td', { colspan: 13, class: 'vide-message', texte: 'Aucune consultation ce jour.' }))));

  const boutons = h('div', { class: 'ligne-outils compact' },
    h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' }, role: 'group', 'aria-label': 'Jour de la semaine' }, C.boutonsJours.map(b => h('button', { class: 'pastille' + (b.actif ? ' actif' : ''), type: 'button', 'aria-pressed': b.actif ? 'true' : 'false', texte: b.libelle, on: { click: () => { jourAffiche = b.date; ctx.rafraichir(); } } }))),
    h('label', { class: 'aller-date' }, 'Aller au ', h('input', { class: 'entree', type: 'date', value: C.date, 'aria-label': 'Aller à une date', on: { change: (e) => { if (e.target.value) { jourAffiche = e.target.value; ctx.rafraichir(); } } } })),
    h('button', { class: 'btn vert nette', type: 'button', texte: '+ Consultation', on: { click: () => ouvrirRendezVous({ date: C.date, surCree: ctx.rafraichir }) } }));

  return page({
    titre: C.titre, icone: 'liste', sousTitre: C.sousTitre,
    contenu: [boutons, h('div', { class: 'cadre-tableau' }, tableau)],
    // Légende de la colonne « Solde » (Danny, 09/12/2026).
    bas: h('div', {},
      h('p', { class: 'aide-solde', texte: '« Solde » : nombre de consultations que le patient doit à ce jour.' }),
      h('p', { class: 'aide-solde' }, '« ', h('s', { class: 'rdv-barre', texte: 'RDV' }), ' → SMS » : case cochée = envoi d’un SMS au patient absent au RDV.'))
  });
}
