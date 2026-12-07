# Cabinet de psychiatrie — Dr Patrick LAMBOULEY

Site web **local** : il tourne sur l'ordinateur du cabinet, s'ouvre dans le navigateur à l'adresse `http://127.0.0.1:4317`, et **aucune donnée ne quitte l'ordinateur**.

Le cahier des charges complet est dans [Cahier-des-charges.md](Cahier-des-charges.md).

## Ce qu'il faut sur l'ordinateur

- **Node.js** (version 20 ou plus récente) : https://nodejs.org . Rien d'autre à installer.
  - Sur le **Mac du docteur (macOS Monterey)**, prendre la version **22 LTS** : la 24 ne fonctionne plus sur Monterey. Guide pas à pas : **Installation-Mac.md**.

## Lancer le site

| Ordinateur | Fichier à ouvrir en double-clic |
|---|---|
| Windows | `app\launch\Lancer-Cabinet.bat` |
| Mac | `app/launch/Lancer-Cabinet.command` |

Une fenêtre noire s'ouvre et le navigateur affiche le site. **Gardez la fenêtre noire ouverte** tant que vous travaillez ; fermez-la pour arrêter le site.

La **première fois**, le site demande de créer le compte (identifiant, mot de passe d'au moins 8 caractères). Il affiche alors une **clé de secours** : imprimez-la et rangez-la sous clé. Elle permet de retrouver les données si le mot de passe est oublié.

## Mises à jour

Quand les pages ont changé, une fenêtre « Pages mises à jour » propose **Actualiser maintenant** : cliquez dessus pour voir la dernière version sans rien perdre.

Quand le site a été mis à jour pendant qu'il tourne, une fenêtre « Mise à jour installée » apparaît. Cliquez sur **Redémarrer maintenant** : le site se relance tout seul (via le lanceur) et la page se recharge. Il faut ensuite se reconnecter.

## Mode démonstration

`Lancer-DEMO.bat` (ou `.command`) ouvre une copie séparée du site avec des patients **fictifs** (« DÉMO »). Ses données sont à part : elles ne touchent jamais aux vraies données. L'identifiant et le mot de passe de démonstration sont affichés sur la page de connexion.

## Où sont les données ?

- **Données** (chiffrées) : `%LOCALAPPDATA%\CabinetPsy` sous Windows, `~/Library/Application Support/CabinetPsy` sur Mac.
- **Sauvegardes** (chiffrées, toutes les 30 minutes) : dossier `Documents\Cabinet-Sauvegardes`. On garde tout pendant 7 jours, puis une sauvegarde par jour pendant 2 ans.
- Le dossier des sauvegardes se choisit dans **Paramètres**.

## Passer de Windows au Mac

1. Sur le premier ordinateur : **Paramètres → Exporter mes données**. Choisissez un mot de passe d'export et notez-le.
2. Copiez le fichier `.cabinet` obtenu sur l'autre ordinateur (clé USB, par exemple).
3. Sur l'autre ordinateur, lancez le site : à la première ouverture, choisissez **Importer une sauvegarde**, puis créez l'identifiant et le mot de passe de cet ordinateur.

L'import ne remplace jamais des données déjà présentes.

## Sécurité

- Le site n'écoute que sur `127.0.0.1` : il est invisible depuis le réseau.
- Données chiffrées (AES-256) ; la clé est protégée par le mot de passe et par la clé de secours.
- Verrouillage automatique après **30 minutes** sans activité par défaut, réglable de 5 minutes à 1 heure dans **Paramètres**.
- Cinq erreurs de mot de passe de suite : attente avant de réessayer.

## Pour les développeurs

```
cd app
npm test            # tests automatiques (aucune dépendance à installer)
node server/index.js --demo
```

Structure : `app/core` (règles métier, calendriers, calculs), `app/server` (serveur, base chiffrée, sauvegardes), `app/public` (interface), `app/tests`.

## Envoyer des messages aux patients (Mac du docteur)

Le bouton « Envoyer » de la page **Messages** envoie un SMS séparé à chaque patient coché grâce à un raccourci Apple à créer une fois : voir **Raccourci-envoi-SMS.md**.
