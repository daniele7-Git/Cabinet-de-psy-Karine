# Installer le site du cabinet sur le Mac du docteur

Mac concerné : **MacBook Pro (Retina, 15 pouces, mi-2015), macOS Monterey 12.7.6**.
À faire **une seule fois**. Compter 15 minutes.

## 1. Installer Node.js (le moteur du site)

1. Sur le Mac, ouvrir Safari et aller sur **https://nodejs.org/fr/download**.
2. Choisir la version **22 « LTS »** (et non la 24 : elle ne fonctionne plus sur macOS Monterey), au format **« macOS Installer (.pkg) »**.
3. Ouvrir le fichier téléchargé et suivre l'installation (Continuer → Accepter → Installer, avec le mot de passe du Mac).

## 2. Copier le site sur le Mac

1. Copier le fichier **`Cabinet-de-psy.zip`** sur le Mac (clé USB, ou envoi par e-mail / WeTransfer).
2. Double-cliquer dessus : un dossier **`Cabinet-de-psy`** apparaît.
3. Le glisser dans le dossier **Applications** (ou dans « Documents »). Ne plus le déplacer ensuite.

## 3. Premier lancement

1. Ouvrir le dossier `Cabinet-de-psy` → `app` → `launch`.
2. Faire un **clic droit** (ou Ctrl + clic) sur **`Lancer-Cabinet.command`** → **Ouvrir** → **Ouvrir**.
   - La première fois, macOS se méfie des fichiers venus d'Internet : le clic droit → Ouvrir permet de l'autoriser. Ensuite, un simple double-clic suffit.
3. Une fenêtre (Terminal) s'ouvre, puis le site s'affiche dans le navigateur à l'adresse **http://127.0.0.1:4317**.
   - **Garder la fenêtre Terminal ouverte** tant que le site est utilisé ; la fermer pour arrêter le site.
4. Si macOS demande l'accès au dossier **Documents** pour « Terminal » : répondre **OK** (c'est là que se rangent les sauvegardes chiffrées).

## 4. Créer le compte du docteur

1. Choisir l'identifiant et un mot de passe (8 caractères minimum).
2. Le site affiche une **clé de secours** : l'imprimer et la ranger sous clé. Elle permet de retrouver les données si le mot de passe est oublié.

Pour essayer sans rien risquer, `Lancer-DEMO.command` ouvre la version de démonstration (patients fictifs, données séparées).

## 5. Raccourci pour envoyer les SMS

Pour le bouton « Envoyer » de la page Messages : suivre le guide **`Raccourci-envoi-SMS.md`** (une seule fois, environ 10 minutes).

## Où sont les données sur le Mac ?

- Données chiffrées : `~/Library/Application Support/CabinetPsy`
- Sauvegardes chiffrées (toutes les 30 minutes) : `Documents/Cabinet-Sauvegardes`

## En cas de problème

- **« Node.js n'est pas installé sur ce Mac »** : refaire l'étape 1, puis relancer.
- **Le site ne s'ouvre pas** : vérifier que la fenêtre Terminal est ouverte, puis taper `http://127.0.0.1:4317` dans le navigateur.
- **« Le site est déjà ouvert »** : il tourne déjà ; la page s'ouvre toute seule.
