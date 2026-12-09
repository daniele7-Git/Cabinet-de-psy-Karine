// Fiche médicale : fenêtre de création et de modification d'un patient.
import { h } from './dom.js';
import { get, post, put } from './api.js';
import { fenetre, confirmer, toast } from './ui.js';
import { formaterTelephone, positionCurseur } from './format.js';

const PATHOLOGIES = [
  'Troubles dépressifs', 'Troubles bipolaires', 'Troubles anxieux ou liés à la peur', 'Troubles obsessionnels compulsifs et apparentés',
  'Troubles liés au stress ou à un traumatisme', 'Trouble de l\'adaptation', 'Troubles dissociatifs', 'Troubles à symptomatologie somatique',
  'Troubles des conduites alimentaires', 'Troubles du sommeil', 'Troubles de la personnalité', 'Troubles liés à l\'usage de substances ou comportements addictifs',
  'Troubles neurodéveloppementaux (dont TDAH, autisme)', 'Autre'
];
const JOURS = [['L', 'L.'], ['Ma', 'Ma.'], ['Me', 'Me.'], ['J', 'J.'], ['V', 'V.'], ['S', 'S.']];
const FREQUENCES = ['1 semaine', '15 jours', '3 semaines', '1 mois'];
const GROUPES_SECU = [1, 2, 2, 2, 3, 3, 2];
const TARIFS = []; for (let t = 30; t <= 150; t += 5) TARIFS.push(t);
const LIBELLE_STATUT = { cabinet: 'Cabinet', distanciel: 'Distanciel', indisponible: 'Indisponible → SMS' };

function champ(id, libelle, controle, extra = '') {
  return h('div', { class: 'champ ' + extra, 'data-champ': id }, h('label', { for: 'f-' + id, texte: libelle }), controle, h('div', { class: 'msg-erreur', 'data-msg': id }));
}

// Tableau n° n (0, 1, 2) de l'encart « Dernières consultations » : 3 consultations chacun.
function tableDernieres(dernieres, n) {
  const lignes = [0, 1, 2].map(k => dernieres[n * 3 + k]);
  return h('table', {}, h('thead', {}, h('tr', {}, ['DATE', 'LIEU', 'STATUT'].map(t => h('th', { texte: t })))),
    h('tbody', {}, lignes.map(l => l ? h('tr', {}, h('td', { class: 'nom-gras', texte: `${l.date.slice(8)}/${l.date.slice(5, 7)}/${l.date.slice(0, 4)}` }), h('td', { texte: LIBELLE_STATUT[l.lieu] || l.lieu }), h('td', { class: l.statut === 'Réglé' ? 'statut-regle' : (l.statut === 'En sus' ? 'statut-sus' : ''), texte: l.statut || '–' }))
      : h('tr', {}, h('td', { class: 'nom-gras', texte: '[JJ/MM/AAAA]' }), h('td', { class: 'tiret', texte: '–' }), h('td', { class: 'tiret', texte: '–' })))));
}

// Comptabilité : clic sur le nom du patient → uniquement l'encart « Dernières consultations » de sa fiche santé (Danny, 09/12/2026).
export async function ouvrirDernieresConsultations(id) {
  const r = await get('/api/patients/' + id);
  const p = r.patient;
  return fenetre({
    croix: true, classe: 'dernieres-seules', titre: `${p.nom} ${p.prenom}`,
    corps: h('div', {},
      h('div', { class: 'bloc-titre', texte: 'Dernières consultations' }),
      h('div', { class: 'bloc-corps' }, h('div', { class: 'dernieres' }, [0, 1, 2].map(n => tableDernieres(r.dernieres || [], n)))))
  });
}

export async function ouvrirFiche({ id, surEnregistre }) {
  let patient = { nom: '', prenom: '', tel: '', nss: '', mutuelle: '', email: '', jours: [], zoneC: false, tarif: 60, frequence: '1 semaine', pathologies: ['', '', ''], antecedents: '', traitements: ['', '', '', ''], autres: '', notes: '', archive: false };
  let dernieres = [];
  let idCourant = id;
  if (id) { const r = await get('/api/patients/' + id); patient = r.patient; dernieres = r.dernieres; }
  let modifie = false;
  const marquer = () => { modifie = true; };

  const entree = (idc, valeur, extra = {}) => h('input', { class: 'entree', id: 'f-' + idc, value: valeur || '', autocomplete: 'off', on: { input: marquer }, ...extra });

  // --- Identité ---
  const nom = entree('nom', patient.nom, { 'aria-required': 'true' });
  const prenom = entree('prenom', patient.prenom, { 'aria-required': 'true' });
  const tel = entree('tel', formaterTelephone(patient.tel), { placeholder: '06 12 34 56 78', inputmode: 'tel', maxlength: 14 });
  // Dès qu'un numéro est saisi, les chiffres sont groupés 2 par 2, séparés par un espace.
  tel.addEventListener('input', () => {
    const avant = tel.value.slice(0, tel.selectionStart || 0).replace(/D/g, '').length;
    const fin = (tel.selectionStart || 0) >= tel.value.length;
    tel.value = formaterTelephone(tel.value);
    const pos = fin ? tel.value.length : positionCurseur(tel.value, avant);
    tel.setSelectionRange(pos, pos);
  });
  const email = entree('email', patient.email, { type: 'email' });
  const mutuelle = (v) => h('label', { class: 'cb' }, h('input', { type: 'radio', name: 'mutuelle', value: v, checked: patient.mutuelle === v, on: { change: marquer } }), v === 'oui' ? 'Oui' : 'Non');
  const radiosMutuelle = [mutuelle('oui'), mutuelle('non')];

  // --- N° de Sécurité sociale : 15 cases groupées ---
  const cases = [];
  const groupe = h('div', { class: 'groupe-cases', role: 'group', 'aria-label': 'Numéro de Sécurité sociale, 15 caractères', id: 'f-nss' });
  const initial = String(patient.nss || '').replace(/\s/g, '').toUpperCase();
  let rang = 0;
  GROUPES_SECU.forEach((n, g) => {
    if (g) groupe.append(h('span', { class: 'sep-secu', 'aria-hidden': 'true' }));
    for (let i = 0; i < n; i++) {
      const pos = rang++;
      const c = h('input', { class: 'case-secu', maxlength: 1, inputmode: 'text', autocomplete: 'off', 'aria-label': `Numéro de Sécurité sociale, case ${pos + 1} sur 15`, value: initial[pos] || '' });
      c.addEventListener('input', () => {
        const autorise = pos === 6 ? /[0-9AB]/ : /[0-9]/;
        c.value = (c.value.toUpperCase().match(autorise) || [''])[0];
        marquer();
        if (c.value && pos < 14) cases[pos + 1].focus();
      });
      c.addEventListener('keydown', (e) => {
        if (e.key === 'Backspace' && !c.value && pos > 0) { cases[pos - 1].focus(); cases[pos - 1].value = ''; e.preventDefault(); marquer(); }
        else if (e.key === 'ArrowLeft' && pos > 0) cases[pos - 1].focus();
        else if (e.key === 'ArrowRight' && pos < 14) cases[pos + 1].focus();
      });
      c.addEventListener('paste', (e) => {
        e.preventDefault();
        const t = (e.clipboardData.getData('text') || '').replace(/\s/g, '').toUpperCase();
        cases.forEach((x, k) => { x.value = t[k] && (k === 6 ? /[0-9AB]/ : /[0-9]/).test(t[k]) ? t[k] : ''; });
        marquer();
      });
      c.addEventListener('focus', () => c.select());
      cases.push(c); groupe.append(c);
    }
  });

  // --- Consultation ---
  const jours = JOURS.map(([code, lib]) => h('label', { class: 'cb' }, h('input', { type: 'checkbox', name: 'jour', value: code, checked: patient.jours.includes(code), on: { change: marquer } }), lib));
  const zoneC = h('label', { class: 'cb' }, h('input', { type: 'checkbox', id: 'f-zonec', checked: patient.zoneC, on: { change: marquer } }), 'Zone C');
  const tarifListe = TARIFS.includes(Number(patient.tarif));
  const selTarif = h('select', { class: 'entree', id: 'f-tarif', on: { change: () => { autreTarif.hidden = selTarif.value !== 'autre'; marquer(); } } },
    TARIFS.map(t => h('option', { value: String(t), texte: t + ' €', selected: tarifListe && t === Number(patient.tarif) })), h('option', { value: 'autre', texte: 'Autre montant', selected: !tarifListe }));
  const autreTarif = h('input', { class: 'entree', id: 'f-tarif-autre', type: 'number', min: 1, max: 1000, step: '0.01', value: tarifListe ? '' : String(patient.tarif), 'aria-label': 'Autre montant en euros', hidden: tarifListe, on: { input: marquer } });
  const selDist = h('select', { class: 'entree', id: 'f-distanciel', on: { change: marquer } }, ['Aucun', ...FREQUENCES].map(f => h('option', { value: f === 'Aucun' ? '' : f, texte: f, selected: (f === 'Aucun' ? '' : f) === (patient.distanciel || '') })));
  const selFreq = h('select', { class: 'entree', id: 'f-frequence', on: { change: marquer } }, FREQUENCES.map(f => h('option', { value: f, texte: f, selected: f === patient.frequence })));
  // Heure des séances : créneaux de 20 minutes du cabinet (07:00 à 21:40) ; vide = premier créneau libre du jour.
  const CRENEAUX = []; for (let m = 7 * 60; m < 22 * 60; m += 20) CRENEAUX.push(String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'));
  const selHeure = h('select', { class: 'entree', id: 'f-heure', on: { change: marquer } }, h('option', { value: '', texte: 'Libre', selected: !patient.heure }), CRENEAUX.map(x => h('option', { value: x, texte: x, selected: x === patient.heure })));

  // --- Suivi thérapeutique ---
  const pathos = [0, 1, 2].map(i => {
    const valeur = patient.pathologies[i] || '';
    const connue = PATHOLOGIES.includes(valeur) || valeur === '';
    return h('select', { class: 'entree', id: 'f-patho' + i, 'aria-label': 'Pathologie ' + (i + 1), on: { change: marquer } },
      h('option', { value: '', texte: 'Sélectionner' }), PATHOLOGIES.map(p => h('option', { value: p, texte: p, selected: p === valeur })),
      connue ? null : h('option', { value: valeur, texte: valeur, selected: true }));
  });
  const traitements = [0, 1, 2, 3].map(i => entree('trait' + i, patient.traitements[i]));
  const notes = entree('notes', patient.notes);
  // Champ libre « Autres » à la place de l'ancien bouton « Imprimer Ordonnance » (l'ordonnance s'ouvre depuis Consultations du jour).
  const autres = entree('autres', patient.autres);
  // --- Arrêts ---
  const arretDate = entree('arret-date', patient.arretDate, { type: 'date' });
  const arretFrequence = entree('arret-frequence', patient.arretFrequence, { type: 'number', min: 1, max: 365, step: 1, inputmode: 'numeric', placeholder: 'Jours' });
  const arretFinDroits = entree('arret-fin', patient.arretFinDroits, { type: 'number', min: 0, max: 120, step: 1, inputmode: 'numeric', placeholder: 'Mois' });

  // --- Dernières consultations ---
  const blocDernieres = (n) => tableDernieres(dernieres, n);

  const valeurs = () => {
    const tarif = selTarif.value === 'autre' ? Number(autreTarif.value.replace(',', '.')) : Number(selTarif.value);
    return {
      nom: nom.value, prenom: prenom.value, tel: tel.value, nss: cases.map(c => c.value).join(''),
      mutuelle: (radiosMutuelle.map(l => l.querySelector('input')).find(i => i.checked) || {}).value || '',
      email: email.value, jours: jours.map(l => l.querySelector('input')).filter(i => i.checked).map(i => i.value),
      zoneC: zoneC.querySelector('input').checked, tarif, frequence: selFreq.value, heure: selHeure.value, distanciel: selDist.value,
      pathologies: pathos.map(p => p.value), traitements: traitements.map(t => t.value), notes: notes.value, autres: autres.value,
      arretDate: arretDate.value, arretFrequence: arretFrequence.value, arretFinDroits: arretFinDroits.value
    };
  };
  const effacerErreurs = () => { for (const e of boite.querySelectorAll('.erreur')) e.classList.remove('erreur'); for (const m of boite.querySelectorAll('[data-msg]')) m.textContent = ''; };
  const montrerErreurs = (erreurs) => {
    effacerErreurs();
    let premier = null;
    for (const e of erreurs) {
      const bloc = boite.querySelector(`[data-champ="${e.champ}"]`);
      if (bloc) { bloc.classList.add('erreur'); const m = bloc.querySelector('[data-msg]'); if (m) m.textContent = e.message; if (!premier) premier = bloc; }
    }
    if (premier) { const f = premier.querySelector('input, select'); if (f) f.focus(); }
  };

  async function enregistrer() {
    effacerErreurs();
    try {
      const r = idCourant ? await put('/api/patients/' + idCourant, valeurs()) : await post('/api/patients', valeurs());
      idCourant = r.patient.id; modifie = false; patient = r.patient;
      toast('Fiche enregistrée');
      if (surEnregistre) await surEnregistre(r.patient);
      return true;
    } catch (e) {
      if (e.erreurs && e.erreurs.length) { montrerErreurs(e.erreurs); toast('Complétez les champs en rouge.', true); } else toast(e.message, true);
      return false;
    }
  }
  async function fermerAvecControle() {
    if (modifie && !await confirmer('Fermer sans enregistrer ? Les changements seront perdus.', { oui: 'Fermer sans enregistrer', non: 'Revenir à la fiche', danger: true })) return;
    modifie = false; f.fermer();
  }

  // Titre « Fiche santé de NOM Prénom », y compris pour un nouveau patient (le nom s'écrit au fil de la saisie).
  const titreFiche = h('h2', { class: 'titre-fiche' });
  const majTitre = () => { const n = (nom.value.toUpperCase() + ' ' + prenom.value).trim(); titreFiche.textContent = 'Fiche santé de ' + (n || 'nouveau patient'); };
  nom.addEventListener('input', majTitre); prenom.addEventListener('input', majTitre); majTitre();
  const entete = h('div', {},
    titreFiche,
    h('p', { class: 'proto', texte: idCourant ? '' : 'Les champs marqués d\'une étoile sont obligatoires.' }),
    h('div', { class: 'boutons-fiche' },
      h('button', { class: 'btn enregistrer', type: 'button', texte: 'Enregistrer', on: { click: enregistrer } }),
      h('button', { class: 'btn blanc', type: 'button', texte: 'Fermer', on: { click: fermerAvecControle } })));

  const identite = h('div', {},
    h('div', { class: 'bloc-titre', texte: 'Identité' }),
    h('div', { class: 'bloc-corps' }, h('div', { class: 'grille-ident' },
      champ('nom', 'Nom *', nom), champ('prenom', 'Prénom *', prenom), champ('tel', 'Téléphone *', tel),
      champ('nss', 'N° Sécurité sociale *', groupe),
      champ('email', 'E-mail', email),
      champ('mutuelle', 'Mutuelle *', h('div', { style: { display: 'flex', gap: '18px', height: '34px', alignItems: 'center' } }, radiosMutuelle)))));
  const consultation = h('div', {},
    h('div', { class: 'bloc-titre', texte: 'Consultation' }),
    h('div', { class: 'bloc-corps' }, h('div', { class: 'grille-conso' },
      h('div', { class: 'champ jours-conso', 'data-champ': 'jours' }, h('span', { class: 'etiquette', texte: 'Jour(s) de consultation(s) *' }), h('div', { style: { display: 'flex', gap: '12px', flexWrap: 'wrap' }, role: 'group', 'aria-label': 'Jours de consultation' }, jours, zoneC), h('div', { class: 'msg-erreur', 'data-msg': 'jours' })),
      champ('tarif', 'Tarif de la consultation *', h('div', { style: { display: 'flex', gap: '6px' } }, selTarif, autreTarif)),
      champ('frequence', 'Fréquence *', selFreq),
      champ('heure', 'Heure', selHeure),
      champ('distanciel', 'En distanciel', selDist))));
  const suivi = h('div', {},
    h('div', { class: 'bloc-titre', texte: 'Suivi thérapeutique' }),
    h('div', { class: 'bloc-corps' }, h('div', { class: 'grille-suivi' },
      pathos.map((p, i) => champ('patho' + i, 'Pathologie ' + (i + 1), p)),
      traitements.slice(0, 3).map((t, i) => champ('trait' + i, 'Traitement ' + (i + 1), t)),
      champ('trait3', 'Traitement 4', traitements[3]),
      h('div', { class: 'champ' }, h('label', { for: 'f-notes', texte: 'Autres' }), notes),
      h('div', { class: 'champ' }, h('label', { for: 'f-autres', texte: 'Autres' }), autres))));
  const arrets = h('div', {},
    h('div', { class: 'bloc-titre', texte: 'Arrêts' }),
    h('div', { class: 'bloc-corps' }, h('div', { class: 'grille-arrets' },
      champ('arret-date', 'Date du 1er arrêt', arretDate, 'pleine-largeur'),
      champ('arret-frequence', 'Fréquence (en jours)', arretFrequence),
      champ('arret-fin', 'Fin des droits (en mois)', arretFinDroits))));
  const dern = h('div', {},
    h('div', { class: 'bloc-titre', texte: 'Dernières consultations' }),
    h('div', { class: 'bloc-corps' }, h('div', { class: 'dernieres' }, [0, 1, 2].map(blocDernieres))));
  const boite = h('div', {}, entete, h('div', { class: 'rangee-haut' }, identite, consultation), h('div', { class: 'rangee-haut rangee-suivi' }, suivi, arrets), dern);
  const f = fenetre({ titre: null, classe: 'fiche', corps: boite, fermable: false });
  f.voile.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); fermerAvecControle(); } });
  return f;
}
