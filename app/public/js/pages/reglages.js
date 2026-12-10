import { h } from '../dom.js';
import { get, post, IPHONE } from '../api.js';
import { page, toast, fenetre } from '../ui.js';

// Enregistre le fichier. Sur iPhone, la feuille de partage propose « Enregistrer dans Fichiers » (iCloud Drive…), AirDrop ou Mail.
// Renvoie false si l'utilisateur a refermé la feuille de partage sans rien choisir.
async function telecharger(nom, contenu) {
  if (IPHONE && navigator.canShare) {
    const fichier = new File([contenu], nom, { type: 'application/octet-stream' });
    if (navigator.canShare({ files: [fichier] })) {
      try { await navigator.share({ files: [fichier], title: nom }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; }
    }
  }
  const url = URL.createObjectURL(new Blob([contenu], { type: 'application/octet-stream' }));
  const a = h('a', { href: url, download: nom }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  return true;
}

// Fenêtre « Exporter » : un fichier unique, chiffré avec un mot de passe d'export choisi ici.
function exporterDonnees(apres) {
  const mdp = h('input', { class: 'entree', type: 'password', id: 'mdp-export', autocomplete: 'new-password' });
  const msg = h('div', { class: 'msg-erreur', role: 'alert' });
  fenetre({ croix: true, titre: IPHONE ? 'Copie de secours' : 'Exporter les données',
    corps: [h('p', { texte: 'Choisissez un mot de passe d\'export (8 caractères minimum). Notez-le : il sera demandé pour restaurer.' }), h('div', { class: 'champ' }, h('label', { for: 'mdp-export', texte: 'Mot de passe d\'export' }), mdp), msg],
    boutons: (fermer) => [h('button', { class: 'btn vert', type: 'button', texte: IPHONE ? 'Enregistrer la copie' : 'Exporter', on: { click: async () => {
      msg.textContent = '';
      try {
        const r = await post('/api/export', { motDePasseExport: mdp.value });
        if (await telecharger(r.nom, r.contenu)) { fermer(); toast(IPHONE ? 'Copie de secours enregistrée' : 'Fichier d\'export téléchargé'); if (apres) apres(); }
      } catch (e) { msg.textContent = e.message; }
    } } })] });
}

// Durées proposées : de 5 minutes à 1 heure, de 5 en 5 (30 minutes par défaut).
const DUREES = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
function libelleDuree(m) { return m === 60 ? '1 heure' : m + ' minutes'; }
function texteVerrouillage(ms) { const m = Math.round(ms / 60000); return 'Le compte se verrouille après ' + libelleDuree(m) + ' sans activité' + (m === 30 ? ' (par défaut)' : '') + '. Vous pouvez sélectionner une autre durée ci-dessous.'; }
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

export async function rendre(ctx) {
  const B = await get('/api/sauvegardes');

  // ----- Sauvegardes -----
  let blocSauv;
  if (B.iphone) {
    // iPhone : copies automatiques dans l'iPhone, et copie de secours à enregistrer ailleurs (iCloud Drive).
    const jours = B.dernierExport ? Math.floor((Date.now() - B.dernierExport) / 86400000) : null;
    const quand = jours === null ? 'Aucune copie de secours enregistrée hors de l\'iPhone pour l\'instant.' : jours === 0 ? 'Dernière copie de secours : aujourd\'hui.' : `Dernière copie de secours : il y a ${pluriel(jours, 'jour')}.`;
    blocSauv = h('section', { class: 'carte bloc-reglage' },
      h('h2', { texte: 'Sauvegardes' }),
      h('p', { texte: `Vos données sont chiffrées dans cet iPhone. Une copie chiffrée y est faite automatiquement toutes les 30 minutes (${pluriel(B.liste.length, 'copie')} : toutes celles des 7 derniers jours, puis une par jour pendant 2 ans).` }),
      h('p', { texte: 'Si l\'iPhone est perdu, volé ou cassé, seule une copie de secours enregistrée ailleurs permet de tout retrouver. Faites-en une au moins une fois par semaine : « Enregistrer dans Fichiers », puis iCloud Drive.' }),
      h('p', { class: jours === null || jours >= 7 ? 'msg-erreur' : 'msg-ok', texte: quand }),
      h('div', { class: 'rang' }, h('button', { class: 'btn vert petit', type: 'button', texte: 'Faire une copie de secours', on: { click: () => exporterDonnees(ctx.rafraichir) } })));
  } else {
    // Ordinateur : le dossier est dans une case à remplir : on peut le déplacer ailleurs (chemin complet), puis « Valider ».
    const champDossier = h('input', { class: 'entree', id: 'dossier-sauvegardes', type: 'text', value: B.dossier, spellcheck: false, autocomplete: 'off', 'aria-label': 'Dossier des sauvegardes' });
    blocSauv = h('section', { class: 'carte bloc-reglage' },
      h('h2', { texte: 'Sauvegardes' }),
      h('p', { texte: 'Une sauvegarde chiffrée (illisible sans votre mot de passe) est faite automatiquement toutes les 30 minutes. Le site conserve toutes les sauvegardes des 7 derniers jours, puis une seule par jour pendant 2 ans.' }),
      h('div', { class: 'champ' },
        h('label', { for: 'dossier-sauvegardes', texte: 'Dossier des sauvegardes' }),
        champDossier),
      h('div', { class: 'rang' },
        h('button', { class: 'btn vert petit', type: 'button', texte: 'Valider', on: { click: async () => {
          try { const r = await post('/api/reglages/dossier-sauvegardes', { dossier: champDossier.value }); champDossier.value = r.dossier; toast('Dossier des sauvegardes enregistré'); } catch (e) { toast(e.message, true); }
        } } })));
  }

  // ----- Export -----
  const blocExport = h('section', { class: 'carte bloc-reglage' },
    h('h2', { texte: B.iphone ? 'Transfert vers un autre appareil' : 'Transfert vers un autre ordinateur' }),
    h('p', { texte: B.iphone
      ? 'La copie de secours sert aussi au transfert : sur le nouvel iPhone (ou sur un ordinateur), ouvrez l\'application la première fois et choisissez « Importer une sauvegarde ».'
      : 'L\'export crée un fichier unique, chiffré avec un mot de passe d\'export de votre choix. Sur l\'autre ordinateur, ouvrez le site la première fois et choisissez « Importer une sauvegarde ».' }),
    h('div', { class: 'rang' }, h('button', { class: 'btn vert petit', type: 'button', texte: 'Exporter mes données', on: { click: () => exporterDonnees(B.iphone ? ctx.rafraichir : null) } })));

  // ----- Mot de passe -----
  const MSG_REGLE_MDP = 'Veuillez saisir un mot de passe différent des trois derniers';
  const blocMdp = h('section', { class: 'carte bloc-reglage' },
    h('h2', { texte: 'Mot de passe' }),
    h('p', { texte: MSG_REGLE_MDP + ' (8 caractères minimum)' }),
    h('div', { class: 'rang' }, h('button', { class: 'btn vert petit', type: 'button', texte: 'Modifier', on: { click: () => {
      const ancien = h('input', { class: 'entree', id: 'mdp-ancien', type: 'password', autocomplete: 'current-password' });
      const nouveau = h('input', { class: 'entree', id: 'mdp-nouveau', type: 'password', autocomplete: 'new-password' });
      const msg = h('div', { class: 'msg-erreur', role: 'alert' });
      fenetre({ croix: true,
        titre: 'Changer le mot de passe', classe: 'modif-rdv',
        corps: [
          h('div', { class: 'champ' }, h('label', { for: 'mdp-ancien', texte: 'Mot de passe actuel' }), ancien),
          h('div', { class: 'champ' }, h('label', { for: 'mdp-nouveau', texte: 'Nouveau mot de passe' }), nouveau),
          h('p', { class: 'info-semaine', texte: MSG_REGLE_MDP + ' (8 caractères au minimum).' }), msg
        ],
        boutons: (fermer) => [
          h('button', { class: 'btn vert', type: 'button', texte: 'Changer', on: { click: async () => {
            msg.textContent = '';
            try { await post('/api/mot-de-passe', { ancien: ancien.value, nouveau: nouveau.value }); fermer(); toast('Mot de passe changé'); } catch (e) { msg.textContent = e.message; }
          } } })
        ]
      });
    } } })));

  // ----- Verrouillage de compte -----
  const choixDuree = h('select', { class: 'entree', id: 'duree-verrouillage', 'aria-label': 'Durée avant le verrouillage automatique' },
    DUREES.map(m => h('option', { value: String(m), texte: libelleDuree(m) + (m === 30 ? ' (par défaut)' : ''), selected: m === Math.round(ctx.etat.delaiVerrouillage / 60000) })));
  const validerDuree = h('button', { class: 'btn vert petit', type: 'button', texte: 'Valider', on: { click: async () => {
    try {
      const r = await post('/api/reglages/verrouillage', { minutes: Number(choixDuree.value) });
      ctx.etat.delaiVerrouillage = r.delaiVerrouillage;
      document.getElementById('texte-verrouillage').textContent = texteVerrouillage(r.delaiVerrouillage);
      toast('Durée de verrouillage : ' + libelleDuree(r.minutes));
    } catch (e) { toast(e.message, true); choixDuree.value = String(Math.round(ctx.etat.delaiVerrouillage / 60000)); }
  } } });
  const blocVerrouillage = h('section', { class: 'carte bloc-reglage' },
    h('h2', { texte: 'Verrouillage de compte' }),
    h('p', { id: 'texte-verrouillage', texte: texteVerrouillage(ctx.etat.delaiVerrouillage) }),
    h('div', { class: 'champ', style: { maxWidth: '320px', marginBottom: '10px' } },
      h('label', { for: 'duree-verrouillage', texte: 'Verrouillage automatique après' }), choixDuree),
    h('div', { class: 'rang' }, validerDuree));

  return page({
    titre: 'Paramètres', sousTitre: B.iphone ? 'Mot de passe, verrouillage, copies de secours' : 'Mot de passe, verrouillage, transfert et sauvegardes',
    contenu: h('div', { class: 'reglages-grille' }, blocMdp, blocVerrouillage, blocExport, blocSauv), bas: null
  });
}
