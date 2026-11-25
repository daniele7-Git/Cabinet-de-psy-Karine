# Cahier des charges — Cabinet de psychiatrie et psychanalyse

## Objectif et déploiement

- Application de bureau utilisée par une seule personne sur un seul ordinateur à la fois.
- Première version destinée à être évaluée sur Windows 11. Après validation, transfert des données et installation sur le Mac du docteur ; sa version de macOS reste à relever avant de figer la compatibilité.
- Fonctionnement hors ligne pour les fonctions métier et stockage local des données.
- Connexion locale avec verrouillage automatique après cinq minutes d’inactivité.
- À la connexion, une date de référence est établie et utilisée de façon cohérente dans toutes les sections, les vues hebdomadaires et les formulaires de rendez-vous.
- Dans le prototype sans authentification active, cette date est capturée au chargement ; elle sera prise après authentification dans la version complète.
- Internet utilisé seulement pour les fonctions qui le nécessitent, notamment la récupération du mot de passe et l’envoi de SMS.
- Sauvegarde locale automatique toutes les 30 minutes ; transfert Windows vers Mac par export puis restauration.

## Navigation

1. Connexion
2. Accueil
3. Agenda
4. Consultations du jour
5. Patients et fiche médicale
6. Comptabilité
7. Rétrospective hebdomadaire

## 1. Connexion

- Identifiant par adresse e-mail et mot de passe.
- Création du mot de passe à la première connexion.
- Verrouillage après cinq minutes sans activité ; déverrouillage par saisie du mot de passe.
- Récupération du mot de passe par e-mail, nécessitant Internet.

## 2. Accueil

- Résumé de la semaine : consultations, séances à distance, heures, date courante avec saint du jour, et événements. Les cartes de statistiques ne sont pas cliquables.
- La date suit l’horloge locale ; le nom du saint doit provenir d’un calendrier français embarqué pour rester disponible hors ligne.
- Présentation des rendez-vous du jour et des indicateurs du lendemain.
- Le lien « Voir les consultations du jour » ouvre la date du jour dans Consultations.
- « Règlements à percevoir » ouvre la liste des patients concernés et du montant dû avant leur séance du jour.
- Suppression du bloc de suivis de rétrospective à compléter.
- Jours fériés et vacances scolaires de la zone C ; présentation des patients à appeler pendant les vacances scolaires.

## 3. Agenda

- Vue hebdomadaire du lundi au samedi.
- Créneaux fixes de 20 minutes : lundi–vendredi de 07:00 à 22:00 ; samedi de 07:00 à 12:00.
- Navigation semaine précédente / cette semaine / semaine suivante. « Cette semaine » revient à la semaine contenant la date du jour.
- Ajout de rendez-vous sans sélection préalable d’un créneau dans la grille ; le rendez-vous concerne un patient existant ou nouveau.
- Déplacement et annulation des rendez-vous ; les rendez-vous annulés restent dans l’historique.
- Création de rendez-vous récurrents selon les jours habituels et la fréquence de séance à distance de la fiche patient.
- Les créances reportées apparaissent avec un astérisque rouge par consultation encore due.
- Les rendez-vous à distance portent la mention « (d) ».
- Jours fériés et vacances signalés sans bloquer automatiquement les créneaux.
- Pendant les vacances scolaires de la zone C, les colonnes des jours concernés ont un fond gris clair ; les rendez-vous habituels à distance sont affichés en vert.
- Le prototype embarque les périodes officielles de la zone C pour l’année scolaire 2026–2027 ; les calendriers des années suivantes devront être ajoutés pour continuer à fonctionner hors ligne.

## 4. Consultations du jour

Colonnes : **Heure, Nom, Prénom, Au cabinet, En distanciel, SMS, Absent, Réglé, À régler, Fiche patient**.

- Ouverture par défaut sur la date du jour ; boutons Lun–Sam pour changer de journée dans la semaine.
- Ajout d’une consultation à la journée sélectionnée, y compris pour un patient qui n’a pas encore de fiche.
- « Au cabinet », « En distanciel », « SMS » et « Absent » sont exclusifs : en cocher un bloque les autres. Le SMS envoie le texte validé au numéro du patient ; décocher SMS libère les autres choix.
- « Réglé » et « À régler » sont exclusifs. Les deux peuvent rester décochés tant que la consultation n’a pas eu lieu.
- Toute modification actualise immédiatement la Comptabilité et la Rétrospective.
- « Absent » n’est pas facturé. La distinction « Annulé » est conservée dans l’historique ; elle ne compte pas comme consultation honorée ni comme heure travaillée.
- Un astérisque indique une dette antérieure non réglée.
- Le lien vers la fiche patient revient à la même journée et à la même position dans la liste.

### Texte du SMS

Bonjour.
J’ai tenté de vous joindre aujourd’hui, dans la perspective de notre rendez-vous habituel prévu ce jour.
Je vous serais reconnaissant de bien vouloir me confirmer, par retour de message, si notre rendez-vous est bien maintenu.
Dans l’attente de votre retour.
Bien cordialement,

Patrick LAMBOULEY

## 5. Patients et fiche médicale

- Recherche par nom et prénom ; filtre A–Z sur la première lettre du nom.
- Tri par nom puis prénom.
- Patients archivés accessibles dans une liste dédiée, sans suppression de l’historique.
- « Nouveau patient » ouvre la fiche médicale ; le lien d’une ligne ouvre la fiche de ce patient.
- Champs de la maquette conservés : date de naissance, téléphone, e-mail, numéro de sécurité sociale, tarif, pathologie, traitement, notes, jours habituels, fréquence des séances à distance et arrêts maladie.
- La sous-section Pathologie comporte trois menus déroulants côte à côte sur toute la largeur de la fiche. La liste propose des catégories courantes de troubles mentaux, avec une option « autre » ; elle sert à la saisie et ne prétend pas couvrir toutes les situations ni établir un diagnostic.
- E-mail et numéro de sécurité sociale facultatifs ; les autres champs obligatoires.
- Le numéro de sécurité sociale se saisit dans 15 cases numériques individuelles (0–9), côte à côte sur une ligne avec séparations par groupes ; le cadre Notes est facultatif.
- Les jours habituels se sélectionnent par cases à cocher du lundi au samedi.
- La case « Zone C (en distanciel) » indique si le patient accepte d’être appelé à distance pendant les vacances scolaires de la zone C. Pendant ces vacances, son nom et son prénom apparaissent dans l’Agenda et les Consultations du jour uniquement si cette case et le jour habituel correspondant sont cochés ; sinon, ils restent masqués.
- La fréquence des séances à distance est un menu déroulant obligatoire : 1 semaine, 15 jours, 3 semaines ou 1 mois.
- Pas d’adresse postale ni de contact d’urgence.
- Modification explicite par « Modifier » puis « Enregistrer » ; confirmation avant fermeture si des changements ne sont pas enregistrés.
- Historique des quatre consultations les plus récentes, de la plus récente à la plus ancienne, avec règlements ; date de première consultation calculée depuis l’historique.
- Arrêt maladie : date de début et nombre de jours autorisés ; date de fin calculée automatiquement.

## 6. Comptabilité

- Périodes : cette semaine, semaine dernière, mois en cours et sélection d’un mois de l’année.
- Le tarif patient est appliqué sans exception.
- Le « Perçu net » est calculé comme le montant perçu multiplié par 0,33 ; l’affichage conserve deux décimales.
- La carte « Perçu net » porte la mention « Après taxes et charges » sous le montant.
- Un règlement peut couvrir partiellement ou totalement la somme due, et peut porter sur plusieurs consultations.
- Aucun moyen de paiement n’est enregistré.
- Une dette payée est comptabilisée dans la période du paiement, tout en gardant le lien avec les consultations d’origine.
- Le clic sur une ligne impayée permet de voir les consultations concernées et d’enregistrer un paiement.
- Impression des listes/synthèses et export PDF uniquement.
- Le cadre « Consultations réglées » affiche le résumé de la période : consultations, nombre en distanciel et heures.

## 7. Rétrospective hebdomadaire

- Synthèse de la semaine en cours, du lundi au samedi.
- Indicateurs : consultations, consultations honorées, heures prévues des consultations honorées, règlements reçus et sommes dues.
- Une dette reste visible dans la Comptabilité ; la case « À reporter » ajoute un astérisque dans l’Agenda et les Consultations de la semaine suivante.
- Les semaines passées restent modifiables.
- Impression de la synthèse et export PDF.

## Sécurité et protection des données

- Pas d’hébergement public de l’application et aucun accès entrant depuis Internet.
- Stockage local à protéger par chiffrement et contrôle d’accès ; verrouillage automatique après cinq minutes.
- Communications sortantes limitées aux fonctions explicitement nécessaires et chiffrées.
- Sauvegardes locales à protéger également ; export de transfert vers Mac à chiffrer.
- Prévoir un installateur signé et utiliser les protections antivirus du système.
- Les SMS nécessitent une passerelle externe et peuvent entraîner un coût. Le numéro du docteur fourni est destiné à être le numéro expéditeur ; aucun SMS n’est configuré ni envoyé à ce stade.

## Point de compatibilité à garder en vue

La version de macOS du docteur est à relever avant la livraison Mac. Si c’est Big Sur (macOS 11), Tauri peut définir cette version minimale, mais utilise le WebKit livré avec le système ; les mises à jour de ce composant dépendent des mises à jour macOS. La version récente d’Electron ne prend plus macOS 11 en charge. La compatibilité et l’état de sécurité du système seront donc vérifiés quand sa version sera connue.

## À confirmer au moment de l’implémentation

- Passerelle SMS et validation technique du numéro expéditeur.
- Dossier exact des sauvegardes et durée de conservation.
- Solution de récupération du mot de passe compatible avec le stockage local chiffré.
- Comportement détaillé de l’envoi SMS si le numéro du patient manque ou si la passerelle est indisponible.
