import { h } from '../dom.js';
import { get, post } from '../api.js';
import { page, toast, fenetre, confirmer } from '../ui.js';

function telecharger(nom, contenu) {
  const url = URL.createObjectURL(new Blob([contenu], { type: 'application/octet-stream' }));
  const a = h('a', { href: url, download: nom }); document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

// « cabinet-20261128-185447.enc » -> « 28/11/2026 à 18:54 »
function dateSauvegarde(nom) {
  const m = /^cabinet-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})/.exec(nom);
  return m ? `${m[3]}/${m[2]}/${m[1]} à ${m[4]}:${m[5]}` : nom;
}

// Durées proposées : de 5 minutes à 1 heure, de 5 en 5 (30 minutes par défaut).
const DUREES = [5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55, 60];
function libelleDuree(m) { return m === 60 ? '1 heure' : m + ' minutes'; }
function texteVerrouillage(ms) { return 'Le compte se verrouille tout seul après ' + libelleDuree(Math.round(ms / 60000)) + ' sans activité.'; }

export async function rendre(ctx) {
  const [B, SMS] = await Promise.all([get('/api/sauvegardes'), get('/api/reglages/sms')]);

  // ----- Sauvegardes -----
  const blocSauv = h('section', { class: 'carte bloc-reglage' },
    h('h2', { texte: 'Sauvegardes' }),
    h('p', { texte: `Une sauvegarde chiffrée est faite automatiquement toutes les 30 minutes dans le dossier « ${B.dossier} ». Toutes les sauvegardes des 7 derniers jours sont gardées, puis une par jour pendant 2 ans.` }),
    h('p', { texte: B.liste.length ? `Dernière sauvegarde : ${dateSauvegarde(B.liste[0])} (${B.liste.length} sauvegarde${B.liste.length > 1 ? 's' : ''} récentes)` : 'Aucune sauvegarde pour le moment.' }),
    h('div', { class: 'rang' }, h('button', { class: 'btn vert petit', type: 'button', texte: 'Sauvegarder maintenant', on: { click: async () => { try { const r = await post('/api/sauvegarde'); toast('Sauvegarde faite : ' + r.fichier); ctx.rafraichir(); } catch (e) { toast(e.message, true); } } } })));

  // ----- Export -----
  const blocExport = h('section', { class: 'carte bloc-reglage' },
    h('h2', { texte: 'Transfert vers un autre ordinateur' }),
    h('p', { texte: 'L\'export crée un fichier unique, chiffré avec un mot de passe d\'export de votre choix. Sur l\'autre ordinateur, ouvrez le site la première fois et choisissez « Importer une sauvegarde ».' }),
    h('div', { class: 'rang' }, h('button', { class: 'btn petit', type: 'button', texte: 'Exporter mes données', on: { click: () => {
      const mdp = h('input', { class: 'entree', type: 'password', id: 'mdp-export', autocomplete: 'new-password' });
      const msg = h('div', { class: 'msg-erreur', role: 'alert' });
      fenetre({ titre: 'Exporter les données', corps: [h('p', { texte: 'Choisissez un mot de passe d\'export (10 caractères minimum). Notez-le : il sera demandé pour restaurer.' }), h('div', { class: 'champ' }, h('label', { for: 'mdp-export', texte: 'Mot de passe d\'export' }), mdp), msg],
        boutons: (fermer) => [h('button', { class: 'btn annuler', type: 'button', texte: 'Annuler', on: { click: fermer } }), h('button', { class: 'btn vert', type: 'button', texte: 'Exporter', on: { click: async () => { try { const r = await post('/api/export', { motDePasseExport: mdp.value }); telecharger(r.nom, r.contenu); fermer(); toast('Fichier d\'export téléchargé'); } catch (e) { msg.textContent = e.message; } } } })] });
    } } })));

  // ----- Message SMS (envoyé quand un patient est « Indisponible → SMS ») -----
  const texteSms = h('div', { class: 'sms-bloc', id: 'texte-sms', texte: SMS.message });
  const blocSms = h('section', { class: 'carte bloc-reglage' },
    h('h2', { texte: 'Message SMS' }),
    h('p', { texte: 'Ce message est préparé quand une consultation est cochée « Indisponible → SMS ». Vous le vérifiez avant de l\'envoyer.' }),
    texteSms,
    h('div', { class: 'rang' }, h('button', { class: 'btn petit', type: 'button', texte: 'Changer le message', on: { click: () => {
      const zone = h('textarea', { class: 'entree', id: 'sms-message', rows: 9, maxlength: 600, style: { height: '220px', resize: 'vertical', lineHeight: '1.45' } });
      zone.value = texteSms.textContent;
      const compteur = h('div', { class: 'info-semaine', role: 'status' });
      const maj = () => { compteur.textContent = `${zone.value.length} / 600 caractères`; };
      zone.addEventListener('input', maj); maj();
      const msg = h('div', { class: 'msg-erreur', role: 'alert' });
      fenetre({
        titre: 'Changer le message', classe: 'modif-rdv',
        corps: [h('div', { class: 'champ' }, h('label', { for: 'sms-message', texte: 'Texte du SMS' }), zone), compteur, msg],
        boutons: (fermer) => [
          h('button', { class: 'btn annuler', type: 'button', texte: 'Annuler', on: { click: fermer } }),
          h('button', { class: 'btn vert', type: 'button', texte: 'Valider', on: { click: async () => {
            msg.textContent = '';
            try { const r = await post('/api/reglages/sms', { message: zone.value }); texteSms.textContent = r.message; fermer(); toast('Message enregistré'); } catch (e) { msg.textContent = e.message; }
          } } })
        ]
      });
    } } }),
      h('button', { class: 'btn blanc petit', type: 'button', texte: 'Rétablir le message d\'origine', on: { click: async () => {
        if (!await confirmer('Rétablir le message d\'origine ? Votre message actuel sera remplacé.', { oui: 'Confirmer' })) return;
        try { const r = await post('/api/reglages/sms', { message: SMS.defaut }); texteSms.textContent = r.message; toast('Message d\'origine rétabli'); } catch (e) { toast(e.message, true); }
      } } })));

  // ----- Mot de passe -----
  const blocMdp = h('section', { class: 'carte bloc-reglage' },
    h('h2', { texte: 'Mot de passe' }),
    h('p', { id: 'texte-verrouillage', texte: texteVerrouillage(ctx.etat.delaiVerrouillage) }),
    h('div', { class: 'champ', style: { maxWidth: '320px', marginBottom: '10px' } },
      h('label', { for: 'duree-verrouillage', texte: 'Verrouillage automatique après' }),
      (() => {
        const choix = h('select', { class: 'entree', id: 'duree-verrouillage', 'aria-label': 'Durée avant le verrouillage automatique' },
          DUREES.map(m => h('option', { value: String(m), texte: libelleDuree(m) + (m === 30 ? ' (par défaut)' : ''), selected: m === Math.round(ctx.etat.delaiVerrouillage / 60000) })));
        choix.addEventListener('change', async () => {
          try {
            const r = await post('/api/reglages/verrouillage', { minutes: Number(choix.value) });
            ctx.etat.delaiVerrouillage = r.delaiVerrouillage;
            document.getElementById('texte-verrouillage').textContent = texteVerrouillage(r.delaiVerrouillage);
            toast('Durée de verrouillage : ' + libelleDuree(r.minutes));
          } catch (e) { toast(e.message, true); choix.value = String(Math.round(ctx.etat.delaiVerrouillage / 60000)); }
        });
        return choix;
      })()),
    h('div', { class: 'rang' }, h('button', { class: 'btn petit', type: 'button', texte: 'Changer le mot de passe', on: { click: () => {
      const ancien = h('input', { class: 'entree', id: 'mdp-ancien', type: 'password', autocomplete: 'current-password' });
      const nouveau = h('input', { class: 'entree', id: 'mdp-nouveau', type: 'password', autocomplete: 'new-password' });
      const msg = h('div', { class: 'msg-erreur', role: 'alert' });
      fenetre({ titre: 'Changer le mot de passe', corps: [h('div', { class: 'champ' }, h('label', { for: 'mdp-ancien', texte: 'Mot de passe actuel' }), ancien), h('div', { class: 'champ' }, h('label', { for: 'mdp-nouveau', texte: 'Nouveau mot de passe (10 caractères minimum)' }), nouveau), msg],
        boutons: (fermer) => [h('button', { class: 'btn annuler', type: 'button', texte: 'Annuler', on: { click: fermer } }), h('button', { class: 'btn vert', type: 'button', texte: 'Changer', on: { click: async () => { try { await post('/api/mot-de-passe', { ancien: ancien.value, nouveau: nouveau.value }); fermer(); toast('Mot de passe changé'); } catch (e) { msg.textContent = e.message; } } } })] });
    } } })));

  return page({
    titre: 'Réglages', sousTitre: 'Message SMS, sauvegardes, transfert et mot de passe',
    contenu: h('div', { class: 'reglages-grille' }, blocSms, blocSauv, blocExport, blocMdp), bas: null
  });
}
