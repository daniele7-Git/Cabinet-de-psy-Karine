import { h } from './dom.js';
import { get, post } from './api.js';
import { toast, fenetre } from './ui.js';
import { jetons, remplir, libelleJeton, numeroInternational } from './modeles.js';

// Carte « Gestion de notifications aux patients » (Réglages).
export async function carteNotifications() {
  const N = await get('/api/notifications');
  const corps = h('div', { class: 'notif-liste' });
  const carte = h('section', { class: 'carte bloc-reglage bloc-notifications' },
    h('h2', { texte: 'Gestion de notifications aux patients' }),
    h('p', { texte: 'Choisissez la situation (absence, retard, annulation…), puis le message. Il peut être modifié, puis envoyé à un patient ou à tous les patients concernés (les éléments entre crochets sont à compléter avant l\'envoi).' }),
    corps);

  // Deux menus déroulants : la situation, puis le message de cette situation.
  let catId = N.categories[0].id, msgId = N.categories[0].messages[0].id;
  const menuCat = h('select', { class: 'entree', id: 'notif-categorie', 'aria-label': 'Situation' },
    N.categories.map(c => h('option', { value: c.id, texte: c.titre })));
  const menuMsg = h('select', { class: 'entree', id: 'notif-message', 'aria-label': 'Message à envoyer' });
  const apercuMsg = h('div', { class: 'sms-bloc', id: 'notif-apercu' });
  const courant = () => N.categories.find(c => c.id === catId).messages.find(m => m.id === msgId);

  function dessiner() {
    menuCat.value = catId;
    const cat = N.categories.find(c => c.id === catId);
    menuMsg.replaceChildren(...cat.messages.map(m => h('option', { value: m.id, texte: m.titre + (m.modifie ? ' (modifié)' : '') })));
    menuMsg.value = msgId;
    apercuMsg.textContent = courant().texte;
  }
  menuCat.addEventListener('change', () => { catId = menuCat.value; msgId = N.categories.find(c => c.id === catId).messages[0].id; dessiner(); });
  menuMsg.addEventListener('change', () => { msgId = menuMsg.value; dessiner(); });
  corps.append(
    h('div', { class: 'champ', style: { maxWidth: '460px' } }, h('label', { for: 'notif-categorie', texte: 'Situation' }), menuCat),
    h('div', { class: 'champ', style: { maxWidth: '460px' } }, h('label', { for: 'notif-message', texte: 'Message' }), menuMsg),
    apercuMsg,
    h('div', { class: 'rang' },
      h('button', { class: 'btn petit', type: 'button', texte: 'Modifier', on: { click: () => modifier(courant()) } }),
      h('button', { class: 'btn vert petit', type: 'button', texte: 'Envoyer', on: { click: () => envoyer(courant()) } })));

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

  async function envoyer(m) {
    const champs = jetons(m.texte).map((j, i, tous) => ({ jeton: j, entree: h('input', { class: 'entree', type: j.toLowerCase() === 'xx' ? 'number' : 'text', placeholder: j, 'aria-label': libelleJeton(j, i + 1, tous.length) }) }));
    const choix = h('select', { class: 'entree', id: 'notif-qui', 'aria-label': 'Patients concernés' },
      h('option', { value: 'jour', texte: 'Patients ayant un rendez-vous le jour choisi' }),
      h('option', { value: 'tous', texte: 'Tous les patients' }));
    const jour = h('input', { class: 'entree', type: 'date', id: 'notif-jour', value: new Date().toISOString().slice(0, 10) });
    const zoneListe = h('div', { class: 'notif-destinataires' });
    const apercu = h('div', { class: 'sms-bloc' });
    const msg = h('div', { class: 'msg-erreur', role: 'alert' });
    let destinataires = [];

    const texteFinal = () => remplir(m.texte, champs.map(c => c.entree.value));
    const lienPour = (tel) => `sms:${numeroInternational(tel)}&body=${encodeURIComponent(texteFinal())}`;

    function redessinerListe() {
      apercu.textContent = texteFinal();
      zoneListe.replaceChildren(...(destinataires.length ? destinataires.map(d => {
        const ok = numeroInternational(d.tel);
        return h('div', { class: 'notif-destinataire' },
          h('span', { texte: `${d.nom} ${d.prenom}` + (d.heure ? ` (${d.heure})` : '') + (ok ? '' : ' : numéro manquant ou invalide') }),
          ok ? h('a', { class: 'btn vert petit', href: lienPour(d.tel), role: 'button', style: { textDecoration: 'none' }, texte: 'Ouvrir Messages' }) : null);
      }) : [h('p', { class: 'info-semaine', texte: 'Aucun patient concerné.' })]));
    }
    async function charger() {
      msg.textContent = '';
      try {
        if (choix.value === 'tous') {
          const r = await get('/api/patients');
          destinataires = r.patients.map(p => ({ nom: p.nom, prenom: p.prenom, tel: p.tel }));
        } else {
          const r = await get('/api/consultations?date=' + encodeURIComponent(jour.value));
          destinataires = r.lignes.map(l => ({ nom: l.nom, prenom: l.prenom, tel: l.telephone, heure: l.heure }));
        }
      } catch (e) { destinataires = []; msg.textContent = e.message; }
      jour.disabled = choix.value === 'tous';
      redessinerListe();
    }
    choix.addEventListener('change', charger);
    jour.addEventListener('change', charger);
    champs.forEach(c => c.entree.addEventListener('input', redessinerListe));
    await charger();

    fenetre({
      titre: 'Envoyer : ' + m.titre, classe: 'modif-rdv',
      corps: [
        h('div', { class: 'champ' }, h('label', { for: 'notif-qui', texte: 'Destinataires' }), choix),
        h('div', { class: 'champ' }, h('label', { for: 'notif-jour', texte: 'Jour des rendez-vous' }), jour),
        champs.map((c, i) => h('div', { class: 'champ' }, h('label', { texte: libelleJeton(c.jeton, i + 1, champs.length) }), c.entree)),
        h('p', { class: 'info-semaine', texte: 'Message qui sera envoyé :' }), apercu,
        h('p', { class: 'info-semaine', texte: 'Un message s\'ouvre par patient dans l\'application Messages ; vérifiez-le puis envoyez-le.' }),
        zoneListe, msg
      ],
      boutons: (fermer) => [
        h('button', { class: 'btn blanc', type: 'button', texte: 'Copier le message', on: { click: async () => { try { await navigator.clipboard.writeText(texteFinal()); toast('Message copié'); } catch { toast('Copie impossible : sélectionnez le texte à la main.', true); } } } }),
        h('button', { class: 'btn', type: 'button', texte: 'Fermer', on: { click: fermer } })
      ]
    });
  }

  dessiner();
  return carte;
}
