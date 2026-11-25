# Audit du prototype — à reprendre

**Date : 17 novembre 2026**  
**Portée :** revue statique du prototype, sans modification du code pendant l’audit.

## État général

Le projet est une maquette d’interface, pas encore une application prête à gérer de vrais dossiers patients. Le contrôle syntaxique Node n’a signalé aucune erreur dans `app.js` ni dans les 14 scripts intégrés à `index.html`. L’application n’a pas été lancée et aucun test fonctionnel n’a été exécuté.

## Points bloquants avant un usage réel

1. **Les données sont principalement fictives et codées en dur.** Les indicateurs d’accueil, l’agenda, les consultations, la comptabilité et la rétrospective ne sont pas calculés depuis une source de données cohérente.
2. **Les formulaires ne réalisent pas les opérations annoncées.** Ajouter un patient, un rendez-vous ou un règlement affiche une confirmation simulée, sans créer ni mettre à jour l’enregistrement. Le bouton d’enregistrement de la fiche patient ne reprend pas les champs saisis.
3. **La sauvegarde est temporaire.** Quelques états sont gardés dans `sessionStorage`, mais il n’y a ni stockage durable fiable, ni sauvegarde automatique, ni restauration. Les données de session ne remplacent pas une base locale chiffrée.
4. **Les protections prévues ne sont pas implémentées.** Pas d’authentification réelle, de verrouillage automatique après cinq minutes, de chiffrement des données, ni de sauvegarde chiffrée.
5. **Les données affichées sont injectées avec `innerHTML`.** Les noms et autres valeurs saisies doivent être échappés ou rendus avec des API DOM sûres avant tout usage de données réelles.

## Défauts fonctionnels repérés

- **Consultations du jour :** changer de jour modifie le libellé, mais les mêmes rendez-vous fictifs restent affichés. Les cases de statut ne mettent pas réellement à jour la comptabilité ou la rétrospective.
- **Agenda :** la grille s’arrête à midi en semaine, alors que le cahier des charges prévoit 22 h. Les séances à distance ne respectent pas les fréquences de 15 jours, 3 semaines ou 1 mois. L’ajout, l’annulation et la conservation d’un historique complet ne sont pas réalisés.
- **Vacances Zone C :** le compteur estime les rendez-vous à partir des jours habituels et de l’option Zone C, au lieu de compter des rendez-vous datés. Les périodes sont codées pour 2026–2027 seulement.
- **Comptabilité :** changer de période ne recalcule pas les totaux ; enregistrer un règlement ne modifie pas les sommes dues. Le taux « Perçu net » a été modifié à 0,37 selon la demande, mais le cahier des charges mentionne encore 0,33.
- **Rétrospective :** les chiffres sont statiques et l’option « À reporter » ne modifie pas l’agenda.
- **Saint du jour :** seuls quelques jours ont un nom renseigné ; les autres affichent « Saint du jour ».

## Maintenabilité et compatibilité

- `app.js` et `index.html` contiennent des scripts et des images intégrées volumineux. Les fonctions sont souvent remplacées par des surcharges successives, ce qui complique le suivi et le débogage.
- Plusieurs règles CSS utilisent `:has()`. Leur prise en charge doit être vérifiée avec le navigateur et la version de macOS effectivement visés.
- Aucun test navigateur fonctionnel n’a été mené ; la revue effectuée est statique.

## Priorités de reprise

1. Définir un modèle de données et un stockage durable chiffré avec sauvegarde/restauration.
2. Rendre réels les ajouts et modifications de patients, rendez-vous et règlements.
3. Relier agenda, consultations, comptabilité et rétrospective à la même source de données.
4. Compléter les plages horaires, récurrences, annulations et calendriers de vacances.
5. Vérifier la sécurité des rendus et la compatibilité navigateur, puis ajouter des tests fonctionnels.

## Documentation à synchroniser

Le cahier des charges indique toujours un calcul du « Perçu net » à 0,33 ; l’interface actuelle affiche 0,37 à la demande de l’utilisateur. Cette règle doit être confirmée et alignée dans la documentation lors de la reprise.
