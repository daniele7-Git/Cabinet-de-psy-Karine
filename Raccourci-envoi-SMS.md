# Raccourci « Envoyer aux patients » (Mac du docteur)

Ce raccourci permet au bouton **Envoyer** de la page **Messages** d'envoyer **un SMS séparé à chaque patient coché**, depuis le numéro du docteur. Les patients ne voient pas les autres destinataires et les envois apparaissent dans la messagerie du docteur.

À faire **une seule fois**, sur le **Mac du docteur** (macOS 12 Monterey ou plus récent, application **Raccourcis**).

## Avant de commencer

1. Sur l'iPhone du docteur : **Réglages → Messages → Transfert de SMS**, puis activer le Mac. (Sans cela, le Mac ne peut pas envoyer de SMS classiques.)
2. Sur le Mac : ouvrir l'application **Messages** une première fois, avec le même identifiant Apple que l'iPhone.

## Créer le raccourci

1. Ouvrir l'application **Raccourcis**.
2. Cliquer sur **+** (nouveau raccourci).
3. En haut, donner **exactement** ce nom : `Envoyer aux patients`
4. Ajouter les actions suivantes, dans cet ordre (barre de recherche à droite) :
   1. **Obtenir un dictionnaire de** → « Entrée du raccourci ».
   2. **Obtenir la valeur du dictionnaire** → clé : `message` → nommer le résultat « Message » (touche **Variable**).
   3. **Obtenir la valeur du dictionnaire** → clé : `numeros`.
   4. **Répéter avec chaque élément** → sur le résultat de l'étape précédente.
   5. À l'intérieur de la boucle : **Envoyer le message** → contenu : la variable « Message » ; destinataire : **Élément répété**.
      - Dans cette action, cliquer sur la flèche et **désactiver « Afficher à l'exécution »** (sinon une fenêtre s'ouvre à chaque patient).
5. Dans les détails du raccourci (bouton **i**), cocher **Utiliser comme action rapide** si le Mac le propose. Fermer.

## Tester

Dans le site, page **Messages** : choisir un message, cocher **un seul patient** (par exemple le docteur lui-même, avec son propre numéro), cliquer sur **Envoyer**. Le Mac demande une fois l'autorisation d'ouvrir « Raccourcis » : accepter, puis cocher « Toujours autoriser ».

## En cas de problème

- **Rien ne se passe** : vérifier que le nom du raccourci est exactement `Envoyer aux patients` et que le site est ouvert sur le Mac (pas sur le PC).
- **« Message non envoyé »** : vérifier le Transfert de SMS sur l'iPhone et que l'iPhone est allumé, sur le même compte Apple.
- Sur le **PC Windows**, l'envoi n'est pas possible : le site l'indique par un message.
