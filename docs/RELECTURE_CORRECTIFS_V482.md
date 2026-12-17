# Journal de santé · Guide de relecture des correctifs

Version 4.9.0 issue de `158298b1`. Le numéro de version apparaît dans l’en-tête commun. Le schéma reste à 1 et le format de sauvegarde à 3. Aucun recalcul de l’historique à l’installation de ces correctifs. Les nouvelles informations sont facultatives.

## Suivre une saisie de bout en bout

Imaginons une douleur fictive au biceps droit et au poignet gauche.

1. Dans [index.html](../index.html), chercher `data-body-region="arm-right"`. Ce bouton ouvre une famille de choix. Ses coordonnées sont celles du dessin, dans un cadre de 300 par 540.
2. Dans [body-map.js](../src/body-map.js), lire `getBodyMapOptions`. Le catalogue peut compléter les choix de base. Dans [ui.js](../src/ui.js), `renderBodyMap` place les boutons. La vue de dos inverse leur position horizontale pour garder le côté de la personne.
3. Dans [app.js](../src/app.js), `handleBodyMapChoice` crée le libellé absent du catalogue dès la sélection. Fermer la fiche laisse ce nom disponible. L’observation reste à enregistrer.
4. Dans [episodes.js](../src/episodes.js), `createIndependentEntries` prépare deux épisodes. Leur identifiant de groupe commun indique une saisie simultanée. Une correction du poignet ne doit pas changer le bras. La vue réellement choisie est mémorisée dans `mapView`. La liste manuelle laisse cette information vide.
5. Dans [transactions.js](../src/transactions.js), suivre la copie de travail jusqu’à [storage.js](../src/storage.js). Une erreur de quota empêche la publication de la copie en mémoire. La fenêtre reste ouverte avec les champs saisis.
6. Dans [history.js](../src/history.js), une ligne de lecture associe l’épisode, son libellé, sa date et les actions autorisées. [history-ui.js](../src/history-ui.js) dessine les 50 premières fiches du module. Les suivantes sont accessibles au bas de la liste. [stats.js](../src/stats.js) utilise l’historique complet.

**Petit exercice de lecture.** Chercher `triggerId` dans episodes.js. L’épisode de 10 h cesse d’être proposé quand un nouvel épisode de la même zone commence à midi. Midi limite les constats du premier. L’heure de sa disparition reste inconnue. Si le début du deuxième est corrigé à 11 h, la limite du premier doit le suivre. Le test « corriger un début » dans [protection.test.mjs](../tests/protection.test.mjs) le démontre.

## Les pièges à connaître

- **Deux fenêtres.** Le navigateur donne le verrou à une seule fenêtre à la fois. Sous ce verrou, le journal compare le contenu actuel à celui de la dernière lecture ou écriture réussie. En cas de conflit, la fiche reste ouverte. Copier le brouillon avant de recharger. Il n’y a aucune fusion automatique. Sans Web Locks, seule la comparaison des versions reste disponible. Une fenêtre restée en V4.8.2 ne respecte pas le nouveau verrou.
- **Secours.** Conserver le JSON en lieu privé. Un fichier nommé `secours-brut` reproduit la source lisible par le navigateur, même si sa structure est invalide. Il peut exiger une récupération manuelle. Si le navigateur refuse toute lecture, le fichier ne peut pas être extrait. Vérifier la présence réelle du téléchargement.
- **Ancien et nouveau.** Une ancienne ligne peut regrouper plusieurs zones. `rawEntryId` retrouve la ligne. `targetKey` désigne la zone et son côté. `targetStates` conserve les différences par cible. Les anciennes vues, dates civiles manquantes ou côtés inconnus ne sont jamais déduits rétroactivement.
- **Dates.** Les nouveaux débuts et constats enregistrent le jour civil dans `localDate`, les fins dans `endLocalDate`. Les instants ISO restent la référence pour comparer deux heures. Le jour d’un ancien épisode sans cette information dépend du fuseau de consultation. Le journal refuse une heure inexistante et demande quel passage choisir quand elle se répète.
- **Réglages.** Le catalogue détermine quelles actions proposer. Les champs historiques restent consultables grâce à `configSnapshot`. Les choix d’intensité sont conservés.
- **Deux éditeurs.** Le bouton « Modifier » vise une cible. L’éditeur d’origine peut changer les associations. Voir le début de [entries.js](../src/entries.js) avant de toucher à l’un des deux.

## Refaire les vérifications

Depuis la racine du projet, avec Node 24, exécuter `npm test`. Pour obtenir le détail par cas, exécuter `node --test --test-isolation=none tests/*.test.mjs`. Les essais de lecture impossible et de quota provoquent volontairement des erreurs dans les journaux de test.

Les six fichiers `tests/browser-*.mjs` se lancent chacun avec Node et nécessitent Playwright ainsi que Chromium. Les variables `PLAYWRIGHT_MODULE`, `CHROMIUM_PATH` et `QA_OUTPUT` permettent de les fournir séparément de l’application. Les lectures des tests attendent maintenant la fin du verrou asynchrone. Les assertions fonctionnelles sont conservées.

## Contrôle Android avant toute publication

Utiliser un profil isolé avec uniquement des données fictives. Ne jamais vider le stockage du profil habituel.

- Installer la version de travail dans un environnement de test séparé, puis vérifier sa version et la réouverture hors ligne.
- Comparer chaque côté de face et de dos, essayer plusieurs zones, puis tester le clavier, TalkBack, le texte agrandi et les gestes au doigt.
- Ouvrir la PWA et Chrome dans un même profil. Vérifier la protection des deux brouillons, la mise en veille, le retour système et les changements de date.
- Vérifier les galets, le transit, les deux éditeurs, les constats, les annulations et les téléchargements normaux et de secours.
- Mesurer la fluidité sur un historique fictif volumineux et le comportement si l’espace disponible devient insuffisant.

Le passage d’une version à l’autre dans un cache Android existant, le comportement au toucher et la lisibilité anatomique restent à valider sur appareil. Un accord de publication séparé est nécessaire.
