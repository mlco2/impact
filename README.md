# ML CO₂ Impact — refonte React

Le site estime les émissions électriques d’un GPU ou TPU, compare des matériels et régions, et génère un texte LaTeX documenté. L’interface française suit les spécifications modifiées dans `SPECIFICATIONS_FONCTIONENELLES.md` (version 1.2), avec les ajustements de navigation et de présentation demandés ensuite.

## Démarrer

Node.js 22.12+ (ou 24+) et npm sont nécessaires. Python 3.10+ sert uniquement à régénérer le catalogue ; aucune dépendance Python ni aucun serveur Python n’est nécessaire au fonctionnement du site.

```sh
npm ci
npm run dev
```

Sous PowerShell, si la politique d’exécution bloque `npm.ps1`, utiliser `npm.cmd` au lieu de `npm`. Le serveur local affiche son adresse, généralement http://127.0.0.1:5173/.

```sh
npm test
npm run catalog:check
npm run build
npm run preview
```

La compilation produit un site statique dans `dist/`. `index.html` à la racine est maintenant l’entrée Vite, à utiliser via le serveur de développement. Il ne s’ouvre pas directement comme un ancien fichier HTML compilé.

## Périmètre livré

- Quatre rubriques : Calculer, Méthodologie, Agir et À propos ; les anciens liens `#publish` et `#learn` restent compatibles.
- Formulaire centré avant le premier calcul ; résultats et publication affichés ensuite. En-tête visible au défilement sur ordinateur, non fixe sur téléphone.
- Fond blanc, police Calibri avec alternatives sans empattement, titres en casse de phrase ; palette inspirée du thème public d’Ecologits.
- Modes grand public et chercheur, cloud ou infrastructure privée, saisie décimale française et validation.
- Énergie et émissions brutes sans arrondi intermédiaire ; résultats invalidés après modification.
- Équivalences voiture/smartphone, tableau matériel, recommandations et graphiques SVG accessibles et remplaçables.
- Comparaisons par FP32 ou FP16 commune, mémoire minimale, correspondances fournisseur, repli par TFLOP-heure et région moins carbonée.
- Export LaTeX intégré à Calculer, avec sources, versions, citation et échappement des caractères spéciaux.
- Contact intégré à À propos via les issues GitHub, sans service de formulaire.
- Aucun compte, historique persistant, service de suivi ou chargement de runtime externe. Les paramètres restent dans le navigateur pendant la session.

Les extensions P2 (multi-GPU, PUE configurable, puissance personnalisée, exports JSON/CSV, partage de scénario et historique) ne font pas partie du périmètre livré. La langue de lancement est le français ; les textes sont centralisables par une évolution ultérieure, l’anglais n’est pas livré.

## Architecture

`src/domain/` contient les calculs purs et leurs contrats, sans dépendance React. `src/data/` charge et valide un seul catalogue. `src/hooks/` gère les scénarios, leur invalidation et les comparaisons différées. `src/pages/` contient les quatre rubriques du site.

Les représentations se trouvent dans `src/components/visualizations/charts/`. Elles reçoivent des données déjà calculées. Le thème est centralisé dans `chartTheme.ts`, relié aux variables de `src/styles/tokens.css`. Les imports des pages et résultats passent exclusivement par `visualizations/index.ts`. `VisualizationContainer.tsx` fournit le titre, le résumé, les unités et le tableau accessible.

Les fichiers historiques `html/`, `js/`, `css/`, `scss/`, `viz/`, les tests Python et `gulpfile.babel.js` sont conservés comme références. Ils ne sont ni importés ni publiés par le nouveau build. Gulp, jQuery, Bootstrap et Pyodide ne font plus partie du pipeline.

## Données et limites

```sh
npm run catalog:build
npm run catalog:check
```

`scripts/build_catalog.py` assemble les fichiers existants de `data/generated/` dans `public/data/catalog.json`. La version est déterminée par une empreinte du contenu. Le catalogue est servi localement et partagé par toutes les fonctionnalités.

Les CPU sont hors du périmètre GPU/TPU. Les lignes structurellement mal formées, dont A10G, sont exclues sans correction supposée. Un matériel avec puissance exploitable mais performance absente reste utilisable pour l’estimation principale. Le détail des exclusions est consultable dans À propos.

Les références sont historiques : une publication du catalogue ne certifie pas leur actualité scientifique. Les dates inconnues restent inconnues. Les taux de compensation hérités ne disposent pas d’une source dédiée dans le catalogue ; ils sont donc traités comme non documentés. Si un taux reçoit une source dédiée valide, il est affiché uniquement en petite note accompagnée de la réserve et du lien Greenpeace. Les émissions brutes restent toujours la grandeur principale.

Les données brutes historiques doivent être réexaminées avant une publication scientifique ou une mise en ligne présentant des références actualisées. Pour mettre à jour les fichiers générés existants, le script historique `scripts/build_viz_data.py` reste utilisable avec la bibliothèque standard Python, puis exécuter `npm run catalog:build`. La vérification CI s’assure que le catalogue correspond aux entrées générées, sans certifier les sources.

## Vérifications

`npm test` exécute les tests de recette du moteur, de la validation, des conversions, des comparaisons, des données et du LaTeX.

```sh
npm run build
npm run test:browser
```

Le test navigateur sert `dist/` sous `/impact/` et utilise Chrome en mode headless. Sur Windows, il recherche Chrome dans `C:/Program Files/Google/Chrome/Application/chrome.exe`. Définir `CHROME_PATH` pour une autre installation. Les captures sont produites dans `test-results/` (non versionné).

Il vérifie les parcours cloud/privé, FP16, performances absentes, intensité nulle, validation, résultats obsolètes, presse-papiers, navigation, tableaux, clavier, mobile à 360 px et erreurs de catalogue. Ces contrôles ne remplacent pas un audit complet WCAG ou une validation scientifique des sources.

## Publication

La CI `.github/workflows/ci.yml` vérifie les données, les tests et le build, puis fournit l’artefact `site-static`. Elle ne déploie pas automatiquement le site.

Pour GitHub Pages, publier **le contenu de `dist/`**, pas les fichiers sources de la branche. Les ressources utilisent des chemins relatifs compatibles avec `/impact/` et avec la racine d’un hébergement statique. Les routes par hash évitent les 404 au rechargement.

L’adresse canonique reste https://mlco2.github.io/impact/. Changer de domaine nécessite d’actualiser les métadonnées de `index.html` et `SOURCES.site`. Une redirection de https://mlco2.github.io/ nécessite le contrôle du dépôt du site racine ; elle ne peut pas être créée depuis ce seul dépôt.

## Références

- Article : https://arxiv.org/abs/1910.09700
- Projet et données : https://github.com/mlco2/impact
- Compensation : https://www.greenpeace.fr/compensation-carbone-outil-de-greenwashing-ou-reelle-solution-pour-le-climat/
- CodeCarbon : https://codecarbon.io/

Licence MIT ; crédits aux auteurs et contributeurs du projet d’origine.
