'use strict';
// Messages prêts à envoyer aux patients, classés par catégorie.
// Les éléments entre crochets ([date], [heure], [XX]) sont complétés au moment de l'envoi.

const CATEGORIES = [
  {
    id: 'absence', titre: 'Absence du praticien', messages: [
      { id: 'absence-exceptionnelle', titre: 'Absence exceptionnelle', texte: `Bonjour,

Je vous informe que je serai exceptionnellement absent(e). Votre rendez-vous devra être reporté. Je reviendrai vers vous afin de convenir d'une nouvelle date.

Merci de votre compréhension.` },
      { id: 'absence-journee', titre: 'Absence pour la journée', texte: `Bonjour,

Je vous informe que je ne pourrai exceptionnellement pas assurer les consultations prévues aujourd'hui. Je vous contacterai afin de convenir d'une nouvelle date pour votre rendez-vous.

Merci de votre compréhension.` },
      { id: 'absence-prolongee', titre: 'Absence prolongée', texte: `Bonjour,

Je serai absent(e) du [date] au [date]. Je vous invite à prendre contact avec moi afin d'organiser votre prochain rendez-vous.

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
    id: 'annulation', titre: 'Annulation et modification de rendez-vous', messages: [
      { id: 'annulation-exceptionnelle', titre: 'Annulation exceptionnelle', texte: `Bonjour,

Je suis contraint(e) d'annuler votre rendez-vous du [date] à [heure]. Je vous invite à me contacter afin de convenir d'un nouveau créneau.

Merci de votre compréhension.` },
      { id: 'annulation-confirmation', titre: 'Confirmation d\'annulation', texte: `Bonjour,

J'ai bien pris en compte votre demande d'annulation. Votre rendez-vous du [date] à [heure] est annulé.` },
      { id: 'modification-rdv', titre: 'Modification de rendez-vous', texte: `Bonjour,

Je dois modifier votre rendez-vous initialement prévu le [date] à [heure]. Je vous invite à me contacter afin de convenir d'un nouvel horaire.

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
  },
  {
    id: 'rappel', titre: 'Informations et rappels aux patients', messages: [
      { id: 'rappel-rdv', titre: 'Rappel de rendez-vous', texte: `Bonjour,

Je vous rappelle votre rendez-vous prévu le [date] à [heure]. Je vous remercie de me prévenir en cas d'empêchement.` },
      { id: 'demande-confirmation', titre: 'Demande de confirmation', texte: `Bonjour,

Je vous remercie de bien vouloir me confirmer votre présence à votre rendez-vous du [date] à [heure].` },
      { id: 'patient-en-retard', titre: 'Patient en retard', texte: `Bonjour,

Je constate que vous n'êtes pas encore arrivé(e) pour votre rendez-vous. Pourriez-vous m'indiquer votre heure d'arrivée estimée ?` },
      { id: 'documents-a-apporter', titre: 'Documents à apporter', texte: `Bonjour,

Je vous rappelle de prévoir les documents nécessaires à votre consultation : carte Vitale, carte de mutuelle et éventuels examens médicaux.` }
    ]
  },
  {
    id: 'planifiees', titre: 'Absences planifiées', messages: [
      { id: 'conges-annuels', titre: 'Congés annuels', texte: `Bonjour,

Je serai en congés du [date] au [date]. Je reprendrai mon activité le [date].

Merci de votre compréhension.` },
      { id: 'formation', titre: 'Formation professionnelle', texte: `Bonjour,

Je serai exceptionnellement indisponible le [date] en raison d'une formation professionnelle. Je vous proposerai une nouvelle date pour votre rendez-vous.

Merci de votre compréhension.` },
      { id: 'raison-personnelle', titre: 'Absence pour raison personnelle', texte: `Bonjour,

Je serai exceptionnellement absent(e) le [date] pour raison personnelle. Je ne pourrai donc pas assurer les consultations prévues ce jour-là.

Je vous contacterai afin de reprogrammer votre rendez-vous.` }
    ]
  }
];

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
