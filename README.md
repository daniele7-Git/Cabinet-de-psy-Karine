# Cabinet de psychiatrie & psychanalyse — Dr Karine LAMBOULEY

Application du cabinet de **Mme LAMBOULEY**, pour **iPhone** (iPhone 16). C'est une copie complète du logiciel du Dr Patrick LAMBOULEY (dépôt `Cabinet-de-psy`), avec les mêmes pages et les mêmes règles : agenda, consultations, patients, comptabilité, rétrospective, messages, ordonnances.

La différence : elle tourne **entièrement dans l'iPhone**, sans ordinateur ni serveur.

- On l'installe une fois depuis Safari (« Sur l'écran d'accueil ») : elle s'ouvre ensuite comme une application, **même sans réseau**.
- Les données des patients sont **chiffrées dans l'iPhone** (AES-256, même format que la version ordinateur) et **ne sont jamais envoyées sur Internet**. L'adresse web sert seulement à télécharger les pages de l'application.

Installation pas à pas : **[Installation-iPhone.md](Installation-iPhone.md)**.

## Ce qui change par rapport à la version du docteur

| | Docteur (ordinateur) | Madame (iPhone) |
|---|---|---|
| Où tourne le logiciel | serveur Node.js sur l'ordinateur | dans Safari, sur l'iPhone |
| Données | fichier chiffré sur l'ordinateur | base chiffrée dans l'iPhone |
| Sauvegardes automatiques | dossier `Cabinet-Sauvegardes` | dans l'iPhone, toutes les 30 minutes |
| Copie hors de l'appareil | clé USB / dossier choisi | **Paramètres → Faire une copie de secours** → Fichiers / iCloud Drive |
| Page de connexion | maquette du docteur | maquette de madame |
| En-tête d'ordonnance | image | texte, réglé dans `app/core/praticien.js` |

Une copie de secours faite sur l'iPhone s'importe sur un ordinateur (et inversement) : le chiffrement est identique.

## Nom, signature, ordonnance

Tout ce qui est propre à madame est dans **`app/core/praticien.js`** : nom, signature des SMS et des messages, devise, en-tête d'ordonnance (adresse, téléphone, n° RPPS, n° AM). Les champs encore vides apparaissent « à compléter » en rouge sur l'aperçu de l'ordonnance (jamais imprimés).

## Pour les développeurs

```
cd app
npm test                          # tests automatiques (aucune dépendance à installer)
node outils/servir-iphone.cjs     # construit l'application et l'ouvre sur http://127.0.0.1:4320 (démo : /?demo)
node outils/construire-iphone.cjs # construit seulement, dans app/dist-iphone/
```

Structure :

- `app/core` : règles métier **identiques** à celles du docteur (+ `praticien.js`) ;
- `app/public` : interface (les mêmes pages ; `iphone.css` pour l'écran du téléphone et la connexion de la maquette) ;
- `app/pwa` : ce qui remplace le serveur sur l'iPhone — `serveur-local.js` (mêmes routes que `server/app.js`), `coffre.js` (base chiffrée), `scrypt.js`, `stockage.js` (IndexedDB), `sw.js` (hors ligne) ;
- `app/outils` : construction et essai de l'application iPhone ;
- `app/server` : serveur de la version ordinateur (gardé : tests, et utilisation possible sur un Mac).

La publication est automatique : à chaque envoi sur la branche `main`, GitHub construit `app/dist-iphone` et le met en ligne sur GitHub Pages (`.github/workflows/iphone.yml`). L'application installée sur l'iPhone propose alors « Actualiser maintenant ».

### Reprendre une amélioration faite pour le docteur

Les fichiers de `app/core` et de `app/public/js` sont les mêmes que chez le docteur. Une modification faite dans `Cabinet-de-psy` se reprend ici avec Git :

```
git remote add docteur https://github.com/daniele7-Git/Cabinet-de-psy.git
git fetch docteur
git cherry-pick <commit>
```

Fichiers propres à madame à ne pas écraser : `core/praticien.js`, `public/iphone.css`, `public/assets/*`, `public/js/connexion.js`, `public/js/ordonnance.js`, `public/js/pages/reglages.js`, `public/js/api.js`.
