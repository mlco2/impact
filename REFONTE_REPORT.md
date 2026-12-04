# Refonte — livraison et vérifications

4 décembre 2026. Référence : `SPECIFICATIONS_FONCTIONENELLES.md`, version 1.2.

## Livraison

Le site utilise React et TypeScript avec une interface française claire, une seule couleur d’accent et des tableaux à chiffres tabulaires. Après les derniers ajustements demandés, la police est Calibri avec alternatives sans empattement, le fond est blanc et les titres utilisent la casse de phrase. Les couleurs et surfaces sont inspirées du thème public d’Ecologits (`mlco2/ecologits-calculator`).

Les fonctionnalités P0 et P1 sont implémentées : calculateur grand public/chercheur, infrastructures cloud/privée, validation, résultats et méthode, équivalences, alternatives, recommandations, comparaisons de régions, graphiques SVG et publication LaTeX. Le site comporte désormais quatre rubriques : Calculer, Méthodologie, Agir et À propos. La publication est intégrée à Calculer et le contact à À propos. Les liens historiques par hash restent utilisables.

Avant le premier calcul, seul le formulaire est affiché au centre. Après validation, les résultats apparaissent à côté sur ordinateur et sous le formulaire sur téléphone. L’en-tête reste visible au défilement sur ordinateur, et défile normalement sur téléphone. Les textes introductifs redondants et les résultats factices ont été retirés.

Les graphiques sont isolés dans `src/components/visualizations/`, importés par `index.ts`, et thématisés via `chartTheme.ts`. Ils reçoivent des données calculées ; leurs tableaux accessibles sont fournis par `VisualizationContainer.tsx`. Les formules sont indépendantes de React dans `src/domain/`.

Un catalogue local unique et déterministe est chargé et validé pour toutes les fonctions. Les données invalides essentielles produisent une erreur explicite ; les facteurs d’équivalence invalides sont isolés. Les résultats et exports sont invalidés après modification du formulaire.

## Choix retenus

- Français au lancement ; anglais non livré. La proposition bilingue des specs reste une évolution possible.
- P0 et P1 livrés ensemble. Les extensions P2 restent hors périmètre, comme indiqué dans les specs.
- Calcul sans arrondi intermédiaire ; petites valeurs positives distinguées de zéro.
- Graphiques SVG natifs, sans bibliothèque externe ou téléchargement de Python.
- Contact via les issues GitHub, sans formulaire ni serveur supplémentaire.
- Adresse canonique conservée : `https://mlco2.github.io/impact/` ; build à ressources relatives compatible avec le sous-chemin.
- Les fichiers historiques sont conservés comme références et ne sont pas publiés par Vite.

## Vérifications réalisées

- `npm test` : 28 tests réussis, couvrant les formules et scénarios de recette, la validation, les arrondis d’affichage, les compensations sourcées/inconnues, les filtres mémoire/précision/fournisseur, les recommandations, les données et l’échappement LaTeX.
- `npm run catalog:check` : catalogue identique aux entrées locales utilisées par son générateur.
- `npm run build` : contrôle TypeScript strict et compilation de production réussis.
- `npm run test:browser` : recette Chrome réussie, sans erreur JavaScript relevée. Vérifications sur le build servi sous `/impact/`, modes privé/cloud, FP16, performance absente, intensité nulle, erreurs du formulaire, résultats obsolètes, copie du LaTeX, changement de fournisseur, tableau alternatif des graphiques, clavier, navigation, mobile 360 px, erreurs de catalogue et échec isolé du chargement des comparaisons. Les derniers contrôles vérifient aussi le formulaire centré sans résultat initial, son passage en deux colonnes, les quatre liens du menu, le fond blanc et le comportement de l’en-tête au défilement sur ordinateur et téléphone.
- Captures examinées : `test-results/desktop-ready.png`, `desktop-result.png` et `mobile-result.png`.

Ces vérifications couvrent les parcours fonctionnels ; elles ne constituent pas un audit complet WCAG 2.2 AA, une certification scientifique ou une mesure de performance sur tous les appareils.

## Données scientifiques

Les références historiques ne sont pas certifiées actualisées par cette refonte. Les dates inconnues restent indiquées comme telles. La publication du catalogue au 4 décembre 2026 ne vaut pas vérification de chaque référence.

Les CPU sont hors périmètre et les lignes mal formées, dont A10G, sont exclues sans correction supposée. Les matériels dont seule la puissance est exploitable peuvent encore servir au calcul principal, avec comparaison de remplacement par TFLOP-heure.

Les taux de compensation hérités sans source dédiée sont considérés comme inconnus. Un taux documenté est affiché uniquement dans une petite note avec la réserve et le lien Greenpeace, sans mise en avant d’un solde net. Les tests vérifient ce comportement avec un taux documenté de 40 %.

## Mise en ligne

Le build est disponible dans `dist/`. La CI vérifie la compilation et fournit l’artefact `site-static` ; elle ne déploie pas automatiquement. Aucun commit, push ou déploiement public n’a été effectué.

La mise en ligne doit publier `dist/`, et non le fichier source `index.html`. Une redirection à la racine du domaine nécessite le contrôle du site `mlco2.github.io`, extérieur à ce dépôt. Les étapes locales et de publication sont documentées dans `README.md`.
