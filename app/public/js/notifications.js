import { h } from './dom.js';
import { get, post } from './api.js';
import { toast, fenetre } from './ui.js';

// Carte « Bibliothèque de messages prédéfinis pour retard, absence ou fermeture » (Réglages).
export async function carteNotifications({ surEnvoyer } = {}) {
  const N = await get('/api/notifications');
  const corps = h('div', { class: 'notif-liste' });
  const carte = h('section', { class: 'carte bloc-reglage bloc-notifications' },
    h('h2', { texte: 'Bibliothèque de messages prédéfinis pour retard, absence ou fermeture' }),
    corps);

  // Un seul menu déroulant : les messages, groupés par type (absence, retard, fermeture).
  let msgId = N.categories[0].messages[0].id;
  const menuMsg = h('select', { class: 'entree', id: 'notif-message', 'aria-label': 'Message à envoyer' });
  const apercuMsg = h('div', { class: 'sms-bloc', id: 'notif-apercu' });
  const tous = () => N.categories.flatMap(c => c.messages);
  const courant = () => tous().find(m => m.id === msgId);

  function dessiner() {
    menuMsg.replaceChildren(...N.categories.map(c => h('optgroup', { label: c.titre },
      c.messages.map(m => h('option', { value: m.id, texte: m.titre })))));
    menuMsg.value = msgId;
    apercuMsg.textContent = courant().texte;
    if (surEnvoyer) surEnvoyer(courant(), N.categories); // l'encart « Envoyer » suit le message choisi
  }
  menuMsg.addEventListener('change', () => { msgId = menuMsg.value; dessiner(); });
  corps.append(
    h('div', { class: 'champ', style: { maxWidth: '460px' } }, h('label', { for: 'notif-message', texte: 'Message' }), menuMsg),
    apercuMsg,
    h('div', { class: 'rang' },
      h('button', { class: 'btn vert petit', type: 'button', texte: 'Modifier', on: { click: () => modifier(courant()) } })));

  function modifier(m) {
    const zone = h('textarea', { class: 'entree', id: 'notif-texte', rows: 9, maxlength: N.max, style: { height: '240px', resize: 'vertical', lineHeight: '1.45' } });
    zone.value = m.texte;
    const compteur = h('div', { class: 'info-semaine', role: 'status' });
    const maj = () => { compteur.textContent = `${zone.value.length} / ${N.max} caractères`; };
    zone.addEventListener('input', maj); maj();
    const msg = h('div', { class: 'msg-erreur', role: 'alert' });
    fenetre({
      titre: m.titre, classe: 'modif-rdv',
      corps: [h('div', { class: 'champ' }, h('label', { for: 'notif-texte', texte: 'Texte du message' }), zone), compteur, msg],
      boutons: (fermer) => [
        h('button', { class: 'btn annuler', type: 'button', texte: 'Annuler', on: { click: fermer } }),
        h('button', { class: 'btn vert', type: 'button', texte: 'Valider', on: { click: async () => {
          msg.textContent = '';
          try { const r = await post('/api/notifications/' + m.id, { texte: zone.value }); m.texte = r.texte; m.modifie = r.modifie; fermer(); dessiner(); toast('Message enregistré'); } catch (e) { msg.textContent = e.message; }
        } } })
      ]
    });
  }

  carte.choisir = (id) => { msgId = id; dessiner(); };
  dessiner();
  return carte;
}
