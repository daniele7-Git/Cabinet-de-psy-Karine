'use strict';
// Messages prêts à envoyer aux patients, .
// Les éléments entre crochets ([date], [heure], [XX]) sont complétés au moment de l'envoi.

const CATEGORIES = [
  {
    id: 'absence', titre: 'Absence du praticien', messages: [
      { id: 'absence-exceptionnelle', titre: 'Absence exceptionnelle', texte: `Bonjour,

Je vous informe que je serai exceptionnellement absente. Votre rendez-vous devra être reporté. Je reviendrai vers vous afin de convenir d'une nouvelle date.

Merci de votre compréhension.` },
      { id: 'absence-journee', titre: 'Absence pour la journée', texte: `Bonjour,

Je vous informe que je ne pourrai exceptionnellement pas assurer les consultations prévues aujourd'hui. Je vous contacterai afin de convenir d'une nouvelle date pour votre rendez-vous.

Merci de votre compréhension.` },
      { id: 'absence-prolongee', titre: 'Absence prolongée', texte: `Bonjour,

Je serai absente du [date] au [date]. Je vous invite à prendre contact avec moi afin d'organiser votre prochain rendez-vous.

Merci de votre compréhension.` }
    ]
  },
  {
    id: 'retard', titre: 'Retard du praticien', messages: [
      { id: 'retard-leger', titre: 'Retard léger', texte: `Bonjour,

Je rencontre actuellement un léger retard dans mes consultations. Votre rendez-vous est maintenu, mais une attente supplémentaire est à prévoir.

Merci de votre patience.` },
      { id: 'retard-important', titre: 'Retard important', texte: `Bonjour,

Je vous informe que j'accuse actuellement un retard d'environ [XX] minutes. Je vous remercie pour votre patience et votre compréhension.` },
      { id: 'retard-journee', titre: 'Retard sur l\'ensemble de la journée', texte: `Bonjour,

En raison d'un imprévu, mes consultations de la journée connaissent un décalage. Votre rendez-vous est maintenu, mais votre prise en charge pourra être retardée.

Merci de votre compréhension.` }
    ]
  },
  {
    id: 'fermeture', titre: 'Fermeture exceptionnelle du cabinet', messages: [
      { id: 'fermeture-journee', titre: 'Fermeture pour la journée', texte: `Bonjour,

Je vous informe que mon cabinet sera exceptionnellement fermé le [date]. Les rendez-vous prévus ce jour devront être reprogrammés.

Je vous remercie de votre compréhension.` },
      { id: 'fermeture-plusieurs-jours', titre: 'Fermeture sur plusieurs jours', texte: `Bonjour,

Mon cabinet sera fermé du [date] au [date]. Je reprendrai mon activité à partir du [date].

Merci de votre compréhension.` }
    ]
  }
];

// Ordre d'affichage : retard, absence, fermeture.
const ORDRE = ['retard', 'absence', 'fermeture'];
CATEGORIES.sort((a, b) => ORDRE.indexOf(a.id) - ORDRE.indexOf(b.id));

// Chaque message se termine par la signature de la praticienne (core/praticien.js).
const SIGNATURE = '\n\n' + require('./praticien.js').SIGNATURE;
for (const c of CATEGORIES) for (const m of c.messages) m.texte += SIGNATURE;

const MAX_CARACTERES = 600;
function tousLesMessages() { return CATEGORIES.flatMap(c => c.messages.map(m => ({ ...m, categorie: c.id }))); }
function trouverMessage(id) { return tousLesMessages().find(m => m.id === id) || null; }

// Liste des catégories avec les textes modifiés par l'utilisateur (db.reglages.notifications).
function listeNotifications(modifies) {
  const mod = modifies || {};
  return CATEGORIES.map(c => ({
    id: c.id, titre: c.titre,
    messages: c.messages.map(m => ({ id: m.id, titre: m.titre, texte: mod[m.id] || m.texte, modifie: Boolean(mod[m.id]) }))
  }));
}

module.exports = { CATEGORIES, MAX_CARACTERES, tousLesMessages, trouverMessage, listeNotifications };
