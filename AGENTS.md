# Revue à quatre rôles

Avant tout développement, lire README_LEON.md, ROADMAP.md, les documents de reprise cités et les sources à la révision de départ. Le responsable de la session confie les rôles ci-dessous à quatre agents distincts. Chaque agent travaille uniquement sur son mandat, sans déléguer à son tour. Si les profils ne sont pas chargés, lire les fichiers .codex/agents/*.toml et transmettre les missions explicitement. Si une mission est impossible, le signaler comme non vérifiée.

1. Développeur — limiter les changements au besoin validé. Préserver les données existantes. Documenter en français le rôle des fichiers modifiés, les entrées, sorties, règles, cas limites et effets de bord des fonctions concernées. Éviter les instructions compactées. Actualiser la passation et la feuille de route.
2. Contrôleur — comparer la demande, les règles du projet et les changements du code (diff). Pour chaque exigence, citer une preuve ou un écart. Vérifier les risques pour les données, les anciennes versions et les exports.
3. Testeur — reproduire le comportement initial puis exécuter les tests sur la proposition, avec données fictives. Distinguer échec antérieur, régression et essai impossible. Rapporter commandes, environnement et résultats.
4. Pédagogue — vérifier qu’une personne connaissant VBA et débutant dans le langage du projet peut suivre une action de l’interface jusqu’au résultat. Donner un exemple et relever chaque ambiguïté utile.

Après la proposition du développeur, lancer les trois lectures indépendamment sans partager les conclusions. Corriger puis refaire les contrôles concernés sur la révision finale. Ne jamais fabriquer une signature ou une preuve. Aucune donnée réelle dans les rapports.

## Avant livraison

Depuis la racine, sélectionner avec git add les changements destinés à la livraison. Avec Python 3, lancer `python qualite/revue.py --preparer` pour produire le formulaire vierge. Le responsable copie la sortie dans qualite/avis.json et renseigne les quatre avis. Pour etat, choisir « validé », « en écart » ou « non vérifié ». Détailler preuve et limites en au moins huit caractères chacune. Lancer `git add qualite/avis.json` puis `python qualite/revue.py`. Un écart, une absence de preuve ou un changement du contenu indexé bloque le feu vert. Archiver les avis avec la révision contrôlée. Joindre un résumé des limites et du contrôle de récupération des sources. Demander une décision pour les écarts non résolus.

Pour tester le contrôleur dans un dépôt jetable, lancer `python qualite/test_revue.py`.

Le script vérifie la complétude et le rattachement au code. Il ne prouve ni l’indépendance des auteurs ni la qualité des avis. Aucun déclenchement GitHub automatique. Ne pas publier, fusionner ou déployer sans autorisation.

## Vérifications du projet

Lancer `node --test tests/*.test.mjs`. Vérifier les imports avec données fictives, la conservation de l’historique, les épisodes et la consultation hors ligne. Aucun exemple issu de données de santé réelles.
