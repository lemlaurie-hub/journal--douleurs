# ROADMAP — Journal de suivi santé

Ce document est la feuille de route vivante du projet. Il sert à noter les idées, décisions et priorités sans devoir les implémenter immédiatement. Il doit rester compréhensible par l’utilisatrice et par tout assistant reprenant le projet.

## 17 décembre 2026 — Reprise Codex

- [x] **Base actuelle : V4.10.0 sur `main`** (`b1e2e7953f26e6321800199b27ba4c95b983b3f9`), [déploiement Pages réussi](https://github.com/lemlaurie-hub/journal--douleurs/actions/runs/50295760219), installation Android non vérifiée. Les 130 tests et 37 parcours documentés de V4.8.2 ne certifient pas cette version.
- [x] V4.9 : comparaison de révision, verrou entre fenêtres compatibles, export de secours si la source est lisible. V4.10 : paramètres par rubrique, recherche et désactivation réversible. Voir [la relecture V4.9](https://github.com/lemlaurie-hub/journal--douleurs/blob/b1e2e7953f26e6321800199b27ba4c95b983b3f9/docs/RELECTURE_CORRECTIFS_V482.md) et [les paramètres V4.10](https://github.com/lemlaurie-hub/journal--douleurs/blob/b1e2e7953f26e6321800199b27ba4c95b983b3f9/docs/PARAMETRES_V410.md).
- [x] Le nouvel activateur ne supprime que les anciens caches du Journal ; simulation d’origine commune : cache Mes heures préservé. Aucun essai Android de coexistence hors ligne réalisé ici.
- [ ] **Vérifications restantes :** conflits et récupération sur un profil fictif, y compris fenêtre d’une ancienne version, navigateur sans Web Locks et source illisible ; distinguer ce que le secours permet de récupérer de ce qu’il ne peut pas lire. Vérifier les deux PWA hors ligne dans un même profil et l’actualisation sur Android, sans effacer les données du site.
- [ ] **État des décisions.** Conserver le fonctionnement de l’intensité ; mettre de côté l’ancien import web → application, sans casser la sauvegarde/restauration existante. Rapports médicaux et Santé Connect restent des travaux distincts.
- [ ] **Première vérification recommandée, avant un nouveau lot :** sur un profil de test avec données fictives, confirmer la version et le cache de la PWA. Vérifier les galets actifs, la réglette tactile, les constats ancien/récent, l’édition et l’annulation, le transit « Aucun » puis ajout, la carte corporelle, le hors-ligne et l’import/restauration V3/V4 sans perte ni doublon. Le fonctionnement dans le navigateur ne prouve pas celui de l’installation Android : signaler explicitement si elle n’a pas été testée.
- [ ] **Lot 3 à cadrer :** faire l’inventaire de l’historique et de l’édition des constats déjà livrés avant de compléter la chronologie détaillée et ses filtres. Ne pas refaire ce qui existe.
- [ ] **Lots suivants, non engagés :** synthèses/PDF distincts digestif et rhumato ; rappels ; module Mesures et sources externes optionnelles. L’application doit rester utilisable sans ces connexions.
- [ ] **Avant toute publication future :** quatre rôles (développeur, contrôleur, testeur, pédagogue) sur la même révision, avec résultats et limites ; comparer les fichiers servis et le cache après autorisation. Aucune modification du code ni feu vert de livraison dans cette passation.

## Saisie vocale — à prévoir

- [ ] Cadrer une passerelle autorisée entre un assistant vocal et le Journal. Une demande explicite d’enregistrer suffit à lancer la saisie : ne pas se fonder sur un commentaire entendu en passant.
- [ ] Écrire une note horodatée complète ou « à préciser » sans interaction écran ni validation différée obligatoire. Conserver les mots dictés, distinguer heure de dictée et heure du symptôme, laisser les champs inconnus vides. Les notes non complétées restent consultables ; ne pas les compter comme intensité nulle ou localisation confirmée.
- [ ] Tester sur données fictives la sauvegarde, une perte de connexion, les doublons en cas de tentative répétée et la confirmation de réception. Ne dire « enregistré » qu’après confirmation du Journal. Garder la saisie locale utilisable sans la passerelle. Ce lot est distinct de la récupération de données via Santé Connect. Conception seulement ; pas de développement ni de publication autorisés à ce stade.

## Vision

L'application évolue d'un simple journal de douleur vers un **journal de suivi de santé personnel**, mobile-first, utilisable hors ligne et organisé par grands domaines. Les données propres à l'utilisatrice restent dans son stockage local ou dans des sources explicitement autorisées.

L'interface pourra être découpée en pages/modules plutôt qu'en un écran unique trop chargé.

### Organisation envisagée

- **Accueil** : résumé du jour, raccourcis de saisie, dernières observations, avec une navigation visuelle par galets cliquables vers les pages/modules.
- **Rhumato** : douleurs, zones corporelles, intensité/gêne, durée et éléments associés.
- **Digestif** : symptômes digestifs et observations associées.
- **Symptômes / événements** : événements transversaux qui ne sont pas uniquement des douleurs (par exemple migraine, fourmillements, crampes, vertige, malaise, fatigue intense).
- **Mesures** : données chiffrées, saisies ou récupérées depuis une source externe autorisée (poids, fréquence cardiaque, sommeil, activité, etc.).
- **Statistiques / synthèse** : fréquences, tendances et vue utile pour préparer un rendez-vous médical.

Il n'est **pas nécessaire de créer une page “Neurologique” par principe**. On ne créera un module dédié que si les usages réels le justifient. Les symptômes neurologiques peuvent d'abord vivre dans “Symptômes / événements”.

## V4 — socle actuel

- [x] PWA installable.
- [x] Fonctionnement hors ligne.
- [x] Stockage local V4 séparé de la V3.
- [x] Catalogue personnalisable.
- [x] Saisie d'observations.
- [x] Sélection de plusieurs éléments.
- [x] Date/heure de saisie modifiable.
- [x] Statistiques de base.
- [x] Historique de base.
- [x] README_LEON de passation et règles de travail.

## V4 — prochaines étapes

- [x] Import/export sécurisé de l'historique V3 vers V4 (publié ; fusion additive, sans effacement automatique).
- [x] Idempotence et détection des doublons vérifiées par tests automatisés et simulation avec le JSON V3 fourni.
- [ ] Vérifier dans la V4 installée sur le téléphone le nombre d'entrées, les dates/heures et les notes après import réel.
- [x] Outils de correction post-import : modifier les éléments associés à une observation et la classification d’un élément du catalogue, en préservant dates, heures et notes ; ne pas appliquer de reclassement groupé ambigu.
- [x] Migration ciblée des libellés V3 exacts « Migraine » et « Migraine ophtalmique » vers Symptômes / événements ; les autres entrées restent modifiables individuellement.
- [ ] Refonte ergonomique mobile après validation de l'import.
- [x] Navigation simple par pages/modules (présentation provisoire).
- [x] Page Rhumato (présentation provisoire).
- [x] Page Digestif (présentation provisoire).
- [x] Page Symptômes / événements (présentation provisoire).
- [x] Carte corporelle Rhumato recto-verso avec zones affinées selon l’avant/l’arrière, sélection multiple et retrait direct des zones cochées.
- [ ] Page Mesures.
  - [ ] Importer des résultats d’analyses sanguines depuis une photo ou un PDF : extraction sur l’appareil, vérification/correction par l’utilisatrice, puis conservation des valeurs structurées (date, examen, résultat, unité et valeurs de référence) sans garder le document original. Prévoir PDF texte d’abord, puis OCR des scans/photos.
- [x] Ajout/modification d'un élément du catalogue via une logique métier unique.
- [x] Modification d'une observation depuis son module, avec le même formulaire et sans toucher les champs inchangés.
- [x] Suivi d'un épisode : première observation horodatée, constats « Encore maintenant » et antidatés accessibles depuis toute observation (y compris V3), conservation de l'ancien repère quand le début est antidaté, fin facultative avec correction d'une heure passée, durée minimale calculée jusqu'au dernier constat de présence et fin inconnue sans clôture automatique.
- [x] Historique et zones/éléments enregistrés repliés par défaut, ouverts à la demande.
- [x] Rattacher un élément personnalisé à une partie du corps en une fois, avec choix droite/gauche/les deux et face/dos ; conserver le côté dans les observations, statistiques et sauvegardes.
- [ ] Vérifier visuellement sur mobile le formulaire de rattachement, la sélection bilatérale et les rubriques repliables (publication autorisée malgré l’indisponibilité du navigateur de test).
- [ ] Historique filtrable et plus compact.
- [ ] Statistiques améliorées par période et catégorie.

## Sources de données externes — plus tard

- [ ] Étudier une connexion **Health Connect** en lecture principalement.
- [ ] Vérifier quelles données sont effectivement disponibles selon les applications déjà connectées au téléphone.
- [ ] Prévoir un module optionnel : l'application doit continuer à fonctionner entièrement sans Health Connect.
- [ ] Ne jamais dépendre d'une source externe pour la saisie manuelle ou l'accès à l'historique principal.

### Alimentation : import Yazio — à étudier après le socle (22 décembre 2026)

- [ ] **Objectif validé pour la feuille de route, non prioritaire :** retrouver dans le Journal les repas déjà saisis dans Yazio, sans double saisie, pour les mettre en regard de la chronologie des symptômes (notamment digestifs). Ne pas lancer le développement avant stabilisation des fonctionnalités de base et feu vert explicite.
- [ ] **État vérifié :** le connecteur Yazio dans ChatGPT sait lire le journal, ajouter des aliments et consulter l’historique ; une saisie réelle a été confirmée en décembre 2026. La [documentation Yazio](https://help.yazio.com/hc/fr-fr/articles/50068039509905-Yazio-et-Health-Connect) indique que Health Connect transmet des données d’activité vers Yazio, mais pas les repas en sens inverse. Aucun connecteur Zepp/Amazfit n’a été trouvé. Ne pas supposer que le Journal PWA possède l’accès Yazio de ChatGPT.
- [ ] Étudier, avec autorisation indépendante, une passerelle explicite Yazio → Journal (éventuellement via l’assistant) : import à la demande, données minimales, date/repas/quantités lorsque disponibles, provenance et distinction des valeurs estimées. Prévoir déduplication, corrections, suppression et gestion des échecs ; aucun accès ni transfert automatique présumé. L’application locale reste autonome, sans dépendance à Yazio ou à Santé Connect. Ne stocker aucune donnée personnelle dans le dépôt. Tester uniquement sur données fictives. Les rapprochements sont exploratoires, pas des diagnostics.

## Idées pour versions suivantes

- [ ] Export PDF lisible pour un professionnel de santé.
- [ ] Export CSV/JSON complet.
- [ ] Recherche et filtres avancés.
- [ ] Vue calendrier.
- [ ] Corrélations exploratoires entre symptômes, sommeil, activité, poids et autres mesures.
- [ ] Favoris / raccourcis de saisie fréquente.
- [ ] Résumé automatique d'une période choisie.

## Boîte à idées

Cette section sert à noter rapidement les idées de l’utilisatrice sans les transformer automatiquement en fonctionnalités validées.

- Navigation par pages pour éviter un écran trop chargé.
- Séparer clairement les domaines (rhumato, digestif, symptômes/événements, mesures).
- Éviter de créer des catégories artificielles si l'usage réel ne les justifie pas.

## Règle de gestion de cette roadmap

Une idée peut être ajoutée ici immédiatement sans modifier l'application. Passer une idée en développement nécessite de terminer la réflexion commune et d’obtenir l’accord explicite de l’utilisatrice pour coder. Après développement et tests, présenter le bilan puis attendre une validation distincte pour publier.

## Digestif — reprise du 26 octobre 2026

Voir `docs/CAHIER_DES_CHARGES_DIGESTIF.md` et `docs/BILAN_LOT_1.md`.

- [x] Lot 1 développé localement : transit, Bristol obligatoire, accidents, conditions et jours sans passage.
- [x] Sauvegardes format 2 avec lecture des anciennes versions et tests de non-régression.
- [ ] Contrôle de l'interface dans un navigateur réel, téléphone Android et hors ligne.
- [x] Illustrations validées par l’utilisatrice le 26 octobre 2026.
- [x] Publication du lot 1 autorisée le 26 octobre 2026 pour tests ; vérifier le déploiement GitHub Pages.
- [x] Lot 2 développé localement : symptômes configurables, épisodes indépendants et retours d’ergonomie.
- [x] Publication du lot 2 autorisée séparément par l’utilisatrice le 26 octobre 2026 pour tests.
- [ ] Lot 3 : historique commun et constats éditables.
- [ ] Lot 4 : synthèses et PDF médical.
- [ ] Lot 5 : étude et réalisation des rappels.

## Vérifications du lot 2

- [x] Moteur, sauvegardes et ancien historique couverts par les tests automatisés.
- [x] Tests réels dans Chromium : fenêtres, formulaires, import V3, réimportation, persistance hors ligne et largeurs 320/390/768 px.
- [ ] Validation sur le téléphone Android de l’utilisatrice après publication autorisée.
- [ ] Lot 3 : chronologie détaillée entrelaçant chaque constat, observations importantes et filtres.
- [ ] Lot 4 : statistiques médicales spécialisées et PDF annuel.

Voir `docs/LOT_2_DECISIONS.md` et `docs/BILAN_LOT_2.md`.

## Correctifs avant les lots suivants — 27 octobre 2026

- [x] Développement : Digestif compact, paramètres centralisés, prédéfinis configurables sans saisie, réglettes numériques communes.
- [x] Suivi sur l'accueil pendant 48 h, constat direct, fin inconnue ou réelle explicite ; occurrences rapides du jour.
- [x] Préservation de l'historique et tests de régression : 96 tests et 28 parcours Chromium.
- [x] Préparation des ressources/cache 4.8.1 et bilan `docs/BILAN_CORRECTIFS_2026_10_27.md`.
- [x] Validation du bilan et autorisation distincte de publication le 27 octobre 2026.
- [ ] Publication et vérification distante, puis test Android réel.

Ces correctifs précèdent les lots 3 et suivants et ne les engagent pas.

## Audit des actions communes — 27 octobre 2026

- [x] Unifier Encore maintenant : même fiche depuis l'accueil et l'historique, dernière intensité réellement connue proposée et modifiable.
- [x] Ouvrir l'éditeur commun après création horodatée d'occurrence, avec conservation du fait si la fiche est fermée.
- [x] Auditer puis retirer les branchements temporels legacy inutilisés, préserver les observations et associations V3.
- [x] Vérifier les valeurs sauvegardées et l'historique : 105 tests, 28 parcours antérieurs et sept matrices / 14 combinaisons de points d'entrée.
- [ ] Validation de `docs/AUDIT_ACTIONS_COMMUNES_2026_10_27.md` et autorisation distincte de publication 4.8.2.
- [ ] Publication et contrôle Android réel.

## Audit général consolidé — 27 octobre 2026

Inclut l'audit des actions communes préparé auparavant, sans reprise depuis une version qui le perdrait.

- [x] Frontière transactionnelle unique pour toutes les commandes d'interface, l'import et la migration ciblée.
- [x] Suppression de `persistAndRender` et de la restauration locale du digestif ; création de zones de carte protégée contre les échecs de sauvegarde.
- [x] Projection commune de l'historique/statistiques et classement centralisé par module.
- [x] Régressions V3/V4 et échecs de sauvegarde : 130 tests, 37 parcours navigateur et sept matrices comparatives.
- [ ] Validation du bilan consolidé `docs/BILAN_AUDIT_GENERAL_2026_10_27.md` et autorisation distincte de publication 4.8.2.
- [ ] Publication vérifiée puis essai Android réel.
