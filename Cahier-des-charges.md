# Cahier des charges — Cabinet de psychiatrie et psychanalyse

> **Installation de Mme LAMBOULEY (iPhone) :** ce cahier des charges est celui du logiciel du docteur, repris tel quel. Pour l'iPhone, le site local (sections 1 et suivantes : serveur, lanceur, dossier de sauvegardes) est remplacé par une application installée depuis Safari, dont les données restent chiffrées dans l'iPhone : voir README.md et Installation-iPhone.md.

**Cabinet du Dr Patrick LAMBOULEY — Psychiatrie · Psychanalyse**

> **Règle décidée par Danny le 26/11/2026 :** quand une maquette contredit l'ancien cahier des charges, **c'est la maquette qui gagne**.
>
> **Ordre de priorité :**
> 1. les décisions de Danny (section 1) ;
> 2. les maquettes ;
> 3. le reste de ce document.
>
> Les points qu'aucune image ne règle sont regroupés en **section 13 « Points encore ouverts »**. Ils ne seront pas codés avant d'avoir reçu une réponse.

---

## 1. Décisions de base

- **Site web local, pas une application de bureau.** Pas d'Electron, pas d'installateur à signer. Un lanceur double-clic (`.bat` sur Windows, `.command` sur Mac) démarre un petit serveur local et ouvre le navigateur sur `http://localhost:…`.
- **Aucun accès depuis Internet.** Le serveur n'écoute que sur `127.0.0.1`. Pas d'hébergement public, pas d'hébergeur de données de santé (HDS) : aucune donnée de santé ne quitte l'ordinateur.
- **Fonctionnement hors ligne** pour toutes les fonctions métier. Internet n'est utile que pour les liens « Actualités » et, plus tard, l'envoi de SMS.
- **Ordinateurs :** première version sur Windows 11. Ensuite, transfert sur le Mac du docteur par un export chiffré suivi d'une restauration. Le Mac du docteur est un MacBook Pro 15 pouces mi-2015 (Intel Core i7, 16 Go) sous **macOS Monterey 12.7.6** (relevé le 27/11/2026). Ce Mac ne peut pas dépasser Monterey : aucune technologie excluant macOS 12 ne sera choisie sans accord préalable.
- **Deux projets séparés (décision de Danny du 27/11/2026).** Le docteur et **Madame Karine LAMBOULEY** ont chacun leur propre installation, **entièrement séparée** : leurs propres patients, agenda, consultations, comptabilité, rétrospective, base de données et sauvegardes. Rien n'est partagé entre les deux. Le code et les règles de ce cahier sont les mêmes ; seuls changent les données, les réglages et les **couleurs** (voir section 2).
- **Un utilisateur par installation :** chaque installation a son compte, avec e-mail et mot de passe choisi au premier accès. L'ancienne idée d'un 2ᵉ compte dans la même installation est abandonnée.
- **Ordinateur et navigateur de Mme LAMBOULEY :** inconnus pour l'instant (voir 13.24). Les choix techniques pour son installation attendent ces informations.
- **Net perçu = honoraires perçus × 0,37**, affiché avec deux décimales. Le taux 0,37 est la valeur par défaut ; il est modifiable dans la Rétrospective, comme sur la maquette.
- **Une seule source de données :** toute modification (fiche, rendez-vous, case cochée, règlement) se répercute immédiatement sur toutes les pages.
- **Coût minimal :** aucun service payant, aucun abonnement, peu de dépendances logicielles.

## 2. Charte visuelle (commune à toutes les pages)

- **Deux thèmes de couleurs :** les couleurs ci-dessous sont celles du **docteur**. L'installation de Mme LAMBOULEY utilise des **couleurs différentes**, à choisir (voir 13.24). Les couleurs sont regroupées dans un seul réglage, pour que le changement de thème ne touche pas le reste du site.

- **Couleurs :**
  - bleu nuit pour le menu latéral et le bouton actif ;
  - **bleu `#215e99`** pour tous les boutons « Enregistrer » (décision de Danny du 29/11/2026) ;
  - **rouge `#FF4F4F`** pour tous les boutons « Annuler » (« Annuler », « Annuler ce rendez-vous », « Annuler la série ») (décision de Danny du 29/11/2026) ;
  - vert sauge pour les boutons d'action (« + Nouveau patient », « + Rendez-vous », « Imprimer / Export PDF ») et pour l'élément actif du menu ;
  - doré pour les icônes de titre et les filets ;
  - fond crème ;
  - cartes blanches à coins arrondis.
- **Boutons (CTA) nets (Danny, 29/11/2026) :** tous les boutons du projet (« Enregistrer », « Annuler », « Valider », « + Rendez-vous », « Imprimer / Export PDF », les pastilles de navigation, les boutons des fenêtres…) utilisent **la même police sans empattements en gras (15 px)**, avec un léger espacement des lettres et un lissage net. Les hauteurs sont régulières : 44 px (boutons d'en-tête et de fenêtres), 38 px (à côté des pastilles), 36 px (petits boutons).
- **Typographie :** titres à empattements (style « Libre Baskerville ») ; textes et tableaux sans empattements.
- **Menu latéral**, sur toutes les pages après connexion :
  - en haut : petit logo (arbre et profils) et la citation *« Aux maux, les mots de la guérison. »*, sous un filet doré ;
  - au milieu, dans l'ordre : Accueil, Agenda, Consultations, Patients, Comptabilité, Rétrospective hebdo. L'élément actif est sur fond vert ;
  - en bas, sous le trait doré du bas, **sur une seule ligne** : « Réglages » à gauche et « Se déconnecter » (ancien libellé : « Verrouiller ») (qui verrouille immédiatement) à droite de la colonne. Le trait doré du bas est ainsi plus bas (décision de Danny du 29/11/2026) ; La mention « Prototype local · données fictives » n'apparaît que dans le mode DÉMO.
- **En-tête de page :** icône dorée, grand titre, sous-titre gris, boutons d'action à droite.
- **Règle d'or de l'en-tête (Danny, 28/11/2026) :** dans la partie beige, le titre et le sous-titre de chaque page doivent tenir **au-dessus du trait doré** du haut du menu bleu nuit, c'est-à-dire que leur bas ne descend jamais plus bas que ce trait. Le contenu de la page (cartes, tableaux, graphiques) commence au niveau de ce trait ou en dessous. Cette hauteur est la même sur toutes les pages. Si un titre ou un sous-titre est trop long, il est raccourci ou réduit, jamais passé à la ligne au-delà du trait.
- **Règle d'or de l'icône de titre (Danny, 28/11/2026) :** l'icône dorée qui précède le titre de la page (dans la partie crème) est placée **sur la même ligne que le titre**, alignée avec lui, et sa **hauteur est égale à celle de la première lettre du titre** (la hauteur de la majuscule). Elle ne dépasse donc ni au-dessus ni au-dessous de cette lettre. La largeur suit la forme de l'icône. Cette règle vaut pour Agenda, Consultations du jour, Patients, Comptabilité et Rétrospective ; l'Accueil et la fiche médicale n'ont pas d'icône de titre.
- **Règle d'or de l'espacement (Danny, 28/11/2026) :** il y a **toujours 16 px** entre un sous-titre et le contenu qui se trouve juste dessous.
- **Règle d'or de la hauteur des tableaux (Danny, 28/11/2026) :** dans la partie beige, chaque tableau est **agrandi jusqu'en bas**, de sorte que son bas arrive exactement au niveau du **trait doré du bas** du menu bleu nuit (celui qui est au-dessus de « Verrouiller »), même quand il contient peu de lignes. Il ne descend jamais plus bas. Quand la liste est plus longue, le tableau défile à l'intérieur. Seule la **légende** d'un tableau (ou d'un graphique) peut se trouver sous ce trait. Cette règle ne s'applique **pas à la fiche médicale du patient**.
- **Où s'appliquent les règles d'or :** sur toutes les pages qui ont le menu bleu nuit (Accueil, Agenda, Consultations du jour, Patients, Comptabilité, Rétrospective). Elles ne s'appliquent ni à la page de connexion, qui n'a pas de menu, ni à la fiche médicale du patient.
- **Tableaux :**
  - en-têtes en petites capitales grises sur fond beige ;
  - défilement interne quand la liste est longue ;
  - total affiché en gras sous le tableau.
- **Montants :** format français (`2 130 €`, `788,10 €`).

## 3. Connexion (maquette « Connexion »)

**Mise en page.**
- À gauche, le grand logo : deux profils et un arbre, « CABINET DE PSYCHIATRIE & PSYCHANALYSE », « Dr Patrick LAMBOULEY », « ÉCOUTER • COMPRENDRE • ACCOMPAGNER », « La parole au service de la santé mentale ».
- En bas, une vague décorative verte et dorée.
- À droite, la carte « Connexion », sous-titrée « Espace personnel du cabinet », qui contient :
  - le titre « **Connexion** » en serif gras, avec un court filet doré dessous ;
  - le champ « **Identifiant** » (une adresse e-mail), avec l'exemple grisé « nom@exemple.fr » ;
  - le champ « **Mot de passe** », dont les caractères sont masqués par des points ;
  - juste sous le mot de passe, le lien bleu « **Mot de passe oublié →** » ;
  - le bouton vert « Se connecter » ;
  - la mention bleue, sur deux lignes, « Accès réservé · données de santé confidentielles ».
- **Fond de la page : crème `#f7f6f1`** (décision de Danny du 28/11/2026), le même que les autres pages. Il remplace le fond rosé de l'image d'origine.
- **Case « Afficher » (Danny, 29/11/2026) :** sur la ligne du mot « Mot de passe », à droite, une case à cocher **« Afficher »** montre le mot de passe en clair quand elle est cochée, et le masque quand elle est décochée. À la création du compte, elle agit aussi sur la confirmation du mot de passe.
- **Police agrandie (Danny, 29/11/2026) :** dans la carte « Connexion », le titre passe à 42 px, les libellés et le texte du champ à 19-20 px, le lien « Mot de passe oublié → » à 19 px et le bouton « Se connecter » à 21 px.
- **Disposition de la maquette (Danny, 29/11/2026) :** la page est une **scène aux proportions de la maquette** (1567 × 1004), centrée dans l'écran et mise à l'échelle de la fenêtre. Le logo (en entier, avec « ÉCOUTER • COMPRENDRE • ACCOMPAGNER » et « La parole au service de la santé mentale ») est dans la moitié gauche, la carte « Connexion » à droite à mi-hauteur, et la vague en bas, sur toute la largeur de l'écran, derrière le logo. Les positions sont celles de la maquette : logo de 13 % à 68 % de la largeur, carte de 70,5 % à 97 %. Rien ne se chevauche, quelle que soit la taille de la fenêtre.
- La carte est blanche, à coins arrondis et à ombre légère. Il n'y a **pas de menu bleu nuit** sur cette page : les règles d'or du menu ne s'y appliquent pas.

**Règles.**
- **Première connexion :** le site demande de créer le compte, avec l'e-mail, le mot de passe et sa confirmation. Le mot de passe est stocké haché, jamais en clair.
- **Mot de passe erroné :** message neutre (« Identifiant ou mot de passe incorrect »). Après plusieurs erreurs, un court délai d'attente s'impose avant de réessayer.
- **Verrouillage :** après **30 minutes sans activité** (durée par défaut), l'écran se verrouille et demande le mot de passe. Le travail en cours n'est pas perdu.
- **Deux cadres dans les Réglages (Danny, 29/11/2026) :** l'ancien cadre « Mot de passe » est coupé en deux.
  - **« Mot de passe »** : le texte « Veuillez saisir un mot de passe différent des trois derniers » et un bouton vert **« Changer »**. La fenêtre demande le mot de passe actuel et le nouveau (8 caractères au minimum). **Le nouveau mot de passe doit être différent des trois derniers** utilisés (le mot de passe actuel compte parmi eux) ; sinon la fenêtre affiche « Ce mot de passe a déjà été utilisé : saisissez un mot de passe différent des trois derniers. ». La même règle s'applique au nouveau mot de passe choisi avec la clé de secours. Les trois derniers ne sont jamais conservés en clair : seules des empreintes salées sont gardées dans les données chiffrées.
  - **« Verrouillage de compte »** : le texte sur la durée et la liste de choix décrits ci-dessous.
- **Durée réglable (Danny, 29/11/2026) :** dans **Réglages → Verrouillage de compte**, le texte « Le compte se verrouille tout seul après 30 minutes sans activité. » indique la durée en cours, et une liste « Verrouillage automatique après » permet de la changer : de **5 minutes à 1 heure, de 5 en 5**. **30 minutes est la durée par défaut** (elle remplace les 5 minutes du premier cahier, décision de Danny du 29/11/2026). Le choix est enregistré avec les données de l'utilisateur et s'applique tout de suite et à chaque connexion suivante. Sur la page de connexion, la durée par défaut s'applique avant l'identification.
- **Date de référence :** prise après l'authentification, elle est utilisée partout : « Cette semaine », « Aujourd'hui », formulaires.
- **Mot de passe oublié :** le lien « Mot de passe oublié → » envoie un code de réinitialisation par e-mail, depuis la boîte mail du docteur (« mot de passe d’application » à créer une fois). Pour déverrouiller les données chiffrées, ce code doit être accompagné de la **clé de secours**, imprimée une seule fois à la création du compte et gardée sous clé. Le SMS sera ajouté quand une passerelle sera choisie.

## 4. Accueil (maquette « Accueil »)

**Bandeau (avec la règle d'or de l'en-tête, section 2).**
- « **Bienvenue, Dr Patrick LAMBOULEY** » en grand, en serif gras bleu nuit. Sur la maquette, il est sur 2 lignes et descend sous le trait doré du menu ; avec la règle d'or, il tient sur **une seule ligne**, au-dessus de ce trait.
- Un **filet doré** court sous le titre.
- « *Cabinet de Psychiatrie & Psychanalyse* » en serif italique, sur la ligne du dessous. Le bas de cette ligne est au niveau du trait doré du haut, pas plus bas.
- **Illustration** des deux profils (arc vert et doré, vague verte), à droite. Sa taille est réduite pour que son bas reste au niveau du trait doré du haut, comme le titre.
- **16 px** entre cette ligne de sous-titre et la carte « Cette semaine » (règle d'or de l'espacement).

**Menu.** « Accueil » est l'élément actif, sur fond vert sauge.

**Carte « Cette semaine ».** Elle couvre la semaine du lundi au samedi (« du Lundi 23 novembre 2026 au Samedi 28 novembre 2026 ») et contient cinq tuiles **non cliquables** :

| Tuile | Contenu |
|---|---|
| Consultations | nombre de consultations de la semaine |
| Séances à distance | nombre de séances en distanciel |
| Heures de consultation | consultations honorées × 20 min, arrondi en heures |
| Date du jour (fond bleu nuit) | jour de la semaine, numéro, mois, année et **saint du jour** |
| RDV pendant les vacances (fond pêche) | nombre de rendez-vous datés pendant les **prochaines vacances scolaires zone C**, avec leurs dates (« du 20 décembre 2026 au 3 janvier 2027 inclus ») |

- **Titre de la carte :** « **Cette semaine** » en serif gras, suivi, sur la même ligne, des dates en gris.
- **Tuiles :** cinq tuiles de même taille, à coins arrondis. Les trois premières ont un fond gris-vert très clair, avec le chiffre en grand serif gras et le texte dessous (« Consultations », « Séances à distance », « Heures de consultation », l'heure s'écrit « 15 h »).
- **Tuile « date du jour » :** fond bleu nuit, texte blanc : « Jeudi » (petit), « 26 » (très grand, serif gras), « novembre 2026 » (gras), puis, en petit, le **prénom du saint du jour** à la place de la mention « Saint du jour » de la maquette (décision 13.25).
- **Tuile « vacances » :** fond pêche, « **0** RDV » (le « RDV » plus petit), puis en petit : « du 20 décembre 2026 à 3 janvier 2027 inclus (Vacances scolaires de la Zone C) », mot pour mot comme sur la maquette.
- **Lien :** sous les tuiles, à droite, « Voir l'agenda de la semaine → » (vert, gras, souligné) ouvre l'Agenda sur la semaine en cours.

**Saint du jour.**
- Il vient d'un calendrier français intégré au site, qui couvre les 366 jours et marche donc sans Internet.
- Les fêtes mobiles (Pâques, Pentecôte) sont calculées.

**Carte « Actualités ».**
- Deux colonnes : « Revue française de psychanalyse » et « World Psychiatry ».
- Chaque colonne présente 2 articles : un titre, un résumé et le lien « Lire l'article → », qui s'ouvre dans un nouvel onglet.
- Le bloc est conservé, comme sur la maquette. Les liens demandent Internet ; sans Internet, un message discret l'indique.
- **Présentation :** titre « Actualités » en serif gras noir. Les deux colonnes sont séparées par un fin trait vertical. Le nom de la revue est en serif vert foncé ; chaque titre d'article est en vert foncé gras ; le résumé est en petit gris, et commence par « Accès libre : » ou « Free access : ». Le lien « Lire l'article → » est à droite, en gras souligné. Un fin trait sépare les 2 articles d'une colonne.
- **Largeur :** cette carte occupe environ les trois quarts de la largeur, à gauche de la carte « Aujourd'hui ».

**Carte « Aujourd'hui · [date] ».** À droite de « Actualités », étroite. Le titre est « Aujourd'hui · », avec dessous la date en gras (« Jeudi 26 novembre 2026 »). Elle contient trois tuiles empilées, chacune avec un chiffre en grand serif gras suivi de son texte, sur fond gris-vert très clair (la dernière sur fond pêche) :
- Consultations du jour ;
- En distanciel ;
- **Règlements en sus** (fond pêche) : nombre de patients du jour qui ont une dette.

En dessous, le lien « Voir les consultations du jour → » ouvre Consultations sur la date du jour.

**Liste des règlements.** Un clic sur « Règlements en sus » ouvre la liste des patients concernés et le montant dû avant leur séance.

**Jours fériés et vacances.** Ils sont indiqués sur l'Accueil quand ils tombent dans la semaine.

**Règles d'or sur l'Accueil.**
- Le titre, le filet et le sous-titre sont au-dessus du trait doré du haut ; les cartes commencent 16 px plus bas.
- L'Accueil n'a pas de tableau : la règle de hauteur des tableaux ne s'applique pas. Les deux cartes du bas (« Actualités » et « Aujourd'hui ») sont **agrandies jusqu'en bas** : leur bas est exactement au niveau du trait doré du bas du menu (décision de Danny du 29/11/2026). Un espace de 32 px sépare la carte « Cette semaine » de ces deux cartes.
- Les mentions de prototype de la maquette (« Prototype local · données fictives ») n'apparaissent que dans le mode DÉMO.

## 5. Agenda (maquette « Agenda »)

**En-tête et boutons.**
- Titre « Agenda — semaine du Lundi 23 novembre 2026 ».
- Sous-titre « Du Lundi … au Samedi … · créneaux de 20 minutes ».
- Bouton « Enregistrer » : tout est enregistré automatiquement ; le bouton confirme « Tout est enregistré ».
- Navigation (règle de Danny du 29/11/2026) : trois boutons qui se calent **toujours sur la semaine en cours**, sans avancer de semaine en semaine :
  - « Cette semaine » affiche la semaine en cours ;
  - « ‹ Semaine précédente » affiche la semaine juste avant la semaine en cours ;
  - « Semaine suivante › » affiche la semaine juste après la semaine en cours, même si l'on était sur la semaine précédente ;
  - le bouton choisi est en **bleu nuit**, les deux autres sont blancs.
- Bouton « + Rendez-vous ».

**Grille.**
- Une colonne HEURE, puis LUN à SAM, chacune avec sa date (« LUN 23/11 »).
- Créneaux de 20 minutes :
  - **du lundi au vendredi, de 07:00 à 21:40** (dernier créneau, qui finit à 22:00) ;
  - **le samedi, de 07:00 à 11:40** (dernier créneau, qui finit à 12:00).
- La grille défile à l'intérieur de la carte.

**Étiquettes des rendez-vous.** Chaque étiquette affiche « Prénom Nom ». Selon le cas :
- **Au cabinet :** fond **vert** clair.
- **À distance :** fond **bleu** clair et mention « (d) ». (Décision de Danny du 28/11/2026 : vert = au cabinet, bleu = à distance. Elle remplace l'ancienne règle inverse.)
- **Créance en sus :** un **astérisque rouge par consultation encore due**, après le nom.
- **Indisponible → SMS :** mention « (Indisponible → SMS) » quand cette case est cochée dans Consultations du jour.
- **Annulé :** l'étiquette disparaît de la grille, mais le rendez-vous reste dans l'historique.

**Hauteur de la grille (règles d'or).** La grille est agrandie jusqu'en bas, pour que son bas arrive au trait doré du bas du menu ; elle défile à l'intérieur (barre de défilement à droite, avec ses flèches). Un clic sur la flèche du bas ou la molette fait défiler les heures. Le titre et le sous-titre sont au-dessus du trait doré du haut, et la rangée de boutons de navigation se place 16 px sous le sous-titre.

**Légende sous la grille** (elle se trouve sous le trait doré du bas, ce qui est permis). Au cabinet · À distance (d) · ✱ Créance en sus · Vacances (zone C), en hachures grises · Jour férié, en orange pâle.

**Vacances et jours fériés.**
- Les jours de vacances zone C ont un fond gris clair hachuré, et les jours fériés un fond orange pâle.
- Les créneaux ne sont **pas bloqués**.

**Patients pendant les vacances zone C.**
- Un patient apparaît seulement si sa case « Zone C » et le jour habituel correspondant sont cochés dans sa fiche.
- Sinon, il est masqué.

**Ajouter un rendez-vous** (bouton « + Rendez-vous », sans choisir de créneau dans la grille). On renseigne :
- le patient : existant, ou nouveau, auquel cas la fiche médicale complète s'ouvre pour le créer ;
- la date ;
- l'heure : la liste ne propose **que les créneaux encore libres** à la date choisie (règle de Danny du 29/11/2026). Un créneau déjà pris n'est pas proposé. Si la date n'a plus aucun créneau libre, ou si c'est un dimanche, la liste est grisée, un message demande de choisir une autre date et « Ajouter » est refusé. Cela vaut aussi pour la date du jour ;
- le lieu (cabinet ou à distance) ;
- ~~la répétition éventuelle~~ : la case « Répéter chaque semaine, selon la fréquence de la fiche du patient » est **supprimée** (Danny, 29/11/2026). La fenêtre ne crée donc qu'un rendez-vous seul. Les règles de répétition ci-dessous restent décrites, mais n'ont plus de bouton pour les déclencher (voir 13.29).

**Rendez-vous répétés (règle donnée par Danny le 26/11/2026).**
- **Règle générale :** le docteur reçoit le patient **une fois par semaine**, à son jour habituel.
- **Rôle de la « Fréquence » :** elle indique tous les combien le patient vient **au cabinet**. Les autres semaines, la consultation a lieu **par téléphone** : elle est affichée « (d) », en bleu.

| Fréquence | Au cabinet | Par téléphone |
|---|---|---|
| 1 semaine | toutes les semaines | jamais |
| 15 jours | 1 semaine sur 2 | l'autre semaine |
| 3 semaines | 1 semaine sur 3 | les 2 autres semaines |
| 1 mois | 1 semaine sur 4 (toutes les 4 semaines) | les 3 autres semaines |

- **Pendant les vacances zone C :** seuls les patients dont la case « Zone C » est cochée apparaissent, et leur séance a lieu à distance.
- **Plusieurs jours habituels :** un patient qui a 2 jours habituels (par exemple lundi et jeudi) a 2 séances par semaine. La règle de fréquence s'applique à chaque jour séparément.
- **Heure :** elle est choisie à la création de la série et reste la même chaque semaine.
- **Point de départ :** la première séance de la série est au cabinet, puis le rythme s'applique.
- **Prévu ou réel :** l'Agenda montre le lieu **prévu**. Dans Consultations du jour, aucune case n'est pré-cochée : le docteur coche ce qui a **réellement** eu lieu.
- **Durée :** les séances sont créées 6 mois à l'avance et prolongées automatiquement.

**Modifier un rendez-vous** (règle de Danny du 29/11/2026). Un clic sur une étiquette ouvre une fenêtre qui rappelle « Rendez-vous du 03/12/2026 à 09:00 », puis propose :
- une case **Nouvelle date** : on y choisit la nouvelle date ;
- une case **Nouveau créneau** : elle propose **seulement les créneaux de 20 minutes encore libres** dans l'agenda à cette date (elle reste grisée tant que la date n'est pas choisie) ;
- le bouton vert **« Valider »** : il déplace le rendez-vous ;
- le bouton rouge **« Annuler »** : il annule le rendez-vous après une confirmation (le rendez-vous reste dans l'historique).
- **Fenêtre de confirmation (Danny, 29/11/2026) :** elle propose deux boutons de même taille : « Annuler » en **rouge** (on ne fait rien) et **« Confirmer » en vert** (le rendez-vous est annulé). Toute confirmation sans danger a son bouton principal en vert.

La fenêtre est **étroite** (380 px), avec un rappel du rendez-vous dans un cadre beige, des libellés en petites capitales et deux boutons de même taille côte à côte.

Le bouton « Annuler la série » est **supprimé** de cette fenêtre. Une consultation qui a déjà un statut dans Consultations du jour ne peut plus être déplacée ni annulée.

**Calendriers intégrés.**
- **Jours fériés :** calculés pour toutes les années.
- **Vacances zone C :** les périodes (Toussaint, Noël, hiver, printemps, été) sont **intégrées au site** pour 2026–2027 et 2027–2028. Il n'y a **plus de cadre « Vacances » dans les Réglages** (supprimé à la demande de Danny, le 29/11/2026) : les périodes ne se modifient donc plus depuis l'écran. Les dates d'hiver et de printemps 2027 sont indicatives, à confirmer sur le calendrier officiel.

## 6. Consultations du jour (maquette « Consultations du jour »)

**En-tête.**
- Titre « Consultations du jour ».
- Sous-titre « [Jour date] · cases de statut exclusives ».
- **Sous-titre :** la date **complète** du jour affiché, puis « · cases de statut exclusives » (exemple : « Lundi 23 novembre 2026 · cases de statut exclusives »). Il change quand on change de jour.
- **Boutons de jour :** une rangée de 6 boutons, du lundi au samedi, avec le **numéro du jour du mois** (« Lun 23 », « Mar 24 », « Mer 25 », « Jeu 26 », « Ven 27 », « Sam 28 »). Ce sont les dates réelles de la semaine affichée.
  - le jour affiché est sur **fond bleu nuit avec texte blanc** ; les autres sont blancs, avec un fin contour ;
  - par défaut, c'est la date du jour (si on est dimanche, la semaine qui commence le lendemain) ;
  - la rangée se place **16 px sous le sous-titre** (règle d'or de la section 2), à gauche ; le bouton vert « + Consultation » est sur la même ligne, à droite.
- **Bouton « Enregistrer » :** en haut à droite, à la hauteur du titre, sur fond bleu nuit.
- Bouton « + Consultation » : ajoute une consultation au jour choisi. Pour un patient qui n'a pas encore de fiche, la fiche médicale complète s'ouvre pour le créer.
- Bouton « Enregistrer ».

**Colonnes (maquette du 27/11/2026) :** HEURE · NOM · PRÉNOM · Au cabinet · En distanciel · Indisponible → SMS · Réglé · En sus · **Solde** · Dossier · Prescription.

**Colonne Solde (ajoutée par Danny le 27/11/2026).**
- C'est la même information que le SOLDE de la Comptabilité (voir section 9), mais exprimée en **nombre de séances**, en décimales.
- **Calcul :** solde en euros ÷ tarif du patient. Exemple : solde de 30 € avec un tarif de 60 € = **0,50 séance**.
- **Décimales :** 2 chiffres après la virgule (voir 13.21).
- **Affichage :** « 0,50 » ; une case vide si le solde est 0.
- **Mise à jour automatique :** la colonne se recalcule dès qu'un règlement est saisi dans la Comptabilité, dans les deux sens. Elle se met aussi à jour quand une case est cochée.
- Les lignes sont triées par heure.
- **Traits verticaux (Danny, 29/11/2026) :** en plus des traits horizontaux, un trait vertical sépare les colonnes **après** HEURE, PRÉNOM, En distanciel, Indisponible → SMS, En sus, Solde et Dossier. La page Patients a les mêmes traits verticaux : après PRÉNOM, TÉLÉPHONE et E-MAIL (interprétation à confirmer).
- Après le nom, un astérisque rouge est affiché par consultation antérieure encore due.

**Couleurs de la page (maquette du 27/11/2026).**
- **Case cochée :** rond avec un point **vert foncé** au centre. **Case non cochée :** rond vide, gris très clair.
- **Astérisques rouges :** après le nom, un astérisque rouge par consultation antérieure encore due (deux astérisques = deux séances dues).
- **Icônes de colonne :** dossier (colonne Dossier) et caducée (colonne Prescription), en vert foncé.
- **Boutons :** « Enregistrer » en bleu `#215e99` ; « + Consultation » en vert sauge. **Tableau :** fond blanc, en-tête beige clair avec les titres de colonnes en gras, lignes séparées par un filet gris très clair, noms en gras et prénoms en texte normal.
- **Les couleurs exactes** (valeurs hexadécimales) seront relevées sur les images au moment de coder, une seule fois, dans le réglage unique des couleurs (section 2).
- **Cette maquette est antérieure aux règles d'or :** son tableau s'arrête avant le trait doré du bas. Ce qui compte, c'est la règle d'or : le tableau est agrandi jusqu'à ce trait. La phrase « SMS simulé… » sous le tableau est une légende du prototype et peut rester sous le trait.

**Règles des cases** (boutons ronds) :

| Groupe | Cases | Règle |
|---|---|---|
| Présence | Au cabinet · En distanciel · Indisponible → SMS | **Une seule** case possible. Cocher « Indisponible → SMS » **bloque** les autres cases de la ligne tant qu'elle n'est pas décochée. |
| Paiement | Réglé · En sus | **Une seule** case possible. Les deux peuvent rester vides tant que la séance n'a pas eu lieu. Une séance non honorée (« Indisponible → SMS ») ne peut pas être cochée « Réglé » ni « En sus ». |

- **Réglé :** le tarif du patient est payé le jour même.
- **En sus :** la séance a eu lieu mais n'est pas payée. Le tarif devient une dette, visible dans Comptabilité, Rétrospective et Agenda.
- Toute case cochée met **immédiatement** à jour la Comptabilité, la Rétrospective, l'Accueil et l'Agenda.
- Ces cases alimentent aussi les deux graphiques de la Rétrospective (répartition par jour, rendement et revenu par jour : voir section 10).

**Colonne Dossier.** L'icône ouvre la fiche médicale du patient. En la fermant, on revient au même jour et à la même position dans la liste.

**Colonne Prescription.** Le caducée ouvre l'ordonnance du patient (voir 8.5).

**SMS.**
- **Envoi par l'iPhone du docteur**, relié au MacBook Pro (décision du 26/11/2026). Aucun service payant n'est utilisé, et le SMS part du numéro du docteur.
- Quand on coche « Indisponible → SMS » :
  1. le statut est enregistré ;
  2. le site ouvre l'application **Messages** du Mac, avec le numéro du patient et le texte validé déjà remplis ;
  3. le docteur vérifie le message et appuie sur « Envoyer ». Les réponses du patient arrivent sur son iPhone.
- **Si le numéro est manquant ou invalide :** un message clair s'affiche et Messages ne s'ouvre pas.
- **Si Messages ne s'ouvre pas** (par exemple pendant les essais sur le PC Windows) : le texte s'affiche avec un bouton « Copier le message ».
- **Réglage à faire une fois sur l'iPhone :** Réglages → Messages → « Transfert de SMS » → activer le MacBook Pro.

### Texte du SMS
**Modifiable (Danny, 29/11/2026) :** dans **Réglages**, un cadre **« Message SMS »** affiche le texte ci-dessous et un bouton **« Changer le message »** ouvre une fenêtre pour le modifier (600 caractères au maximum, « Annuler » / « Valider »). Il n'y a **pas** de bouton « Rétablir le message d'origine » (supprimé à la demande de Danny, le 29/11/2026) : pour retrouver le texte d'origine, il suffit de le retaper dans la fenêtre « Changer le message ». Le texte choisi est celui qui est préparé à chaque « Indisponible → SMS ». Le texte d'origine est :

- **Consultations du jour : cases « Réglé » et « En sus » indépendantes (Danny, 02/12/2026)** : ces deux cases sont disponibles pour toute consultation, quelle que soit la date (champ « Aller au [date] » pour atteindre un autre jour) et même sans présence cochée. **Règle d'exclusion (Danny, 02/12/2026) : quand « Réglé » est cochée, « En sus » n'est pas cochable, et inversement** (la case est grisée ; il faut d'abord décocher l'autre). Cocher « Réglé » ne diminue pas le solde (seul un règlement saisi en Comptabilité le diminue) ; cocher « En sus » ajoute +1 au solde du patient. Cette règle remplace l'ancien verrouillage / « En sus » automatique du 01/12.

- **Messages : titre « Centre de message groupé » (Danny, 02/12/2026)** : le texte « Centre de message groupé », **en gras, 20 px**, est ajouté en haut de l’encart de gauche, **au-dessus de « Objet : »**. L’encart ne défile toujours pas (vérifié à 720 px de haut).

- **Messages : « Objet » (Danny, 02/12/2026)** : le titre « Envoyer message : » de l’encart de gauche s’appelle maintenant « **Objet :** » (suivi du menu déroulant du message choisi, par exemple « Retard léger »).

- **Messages : Message SMS en entier (Danny, 02/12/2026)** : l’encart « Message SMS » prend la hauteur de son texte, qui s’affiche **en entier, sans défilement vertical** ; la bibliothèque (en haut) prend toute la place restante, et son message s’affiche aussi en entier. Vérifié sur une fenêtre de 720 px de haut : SMS 252 px (texte 130 px visible en totalité), bibliothèque 280 px. Remplace la répartition 3/5 – 2/5.

- **Messages : bibliothèque plus haute (Danny, 02/12/2026)** : la colonne de droite est répartie en **3/5 de la hauteur pour la bibliothèque** (en haut) et **2/5 pour le Message SMS** (en dessous). Sur une fenêtre de 720 px de haut : bibliothèque 319 px (avant 259 px), Message SMS 213 px (le texte défile en interne si besoin).

- **Messages : bibliothèque et Message SMS inversés (Danny, 02/12/2026)** : à droite de la page, la **bibliothèque de messages prédéfinis est maintenant en haut** et le **Message SMS en dessous** (avant : l’inverse). Sur un écran très peu haut, c’est le Message SMS (en bas) qui peut défiler en interne.

- **Messages : largeur de l’encart « Envoyer message » (Danny, 02/12/2026)** : l’encart fait **650 px** de large (au plus 65 % de la largeur disponible sur un écran étroit). Avant : 60 % avec 760 px au maximum. Les encarts de droite prennent le reste (486 px sur une fenêtre de 1500 px).

- **Messages : menu « Envoyer message » moins large (Danny, 02/12/2026)** : le menu déroulant à droite de « Envoyer message : » est raccourci (de 340 px maximum à environ 290 px) pour que son bord droit soit au même endroit que celui des cases de date et d’heures du dessous. (Votre phrase était coupée après « pour » : à préciser si l’effet attendu était autre.)

- **Messages : dates identiques (Danny, 02/12/2026)** : les trois cases de date (date de la ligne des heures, date de début et date de fin de la période) ont la **même largeur : 140 px**. La date de début de la période est donc identique à la date de fin, et la date de la ligne des heures est alignée avec elles (mesuré : 448 à 588 px pour les deux dates de gauche ; 622 à 762 px pour la date de fin et pour le bloc des deux heures).

- **Messages : date de fin alignée (Danny, 02/12/2026)** : sur la ligne « Patients du [date] au [date] », la case de la date de fin est agrandie (de 110 à 140 px) pour que son bord droit soit exactement au bord droit de la seconde case d’heure de la ligne du dessus (mesuré : 592 à 732 px pour les deux).

- **Messages : case « à » rapprochée (Danny, 02/12/2026)** : sur la ligne « Patients du [date] de [--:--] à [--:--] », la deuxième case d’heure est rapprochée de la première : elles sont séparées seulement par le mot « à » (écart de 2 px entre la première case et le mot « à », puis 2 px entre « à » et la seconde case). La première case d’heure reste alignée avec la date de fin de la ligne du dessous.

- **Messages : cases des heures plus étroites (Danny, 02/12/2026)** : les deux menus d’heures « de [--:--] à [--:--] » passent de 110 à 78 puis **62 px** de large (texte 12,5 px) ; ils restent alignés à gauche sur les mêmes colonnes que les dates de la ligne du dessous (début des colonnes inchangé).

- **Messages : cases alignées (Danny, 02/12/2026)** : les deux lignes « Patients du [date] de [--:--] à [--:--] » et « Patients du [date] au [date] » suivent les mêmes colonnes : titre, première date, petit mot (« de » / « au »), deuxième case, petit mot (« à »), troisième case. Toutes les cases font 110 px (réduites, texte 13 px) et commencent au même endroit d’une ligne à l’autre (mesuré : 448, 592 et 736 px). La date de fin de la période est donc juste sous l’heure de début.

- **Messages : date et heures alignées (Danny, 02/12/2026)** : sur la ligne « Patients du [date] de [07:00] à [--:--] », les cases (date et deux heures) ont toutes la même hauteur (32 px), sont plus petites (date 128 px, heures 70 px) et restent sur **une seule ligne**, même sur un écran étroit (vérifié à 1280 px de large). L’encart « Envoyer » fait au plus 760 px et jamais plus de 60 % de la largeur disponible, pour laisser de la place aux encarts de droite.

- **Messages : largeur de l’encart « Envoyer » et patients en colonnes (Danny, 02/12/2026)** : l’encart « Envoyer » est limité à **760 px de large** (les encarts de droite prennent le reste). La liste des patients s’affiche **sur une colonne** tant qu’elle tient dans l’encart ; **sinon sur 3 colonnes** (remplies de haut en bas, noms seuls, le détail des jours et heures restant dans l’info-bulle) ; si les 3 colonnes ne suffisent pas, **une barre de défilement verticale** apparaît dans l’encart des patients. Vérifié : 3 à 4 patients sur 1 colonne, 10 patients sur 3 colonnes.

- **Messages : heures au format 00:00 (Danny, 02/12/2026)** : dans les menus « de … à … », les heures s’écrivent « 07:00 », « 08:00 »… « 22:00 » (au lieu de 7, 8, 9…), la valeur « sans limite » s’écrit « --:-- », et les lettres « h » autour des menus sont supprimées : « Patients du [date] de [07:00] à [22:00] ».

- **Messages : libellé (Danny, 02/12/2026)** : la ligne « Patients de la journée du [date] de [h]h à [h]h » s’appelle maintenant « Patients du [date] de [h]h à [h]h » (le mot « de la journée » est supprimé).

- **Messages : encarts échangés (Danny, 02/12/2026)** : l’encart « Envoyer » est maintenant **à gauche** (plus large, 7/12, sur toute la hauteur) et les deux encarts « Message SMS » et « Bibliothèque de messages prédéfinis » sont **à droite**, l’un sous l’autre (5/12).

- **Messages : envoi individuel via le raccourci Apple (Danny, 02/12/2026)** : l’envoi groupé est remplacé. Le clic sur « Envoyer » lance, sur le **Mac du docteur**, le raccourci Apple **« Envoyer aux patients »** : un **SMS séparé** part vers **chaque patient coché**, depuis le numéro du docteur (via le Transfert de SMS de l’iPhone) ; les patients **ne voient pas les autres destinataires** et les envois apparaissent dans la messagerie du docteur. Le site transmet au raccourci le texte et la liste des numéros (lien « shortcuts://run-shortcut »). Garde-fous : au moins un patient coché, éléments entre crochets complétés, et envoi possible seulement depuis un Mac/iPhone (sinon un message l’explique ; il n’y a pas d’envoi depuis le PC Windows). Pas d’intermédiaire ni de frais. Le raccourci est à créer une fois : voir le fichier **Raccourci-envoi-SMS.md**. Point 13.35 résolu (confidentialité).

- **Messages : heures du planning (Danny, 01/12/2026)** : les deux cases « de [h]h à [h]h » deviennent des **menus déroulants dont les heures suivent le planning des consultations** : du lundi au vendredi de 7 h à 22 h (début 7 à 21, fin 8 à 22) ; le samedi de 7 h à 12 h (début 7 à 11, fin 8 à 12). La liste des heures s’adapte quand on change la date (un choix devenu impossible est remis à « hh »). « hh » = pas de limite. Vérifié : 07/12 de 9h à 10h donne les patients de 9h00 et 9h20.

- **Messages : encart des noms de patients avec défilement (Danny, 01/12/2026)** : la case « Tout cocher » et la liste des patients (case à gauche de chaque prénom) sont dans **un encart à part** (cadre blanc à contour fin) à l’intérieur de l’encart « Envoyer ». Cet encart a son **propre défilement vertical** : seuls les noms défilent, « Tout cocher » reste en haut, et le reste de l’encart « Envoyer » (message, aperçu, bouton « Envoyer ») ne bouge pas. Vérifié avec 10 patients sur un écran de 720 px de haut.

- **Messages : créneau horaire pour « Patients de la journée » (Danny, 01/12/2026)** : à droite de la date de « Patients de la journée du [date] », deux cases à remplir « **de [h]h à [h]h** » limitent la liste aux patients dont le rendez-vous commence dans ce créneau (« de 9h à 12h » = rendez-vous commençant de 9h00 à 11h59 ; l’heure de fin est exclue). Cases vides = toute la journée. Vérifié : le 07/12, « de 9h à 10h » donne 2 patients (9h00 et 9h20), « de 7h à 9h » en donne 1 (7h40). La ligne « Patients du [date] au [date] » n’a pas de créneau horaire.

- **Messages : envoi groupé avec cases à cocher (Danny, 01/12/2026)** : dans l’encart « Envoyer », les patients de la journée ou de la période sont présentés avec une **case à cocher à gauche de chaque prénom** (prénom puis nom, avec le ou les jours et heures de rendez-vous), plus une case « Tout cocher ». Le bouton « Envoyer » ouvre **un seul message groupé** dans l’application Messages, adressé à tous les patients cochés (numéros séparés par des virgules, message déjà rempli) ; les patients envoyés sont marqués d’un ✓. Si aucun patient n’est coché, un message demande d’en cocher au moins un. **Attention (confidentialité)** : dans un message groupé, chaque patient voit les autres destinataires ; une phrase l’indique dans l’encart. Les boutons « Ouvrir Messages » par patient et l’envoi patient par patient sont retirés. Point 13.35 : si la confidentialité prime, prévoir plutôt un envoi individuel à chaque patient (un message par patient, sans voir les autres).

- **Messages : option « Patient(s) spécifique(s) » supprimée (Danny, 01/12/2026)** : l’encart « Envoyer » ne propose plus que deux cases : « Patients de la journée du [date] » (choix par défaut) et « Patients du [date] au [date] ». La liste de tous les patients avec cases à cocher est retirée.

- **Messages : « Envoyer message » avec menu déroulant (Danny, 01/12/2026)** : en haut de l’encart de droite, le titre « Envoyer » et la ligne « Message : Retard léger » sont remplacés par une seule ligne : « **Envoyer message :** » suivi d’un **menu déroulant** (le même que celui de la bibliothèque, par exemple « Retard léger »). Les deux menus sont liés : choisir un message dans l’un change l’autre, ainsi que les champs à compléter, l’aperçu et la liste d’envoi.

- **Messages : largeurs des colonnes (Danny, 01/12/2026)** : les encarts de gauche (Message SMS et bibliothèque) sont plus étroits et l’encart « Envoyer » de droite plus large : répartition 5/12 – 7/12 de la largeur (avant : moitié – moitié). Sur un écran très peu haut, le Message SMS défile en interne pour laisser la bibliothèque presque entière.

- **Messages : bouton « Envoyer » dans l’encart de droite (Danny, 01/12/2026)** : le bouton « Copier le message » est supprimé. Un bouton « Envoyer » est placé en bas à droite de l’encart « Envoyer » : chaque clic ouvre, dans l’application Messages, le message du **patient suivant** de la liste (patients de la journée, de la période, ou patients cochés), puis marque ce patient d’un ✓ ; un message indique combien il en reste. On ne fait jamais un message de groupe (chaque patient reçoit son propre message, sans voir les autres destinataires). Quand tous les messages ont été ouverts, « Tous les messages ont été ouverts » s’affiche. Les boutons « Ouvrir Messages » de chaque ligne restent utilisables (et marquent aussi le patient d’un ✓). Changer de message dans le menu remet les ✓ à zéro.

- **Messages : bouton « Envoyer » supprimé (Danny, 01/12/2026)** : le bouton « Envoyer » de la bibliothèque est retiré (il ne reste que « Modifier »). L’encart « Envoyer » de droite est toujours affiché et **suit le message choisi dans le menu déroulant** : changer de message met à jour son titre, les champs à compléter ([date], [heure], [XX]), l’aperçu et les liens « Ouvrir Messages ».

- **Messages : encart « Envoyer » (Danny, 01/12/2026)** : le bouton « Envoyer » de la bibliothèque n’ouvre plus de fenêtre : il remplit un nouvel encart **« Envoyer » à droite de la page** (sur toute la hauteur ; à gauche, « Message SMS » puis la bibliothèque, l’un sous l’autre). L’encart montre le message choisi puis « À envoyer à : » avec trois cases (un seul choix) : **« Patient(s) spécifique(s) »** (liste de tous les patients actifs avec recherche et une case par patient), **« Patients de la journée du [date] »** (patients ayant un rendez-vous ce jour) et **« Patients du [date] au [date] »** (patients ayant un rendez-vous dans la période, 62 jours au maximum ; la liste indique les jours et heures). Viennent ensuite les champs à compléter ([date], [heure], [XX]), l’aperçu du message et, pour chaque patient, un bouton « Ouvrir Messages » (SMS prêt à envoyer avec le texte et le numéro), plus « Copier le message ». L’application ne possède pas de passerelle SMS : un message s’ouvre par patient. Sur un écran très peu haut (moins de 790 px), la zone du Message SMS peut défiler en interne pour laisser la bibliothèque entière.

- **Messages : police agrandie (Danny, 01/12/2026)** : sur la page Messages, la police est agrandie comme dans les Réglages : titres 22 px, textes 16 px, libellés et menu 16 px, texte des messages 15 px (avant : 19, 14, 13…). Sur un écran peu haut (moins de 790 px), les tailles se réduisent un peu (titres 19 px, textes 14,5 px, messages 14 px, puis 13,5 px sous 760 px) pour que la page ne défile pas et que les deux messages restent entiers ; vérifié à 900 px et à 720 px de haut.

- **Réglages : police agrandie (Danny, 01/12/2026)** : dans les quatre cartes (Mot de passe, Verrouillage de compte, Transfert vers un autre ordinateur, Sauvegardes), les titres passent à 23 px, les textes à 17 px, les libellés et le texte des champs à 16 px (avant : 19 px, 14 px, 13 à 14 px ; 16 px, 12,5 px sur écran peu haut). Vérifié sans débordement ni défilement de la page à 720 px de haut. La page Messages n’est pas modifiée.

- **Sauvegardes : bouton « Sauvegarder maintenant » supprimé (Danny, 01/12/2026)** : le bouton est retiré de la carte « Sauvegardes », qui ne garde que la case du dossier et « Valider ». Les sauvegardes automatiques (toutes les 30 minutes) continuent normalement.

- **Sauvegardes : dossier modifiable (Danny, 01/12/2026)** : dans la carte « Sauvegardes », le chemin du dossier est dans une case à remplir (« Dossier des sauvegardes »), avec un bouton « Valider ». On y écrit le chemin complet du nouveau dossier ; l’application le crée si besoin, vérifie qu’elle peut y écrire (sinon un message demande un autre dossier), puis l’utilise pour toutes les sauvegardes suivantes (automatiques toutes les 30 minutes et « Sauvegarder maintenant »). Le choix est gardé dans un petit fichier « config.json » du dossier de données (hors données chiffrées, donc pris en compte même session verrouillée). Les sauvegardes déjà faites ne sont pas déplacées : elles restent dans l’ancien dossier. Le texte de la carte ne cite plus le dossier. Test automatique ajouté.

- **Verrouillage : texte (Danny, 01/12/2026)** : le texte de la carte redevient « Le compte se verrouille après 30 minutes sans activité (par défaut). Vous pouvez sélectionner une autre durée ci-dessous. » ; la mention « (par défaut) » n’apparaît que si la durée enregistrée est 30 minutes ; pour une autre durée : « … après 45 minutes sans activité. Vous pouvez sélectionner… ».

- **Messages : plus de mention « (modifié) » (Danny, 01/12/2026)** : dans le menu déroulant de la bibliothèque, un message modifié n’est plus suivi de « (modifié) » ; le menu n’affiche que le titre du message.

- **Messages : encarts l’un sous l’autre (Danny, 01/12/2026)** : sur la page Messages, « Message SMS » est en haut et « Bibliothèque de messages prédéfinis » en dessous, chacun sur toute la largeur ; la bibliothèque descend jusqu’au trait doré du bas. Les messages s’affichent toujours en entier (la zone de la bibliothèque prend toute la place restante, avec un défilement interne seulement si le message est plus long). Vérifié sans défilement de la page à 900 px et à 720 px de haut.

- **Page « Messages » (Danny, 01/12/2026)** : le mot « Messages » du menu (en blanc, entre guillemets français, au-dessus du trait doré du bas) est maintenant un lien vers une nouvelle page **Messages**. Les deux encarts « Message SMS » et « Bibliothèque de messages prédéfinis pour retard, absence ou fermeture » ont été **déplacés des Réglages vers cette page** (côte à côte, chacun jusqu’au trait doré du bas). La page Réglages ne garde que quatre encarts, en 2 × 2 : Mot de passe, Verrouillage de compte, Transfert vers un autre ordinateur, Sauvegardes. Les messages enregistrés sont conservés (mêmes données).

- **Menu : mot « Messages » (Danny, 01/12/2026)** : le mot « Messages » est écrit en blanc dans la colonne de gauche, juste au-dessus du trait doré du bas, aligné à droite (à la verticale de « Se déconnecter »). Pour l’instant c’est un simple texte, sans action. Point 13.34 : doit-il devenir un lien (par exemple vers la bibliothèque de messages des Réglages, ou une future page Messages) ?

- **Menu : « Se déconnecter » (Danny, 01/12/2026)** : en bas à droite du menu de gauche, le lien « Verrouiller » s’appelle maintenant « Se déconnecter ». Son fonctionnement ne change pas : il verrouille la session et ramène à la page de connexion.

- **Connexion : encart blanc avec contour (Danny, 01/12/2026)** : sur la page de connexion, l’encart « Connexion » a un fond blanc, un contour fin gris-beige (#d9d6cb), des angles arrondis (18 px) et une légère ombre, comme sur la maquette fournie.

- **Consultations : taille des boutons de la barre (Danny, 01/12/2026)** : les boutons des jours (Lun 30, Mar 1…) et le bouton « + Consultation » prennent la taille du bouton « + Nouveau patient » : 36 px de haut, texte 14 px, marges de 14 px (avant : 38 px, texte 14,5 à 15 px). La barre d’outils de l’Agenda n’est pas modifiée.

- **Patients : colonne « Dossier » (Danny, 01/12/2026)** : le titre « Dossier patient » devient « Dossier » et la colonne est limitée à la largeur de ce titre (86 px, contre 130 px). La colonne « E-mail » récupère la place (environ 329 px sur un écran de 1600 px).

- **Patients : colonne « Prénom » (Danny, 01/12/2026)** : la colonne « Prénom » est élargie à 236 px, assez pour afficher 15 lettres ou caractères sans coupure, même avec des lettres larges (vérifié avec 15 « M »). Conséquence : la colonne « E-mail » passe à environ 285 px sur un écran de 1600 px.

- **Patients : bouton « Patients archivés » plus petit (Danny, 01/12/2026)** : le bouton en haut à droite de la page Patients (« Patients archivés » / « Patients actifs ») passe de 44 px à 32 px de haut (texte 13,5 px).

- **Bouton « Annuler » : rouge moins vif (Danny, 01/12/2026)** : le rouge des boutons « Annuler » passe de #FF4F4F à **#d25a55** (rouge corail adouci, texte blanc), dans toutes les fenêtres, y compris les fenêtres de confirmation. Cette valeur remplace celle de l’image fournie plus tôt (« Annuler rouge #FF4F4F »).

- **Ordonnance : bouton « Fermer » (Danny, 01/12/2026)** : dans la fenêtre de l’ordonnance, le bouton « Fermer » est en rouge orangé **#c0583e** (texte blanc), comme le bouton « Fermer » de la fiche.

- **Patients : largeur des colonnes (Danny, 01/12/2026)** : la colonne « Prénom » est réduite à 12 % de la largeur du tableau (24 % avant), ce qui agrandit la colonne « E-mail » (environ 374 px sur un écran de 1600 px, contre 337 px avant).

- **Fiche : bouton « Fermer » en rouge orangé (Danny, 01/12/2026)** : le bouton « Fermer » de la fiche passe du blanc à un rouge orangé doux, **#c0583e** (terre cuite, proche de l’orange #b4501e déjà utilisé pour les montants dus, mais moins soutenu), avec un texte blanc ; il se marie avec le bleu acier #4a7bab d’« Enregistrer » et avec les verts. Les autres boutons « Fermer » de l’application ne changent pas.

- **Patients : couleur du bouton Archiver (Danny, 01/12/2026)** : les boutons « Archiver » / « Désarchiver » du tableau Patients prennent le vert foncé **#587a45** (couleur de l’échantillon fourni, identique à l’ancien vert des boutons), avec un texte blanc. Les autres boutons verts de l’application restent en #dfe9d3.

- **Fiche : boutons Enregistrer / Fermer plus petits, nouveau bleu (Danny, 01/12/2026)** : les boutons « Enregistrer » et « Fermer » en haut à droite de la fiche passent de 44 px à 32 px de haut (texte 13,5 px). Le bleu d’« Enregistrer » passe de #215e99 à **#4a7bab**, un bleu acier moins prononcé mais pas pastel (texte blanc, contraste conservé).

- **Agenda : couleur des patients « Au cabinet » (Danny, 01/12/2026)** : le fond des étiquettes des rendez-vous au cabinet passe de #dfe9d3 à **#b2e4aa** (vert relevé sur l’échantillon fourni) ; la pastille « Au cabinet » de la légende suit. Les rendez-vous « À distance » (bleu) et « Indisponible » (gris) ne changent pas. Les boutons verts gardent #dfe9d3.

- **Couleur des boutons verts (Danny, 01/12/2026)** : tous les boutons verts (« + Nouveau patient », « Modifier », « Envoyer », « Valider », « Exporter mes données », « Archiver », « Confirmer », « Imprimer / PDF », « Se connecter »…) prennent le vert #dfe9d3 (celui des étiquettes « Au cabinet » de l’Agenda), avec un texte bleu nuit #0f3556 (le blanc n’est pas lisible sur ce vert clair) et un fin liseré #c6d6b6. La colonne de gauche (menu bleu nuit, dont l’onglet actif vert) n’est pas modifiée. Les boutons « Annuler » (rouge) et le bouton bleu « Enregistrer » de la fiche restent inchangés.

- **Jours de consultation protégés (Danny, 01/12/2026)** : supprimer ou déplacer un rendez-vous (corbeille, glisser-déposer) ne modifie jamais les « Jour(s) de consultation » de l’encart « Consultation » de la fiche santé : ils ne changent que si l’on modifie la fiche elle-même. Cette règle est couverte par un test automatique. Le contour pointillé de la corbeille est supprimé.

- **Agenda : corbeille (Danny, 01/12/2026)** : une icône Corbeille est placée en bas à droite de la page Agenda (à droite de la légende). On y glisse un rendez-vous (tenir le clic sur l’étiquette du patient, puis relâcher sur la corbeille, qui se teinte en rouge ; elle n’a pas de contour) : le rendez-vous est supprimé de l’agenda, la séance annulée étant gardée en mémoire. La petite fenêtre « Supprimer le RDV / Décaler le RDV » est supprimée : un clic sur un rendez-vous n’ouvre plus rien ; on déplace par glisser-déposer sur un autre créneau de la semaine affichée, on supprime par la corbeille. Une séance qui a déjà un statut ne peut être ni déplacée ni supprimée (message affiché). Point 13.33 : pour déplacer un rendez-vous vers une autre semaine, il faudrait un moyen supplémentaire (à décider).

- **Archivage depuis la page Patients (Danny, 01/12/2026)** : le bouton « Archiver ce patient » est supprimé de la fiche santé. Dans le tableau Patients, une colonne « Archiver » (à droite de « Dossier patient ») porte un bouton vert « Archiver » par patient ; il demande confirmation (« Archiver ce patient ? Son historique est conservé et il pourra être désarchivé. ») puis place le patient dans « Patients archivés ». Dans la liste des patients archivés, le bouton s’appelle « Désarchiver » et remet le patient dans les patients actifs. Il n’y a plus de case à cocher.

- **Fiche : « Autres » ; Ordonnance (Danny, 01/12/2026)** : le champ « Notes » du suivi thérapeutique s’appelle « Autres ». Dans la fenêtre de l’ordonnance (Prescription), une ligne « Autres » (case à cocher) s’ajoute sous « Traitement n°4 » : si « Autres » est renseigné dans la fiche, son texte s’affiche et la case est cochée ; sinon, une zone de texte placée dessous permet de l’écrire pour cette ordonnance (cette saisie n’est pas enregistrée dans la fiche). Sur l’ordonnance imprimée, chaque traitement (et « Autres ») est précédé d’un grand rond noir, le bloc est décalé vers la droite (52 mm du bord gauche, 20 mm du bord droit) et le texte passe à 14 pt, soit 14 px dans l’aperçu de la fenêtre (échelle 75 %).

- **Agenda : fenêtre d’un rendez-vous (Danny, 01/12/2026)** : un clic sur un rendez-vous ouvre une fenêtre au nom du patient, avec « Rendez-vous du JJ/MM/AAAA à HH:MM » et la question « Que souhaitez-vous effectuer ? », puis deux boutons : « Supprimer le RDV » (rouge ; après confirmation, la séance est annulée et gardée en mémoire dans l’historique, elle disparaît seulement de l’agenda) et « Décaler le RDV » (vert ; ouvre « Nouvelle date » puis « Nouveau créneau » avec les créneaux libres, boutons Annuler / Valider). Une consultation qui a déjà un statut ne peut ni être supprimée ni décalée (message affiché).

- **Agenda : glisser-déposer des rendez-vous (Danny, 01/12/2026)** : le bouton « + Rendez-vous » est supprimé. On déplace un rendez-vous à la souris : tenir le clic sur son étiquette, la glisser vers un autre créneau (autre jour et/ou autre heure de la semaine affichée) et relâcher. Le créneau visé est surligné en pointillés verts ; le message « Rendez-vous déplacé » confirme. Le serveur refuse un créneau déjà pris ou une séance qui a déjà un statut (message affiché). Un simple clic sur l’étiquette ouvre toujours la fenêtre de modification. La création d’un rendez-vous se fait désormais par « + Consultation » (page Consultations) ou depuis la fiche. Point 13.32 : à confirmer si un clic sur un créneau vide de l’agenda doit aussi créer un rendez-vous.

- **Accueil : espace avant « RDV » (Danny, 01/12/2026)** : dans la tuile des vacances, un espace est ajouté entre le chiffre et le mot « RDV » (environ 12 px).

- **Fiche santé : titres des encarts plus petits (Danny, 01/12/2026)** : les titres « Identité », « Consultation », « Suivi thérapeutique », « Arrêts » et « Dernières consultations » passent de 24 px à 19 px.

- **Agenda : navigation sur 4 semaines avant et après (Danny, 01/12/2026)** : chaque clic sur « Semaine précédente » recule d’une semaine, jusqu’à 4 semaines avant la semaine en cours ; chaque clic sur « Semaine suivante » avance d’une semaine, jusqu’à 4 semaines après. Aux limites le bouton est grisé. « Cette semaine » ramène à la semaine en cours. Les boutons précédente / suivante restent mis en avant tant qu’on est en dehors de la semaine en cours.

- **Fiche santé : titre pour les nouveaux patients (Danny, 01/12/2026)** : le titre est « Fiche santé de … » pour tous les patients, y compris un nouveau patient : il affiche « Fiche santé de nouveau patient » puis se complète au fil de la saisie (« Fiche santé de DUPONT Claire »). Remplace la mention « Fiche santé — nouveau patient ».

- **Fiche : couleurs des statuts ; Accueil : heures sans « h » (Danny, 01/12/2026)** : dans « Dernières consultations » de la fiche, le mot « Réglé » est en vert et « En sus » en rouge. Sur l’Accueil, la tuile « Heures de consultation » affiche le nombre seul (par exemple « 1 », plus « 1 h »).

- **Fiche santé : « Antécédent(s) » supprimé, Suivi plus large, Arrêts sur une colonne (Danny, 01/12/2026)** : le champ « Antécédent(s) » n’est plus dans la fiche (la valeur déjà enregistrée pour un patient est conservée en arrière-plan). L’encart « Suivi thérapeutique » est élargi ; l’encart « Arrêts » est réduit à une seule colonne de 215 px (Date du 1er arrêt, Fréquence en jours, Fin des droits en mois, l’un sous l’autre).

- **Fiche santé : nouvelle disposition du suivi et encart « Arrêts » (Danny, 01/12/2026)** : le « Suivi thérapeutique » est sur 3 colonnes : ligne 1 Pathologie 1 à 3 ; ligne 2 Traitement 1 à 3 ; ligne 3 Traitement 4 (sous le traitement 1), Notes (sous le traitement 2) et le bouton « Imprimer Ordonnance » (sous le traitement 3) ; ligne 4 Antécédent(s) sur toute la largeur. Un nouvel encart « Arrêts » est à droite du suivi : « Date du 1er arrêt » (date), puis en dessous « Fréquence (en jours) » (entier de 1 à 365) et « Fin des droits (en mois) » (entier de 0 à 120). Les trois champs sont facultatifs et enregistrés dans la fiche. Point 13.31 : à quoi serviront ces informations (calcul d’une date de fin de droits, rappel…) ? Pour l’instant elles sont seulement enregistrées.

- **Fiche : titre (Danny, 01/12/2026)** : le titre de la fenêtre « Fiche médicale — NOM Prénom » devient « Fiche santé de NOM Prénom » ; pour un nouveau patient : « Fiche santé — nouveau patient ».

- **Consultations du jour : séance verrouillée « En sus » tant qu’une dette existe (Danny, 01/12/2026)** : tant qu’un patient doit des séances (solde > 0), toute séance à laquelle il assiste, au cabinet ou en distanciel, est cochée « En sus » automatiquement dès que la présence est cochée, et les cases « Réglé » et « En sus » de cette ligne sont grisées : impossible de les modifier. Le verrou disparaît quand le solde du patient est soldé (règlement saisi en Comptabilité). Décocher la présence reste possible (correction d’une erreur) et retire le verrou. Sans dette, le choix reste libre. Cette règle s’applique aux nouvelles présences cochées, pas aux séances déjà enregistrées avant ce changement.

- **Fiche médicale : « Imprimer Ordonnance » et « Antécédent(s) » permutés (Danny, 01/12/2026)** : le bouton « Imprimer Ordonnance » est maintenant en haut à droite du « Suivi thérapeutique » (à droite de « Pathologie 3 »), et le champ « Antécédent(s) » est en bas à droite (à droite de « Traitements »). La permutation vaut pour toutes les fiches médicales.

- **Fiche médicale : liste « En distanciel » (Danny, 01/12/2026)** : dans l’encart « Consultation », une troisième liste « En distanciel » est ajoutée à droite de « Fréquence » (même présentation) avec les choix Aucun (par défaut), 1 semaine, 15 jours, 3 semaines, 1 mois. La valeur est enregistrée dans la fiche du patient ; elle ne modifie pas encore l’agenda (à préciser : voir point 13.30). L’encart garde sa taille ; ses trois listes se partagent la largeur.
- 13.30 — « En distanciel » : à quoi doit servir cette durée dans l’agenda (par exemple, une séance sur N en distanciel au lieu du cabinet) ? Pour l’instant, l’information est seulement enregistrée.

- **Accueil : chiffres en italique (Danny, 01/12/2026)** : tous les chiffres de la page Accueil sont en italique, sauf dans l’encart de la date du jour (tuile bleue : jour, numéro, mois, saint), qui reste en police normale : les quatre autres tuiles de « Cette semaine » (consultations, séances à distance, heures, date du jour, RDV de vacances), les dates (titre de la semaine, vacances, « Aujourd’hui ») et les trois compteurs de « Aujourd’hui ».

- **Patients : trait vertical après « Nom » (Danny, 01/12/2026)** : un trait vertical sépare maintenant les colonnes Nom et Prénom, comme les autres colonnes du tableau.

- **Bouton « Enregistrer » supprimé des pages (Danny, 01/12/2026)** : le bouton bleu « Enregistrer » en haut à droite des pages Agenda, Consultations, Patients et Comptabilité est supprimé (il ne faisait qu’afficher « Tout est enregistré » : les données sont enregistrées automatiquement à chaque modification). Le bouton « Enregistrer » de la fiche médicale reste, car il enregistre réellement la fiche.

- **Fenêtres : boutons plus petits (Danny, 01/12/2026)** : dans toutes les fenêtres (Agenda, Consultations, Patients, Réglages), les boutons du pied de fenêtre « Annuler », « Valider », « Ajouter » et « Confirmer » passent de 44 px à 34 px de haut (texte 14 px). « Annuler » reste rouge, « Valider » / « Confirmer » restent verts.

- **Réglages : encarts du bas plus courts (Danny, 30/11/2026)** : la rangée du bas (Mot de passe, Verrouillage, Transfert, Sauvegardes) prend seulement la hauteur de son contenu (environ 232 px sur un écran de 830 px) ; la rangée du haut (Message SMS, Bibliothèque) prend toute la place restante. Les deux traits dorés restent respectés (haut : +16 px sous le sous-titre ; bas : la rangée s’arrête sur le trait).

- **Réglages : jamais au-delà du trait doré du bas (Danny, 30/11/2026)** : pour les écrans de 790 px de haut ou moins, les encarts deviennent plus compacts (marges, titres et textes un peu plus petits). Vérifié sans dépassement ni défilement à 780, 700 et 640 px de haut ; la rangée du bas s’arrête exactement sur le trait doré du bas.

- **Réglages : les deux traits dorés et boutons alignés (Danny, 30/11/2026)** : les encarts sont entre le trait doré du haut (+16 px sous le sous-titre) et le trait doré du bas. Les boutons de la rangée du bas (Modifier du mot de passe, Valider du verrouillage, Exporter mes données, Sauvegarder maintenant) sont sur le même plan horizontal, en bas de leurs encarts (mesuré : même hauteur, 679 à 707 px sur un écran de 780 px).

- **Réglages : message SMS en entier, boutons alignés (Danny, 30/11/2026)** : le message SMS et celui de la bibliothèque s’affichent en entier (plus de barre de défilement) ; le bouton « Modifier » du Message SMS est à la même hauteur que le bouton « Modifier » de la bibliothèque (boutons placés en bas de chaque encart, y compris dans la rangée du bas).

- **Réglages : largeurs de la rangée du haut (Danny, 30/11/2026)** : « Message SMS » occupe la moitié de la largeur (6 colonnes sur 12, au lieu de 4) et « Bibliothèque de messages prédéfinis » l’autre moitié (6 colonnes, au lieu de 8).

- **Réglages : Message SMS encore moins haut (Danny, 30/11/2026)** : la zone de texte du message SMS (et celle de la bibliothèque, qui partage la même rangée) est limitée à 110 px ; au-delà, une barre de défilement apparaît dans la zone. La rangée du haut passe d’environ 346 px à 278 px sur un écran de 780 px de haut.

- **Verrouillage de compte : texte (Danny, 30/11/2026)** : « Le compte se verrouille après 30 minutes sans activité. Vous pouvez sélectionner une autre durée ci-dessous. » (la durée suit le choix enregistré ; « par défaut » reste indiqué dans la liste).

- **Réglages sur écran peu haut (Danny, 30/11/2026)** : grille à 12 colonnes. En haut : Message SMS (4 colonnes, donc plus large et moins haut) et Bibliothèque de messages (8 colonnes). En bas : Mot de passe, Verrouillage de compte, Transfert, Sauvegardes (3 colonnes chacun). Vérifié sans défilement ni texte coupé pour des écrans de 780 px et 900 px de haut, la rangée du bas descendant jusqu’au trait doré du bas.

- **Réglages : Message SMS moins haut (Danny, 30/11/2026)** : la rangée du haut prend la hauteur de son contenu (le message SMS s’affiche en entier, sans barre de défilement) et la rangée du bas prend tout le reste, jusqu’au trait doré du bas (842 px).

- **Réglages : boutons plus petits (Danny, 30/11/2026)** : tous les boutons des encarts de Réglages passent de 36 px à 28 px de haut (texte 12,5 px). Les encarts restent entre le sous-titre (+16 px) et le trait doré du bas (842 px).

- **Patients : colonnes du tableau (Danny, 30/11/2026)** : « Dossier patient » est ajustée à la largeur de son titre (148 px), « Téléphone » est réduite (150 px), « Nom », « Prénom » (24 % chacune) et « E-mail » (le reste) sont élargies.

- **Comptabilité (Danny, 30/11/2026)** : les lignes des patients du tableau « Règlement en attente » font 44 px de haut (comme les lignes de « Consultations réglées »). Les deux cartes s’arrêtent au trait doré du bas (842 px sur un écran de 900 px de haut) au lieu de le dépasser : la page ne défile plus.

- **Réglages : règle des traits dorés (Danny, 30/11/2026)** : sur la partie droite, les encarts commencent 16 px sous le sous-titre et la rangée du haut est plus haute (3 parts) que celle du bas (2 parts), qui descend jusqu’au trait doré du bas (mesuré : 840 px sur un écran de 900 px de haut).

- **Signature des messages (Danny, 30/11/2026)** : chaque message de la bibliothèque se termine par « Patrick LAMBOULEY » (ligne séparée). Un message déjà modifié et enregistré garde son texte tel quel : la signature est à y ajouter à la main.

- **Mot de passe : 8 caractères minimum (Danny, 29/11/2026)** : la carte « Mot de passe » indique « Veuillez saisir un mot de passe différent des trois derniers (8 caractères minimum) ». La longueur minimale passe de 10 à 8 caractères pour tous les mots de passe (création du compte, changement, clé de secours, export).

- **Verrouillage de compte (Danny, 29/11/2026)** : le texte indique « Le compte se verrouille tout seul après 30 minutes sans activité (par défaut). » (la mention « (par défaut) » n’apparaît que pour 30 minutes). Choisir une autre durée dans la liste ne l’applique plus tout de suite : un bouton vert « Valider », toujours visible à côté de la liste, enregistre le choix. Les boutons « Changer » des cartes Mot de passe et Message SMS s’appellent « Modifier ».

- **Réglages sur une seule page (Danny, 29/11/2026)** : les six encarts (Message SMS, Sauvegardes, Transfert, Mot de passe, Verrouillage de compte, Bibliothèque de messages prédéfinis pour retard, absence ou fermeture) s’affichent ensemble, sans défilement, avec, en haut, « Message SMS » à gauche et « Bibliothèque de messages prédéfinis pour retard, absence ou fermeture » à droite, puis en dessous Mot de passe, Verrouillage de compte, Transfert et Sauvegardes ; la phrase d’explication sous le titre des notifications est supprimée (Danny, 29/11/2026). Tous les boutons d’action des Réglages sont verts ; « Annuler » reste rouge.

- **Bibliothèque de messages prédéfinis pour retard, absence ou fermeture (Danny, 29/11/2026)** : nouvelle carte pleine largeur dans Réglages. Elle contient 8 messages prêts à l’emploi répartis en 3 catégories : Absence du praticien (3), Retard du praticien (3), Fermeture exceptionnelle du cabinet (2). Les autres catégories (annulation, rappels, absences planifiées) ont été retirées à la demande de Danny. La carte se présente en un seul menu déroulant « Message » (messages groupés par catégorie, sans menu « Situation »), le texte du message choisi s’affichant dessous ; ordre du menu : Retard, puis Absence, puis Fermeture (Danny, 30/11/2026). Deux boutons : « Modifier » (texte libre, 600 caractères au maximum, Annuler rouge / Valider vert) et « Envoyer ». Les éléments entre crochets (`[date]`, `[heure]`, `[XX]`) sont à compléter au moment de l’envoi. Envoi individuel ou collectif : on choisit « Patients ayant un rendez-vous le jour choisi » ou « Tous les patients » ; l’application ne possède pas de passerelle SMS, elle prépare donc un message par patient (bouton « Ouvrir Messages », comme pour le SMS d’indisponibilité) et propose « Copier le message ». Les textes modifiés sont enregistrés dans les données chiffrées.
> Bonjour.
> J'ai tenté de vous joindre aujourd'hui, dans la perspective de notre rendez-vous habituel prévu ce jour.
> Je vous serais reconnaissant de bien vouloir me confirmer, par retour de message, si notre rendez-vous est bien maintenu.
> Dans l'attente de votre retour.
> Bien cordialement,
>
> Patrick LAMBOULEY

## 7. Patients (maquette « Patients »)

**En-tête.**
- Titre « Patients ».
- Sous-titre « [N] patients · classés par nom puis prénom ».
- Boutons « Enregistrer » et « + Nouveau patient ».

**Recherche et filtre.**
- Champ « Rechercher par nom ou prénom… ». La recherche ignore les accents et les majuscules.
- Filtre alphabétique « Tous, A … Z » sur la première lettre du nom ; la lettre active est sur fond vert.

**Tableau.**
- Colonnes : NOM (en gras, majuscules) · PRÉNOM · TÉLÉPHONE · E-MAIL · DOSSIER PATIENT (icône dossier).
- Tri par nom puis par prénom.
- Le nombre de patients (« 42 patients », en gras) est rappelé **sous le tableau, à droite**, à la place de la légende.
- **Colonne « Date de naissance » :** elle figure sur la maquette mais elle est **supprimée** (décision 13.2 de Danny). La décision l'emporte sur la maquette.
- **Règles d'or :** le tableau est agrandi jusqu'au trait doré du bas et défile à l'intérieur (barre de défilement à droite). La barre de recherche est à 16 px sous le sous-titre ; le bouton « + Nouveau patient » est à droite, sur la ligne sous le sous-titre.
- **Filtre alphabétique :** boutons ronds, « Tous » en vert quand il est actif, centrés sous la recherche.

**Archivage.**
- Un patient peut être archivé sans perdre son historique.
- Une liste « Patients archivés » permet de le consulter et de le désarchiver.

## 8. Fiche médicale (maquette « Fiche médicale »)

**Fenêtre.**
- Fenêtre au-dessus de la page, intitulée « Fiche médicale — [NOM Prénom] ».
- Boutons « Enregistrer » (bleu `#215e99`) et « Fermer ».
- **Fond des encarts (Danny, 28/11/2026) :** la fenêtre garde son fond crème rosé, mais les **quatre encarts** situés sous les titres « Identité », « Consultation », « Suivi thérapeutique » et « Dernières consultations » ont un **fond blanc**. Les champs à l'intérieur sont aussi blancs, avec un fin contour.
- **Couleurs de la fiche (Danny, 28/11/2026) :** ce sont celles du projet (section 2), comme sur la maquette de Consultations du jour : fenêtre sur **fond crème**, titres et bouton « Enregistrer » en **bleu nuit**, bouton « Imprimer Ordonnance » en **vert sauge**, onglets des titres de blocs et en-têtes de colonnes en **beige clair**, filets et contours en gris-beige clair, mention « Prototype - données fictives » en gris. Le bleu vif et le rose de l'ancienne maquette de la fiche ne sont plus utilisés.
- **Marge du bas (Danny, 29/11/2026) :** dans les encarts « Identité », « Consultation » et « Suivi thérapeutique », il y a **8 px de marge intérieure** sous le dernier champ (soit 8,8 px avec la ligne du bas de l'encart). Les messages d'erreur vides ne prennent aucune place.
- **Même hauteur (Danny, 29/11/2026) :** les blocs « Identité » et « Consultation », côte à côte en haut de la fiche, ont **exactement la même hauteur**. Le plus court s'étire à la hauteur de l'autre.
- **Onglets collés (Danny, 28/11/2026) :** le titre de chaque bloc (« Identité », « Consultation », « Suivi thérapeutique », « Dernières consultations ») est un onglet **collé** à l'encart blanc qui est dessous, sans espace entre les deux, comme un intercalaire.

### 8.1 Bloc « Identité »
**Disposition (Danny, 29/11/2026) :** 3 colonnes. Première ligne : Nom, Prénom (large), Téléphone (étroit). Deuxième ligne : N° Sécurité sociale, **E-mail** (sous le Prénom, même largeur), **Mutuelle** (sous le Téléphone, même largeur). Le Prénom a la largeur qu'avait le Téléphone, et inversement ; l'E-mail a la place de la Mutuelle, et inversement.

- **Nom** (obligatoire).
- **Prénom** (obligatoire).
- **Téléphone** (obligatoire, format français contrôlé). **Mise en forme automatique (Danny, 29/11/2026) :** dès qu'un numéro est saisi, les chiffres sont regroupés **2 par 2, séparés par un espace** (« 06 12 34 56 78 »). Un numéro tapé ou collé au format international (« +33 6 12 34 56 78 ») est converti en « 06 12 34 56 78 ». Seuls les chiffres sont gardés, dans la limite de 10.
- **N° Sécurité sociale** (obligatoire) : affiché en **15 petites cases d'un caractère**, groupées par de petits traits de séparation, comme sur l'exemple fourni par Danny le 28/11/2026 (il remplace le champ unique de la maquette) :

  | Groupe | 1 | 2 | 3 | 4 | 5 | 6 | 7 |
  |---|---|---|---|---|---|---|---|
  | Cases | 1 | 2 | 2 | 2 | 3 | 3 | 2 |
  | Exemple | 1 | 54 | 02 | 50 | 025 | 005 | 72 |
  | Sens | sexe | année | mois | département | commune | ordre | clé |

  - on tape au clavier ; le curseur passe **tout seul à la case suivante**, et la touche « Retour arrière » revient à la case précédente ;
  - on peut aussi **coller** un numéro entier : les espaces sont ignorés et les cases se remplissent ;
  - seuls les **chiffres** sont acceptés ; exception : les départements de Corse, « 2A » et « 2B », acceptent la lettre A ou B dans la case concernée ;
  - la **clé** (les 2 dernières cases) est contrôlée à partir des 13 premiers chiffres (clé = 97 − le reste de la division par 97) ; en cas d'erreur, les cases sont encadrées en rouge, avec un message ;
  - les 15 cases tiennent sur une seule ligne dans la fenêtre de la fiche, à la place du champ large.
- **Mutuelle** (obligatoire) : cases Oui / Non, une seule possible.
- **E-mail** (facultatif, format contrôlé).

### 8.2 Bloc « Consultation »
- **Jour(s) de consultation(s)** (obligatoire) : cases L. Ma. Me. J. V. S., plus la case **Zone C**, qui veut dire « accepte d'être appelé à distance pendant les vacances zone C ».
- **Tarif de la consultation** (obligatoire) : menu déroulant de 30 € à 150 € par pas de 5 €, plus « Autre montant ».
- **Fréquence** (obligatoire) : menu 1 semaine / 15 jours / 3 semaines / 1 mois. Elle indique tous les combien le patient vient au cabinet ; les autres semaines, la séance a lieu par téléphone (voir 5, « Rendez-vous répétés »).

### 8.3 Bloc « Suivi thérapeutique »
- **Pathologie 1, 2, 3** : trois menus côte à côte. La liste propose des catégories courantes, plus « Autre ». Elle sert à la saisie et n'établit pas de diagnostic. Les catégories :
  - Troubles dépressifs ;
  - Troubles bipolaires ;
  - Troubles anxieux ou liés à la peur ;
  - Troubles obsessionnels compulsifs et apparentés ;
  - Troubles liés au stress ou à un traumatisme ;
  - Trouble de l'adaptation ;
  - Troubles dissociatifs ;
  - Troubles à symptomatologie somatique ;
  - Troubles des conduites alimentaires ;
  - Troubles du sommeil ;
  - Troubles de la personnalité ;
  - Troubles liés à l'usage de substances ou comportements addictifs ;
  - Troubles neurodéveloppementaux (dont TDAH, autisme) ;
  - Autre.
- **Antécédent(s)** : texte libre.
- **Traitement 1 à 4** : quatre champs texte.
- **Notes** : texte libre, facultatif.
- **Traitements :** le bouton vert « Imprimer Ordonnance » ouvre l'ordonnance ; les cases Tr.n°1 à Tr.n°4 ne sont plus dans la fiche (Danny, 01/12/2026) : le choix des traitements à imprimer se fait dans la fenêtre de l'ordonnance, où chaque case s'appelle « Traitement n°X », avec le nom du traitement actuel écrit juste en dessous, à droite de la case ( « (vide) » et case grisée si le traitement n'est pas renseigné). Tous les traitements renseignés sont cochés par défaut.

### 8.4 Bloc « Dernières consultations »
- **Trois blocs côte à côte** de 3 lignes, soit les **9 dernières consultations** (maquette), de la plus récente à la plus ancienne. Un tiret signale une case vide.
- Chaque bloc a trois colonnes : DATE (« JJ/MM/AAAA »), LIEU (cabinet / distanciel / indisponible → SMS) et STATUT (réglé / en sus).
- **Séparation blanche (Danny, 28/11/2026) :** les trois blocs sont séparés par un **espace blanc** bien visible, y compris entre le 2ᵉ et le 3ᵉ bloc : la barre beige d'en-tête (DATE · LIEU · STATUT) de chaque bloc s'arrête avant la barre du bloc suivant.
- La date de première consultation est calculée depuis l'historique.

### 8.5 Ordonnance
- C'est une page **A4 portrait** imprimable, qu'on peut aussi enregistrer en PDF.
- Elle reproduit la **feuille d'ordonnance du docteur** (fichiers « Feuille d'ordonnance.docx » et « Feuille d'ordonnance.pdf », fournis le 26/11/2026 ; le PDF sert de référence pour les positions sur la page). Les trois blocs, en bleu, sont repris **tels quels** à partir des images du document :

| Emplacement | Contenu (exact) |
|---|---|
| **En haut à gauche** (en-tête) | Docteur Patrick LAMBOULEY · *Attaché des Hôpitaux de Paris* · PSYCHIATRE - PSYCHANALYSTE · 32 Bis, Rue de Paris · 94470 BOISSY-SAINT-LÉGER · Sur Rendez-vous · Tél. : 01-45-69-00-04 |
| **En bas à gauche** | numéro vertical « 9 191916 2 231082 » · caducée · « N° RPPS : » avec code-barres et le numéro 10001230324 |
| **En bas à droite** | « N° AM : » avec code-barres et le numéro 941702441 · cadre en pointillés pour le cachet |

- **Contenu ajouté par le site** (décision de Danny du 26/11/2026) :
  - **la date du jour**, au format **JJ / MM / AAAA**, en haut **à droite**, en face de l'en-tête ;
  - **3 lignes sous la date : le NOM et le Prénom du patient** ;
  - **le mot « Ordonnance »**, centré et **souligné**, juste sous l'en-tête ;
  - sous le mot « Ordonnance », **le texte** des traitements cochés (Traitement n°1 à n°4), un par ligne, dans l'ordre de leur numéro (n°1, puis n°2, etc.). **Sans chiffre devant, et sans les mots « Traitement n°… »**. Ces libellés restent seulement dans la fiche médicale.
- La signature se fait à la main, sur la feuille imprimée.
- **Boutons de l'aperçu (Danny, 29/11/2026) :** « Imprimer / PDF » et « Fermer » sont placés à droite de l'ordonnance, **à mi-hauteur de la page**, pour ne pas avoir à faire défiler l'écran.
- Les codes-barres sont repris comme **images** du document d'origine, pour qu'ils restent lisibles. Ils ne sont pas redessinés.

### 8.6 Règles de la fiche
- **Règles d'or :** la fiche médicale en est **exclue** (décision de Danny du 28/11/2026). Elle garde la mise en page de sa maquette.
- **Saisie sûre :** aucune donnée saisie n'est affichée sans protection (pas d'`innerHTML`).
- **Champ manquant :** un champ obligatoire vide ou invalide est encadré en rouge, avec un message, et l'enregistrement est refusé.
- **Fermeture sans enregistrer :** si des changements ne sont pas enregistrés, le site demande « Fermer sans enregistrer ? ».
- **Mode de modification :** comme sur la maquette, les champs se modifient directement et le bouton « Enregistrer » valide. Il n'y a pas de bouton « Modifier ».
- **Arrêts maladie :** supprimés, car ils sont absents de la maquette.
- **Pas de champs postaux :** pas d'adresse postale ni de contact d'urgence.

## 9. Comptabilité (maquette « Comptabilité »)

**En-tête.**
- Titre « Comptabilité ».
- Sous-titre « Règlements reçus et sommes restant à percevoir ».
- Menu de période : Cette semaine · Semaine dernière · Mois en cours · un mois au choix (« Novembre 2026 »…).
- Bouton « Enregistrer ».

**Carte « Règlement en attente »** (bouton « Imprimer / Export PDF »).
- Colonnes :
  - PATIENT (lien qui ouvre le détail des consultations dues) ;
  - CONSULTATIONS (dates « 23/11, 26/11 ») ;
  - LIEU (« Au cabinet / En distanciel ») ;
  - MONTANT dû, en rouge ;
  - **RÈGLEMENT** : champ où l'on tape la somme reçue ;
  - SOLDE, en rouge.
- Ligne « Total : … € ».
- **Saisir un règlement :**
  - il peut être **partiel** ou couvrir **plusieurs consultations** ;
  - il est **daté du jour du paiement** et compté dans la période de ce paiement ;
  - il garde le lien avec les consultations d'origine ;
  - il règle d'abord la **séance impayée la plus ancienne**, puis les suivantes :
    - une séance **entièrement payée** disparaît de la colonne CONSULTATIONS ;
    - une séance **partiellement payée** garde sa date, et son SOLDE est réduit du montant reçu (voir 13.15) ;
  - le MONTANT, le SOLDE et le total sont recalculés à chaque règlement ;
  - aucun moyen de paiement n'est enregistré.

**Carte « Consultations réglées »** (bouton « Imprimer / Export PDF »).
- Colonnes : PATIENT · CONSULTATIONS · LIEU · MONTANT, en vert.
- Ligne « Total perçu : … € ».
- Un résumé de la période (nombre de consultations, nombre en distanciel et heures) était prévu dans l'ancien cahier mais **n'est pas sur la maquette** : il n'est donc pas affiché (voir 13.27).

**Règles d'or sur la Comptabilité (précisées le 28/11/2026).**
- Il y a deux tableaux dans la page. Les deux sont agrandis de façon à **se partager la hauteur** : le tableau « Consultations réglées » (en bas) se termine au trait doré du bas, et « Règlement en attente » (en haut) prend la place qui reste. Ils défilent à l'intérieur quand ils sont longs.
- Les lignes « Total : … € » sont **dans** leur carte, juste sous chaque tableau. La ligne « Total perçu » de la carte du bas passe donc **sous le trait**, comme une légende (voir 13.26).
- Le titre, le sous-titre et les boutons d'en-tête sont au-dessus du trait du haut.

**Règles.**
- **Tarif :** le tarif du patient s'applique sans exception. Si le tarif change, les séances passées déjà réglées (ou partiellement réglées) gardent l'ancien tarif ; les séances sans aucun règlement prennent le nouveau tarif (Danny, 01/12/2026).
- **PDF des sommes perçues :** il s'imprime **sans les noms des patients**. Les autres impressions gardent les noms.
- **Net perçu :** il n'apparaît pas en Comptabilité (absent de la maquette) ; il est affiché dans la Rétrospective.
- **Méthode d'impression :** fonction « Imprimer » du navigateur, puis « Enregistrer au format PDF », avec une mise en page prévue pour l'impression.

## 10. Rétrospective hebdomadaire (maquette « Rétrospective »)

**En-tête.**
- Titre « Rétrospective hebdomadaire ».
- Sous-titre « Synthèse de la semaine en cours · du Lundi … au Samedi … ».
- Bouton « Imprimer / Export PDF ».

**Six cartes** :

| Carte | Valeur | Pourcentage dessous |
|---|---|---|
| Honoraires perçus (bruts) | somme des règlements de la semaine | perçus ÷ (perçus + en sus) |
| Consultations honorées | nombre au cabinet + en distanciel | honorées ÷ total des consultations |
| Moyenne séance (fond pêche) | honoraires perçus ÷ nombre de consultations réglées | — |
| Net perçu (après abattement) | honoraires perçus × taux, deux décimales | case « Taux » modifiable, **0,37** par défaut |
| Honoraires en sus (fond pêche) | somme encore due pour la semaine | en sus ÷ (perçus + en sus) |
| Consultations annulées | « Indisponible → SMS » + annulés | annulées ÷ total |

*Vérification sur la maquette :* 2 130 × 0,37 = 788,10 € ; 2 130 ÷ (2 130 + 490) = 81 % ; 45 ÷ 46 = 98 %.

**Graphique « Répartition des consultations par jour »** (maquette du 27/11/2026, il remplace l'ancienne case par jour).
- **Type :** histogramme à 2 barres par jour, du lundi au samedi (« Lun 23/11 » … « Sam 28/11 »).
- **Barres :** bleue = **Au cabinet**, orange = **En distanciel** (légende sous le graphique). Le nombre est écrit en gras au-dessus de chaque barre.
- **Axe vertical :** « Nombre de consultations », gradué de 1 en 1, avec une échelle automatique.
- **Source des données :** uniquement la page **Consultations du jour** (section 6). Pour chaque jour : nombre de lignes cochées « Au cabinet » (bleu) et nombre de lignes cochées « En distanciel » (orange). Les lignes « Indisponible → SMS » et les lignes sans case de présence ne comptent pas.
- **Mise à jour :** immédiate dès qu'une case change dans Consultations du jour, y compris pour une semaine passée.
- **Jour sans consultation :** les barres sont à 0, sans erreur.

**Graphique « Rendement et revenu par jour »** (maquette du 27/11/2026).
- **Type :** histogramme à 2 barres par jour, du lundi au samedi.
- **Barres :** verte = **Rendement horaire (€/h)**, dorée = **Revenu moyen par séance (€)** (légende sous le graphique). La valeur est écrite au-dessus de chaque barre : « 60,00 €/h » et « 60,00 € ».
- **Axe vertical :** en euros (0 €, 10 €, 20 € …), échelle automatique selon la plus grande valeur.
- **Jour sans calcul possible :** un tiret « - » à la place des barres.
- **Sous-titre « Exemple fictif pour le lundi » :** il est présent sur la maquette parce que les données y sont fictives. Il n'apparaît pas dans le vrai site.

*Calcul 1 : rendement horaire (€/h), pour chaque jour.*
- **Formule :** rendement horaire = total des sommes effectivement perçues dans la journée ÷ amplitude horaire journalière.
- **Amplitude horaire :** heure de fin de la dernière séance − heure de début de la première séance de la journée.
- **Résultat :** en euros par heure, avec **2 décimales**.
- **Exemple :** première séance 09h00, dernière séance 17h00, 480 € perçus → amplitude 8 heures → 480 ÷ 8 = **60,00 €/h**.
- **Protection :** si les horaires sont identiques (amplitude égale à 0) ou manquants, il n'y a aucune division et le résultat est « - ».

*Calcul 2 : revenu moyen par séance (€), pour chaque jour.*
- **Formule :** revenu moyen par séance = total des sommes effectivement perçues dans la journée ÷ nombre total de séances réalisées dans la journée.
- **Résultat :** en euros, avec **2 décimales**.
- **Exemple :** 480 € perçus, 8 séances réalisées → 480 ÷ 8 = **60,00 €**.
- **Protection :** si aucune séance n'a été réalisée, il n'y a aucune division et le résultat est « - ».

*Définitions communes aux deux calculs (voir 13.22).*
- **Séance réalisée :** ligne cochée « Au cabinet » ou « En distanciel » dans Consultations du jour. Une ligne « Indisponible → SMS » n'est pas une séance réalisée.
- **Sommes effectivement perçues :** le revenu de la journée est calculé **uniquement à partir des consultations de ce jour** dans Consultations du jour : les séances du jour cochées « Réglé » et celles cochées « En sus », chacune à son tarif (décision de Danny du 27/11/2026).
- **Règlements de la Comptabilité :** la saisie d'un règlement pour une séance d'un jour antérieur n'est **jamais prise en compte** dans ces graphiques. Aucun règlement saisi en Comptabilité n'y compte, donc il n'y a pas de double comptage. Cette règle ne concerne que les deux graphiques du rendement et du revenu moyen ; les cartes du haut gardent leurs propres règles.
- **Début et fin :** l'heure de début est l'heure de la ligne dans Consultations du jour ; l'heure de fin est l'heure de début de la dernière séance, plus 20 minutes (durée d'une séance).
- **Mise à jour :** automatique, dès qu'une case change dans Consultations du jour.

**Navigation de semaine (Danny, 29/11/2026).** En haut à droite, à côté de « Imprimer / Export PDF », il n'y a que le bouton « ‹ » (semaine précédente) et « Cette semaine ». Le bouton « › » (semaine suivante) est **supprimé**.

**Valeurs sans décimales et barres rapprochées (Danny, 29/11/2026).** Sur le graphique « Rendement et revenu par jour », les valeurs écrites au-dessus des barres sont **arrondies à l'euro** (« 173 €/h », « 58 € ») : plus de décimales à l'affichage. Le calcul reste fait avec 2 décimales. Dans les deux graphiques, les deux barres d'un même jour sont **rapprochées** : 3 px seulement les séparent.

**Disposition des graphiques (Danny, 29/11/2026).** Les deux graphiques (« Répartition des consultations par jour » et « Rendement et revenu par jour ») sont **côte à côte**, à largeur égale, sous les six cartes. Leur bas est exactement au niveau du **trait doré du bas** du menu : ils ne le dépassent pas. Chaque graphique est redessiné à la taille de son encart pour remplir toute sa hauteur. Sur les barres du rendement, la valeur est écrite sur une ligne et l'unité (« €/h » ou « € ») sur la ligne du dessous, pour que les étiquettes ne se chevauchent pas.

**Règles d'or sur la Rétrospective.** Elle n'a pas de tableau. Le titre et le sous-titre sont au-dessus du trait doré du haut ; les six cartes sont à 16 px sous le sous-titre ; les légendes des graphiques peuvent passer sous le trait du bas.

**Autres règles.**
- **Choix de la semaine :** les semaines passées restent consultables et **modifiables**.
- **Encart « Sommes dues » supprimé (Danny, 29/11/2026) :** la Rétrospective n'a plus de tableau « Sommes dues » ni de case « À reporter ». Les astérisques rouges de l'Agenda et des Consultations ne viennent plus que des consultations antérieures encore dues.

## 11. Données, stockage et sauvegardes

- **Base locale chiffrée :** une vraie base de données sur l'ordinateur, avec un modèle cohérent : utilisateurs, patients, rendez-vous et séries, consultations, règlements, réglages.
- **Aucune donnée fictive dans la version réelle.**
- **Mode DÉMO :** un jeu de démonstration séparé, ouvert par son propre lanceur, avec des noms préfixés « DÉMO ».
- **Chiffrement :**
  - les données sont chiffrées sur le disque ;
  - la clé est protégée par le mot de passe de chaque utilisateur ;
  - les mots de passe ne sont jamais stockés en clair.
- **Sauvegardes :**
  - sauvegarde **automatique et chiffrée toutes les 30 minutes** ;
  - dossier « Cabinet-Sauvegardes » dans Documents (sur le MacBook Pro du docteur ; sur le PC Windows pendant la phase d'essai) ;
  - conservation : toutes les sauvegardes des 7 derniers jours, puis 1 sauvegarde par jour pendant **2 ans** ;
  - « Sauvegarder maintenant » à la demande.
- **Transfert vers le Mac :**
  - l'**export** produit un fichier chiffré unique, protégé par un mot de passe d'export ;
  - la **restauration** se fait sur l'autre ordinateur et a été testée.
- **Pages à jour (Danny, 29/11/2026) :** quand les fichiers des pages (apparence, textes, images) changent pendant qu'un onglet est ouvert, une fenêtre « Pages mises à jour » propose **« Actualiser maintenant »** (ou « Plus tard »). Le site le vérifie toutes les 20 secondes ; sur la page de connexion, il s'actualise tout seul.
- **Synchronisation du site et de ses pages (Danny, 29/11/2026) :** si le code du serveur change pendant qu'il tourne, ou si une page demande une fonction que le serveur ne connaît pas encore (message « Page inconnue »), une fenêtre « Mise à jour installée » propose **« Redémarrer maintenant »**. Le lanceur relance le serveur tout seul et la page se recharge. Sans lanceur, la fenêtre demande de fermer la fenêtre noire et de la relancer.
- **Historique :** rien n'est supprimé définitivement. Les rendez-vous annulés et les patients archivés sont conservés.

## 12. Qualité, compatibilité et tests

- **Navigateurs visés :** Edge et Chrome récents sur Windows ; **Firefox** sur le Mac du docteur (macOS 12.7.6, voir 13.9). Les tests sur le Mac se font donc avec Firefox ; il faudra vérifier que la version de Firefox installée est assez récente. Pas de `:has()` ni d'autre fonction trop récente sans solution de repli.
- **Tests automatiques** sur :
  - le modèle de données ;
  - les cases exclusives ;
  - les calculs (dont 0,37 et les pourcentages) ;
  - les récurrences ;
  - les périodes ;
  - le saint du jour ;
  - les vacances et jours fériés ;
  - le verrouillage.
- **Test du parcours complet dans un vrai navigateur :**
  1. créer un patient ;
  2. créer un rendez-vous ;
  3. cocher les cases ;
  4. enregistrer un règlement ;
  5. vérifier que Comptabilité et Rétrospective changent ;
  6. exporter un PDF ;
  7. sauvegarder puis restaurer.
- **Documentation :** un `README` simple explique l'installation, le lancement, les sauvegardes et le transfert vers le Mac.

---

## 13. Points encore ouverts

### Déjà tranchés

**Le 26/11/2026, par la règle « la maquette gagne » :**
- **Colonnes de Consultations du jour :** celles de la maquette. Le mot « Absent » est remplacé partout par « Indisponible → SMS ».
- **Fiche médicale :**
  - Mutuelle et Antécédents ajoutés ;
  - n° de Sécurité sociale obligatoire ;
  - arrêts maladie supprimés ;
  - 6 dernières consultations ;
  - modification directe, puis « Enregistrer ».
- **Net perçu :** case « Taux » modifiable dans la Rétrospective, 0,37 par défaut. Pas de carte Net perçu en Comptabilité.
- **Agenda :** toutes les séances au cabinet en vert, celles à distance en bleu (règle inversée par Danny le 28/11/2026, voir 13.28).
- **Accueil :** le bloc « Actualités » est conservé.
- **Type d'application :** site web local lancé par double-clic, selon la décision de la section 1.

**Réponses de Danny, le 26/11/2026 :**
- **13.1 :** « Absent » est supprimé et remplacé par « Indisponible → SMS ».
- **13.2 :** la date de naissance est supprimée de la liste Patients.
- **13.3 (remplacé le 29/11/2026) :** la case « À reporter » et le tableau « Sommes dues » sont supprimés de la Rétrospective.
- **13.4 :** enregistrement automatique et immédiat ; le bouton « Enregistrer » confirme « Tout est enregistré ».
- **13.5 :** tarifs de 30 € à 150 € par pas de 5 €, plus « Autre montant ».
- **13.6 :** une séance par semaine ; la fréquence fixe les semaines au cabinet, les autres se font par téléphone. Les détails a à f sont tranchés (voir section 5).
- **13.7 :** la feuille d'ordonnance du docteur a été fournie et ses blocs sont repris tels quels. Mise en page **validée par Danny sur aperçu** le 26/11/2026 (voir 8.5).
- **13.8 :** le docteur a un MacBook Pro 15 pouces mi-2015 sous macOS Monterey 12.7.6 (relevé par Danny le 27/11/2026). Le moteur du site (Node.js) devra fonctionner sur macOS 12 : version à choisir et à tester avant le code.
- **13.9 :** le navigateur du docteur est **Firefox** (Danny, 27/11/2026).
- **13.10 :** le 2ᵉ utilisateur est **Madame Karine LAMBOULEY**, avec les mêmes droits que le docteur et sa propre interface, c'est-à-dire son propre compte et sa propre session (Danny, 27/11/2026).
- **13.23 :** chaque utilisateur a **son propre agenda** (Danny, 27/11/2026). Le lien « Mot de passe oublié ? » de la page de connexion est validé.
- **13.25 :** la tuile « date du jour » de l'Accueil affiche le **prénom du saint du jour** (par exemple « Saint Albert »), à la place de la mention « Saint du jour » de la maquette (Danny, 28/11/2026).
- **13.10 (remplacé) :** deux installations séparées, une pour le docteur et une pour Mme Karine LAMBOULEY, avec des données entièrement séparées et des couleurs différentes pour Mme LAMBOULEY (Danny, 27/11/2026). Cela remplace l'idée d'un 2ᵉ compte dans la même installation et la décision 13.23.
- **13.11 :** les séances passées réglées ou partiellement réglées gardent l'ancien tarif ; celles sans aucun règlement suivent le nouveau tarif de la fiche (Danny, 01/12/2026 : aucun règlement partiel n'ayant été fait, le tarif de la fiche s'applique à toutes ses séances non réglées).
- **13.12 :** dossier « Cabinet-Sauvegardes » dans Documents ; tout gardé 7 jours, puis 1 sauvegarde par jour pendant 2 ans.
- **13.14 :** « Indisponible → SMS » n'est pas facturé et compte dans « Consultations annulées ».
- **13.15 :** la Comptabilité calcule le solde restant. La date d'une séance n'est retirée que lorsque cette séance est **entièrement payée**. Un paiement partiel garde la date de la séance la plus ancienne, avec le solde restant.
- **13.16 :** mode DÉMO ouvert par un lanceur séparé, « Lancer-DEMO », avec des données fictives séparées qui ne touchent jamais aux vraies données.
- **13.13 :** mot de passe oublié : code par e-mail + clé de secours imprimée ; SMS plus tard (voir section 3).
- **13.17 :** un nouveau patient ouvre la fiche médicale complète.
- **13.21 :** colonne Solde en nombre de séances = solde ÷ tarif, 2 décimales (« 0,50 »), case vide si le solde est 0. Validé par Danny le 27/11/2026.
- **13.18 :** si le site reste ouvert après minuit, la date de référence est reprise au déverrouillage suivant.
- **13.19 :** la page de Connexion suit exactement l’image fournie par Danny le 26/11/2026. Le grand logo est découpé dans cette image ; la carte « Connexion » et la vague sont recréées en code, pour rester nettes.
- **13.20 :** SMS envoyés par l'iPhone du docteur, relié au MacBook Pro, via l'application Messages. C'est gratuit ; le docteur appuie sur « Envoyer » (voir section 6).

### Restent à trancher

*Proposition* = la piste de Claude, **non validée**.

| N° | Sujet | Question | Proposition |
|---|---|---|---|
| 13.24 | Installation de Mme LAMBOULEY | Quel ordinateur (Windows ou Mac, version), quel navigateur, et quelles couleurs ? | Danny attend ces informations. En attendant : même code, couleurs à choisir ensuite. |
| 13.26 | Comptabilité : ligne « Total perçu » | Avec les règles d'or, le tableau du bas finit au trait doré ; la ligne « Total perçu » est dessous. | Validé par Danny le 28/11/2026 : oui, elle compte comme une légende. |
| 13.27 | Comptabilité : résumé de la période | Le résumé n'est pas sur la maquette. | Validé par Danny le 28/11/2026 : il n'est pas affiché. |
| 13.28 | Agenda : couleurs des rendez-vous | Quelle couleur pour le cabinet et pour la distance ? | Validé par Danny le 28/11/2026 : **vert pour au cabinet, bleu pour en distanciel**. |
| 13.29 | Rendez-vous répétés | Sans la case « Répéter chaque semaine », comment les séries (1 semaine, 15 jours, 3 semaines, 1 mois) sont-elles créées ? | Proposition **non validée** : créer la série automatiquement à partir de la fiche du patient (jours habituels + fréquence), ou remettre un moyen de la créer dans la fenêtre. |
| 13.21 | Colonne Solde en séances | Combien de décimales afficher ? | Validé par Danny le 27/11/2026 : 2 décimales (« 0,50 »), case vide si le solde est 0. |
| 13.22 | Rendement et revenu par jour | Que veut dire « perçu dans la journée » et comment calculer l'heure de fin de la dernière séance ? | Validé par Danny le 27/11/2026 : perçu = séances du jour cochées « Réglé » + « En sus », sans aucun règlement de la Comptabilité ; heure de fin = heure de début de la dernière séance + 20 minutes. |
| 13.15 | Règlement partiel | Exemple : 2 séances à 60 € dues, le patient paie 90 €. | Tranché par Danny le 27/11/2026 : la Comptabilité calcule le solde restant ; la date de la séance la plus ancienne n’est retirée qu’une fois cette séance entièrement payée. |

- **Boutons des jours (Consultations) et « semaine » : bleu #5b7c99 (Danny, 02/12/2026)** : le bouton actif des jours dans Consultations du jour, ainsi que les boutons « Cette semaine » / semaines précédente et suivante (Agenda, Rétrospective), passent au bleu ardoise **#5b7c99**.

- **Comptabilité : sélecteur de période en bleu #5b7c99 (Danny, 02/12/2026)** : le sélecteur « Période » en haut à droite de la page Comptabilité passe au bleu ardoise **#5b7c99**, texte blanc.

- **Patients : bouton « Patients archivés » en taupe #8a7a63 (Danny, 02/12/2026)** : le bouton qui bascule entre « Patients archivés » et « Patients actifs » passe du blanc au taupe **#8a7a63**, texte blanc.

- **Paramètres : texte des sauvegardes reformulé (Danny, 02/12/2026)** : « Une sauvegarde chiffrée (illisible sans votre mot de passe) est faite automatiquement toutes les 30 minutes. Le site conserve toutes les sauvegardes des 7 derniers jours, puis une seule par jour pendant 2 ans. »

- **Agenda : corbeille décalée vers la gauche (Danny, 02/12/2026)** : l'icône de la corbeille (en bas à droite de l'Agenda) est déplacée d'environ 28 px vers la gauche.

- **Patients : bouton « Patients archivés » plus petit et plus clair (Danny, 02/12/2026)** : hauteur réduite à 32 px, police 13 px, taupe éclairci de #8a7a63 à **#a69882**.

- **Consultations : bouton « Copier le message » supprimé (Danny, 02/12/2026)** : la fenêtre « Indisponible → SMS » ne propose plus que « Ouvrir Messages » et « Fermer » ; le texte reste affiché et peut être recopié à la main.

- **Fenêtre SMS (Indisponible) : « Envoyer » et croix de fermeture (Danny, 02/12/2026)** : le bouton « Ouvrir Messages » devient **« Envoyer »** ; le bouton « Fermer » est remplacé par un **petit cercle avec une croix ×** en haut à droite de la fenêtre (la touche Échap ferme aussi).

- **Patients : bouton « Patients archivés » en ocre doré #b08a3e (Danny, 02/12/2026)** : remplace le taupe #a69882 (taille inchangée).

- **Fenêtres de mise à jour : « Plus tard » remplacé par une croix (Danny, 02/12/2026)** : dans « Pages mises à jour » et « Mise à jour installée », le bouton « Plus tard » est supprimé ; un petit cercle avec une croix × en haut à droite ferme la fenêtre.

- **Consultations du jour : « Réglé » / « En sus » avec la même règle que « Au cabinet » / « En distanciel » (Danny, 02/12/2026)** : une seule des deux cases peut être cochée ; cliquer sur l'autre bascule directement (plus de case grisée), recliquer sur la case cochée la décoche. Passer de « En sus » à « Réglé » retire le +1 du solde ; passer de « Réglé » à « En sus » l'ajoute.

- **Accueil : noms des revues soulignés et entre guillemets (Danny, 02/12/2026)** : « Revue française de psychanalyse » et « World Psychiatry » sont affichés soulignés, entre guillemets français.

- **Centre de message groupé : numéro de téléphone d'envoi (Danny, 02/12/2026)** : la ligne devient « Message qui sera envoyé depuis le numéro de téléphone [case] : ». La case accepte 10 chiffres, écrits automatiquement 2 par 2 (06 12 34 56 78) ; le numéro est mémorisé sur ce poste. Il est indicatif : les SMS partent toujours du téléphone du docteur (Raccourci Apple).

- **Croix de fermeture sur le contour (Danny, 02/12/2026)** : dans les fenêtres qui ont une croix (SMS « Indisponible », « Pages mises à jour », « Mise à jour installée »), le petit cercle × est posé à cheval sur la ligne du contour, en haut à droite.

- **Nouveau rendez-vous : « Annuler » remplacé par une croix (Danny, 02/12/2026)** : le bouton « Annuler » est supprimé ; le petit cercle × sur le contour en haut à droite ferme la fenêtre (Échap aussi). « Ajouter » prend toute la largeur.

- **Nouveau rendez-vous : Lieu en deux cases à cocher (Danny, 02/12/2026)** : le menu déroulant « Lieu » est remplacé par deux cases côte à côte, « Au cabinet » et « En distanciel ». Une seule est cochée à la fois (« Au cabinet » par défaut) ; cocher l'autre bascule directement.

- **Fenêtre « Pages mises à jour » : texte (Danny, 02/12/2026)** : « Les pages du site ont été mises à jour. « Actualisez maintenant » pour afficher la dernière version. »

- **Toutes les fenêtres : « Annuler » remplacé par la croix (Danny, 02/12/2026)** : partout où une fenêtre avait un bouton « Annuler » (mot de passe oublié, changement du mot de passe, déplacement d'un rendez-vous, Paramètres, Messages, Notifications, confirmations « Archiver » / « Supprimer »), ce bouton est supprimé et le petit cercle × posé sur le contour en haut à droite ferme la fenêtre. **Exception : la fiche santé**, dont la confirmation « Revenir à la fiche / Fermer sans enregistrer » est inchangée.

- **Pages mises à jour : bouton à droite (Danny, 02/12/2026)** : « Actualiser maintenant » est placé à droite de la fenêtre (de même pour le bouton restant des confirmations avec croix).

- **Nouveau rendez-vous : « + Nouveau patient… » en haut de la liste (Danny, 02/12/2026)** : dans la liste « Patient », ce choix est placé juste sous « — Choisir un patient — », avant les noms des patients.

- **Centre de message groupé : texte de la ligne du numéro (Danny, 02/12/2026)** : « Ci-dessous le contenu du message que vous enverrez à vos patients depuis le [numéro de téléphone] : ».

- **Messages : Centre de message groupé plus large (Danny, 02/12/2026)** : l'encart passe de 650 à 760 px (au plus 68 % de la largeur), pour que « Ci-dessous le contenu du message… depuis le [numéro] » tienne sur une seule ligne.

- **Messages : Centre de message groupé ajusté au numéro (Danny, 02/12/2026)** : largeur ramenée à 750 px, l'encart s'arrête juste après la case du numéro de téléphone.

- **Messages : Centre de message groupé calé sur la case du numéro (Danny, 02/12/2026)** : la largeur de l'encart est maintenant calculée sur la ligne « Ci-dessous… depuis le [numéro] » (le « : » final est retiré) : son bord droit s'arrête juste après la case du numéro, quelle que soit la taille de l'écran (au plus 72 % de la largeur).

- **Messages : texte de l'encart « Message SMS » (Danny, 02/12/2026)** : « Ci-dessous le contenu du message que vous enverrez au patient dès que vous cocherez la case « Indisponible → SMS » de la page « Consultations du jour ». »

- **Messages : « cocherez » → « cochez » (Danny, 02/12/2026)** dans le texte de l'encart « Message SMS ».

- **Centre de message groupé : texte (Danny, 02/12/2026)** : « Ci-dessous le contenu du message que vos patients recevront du [numéro de téléphone] ».

- **Messages : numéro d'envoi dans l'encart « Message SMS » (Danny, 02/12/2026)** : sous le texte d'explication, nouvelle ligne « Le message sera envoyé depuis le [numéro de téléphone]. » avec la même case (10 chiffres, 2 par 2). Ce numéro est commun avec celui du Centre de message groupé : le modifier dans une case met l'autre à jour.

- **Accueil : espace entre les articles (Danny, 02/12/2026)** : plus d'espace au-dessus et au-dessous du trait qui sépare l'article du haut et celui du bas dans chaque revue.

- **Accueil : « Saint » / « Sainte » devant le saint du jour (Danny, 02/12/2026)** : la tuile de la date affiche par exemple « Sainte Viviane », « Saint Nicolas ». Les fêtes gardent leur nom propre, sans préfixe : Noël, Toussaint, Immaculée Conception, Notre-Dame de Lourdes, Saints Pierre et Paul, etc.

- **Fiche santé sans défilement vertical (Danny, 02/12/2026)** : la fiche (nouveau patient ou existant) tient entièrement à l'écran : marges autour de la fenêtre réduites et, sur les écrans peu hauts (≤ 820 px, puis ≤ 700 px), titre, cases et intertitres un peu plus compacts. Vérifié à 1536 × 730 et 1366 × 660.

- **Jours de consultation de la fiche → rendez-vous automatiques (Danny, 02/12/2026)** : quand une fiche est enregistrée (nouveau patient ou modification), chaque jour coché (L., Ma., Me., J., V., S.) crée les consultations de ce patient dans l'Agenda et dans Consultations du jour, à partir d'aujourd'hui et sur **6 mois glissants** (prolongés automatiquement). **Heure : premier créneau libre** de la journée (à partir de 07:00). Pas de doublon si le patient a déjà un rendez-vous ce jour-là. Le lieu suit la fréquence de la fiche (cabinet / distanciel en alternance) et les vacances. Dans Consultations du jour, la case **« Au cabinet » ou « En distanciel » est déjà cochée** selon ce lieu ; on peut la décocher ou en cocher une autre (le choix manuel est gardé). Un jour décoché dans la fiche arrête ses consultations à venir (celles qui ont déjà un statut sont gardées). Un patient archivé ne reçoit plus de nouvelles consultations.

- **La fiche santé fait foi pour l'Agenda et les Consultations du jour (Danny, 02/12/2026)** : à chaque ouverture de session et à chaque enregistrement de fiche, les jours cochés de chaque patient sont appliqués. Une série (même créée à la main) sur un jour qui n'est plus coché s'arrête : ses consultations à venir sans statut disparaissent ; celles qui ont déjà un statut et l'historique sont gardés. Un jour coché déjà couvert par une série n'est pas doublé.

- **Fiche : « Fréquence » et « En distanciel » appliqués aux consultations automatiques (Danny, 02/12/2026)** : « Fréquence » = une séance toutes les N semaines (1 semaine, 15 jours, 3 semaines, 1 mois). « En distanciel » = une fois toutes les N semaines, la séance habituelle a lieu à distance (ex. « 15 jours » : une semaine au cabinet, la suivante en distanciel) ; « Aucun » = toujours au cabinet. Modifier l'un de ces deux champs recalcule les consultations à venir qui n'ont pas encore de statut. Pendant les vacances zone C, les séances habituelles restent masquées (sauf patient « Zone C »).

- **Fiche : case « Heure » (Danny, 02/12/2026)** : dans l'encart Consultation, entre « Fréquence » et « En distanciel », un menu « Heure » propose les créneaux des séances (07:00 à 21:40, par 20 minutes) ou « Libre ». Les consultations automatiques sont placées à cette heure si le créneau est libre ce jour-là, sinon au premier créneau libre ; « Libre » = premier créneau libre. Changer l'heure recalcule les consultations à venir qui n'ont pas encore de statut.

- **Accueil : espace blanc agrandi sous « Lire l'article → » (Danny, 03/12/2026)** : 28 px entre le lien et le trait de séparation (au lieu de 14 px) ; l'espace sous le trait est réduit d'autant pour que l'Accueil tienne toujours sans défilement.

- **Accueil : date de l'encart « Aujourd'hui » sans italique (Danny, 03/12/2026)** : « Jeudi 3 décembre 2026 » s'affiche en caractères droits.

- **Accueil : titres plus grands (Danny, 03/12/2026)** : « Cette semaine », « Actualités » et « Aujourd'hui » passent de 20 à 24 px ; la date « Jeudi 3 décembre 2026 » de 14,5 à 17 px. L'Accueil tient toujours sans défilement.

- **Accueil : Actualités renouvelées chaque jour (Danny, 03/12/2026)** : les articles des deux revues viennent de services publics et gratuits, sans compte ni clé : **Crossref** (api.crossref.org) pour la « Revue française de psychanalyse » (titre, résumé en français, lien DOI) et **PubMed** (eutils.ncbi.nlm.nih.gov) pour « World Psychiatry » (titre, résumé en anglais, lien PubMed ; Crossref en secours). Une fois par jour (au démarrage puis à la première ouverture de l'Accueil d'une nouvelle journée), le serveur récupère les 40 derniers articles de chaque revue et les garde dans `actualites.json` (données publiques, non chiffrées). **Chaque jour, deux autres articles** de chaque revue sont affichés (rotation dans cette réserve). Seul l'identifiant de la revue est envoyé : aucune donnée du cabinet ne sort. Sans Internet, les derniers articles connus (ou la sélection fixe d'origine) restent affichés. Titres sur une ligne (titre complet au survol), résumé sur deux lignes.

- **Accueil : troisième revue « Recherches en psychanalyse » (Danny, 03/12/2026)** : revue de psychanalyse en libre accès (Cairn), récupérée chaque jour via Crossref (ISSN 1965-0213), avec la même rotation quotidienne. Crossref fournit surtout les titres de son édition internationale (anglais, parfois portugais) ; les doublons (versions papier / en ligne) sont retirés. L'encart Actualités passe sur **trois colonnes** : Revue française de psychanalyse, Recherches en psychanalyse, World Psychiatry. Pour tenir sans défilement : nom de revue sur une ligne (17 px), titre d'article sur deux lignes au plus, résumé sur une ligne (titre complet au survol).

- **Accueil : encart « Aujourd'hui » plus étroit (Danny, 03/12/2026)** : largeur fixe de 240 px (au lieu d'un quart de la rangée, environ 300 px) ; l'encart Actualités gagne la place libérée pour ses trois colonnes. « Voir les consultations du jour → » tient sur une ligne (12,5 px).

- **Accueil : court texte du sujet sous chaque article (Danny, 03/12/2026)** : sous chaque titre, le début du résumé de l'article s'affiche sur **2 lignes**, terminé par « … ». Les articles affichés sont choisis de préférence parmi ceux qui ont un résumé. Espacements légèrement resserrés (interligne 1,22 ; 17 px sous « Lire l'article → ») pour que l'Accueil tienne sans défilement.

- **Accueil : articles alignés, « Lire l'article → » en vert (Danny, 03/12/2026)** : chaque article réserve toujours 2 lignes pour le titre et 2 lignes pour le texte, si bien que les traits de séparation et les articles du bas sont à la même hauteur dans les trois colonnes. « Lire l'article → » passe du noir au vert des titres (#345a28).

- **Accueil : noms des revues centrés (Danny, 03/12/2026)** : « Revue française de psychanalyse », « Recherches en psychanalyse » et « World Psychiatry » sont centrés dans leur colonne ; le reste est inchangé.

- **Accueil : icône « journal » devant les noms des revues (Danny, 03/12/2026)** : une petite icône de journal (vert des titres) est placée à gauche de « Revue française de psychanalyse », « Recherches en psychanalyse » et « World Psychiatry » ; seul le nom reste souligné.

- **Accueil : noms des revues plus grands (Danny, 03/12/2026)** : 18 px au lieu de 17 px (icône 18 px), le maximum pour que « Revue française de psychanalyse » ne soit pas coupé sur un écran de portable.

- **Accueil : case de la date un peu plus lisible (Danny, 03/12/2026)** : dans la case bleue, « Jeudi » et « décembre 2026 » passent à 15 px ; le chiffre du jour et le saint ne changent pas.

- **Accueil : saint du jour plus grand (Danny, 03/12/2026)** : dans la case bleue de la date, le saint du jour (ex. « Saint François-Xavier ») passe de 12 à 14 px, sur une ligne.

- **Accueil : point rond devant chaque article (Danny, 03/12/2026)** : un petit point rond vert (●) précède le titre des 6 articles de l'encart Actualités (ex. « ● Quelle place faire à l'irrationnel ? »).

- **Accueil : noms des revues bien centrés avec leur icône (Danny, 03/12/2026)** : icône + nom forment un bloc centré dans chaque colonne, avec la même marge à gauche et à droite ; « Revue française de psychanalyse » ne remplit plus toute sa colonne (17 px, marges intérieures égales de 12 px entre colonnes).

- **Consultations du jour : colonne « Arrêt » (Danny, 03/12/2026)** : nouvelle colonne après « Indisponible → SMS ». Pour chaque patient, une liste propose les dates du jour de la consultation jusqu'à **J + 2 mois**, affichées **JJ/MM** (ex. 15/12) ; « — » = pas d'arrêt. La date choisie est enregistrée avec la consultation (refusée si elle sort de cette période). Les colonnes « Au cabinet », « En distanciel » et « Indisponible → SMS » sont resserrées (titres sur deux lignes) pour lui faire de la place.

- **Consultations du jour : tous les titres de colonnes sur une ligne (Danny, 03/12/2026)** : les colonnes « Réglé », « En sus », « Solde », « Dossier » et « Prescription » sont réduites à la largeur de leur texte ; la place libérée permet d'écrire « Au cabinet », « En distanciel » et « Indisponible → SMS » sur une seule ligne. Vérifié à 1536 × 730 sans défilement horizontal.

- **Consultations du jour : colonne « Heure » réduite (Danny, 03/12/2026)** : largeur ramenée à celle de son texte (ex. 11:00), marges de 10 px.

- **Astérisques : nouvelle règle (Danny, 03/12/2026)** : dans l'**Agenda**, chaque rendez-vous d'un patient affiche **autant d'astérisques rouges (✱) que ce patient a de consultations « En sus » non réglées** (plus de limite à 5 ; une consultation « En sus » couverte par un règlement en Comptabilité ne compte plus). Légende : « ✱ = 1 consultation « En sus » non réglée ». Dans **Consultations du jour**, les astérisques rouges sont supprimés. Cette règle remplace l'ancienne (consultations dues antérieures + report de la semaine précédente).

- **Consultations du jour : titre « ~~RDV~~ → SMS » (Danny, 03/12/2026)** : le titre de la colonne « Indisponible → SMS » est remplacé par « RDV » barré suivi de « → SMS » (le libellé complet reste au survol et pour la lecture d'écran).

- **Consultations du jour : colonnes « Au cabinet » et « En distanciel » réduites (Danny, 03/12/2026)** : largeur ramenée à celle de leur titre (de même pour « ~~RDV~~ → SMS »), marges de 8 px.

- **Consultations du jour : colonne « Nom » agrandie (Danny, 03/12/2026)** : « Prénom » (et « Arrêt ») réduits à la largeur de leur contenu ; la colonne « Nom » prend toute la place restante.

- **Consultations du jour : « Prénom » un peu élargi (Danny, 03/12/2026)** : 140 px au lieu de la largeur minimale ; « Nom » garde le reste de la place.

- **Messages : « ~~RDV~~ » à la place de « Indisponible » (Danny, 03/12/2026)** : dans l'encart « Message SMS », la phrase dit « … dès que vous cochez la case « ~~RDV~~ → SMS » de la page « Consultations du jour ». », comme le titre de la colonne.

- **Revue complète du projet (Danny, 03/12/2026)** : 107 tests automatiques, essai de toutes les routes du serveur sur une copie de la démo, passage sur les 8 pages (sans erreur ni débordement à 1536 × 730), liens du menu et de l'Accueil, fenêtres (fiche, nouveau rendez-vous, SMS, confirmations, Messages, Paramètres). Correction : la Rétrospective d'une semaine passée n'est plus titrée « semaine en cours » (« semaine passée » / « à venir »).

- **Nettoyage après la revue (Danny, 03/12/2026)** : code sans bouton supprimé : vacances personnelles (Paramètres), report d'une dette dans la Rétrospective, suppression d'un règlement en Comptabilité, arrêt manuel d'une série, sauvegarde immédiate, fenêtres « Décaler / Modifier un RDV ». Les sauvegardes automatiques chiffrées (toutes les 30 minutes) et l'arrêt des séries sur les jours décochés de la fiche restent en place. Les fenêtres « Règlements en sus » et fiche santé gardent leur bouton « Fermer ».
- **Pré-coche des rendez-vous automatiques (Danny, 03/12/2026)** : la case « Au cabinet » / « En distanciel » s'affiche cochée, mais elle ne compte (Accueil, Rétrospective) qu'une fois la journée passée ; le jour même, seule une coche faite par le docteur compte.

- **Nettoyage des résidus (Danny, 03/12/2026)** : retirés car jamais utilisés : 4 fonctions (enDecimale, dateSauvegarde, jjmmaaaa, creneauxDuJour), 5 imports inutiles, 10 règles de style de classes qui n'existent plus (cache-ecran, pied-fiche, tab-dues, modif-resume, notif-ligne, question-rdv, avec-croix), et la donnée « reportes » des nouvelles bases. Vérifié par 107 tests et un parcours complet des routes.

- **Simulations complètes (Danny, 03/12/2026)** : 104 vérifications de cas limites et de sécurité sur le serveur, simulation aléatoire de 7 mois d'activité (7 tirages, jusqu'à 100 patients et 6 240 rendez-vous) avec contrôle des règles chaque jour, pages vérifiées à 1920 × 1000, 1536 × 730, 1366 × 660 et 1280 × 800. Corrections : (1) archiver un patient retire maintenant ses consultations automatiques à venir (désarchiver les recrée) ; (2) petits portables (hauteur ≤ 700 px) : un seul article par revue sur l'Accueil, encart « Aujourd'hui » et Centre de message groupé compactés ; (3) écrans de 1280 px : tableau Consultations du jour resserré (plus de défilement horizontal).

- **Ordonnance : bloc « N° AM » et cadre du cachet au même niveau que « N° RPPS » (Danny, 03/12/2026)** : la partie droite descend de 4 mm (bas à 38 mm du bord, comme la partie gauche) ; les numéros sous les codes-barres sont alignés.

- **Ordonnance : plus de fond crème à l'impression (Danny, 03/12/2026)** : le fond clair des images de l'en-tête et des blocs « N° RPPS » / « N° AM » est rendu transparent ; seuls les textes, codes-barres et cadres bleus s'impriment.

- **Fiche santé : « Imprimer Ordonnance » remplacé par un champ « Autres » (Danny, 06/12/2026)** : dans Suivi thérapeutique, le bouton est supprimé et remplacé par une case à remplir titrée « Autres » (texte libre, enregistré avec la fiche). La fiche compte donc deux cases « Autres ». L'ordonnance s'ouvre toujours depuis Consultations du jour (icône Prescription).

- **Ordonnance : 2e « Autres » de la fiche (Danny, 06/12/2026)** : la nouvelle case « Autres » de la fiche santé apparaît aussi dans la fenêtre de l'ordonnance, sous la première ; cochée d'office si elle est remplie (grisée si vide), elle s'imprime à la suite des traitements, précédée d'un rond noir.

- **Ordonnance : boutons qui cachaient la 2e « Autres » (Danny, 06/12/2026)** : les boutons « Imprimer / PDF » et « Fermer » étaient fixés au milieu de la colonne et recouvraient la 2e case « Autres » (et pouvaient gêner le clic sur les cases voisines). Ils sont maintenant placés sous les cases : Traitements 1 à 4, « Autres », puis la 2e « Autres », puis les boutons.

- **Ordonnance : encart « Écrire ici… » sous la 2e « Autres » (Danny, 06/12/2026)** : comme pour la 1re, si la 2e case « Autres » est vide dans la fiche, un encart « Écrire ici… » permet d'écrire un texte pour cette ordonnance ; dès qu'on écrit, la case se coche et la ligne s'ajoute à l'ordonnance (texte non enregistré dans la fiche).

- **Ordonnance : cases vides remplissables, « Autres » enregistrés dans la fiche (Danny, 06/12/2026)** : chaque case vide dans la fiche santé (Traitements n°1 à 4 et les deux « Autres ») a un encart « Écrire ici… » ; dès qu'on écrit, la case se coche et la ligne s'ajoute à l'ordonnance. Les deux « Autres » écrits dans l'ordonnance sont **enregistrés dans la fiche santé** (à l'impression ou à la fermeture de la fenêtre), sans jamais écraser un texte déjà présent dans la fiche ; les traitements écrits dans l'ordonnance servent seulement à cette ordonnance. Encarts sur une ligne pour que les boutons restent visibles.

- **Ordonnance : traitements écrits aussi enregistrés dans la fiche (Danny, 06/12/2026)** : les traitements écrits dans l'ordonnance (cases vides n°1 à 4) sont désormais, comme les deux « Autres », enregistrés dans la fiche santé à l'impression ou à la fermeture, chacun à sa place (Traitement n°1 → Traitement 1, etc.), sans écraser un texte déjà présent. Message « Enregistré dans la fiche santé ».

- **Ordonnance : plus d'encart « Écrire ici… » sous les traitements (Danny, 06/12/2026)** : seules les deux cases « Autres » gardent leur encart « Écrire ici… » (et l'enregistrement dans la fiche santé). Traitements n°1 à 4 : texte de la fiche, ou « (vide) » et case grisée si la fiche est vide.

- **Ordonnance : traitements modifiables (Danny, 06/12/2026)** : sous « Traitement n°1 » à « n°4 », une case à remplir contient le nom du traitement de la fiche (vide sinon, avec « Nom du traitement » en grisé). Le docteur peut le modifier ou en écrire un nouveau : l'ordonnance se met à jour aussitôt, une case vide qu'on remplit se coche, et un traitement effacé se décoche. À l'impression ou à la fermeture, les traitements modifiés **remplacent** ceux de la fiche santé ; les « Autres » écrits ici remplissent seulement les cases vides de la fiche.

- **Revue complète n°2 (Danny, 06/12/2026)** : corrections : (1) déplacer un rendez-vous retire la date d'arrêt si elle sort des 2 mois après la nouvelle date ; (2) Comptabilité, colonne « Lieu » : lieu réel de la consultation (avant : « En distanciel » affiché à tort quand la présence n'était pas cochée, et en double) ; (3) un règlement saisi un dimanche compte maintenant dans la semaine (Comptabilité « Cette semaine » / « Semaine dernière » et Rétrospective, du lundi au dimanche) ; (4) Rétrospective : le dimanche, la semaine affichée n'est plus titrée « à venir ». Nettoyage : 5 fonctions inutilement exportées, 2 variables de style jamais utilisées, un paramètre devenu inutile dans l'ordonnance.

- **Fichiers hors du site supprimés (Danny, 06/12/2026)** : ancienne maquette `prototype/`, dossiers de plugin « Codex Guardian » (`Plugin/` et `codex-guardian-plugin/`) et `Audit-projet-a-reprendre.md` (audit de la maquette du 17/11). Ils restent récupérables dans l'historique GitHub.

- **Accueil : illustration du haut à droite agrandie (Danny, 07/12/2026)** : 150 px de haut au lieu de 113 px ; l'encart « Cette semaine » ne bouge pas (le bas de l'image, les vagues vertes, passe derrière l'encart).

- **Consultations du jour : colonne « Perçu € » et nouveau calcul du Solde (Danny, 08/12/2026)** : nouvelle colonne « Perçu € » entre « En sus » et « Solde ». Pour chaque consultation, le docteur y saisit la somme reçue (ex. 60, 30, 75,50 ; vide = rien de saisi ; validée avec Entrée ou en quittant la case). **Le Solde ne dépend plus que de ces sommes** : chaque consultation où une somme est saisie compte (tarif de la consultation − somme perçue) ÷ tarif, en séances avec 2 décimales. Exemples pour un tarif de 60 € : 60 € → 0 ; 30 € → +0,50 ; 0 € → +1,00 ; 120 € → −1,00 (rattrapage d'une séance due). Une case vide ne change rien. **Les cases « Réglé » et « En sus » n'agissent plus sur le Solde** (elles restent affichées et gardent leur rôle pour la Comptabilité « en attente » et les astérisques de l'Agenda). Les données existantes (« En sus », règlements de la Comptabilité) ne sont pas modifiées. Tableau resserré sur les écrans jusqu'à 1500 px pour tenir sans défilement.

- **Solde : les séances « En sus » comptent de nouveau (Danny, 08/12/2026)** : le Solde (en séances, 2 décimales) additionne maintenant, pour chaque consultation : si une somme est saisie dans « Perçu € », (tarif − perçu) ÷ tarif ; sinon, si elle est cochée « En sus » et encore due, la part due ÷ tarif (**+1 dès que l'on coche « En sus »**, moins si elle a été réglée en partie en Comptabilité). « Réglé » n'agit pas sur le Solde. Les anciennes séances « En sus » non réglées sont donc reportées dans le Solde.

- **Consultations du jour : Prénom plus étroit, Nom plus large (Danny, 08/12/2026)** : sur les écrans de plus de 1500 px, la colonne « Prénom » passe de 100 à 90 px (prénom complet au survol s'il est coupé) et la colonne « Nom » gagne la place ; toutes les autres colonnes gardent exactement leur largeur. Sur les écrans plus petits, « Prénom » était déjà à sa largeur minimale.

- **Comptabilité : distanciel en italique (Danny, 08/12/2026)** : dans les deux tableaux (« Règlement en attente » et « Consultations réglées ») et dans leurs PDF, les dates des consultations faites en distanciel et la mention « En distanciel » de la colonne « Lieu » sont écrites en italique ; les consultations au cabinet restent en caractères droits.

- **Solde : « En sus » ajoute toujours +1 (Danny, 08/12/2026)** : cocher « En sus » dans Consultations du jour augmente le Solde de **+1**, **même si une somme est saisie dans « Perçu € »** pour la même consultation (avant, une somme saisie faisait ignorer « En sus »). Décocher « En sus » retire ce +1. Pour chaque consultation, le Solde additionne donc : (tarif − perçu) ÷ tarif si une somme est saisie, **plus** la part encore due de la séance « En sus » ÷ tarif (+1, ou moins si elle a été réglée en partie en Comptabilité).

- **Consultations : rappel « Somme perçue » après « Réglé » (Danny, 08/12/2026)** : dès que l'on coche « Réglé », un message s'affiche : « Veuillez notifier la somme perçue dans la colonne « Perçu € ». », avec une croix pour le fermer. En dessous, en plus petit, une case « Ne plus afficher ce message » : cochée, le message ne réapparaît plus sur cet ordinateur et dans ce navigateur. Le message ne s'affiche pas quand on décoche « Réglé ».

- **Accueil : « Heures de consultation » (Danny, 09/12/2026)** : la tuile compte maintenant **toutes les consultations prévues de la semaine en cours** (20 minutes chacune), sauf celles marquées « Indisponible » ; avant, seules les consultations déjà cochées « Au cabinet » ou « En distanciel » comptaient, et le résultat était arrondi (3 consultations non encore cochées donnaient 0). Affichage : « 1 » pour une heure juste (3 consultations), « 1 h 20 » (4 consultations), « 40 min » (2 consultations).

- **Comptabilité : « Règlement en attente » sans colonnes « Règlement » et « Solde » (Danny, 09/12/2026)** : le tableau (et son PDF) ne garde que Patient, Consultations, Lieu et Montant, avec le total en bas. La saisie d'un règlement dans ce tableau n'existe plus : les sommes reçues se notent dans la colonne « Perçu € » de Consultations du jour.

- **Comptabilité : clic sur le nom du patient → « Dernières consultations » seules (Danny, 09/12/2026)** : dans « Règlement en attente », cliquer sur le nom d'un patient ouvre une petite fenêtre avec uniquement l'encart « Dernières consultations » de sa fiche santé (Date, Lieu, Statut ; 3 tableaux côte à côte, l'un sous l'autre sur petit écran), titrée du nom du patient et fermée par la croix ou Échap. La fiche santé complète ne s'ouvre plus depuis la Comptabilité.

- **Comptabilité, fenêtre « Dernières consultations » : couleurs (Danny, 09/12/2026)** : dans la colonne Statut, « En sus » est écrit en rouge et « Réglé » en vert (gras), comme dans la fiche santé.

- **Comptabilité, « Règlement en attente » : aide sur la ligne Total (Danny, 09/12/2026)** : à gauche du total, un petit texte en italique gris invite : « Cliquez sur le nom du patient pour voir ses dernières consultations. » ; le total reste à droite.

- **Comptabilité : « Consultations réglées », nom cliquable → « Règlements reçus » (Danny, 09/12/2026)** : cliquer sur le nom du patient ouvre une fenêtre qui indique, pour la période choisie, chaque paiement reçu : sa date, son montant et, pour un règlement saisi en Comptabilité, la mention « Ce montant a d'abord réglé les créances les plus anciennes » suivie des séances réglées (date, montant ; distanciel en italique). Un paiement noté par la case « Réglé » est indiqué « pour la séance du jour ». Total reçu en bas ; fermeture par la croix ou Échap. À gauche de « Total perçu », un texte en italique invite : « Cliquez sur le nom du patient pour voir le détail de ses paiements. » (et « … pour voir ses dernières consultations. » sous « Règlement en attente »).
- **Ordonnance : traitements et Autres 1 cm plus à droite (Danny, 09/12/2026)** : la liste commence à 62 mm du bord gauche (au lieu de 52 mm).
- **Patients : texte d'aide (Danny, 09/12/2026)** : en bas à gauche, en italique : « Cliquez sur l'icône « Dossier » pour accéder à la fiche santé du patient. » ; le nombre de patients reste à droite.
- **Consultations : bas de page (Danny, 09/12/2026)** : le texte sur les cases exclusives est supprimé, remplacé par deux lignes en italique : « « Solde » : nombre de consultations que le patient doit à ce jour. » et « « ~~RDV~~ → SMS » : case cochée = envoi d'un SMS au patient absent au RDV. »
- **Rétrospective : « Répartition des Honoraires bruts par jour » (Danny, 09/12/2026)** : remplace le graphe « Rendement et revenu par jour ». Pour chaque jour de la semaine, deux barres en euros : Au cabinet (bleu) et En distanciel (orange). Honoraires bruts d'un jour = sommes encaissées ce jour-là : pour chaque séance du jour, la somme saisie dans « Perçu € » (sinon la case « Réglé ») ; plus les règlements saisis ce jour-là en Comptabilité, rangés selon le lieu de la séance qu'ils ont réglée. Exemple démo, semaine du 7 décembre 2026 : mardi 08/12, 60 € au cabinet et 120 € en distanciel (règlement de 180 € de NEVES DANIEL).

- **Revue complète n°3 (Danny, 09/12/2026)** : correction : le graphe « Répartition des Honoraires bruts par jour » compte maintenant aussi les sommes encaissées sur une séance masquée dans l'Agenda pendant les vacances scolaires (avant, elles manquaient). Nettoyage : ancien calcul de dette en séances (remplacé par le Solde), 2 fonctions de dates qui ne servaient qu'à l'ancien graphe « Rendement », une fonction de vacances jamais appelée, et des données de Comptabilité que plus aucune page n'affiche. Essais : 113 tests, 107 vérifications du serveur, essai de toutes les routes, 7 simulations aléatoires de 7 mois (plus de 5 000 rendez-vous chacune), cohérence entre Accueil, Agenda, Consultations, Patients, Comptabilité et Rétrospective, et essai de chaque page dans le navigateur : 0 erreur.

- **Comptabilité : saisie d'un règlement supprimée (Danny, 09/12/2026)** : la fonction d'enregistrement d'un règlement en Comptabilité et son adresse côté serveur sont supprimées (plus aucun bouton ne s'en servait depuis le retrait de la colonne « Règlement »). Les sommes reçues se notent dans « Perçu € » ou par la case « Réglé » de Consultations du jour. Les règlements déjà enregistrés restent dans les données et s'affichent toujours (fenêtre « Règlements reçus », Total perçu, Rétrospective).

- **Accueil : mot « dont » (Danny, 10/12/2026)** : dans « Cette semaine », le mot « dont » (caractères droits) est placé au-dessus du nombre de « Séances à distance » ; dans « Aujourd'hui », il est placé à gauche du nombre « En distanciel », avec le même espace de part et d'autre du chiffre.
