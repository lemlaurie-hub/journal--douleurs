# Paramètres du Journal · Version 4.10.0

Point de départ publié sur GitHub — V4.9.0, révision d7624d7.

## Le chemin de la roue dentée

Dans `src/app.js`, chercher `setupSettings`. L’accueil peut être visible alors que `currentModule` vaut encore `digestif`. On vérifie donc la visibilité de l’accueil à chaque ouverture. L’accueil envoie une valeur vide et les modules envoient leur identifiant.

Dans `src/settings.js`, lire `showPage`, puis `renderList`. La première fonction organise la page, la seconde filtre le catalogue. Le champ de recherche ignore les accents. Les réglages occupent tout l’écran dans une fenêtre superposée. Fermer rend la main au journal. Le raccourci « Tous les paramètres » change uniquement la rubrique de réglages.

## Exemple fictif à suivre dans le code

1. Ouvrir Digestif et toucher la roue dentée. « Nausée » est proposée même si elle n’a jamais été enregistrée. `settingsItems` dans `src/catalog.js` réunit les éléments enregistrés et les propositions manquantes. La lecture ne sauvegarde rien.
2. Renommer « Nausée » et valider. `saveSettingsItem` conserve sa clé d’origine. Cette clé évite de reproposer « Nausée » à côté du nouveau nom.
3. Désactiver la fiche. `toggleSettingsItem` change le champ facultatif `active`. Seul `false` retire l’élément des nouveaux choix. L’absence de ce champ sur les anciennes fiches les laisse disponibles.
4. Retrouver la fiche dans « Éléments désactivés » et la réactiver. Les observations continuent à pointer vers le même identifiant. Les épisodes déjà en cours restent consultables et peuvent être clôturés.

## Carte et historique

Dans `src/body-map.js`, `defaultZone` retrouve les zones standard, même après renommage grâce au champ facultatif `mapDefault`. Un rattachement explicite reste prioritaire pour la position. La sélection dans les paramètres sert à filtrer et à préparer la création. Elle n’enregistre aucune douleur et n’ajoute aucun côté à une ancienne saisie.

Les tests ciblés sont `tests/settings.test.mjs` et `tests/browser-settings.mjs`. Ils utilisent des exemples fictifs. Le contrôle final sur Android concerne notamment le retour système, la saisie avec clavier ouvert, le défilement, TalkBack et l’actualisation de la PWA installée.
