import { h } from '../dom.js';
import { get, post } from '../api.js';
import { page, toast, fenetre } from '../ui.js';
import { carteNotifications } from '../notifications.js';
import { creerEnvoi, champNumero } from '../envoi.js';

// Page « Messages » : message SMS (Indisponible → SMS) et bibliothèque de messages prédéfinis (déplacés des Réglages).
export async function rendre(ctx) {
  const SMS = await get('/api/reglages/sms');

  // ----- Message SMS (envoyé quand un patient est « Indisponible → SMS ») -----
  const texteSms = h('div', { class: 'sms-bloc', id: 'texte-sms', texte: SMS.message });
  const blocSms = h('section', { class: 'carte bloc-reglage' },
    h('h2', { texte: 'Message SMS' }),
    h('p', {}, 'Ci-dessous le contenu du message que vous enverrez au patient dès que vous cochez la case « ',
      h('s', { class: 'rdv-barre', title: 'Indisponible', texte: 'RDV' }), ' → SMS » de la page « Consultations du jour ».'),
    h('p', { class: 'ligne-numero-envoi' }, 'Le message sera envoyé depuis le ', champNumero(), '.'),
    texteSms,
    h('div', { class: 'rang' }, h('button', { class: 'btn vert petit', type: 'button', texte: 'Modifier', on: { click: () => {
      const zone = h('textarea', { class: 'entree', id: 'sms-message', rows: 9, maxlength: 600, style: { height: '220px', resize: 'vertical', lineHeight: '1.45' } });
      zone.value = texteSms.textContent;
      const compteur = h('div', { class: 'info-semaine', role: 'status' });
      const maj = () => { compteur.textContent = `${zone.value.length} / 600 caractères`; };
      zone.addEventListener('input', maj); maj();
      const msg = h('div', { class: 'msg-erreur', role: 'alert' });
      fenetre({ croix: true,
        titre: 'Changer le message', classe: 'modif-rdv',
        corps: [h('div', { class: 'champ' }, h('label', { for: 'sms-message', texte: 'Texte du SMS' }), zone), compteur, msg],
        boutons: (fermer) => [
          h('button', { class: 'btn vert', type: 'button', texte: 'Valider', on: { click: async () => {
            msg.textContent = '';
            try { const r = await post('/api/reglages/sms', { message: zone.value }); texteSms.textContent = r.message; fermer(); toast('Message enregistré'); } catch (e) { msg.textContent = e.message; }
          } } })
        ]
      });
    } } })));

  let blocNotif = null;
  const envoi = creerEnvoi({ surChoix: (id) => blocNotif && blocNotif.choisir(id) });
  blocNotif = await carteNotifications({ surEnvoyer: (message, categories) => envoi.afficher(message, categories) });

  return page({
    titre: 'Messages', sousTitre: 'Message SMS et bibliothèque de messages prédéfinis',
    contenu: h('div', { class: 'reglages-grille messages-grille' }, blocSms, blocNotif, envoi.panneau), bas: null
  });
}
