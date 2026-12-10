// Page de connexion : première utilisation, connexion, mot de passe oublié (clé de secours).
import { h, monter } from './dom.js';
import { post } from './api.js';
import { fenetre, imprimer } from './ui.js';

let praticien = null;

export function ecranConnexion(racine, etat, { surOuvert }) {
  praticien = etat.praticien || null;
  const creation = etat.etat === 'creation';
  let mode = creation ? 'creation' : 'connexion';
  const msg = h('div', { class: 'msg-erreur', role: 'alert' });
  const entreeEmail = h('input', { class: 'entree', type: 'email', id: 'email', autocomplete: 'username', placeholder: 'nom@exemple.fr', value: etat.email || '', 'aria-label': 'Identifiant' });
  const entreeMdp = h('input', { class: 'entree', type: 'password', id: 'mdp', autocomplete: creation ? 'new-password' : 'current-password', placeholder: '••••••••', 'aria-label': 'Mot de passe' });
  const entreeConf = h('input', { class: 'entree', type: 'password', id: 'conf', autocomplete: 'new-password', 'aria-label': 'Confirmation du mot de passe' });
  // Case « Afficher » : montre ou masque le mot de passe (et sa confirmation à la création du compte).
  const caseAfficher = h('label', { class: 'cb afficher' }, h('input', { type: 'checkbox', id: 'afficher-mdp', on: { change: (e) => { const t = e.target.checked ? 'text' : 'password'; entreeMdp.type = t; entreeConf.type = t; } } }), 'Afficher');
  const bouton = h('button', { class: 'btn btn-connexion', type: 'submit', texte: creation ? 'Créer mon compte' : 'Se connecter' });
  if (etat.email) entreeEmail.readOnly = false;

  async function envoyer(e) {
    e.preventDefault();
    msg.textContent = '';
    bouton.disabled = true;
    try {
      if (creation) {
        const r = await post('/api/creer', { email: entreeEmail.value, motDePasse: entreeMdp.value, confirmation: entreeConf.value });
        montrerCleSecours(r.cleSecours, surOuvert);
      } else {
        await post('/api/connexion', { email: entreeEmail.value, motDePasse: entreeMdp.value });
        surOuvert();
      }
    } catch (err) {
      msg.textContent = err.message + (err.donnees && err.donnees.attente ? ` (${err.donnees.attente} s)` : '');
      entreeMdp.value = ''; entreeMdp.focus();
    } finally { bouton.disabled = false; }
  }

  const corps = [
    h('h1', { texte: creation ? 'Créer le compte' : 'Connexion' }),
    h('div', { class: 'filet' }),
    h('p', { class: 'sous', texte: creation ? 'Première utilisation : choisissez votre identifiant et votre mot de passe.' : 'Espace personnel du cabinet' }),
    h('label', { for: 'email', texte: 'Identifiant' }), entreeEmail,
    h('div', { class: 'ligne-mdp' }, h('label', { for: 'mdp', texte: 'Mot de passe' }), caseAfficher), entreeMdp,
    creation ? [h('label', { for: 'conf', texte: 'Confirmer le mot de passe' }), entreeConf, h('p', { class: 'mention', texte: '8 caractères au minimum. Choisissez une phrase facile à retenir.' })] : null,
    creation ? null : h('button', { class: 'oublie', type: 'button', texte: 'Mot de passe oublié →', on: { click: () => motDePasseOublie(surOuvert) } }),
    creation ? h('button', { class: 'oublie', type: 'button', texte: 'Importer une sauvegarde →', on: { click: () => importer(surOuvert) } }) : null,
    msg, bouton,
    h('p', { class: 'mention', texte: 'Accès réservé · données de santé confidentielles' }),
    etat.identifiantsDemo ? h('div', { class: 'aide-demo' }, h('b', { texte: 'Mode démonstration. ' }), `Identifiant : ${etat.identifiantsDemo.email} · mot de passe : ${etat.identifiantsDemo.motDePasse}`) : null
  ];
  monter(racine,
    // Scène de la maquette (fond, logo et devise) ; sur un écran étroit, le logo passe au-dessus de la carte.
    h('div', { class: 'connexion' }, h('div', { class: 'scene' },
      h('img', { class: 'logo', src: '/assets/logo-cabinet.png', alt: praticien ? praticien.cabinet + ', ' + praticien.titre : 'Cabinet' }),
      h('form', { class: 'carte-connexion', on: { submit: envoyer }, novalidate: true }, corps))));
  ajusterEchelle(racine);
  // Sur iPhone, pas de clavier ouvert d'office : il cacherait la moitié de la page.
  if (!window.matchMedia('(pointer: coarse)').matches) (etat.email ? entreeMdp : entreeEmail).focus();
}

function montrerCleSecours(cle, surOuvert) {
  const confirme = h('input', { type: 'checkbox', id: 'cle-notee' });
  const suite = h('button', { class: 'btn vert', type: 'button', texte: 'Continuer', disabled: true, on: { click: () => { f.fermer(); surOuvert(); } } });
  confirme.addEventListener('change', () => { suite.disabled = !confirme.checked; });
  const f = fenetre({
    titre: 'Votre clé de secours', fermable: false,
    corps: [
      h('p', { texte: 'Cette clé permet de retrouver vos données si vous oubliez le mot de passe. Elle ne sera plus jamais affichée.' }),
      h('div', { class: 'cle-secours', texte: cle }),
      h('p', { texte: 'Imprimez-la et rangez-la sous clé, loin de l\'iPhone.' }),
      h('label', { class: 'cb' }, confirme, 'J\'ai imprimé ou noté la clé et je l\'ai rangée en lieu sûr.')
    ],
    boutons: () => [
      h('button', { class: 'btn blanc', type: 'button', texte: 'Imprimer la clé', on: { click: () => imprimer(h('div', {}, h('h1', { class: 'impr-titre', texte: 'Cabinet du ' + ((praticien && praticien.titre) || 'Dr LAMBOULEY') + ' — clé de secours' }), h('p', { class: 'impr-sous', texte: 'À conserver sous clé. Elle permet de retrouver les données si le mot de passe est oublié.' }), h('div', { class: 'cle-secours', texte: cle }))) } }),
      suite
    ]
  });
}

function motDePasseOublie(surOuvert) {
  const cle = h('input', { class: 'entree', id: 'cle', autocomplete: 'off', placeholder: 'XXXX-XXXX-XXXX-XXXX-XXXX-XXXX' });
  const nouveau = h('input', { class: 'entree', id: 'nouveau', type: 'password', autocomplete: 'new-password' });
  const msg = h('div', { class: 'msg-erreur', role: 'alert' });
  const f = fenetre({ croix: true,
    titre: 'Mot de passe oublié',
    corps: [
      h('p', { texte: 'Saisissez la clé de secours imprimée à la création du compte, puis choisissez un nouveau mot de passe (8 caractères minimum).' }),
      h('div', { class: 'champ' }, h('label', { for: 'cle', texte: 'Clé de secours' }), cle),
      h('div', { class: 'champ' }, h('label', { for: 'nouveau', texte: 'Nouveau mot de passe' }), nouveau),
      msg
    ],
    boutons: (fermer) => [
      h('button', { class: 'btn vert', type: 'button', texte: 'Changer le mot de passe', on: { click: async () => {
        msg.textContent = '';
        try { await post('/api/secours', { cleSecours: cle.value, nouveauMotDePasse: nouveau.value }); fermer(); surOuvert(); } catch (err) { msg.textContent = err.message; }
      } } })
    ]
  });
  return f;
}

function importer(surOuvert) {
  const fichier = h('input', { class: 'entree', id: 'imp-fichier', type: 'file', accept: '.cabinet,application/octet-stream', style: { height: 'auto', padding: '8px' } });
  const mdpExport = h('input', { class: 'entree', id: 'imp-mdp-export', type: 'password', autocomplete: 'off' });
  const email = h('input', { class: 'entree', id: 'imp-email', type: 'email', autocomplete: 'username' });
  const mdp = h('input', { class: 'entree', id: 'imp-mdp', type: 'password', autocomplete: 'new-password' });
  const msg = h('div', { class: 'msg-erreur', role: 'alert' });
  fenetre({ croix: true,
    titre: 'Importer une sauvegarde',
    corps: [
      h('p', { texte: "Choisissez le fichier exporté depuis l'autre appareil (iPhone ou ordinateur), saisissez son mot de passe d'export, puis créez l'identifiant et le mot de passe de cet appareil." }),
      h('div', { class: 'champ' }, h('label', { for: 'imp-fichier', texte: "Fichier d'export (.cabinet)" }), fichier),
      h('div', { class: 'champ' }, h('label', { for: 'imp-mdp-export', texte: "Mot de passe d'export" }), mdpExport),
      h('div', { class: 'champ' }, h('label', { for: 'imp-email', texte: 'Identifiant de cet appareil (e-mail)' }), email),
      h('div', { class: 'champ' }, h('label', { for: 'imp-mdp', texte: 'Mot de passe de cet appareil (8 caractères minimum)' }), mdp),
      msg
    ],
    boutons: (fermer) => [
      h('button', { class: 'btn vert', type: 'button', texte: 'Importer', on: { click: async () => {
        msg.textContent = '';
        const f = fichier.files && fichier.files[0];
        if (!f) { msg.textContent = "Choisissez le fichier d'export."; return; }
        try {
          const contenu = await f.text();
          const r = await post('/api/import', { contenu, motDePasseExport: mdpExport.value, email: email.value, motDePasse: mdp.value });
          fermer(); montrerCleSecours(r.cleSecours, surOuvert);
        } catch (e) { msg.textContent = e.message; }
      } } })
    ]
  });
}

// La carte est dessinée pour une scène de 1567 px de large : on la met à l'échelle de la scène affichée.
function ajusterEchelle(racine) {
  const scene = racine.querySelector('.scene');
  if (!scene) return;
  const regler = () => { scene.style.setProperty('--echelle', String(scene.clientWidth / 1567)); };
  regler();
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(regler).observe(scene);
  else window.addEventListener('resize', regler);
}
