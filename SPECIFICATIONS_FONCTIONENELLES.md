# ML CO₂ Impact — Spécifications fonctionnelles, UI et architecture de refonte

Version 1.2 — 4 décembre 2026

Ce document définit le comportement attendu, les principes d'interface et l'architecture technique du futur site, développé avec **React.js**. Il s'appuie sur le site public `https://mlco2.github.io/impact/` et sur le code de la branche locale `CPES`.

Les modes grand public/chercheur et les comparaisons avancées sont présents dans `CPES`, mais ne sont pas publiés sur le site public vérifié. Ils font partie du périmètre proposé pour la refonte. Les nouveautés sont explicitement signalées. Les valeurs historiques ne constituent pas des données scientifiques à jour : les sources doivent être réexaminées avant publication.

## 1. Objectif du produit

Permettre à un utilisateur d'estimer les émissions liées à l'utilisation d'un GPU ou TPU pour un travail de machine learning, de comprendre les hypothèses de cette estimation et d'identifier des options susceptibles de réduire ses émissions.

Le site doit également permettre de documenter l'estimation dans un article scientifique, un rapport ou un billet de blog.

Le résultat est une estimation des émissions liées à l'électricité utilisée par le matériel sélectionné. Il ne constitue ni une mesure réelle de consommation, ni un bilan carbone complet, ni une garantie de performance.

## 2. Utilisateurs et périmètre

| Utilisateur | Besoin principal |
| --- | --- |
| Visiteur non spécialiste | Obtenir une estimation simple et comprendre son ordre de grandeur. |
| Chercheur ou ingénieur ML | Décrire un calcul cloud ou privé, examiner les hypothèses et publier les résultats. |
| Responsable technique | Explorer des alternatives de matériel et de région. |
| Contributeur ou mainteneur | Corriger les données, ajouter du matériel et actualiser les sources. |

L'utilisation du calculateur ne nécessite aucun compte ni paiement. Les calculs ne sont pas conservés après la session dans le périmètre initial.

Le produit ne comprend pas initialement de mesure automatique du matériel, de suivi en temps réel, d'achat de compensation, de facturation, de réservation d'instances cloud ou de classement selon le coût financier. Un lien vers CodeCarbon permet d'orienter vers la mesure intégrée aux workflows Python.

## 3. Priorités de livraison

| Priorité | Contenu |
| --- | --- |
| P0 — indispensable | Accueil, calculateur à deux modes, résultats et méthode, aide, publication LaTeX, sources, accessibilité, identité visuelle éditoriale, gestion des erreurs, URL de publication fonctionnelle. |
| P1 — comparaisons | Équivalences, alternatives de matériel, recommandations, comparaison de régions, graphique durée/émissions (architecture modulaire). |
| P2 — extensions proposées | Nombre de GPU, PUE configurable, puissance mesurée/personnalisée, export JSON/CSV, partage d'un scénario par URL, historique local. |

P2 ne doit pas être implicitement inclus dans les formules de P0/P1. Ces extensions nécessitent des règles supplémentaires explicites.

## 4. Organisation et navigation

Le site comporte les espaces suivants. Leur présentation en sections ou en pages est libre.

| Espace | Contenu et action principale |
| --- | --- |
| Accueil | Promesse du produit (courte et factuelle), périmètre de l'estimation, accès immédiat au calculateur sans bannière promotionnelle encombrante. |
| Calculer | Formulaire, résultats, détails, équivalences et comparaisons. |
| Publier | Texte de restitution, modèle LaTeX et référence bibliographique. |
| Comprendre | CO₂eq, consommation, intensité carbone, limites de la compensation, sources et limites. |
| Agir | Conseils pour réduire les émissions et lien vers CodeCarbon. |
| À propos | Méthodologie, article scientifique, auteurs, données, contributions. |
| Contact | Retour utilisateur et signalement d'une erreur. |

La navigation doit fonctionner sur ordinateur et mobile. Une URL directe doit permettre d'atteindre chaque espace. Les anciens liens `#compute`, `#publish`, `#learn`, `#act` et `#about` doivent rester utilisables ou mener à leur nouvel équivalent.

L'adresse canonique doit être clairement définie. Si la racine du domaine est sous le contrôle du projet, elle doit afficher l'accueil ou rediriger vers le site. Sinon, tous les liens communiqués doivent utiliser l'adresse complète avec son chemin, par exemple `/impact/`.

## 5. Parcours principaux

### 5.1 Estimation simple

1. Le visiteur ouvre le calculateur, en mode grand public par défaut.
2. Il choisit son matériel, saisit sa durée et son intensité carbone.
3. Il consulte si nécessaire l'aide sur les unités et les sources.
4. Il lance le calcul.
5. Le site affiche l'énergie estimée et les émissions brutes.
6. Il consulte les détails puis, si disponibles, les équivalences et alternatives.
7. Il modifie une donnée et relance le calcul.

### 5.2 Estimation cloud et publication

1. L'utilisateur active le mode chercheur.
2. Il choisit un fournisseur et une région, ou une infrastructure privée.
3. Il sélectionne le matériel et la durée.
4. Il calcule puis vérifie les hypothèses, les sources et les résultats.
5. Il compare éventuellement d'autres régions ou matériels.
6. Il ouvre l'espace Publier et copie le modèle LaTeX renseigné.

### 5.3 Correction des données

1. Le visiteur identifie une donnée suspecte ou manquante.
2. Il ouvre la source associée puis le lien de contribution.
3. Il propose une correction accompagnée d'une source.
4. Le mainteneur valide la donnée avant son intégration au catalogue publié.

Un espace d'administration n'est pas requis : la contribution peut passer par le dépôt du projet.

## 6. Calculateur

### 6.1 Champs et valeurs initiales

| Champ | Mode | Règle |
| --- | --- | --- |
| Matériel | Tous | Obligatoire ; sélection dans un catalogue de GPU/TPU avec puissance exploitable. Recherche par nom souhaitée. |
| Durée d'utilisation | Tous | Obligatoire, en heures ; valeur initiale 100 h. |
| Intensité carbone personnalisée | Grand public et infrastructure privée | Obligatoire, en kg CO₂eq/kWh ; valeur initiale proposée 0,432. |
| Fournisseur | Chercheur | Obligatoire ; catalogue de fournisseurs, dont AWS, Google Cloud et Azure si les données sont disponibles, plus « Infrastructure privée ». |
| Région | Chercheur, fournisseur cloud | Obligatoire ; seules les régions du fournisseur sélectionné sont proposées. |
| Intensité carbone de la région | Chercheur, fournisseur cloud | Lecture seule, issue des données ; source et date visibles. |
| Compensation déclarée | Chercheur, fournisseur cloud | Lecture seule, affichée en métadonnée discrète (petit corps) si documentée ; accompagnée d'une mention de réserve. |

Le matériel sélectionné par défaut doit exister dans le catalogue ; aucune sélection invisible ou invalide n'est admise. Le nom du matériel doit préciser sa variante lorsqu'elle modifie la puissance ou les performances.

La valeur 0,432 est un défaut historique, pas une intensité universelle ni une valeur déduite de la localisation de l'utilisateur. Ce point doit être indiqué à proximité du champ. Aucune géolocalisation n'est requise.

Les champs en lecture seule (intensité de région, compensation) doivent se distinguer visuellement des champs saisissables (absence de bordure de saisie active, alignement typographique de type métadonnée technique).

### 6.2 Validation

- La durée doit être finie et comprise entre 0,5 et 999 999,5 heures, par pas de 0,5 heure : règle reprise de `CPES`.
- L'intensité carbone doit être un nombre fini supérieur ou égal à zéro.
- La puissance du matériel doit être connue, finie et strictement positive.
- Une région cloud doit appartenir au fournisseur sélectionné et disposer d'une intensité valide.
- Un taux de compensation connu doit être compris entre 0 et 100 %.
- Les champs masqués par le mode courant ne doivent ni bloquer la validation ni intervenir dans le calcul.
- Les champs numériques doivent accepter une saisie adaptée à la langue de l'interface, notamment la virgule décimale en français.

Toute erreur est affichée près du champ concerné, avec une explication et l'action attendue. Un formulaire invalide ne produit aucun nouveau résultat.

### 6.3 Changement de mode ou de paramètres

Le matériel et la durée sont conservés lors d'un changement de mode. La valeur personnalisée de l'intensité peut être conservée pour une utilisation ultérieure, mais elle est ignorée en mode cloud.

Un changement de fournisseur reconstruit la liste des régions. La région précédente n'est conservée que si elle appartient au nouveau fournisseur ; sinon, une région valide est sélectionnée et clairement affichée.

Toute modification invalide les résultats précédents, les comparaisons et le texte de publication associé. Le site les masque ou les marque explicitement comme obsolètes jusqu'au prochain calcul (par exemple via un bandeau de statut sobre et une atténuation visuelle des valeurs périmées). Aucun ancien résultat ne doit apparaître comme le résultat de nouvelles entrées.

### 6.4 États de l'interface

| État | Comportement attendu |
| --- | --- |
| Chargement des données | Message visible ; calcul indisponible jusqu'au chargement des données nécessaires. |
| Prêt | Formulaire utilisable ; zone de résultats en attente explicite (pas de cartes vides factices). |
| Données invalides | Erreurs locales ; conservation des entrées. |
| Calcul en cours | Indicateur uniquement si l'attente est perceptible ; aucune attente artificielle. |
| Calcul terminé | Résultats et publication associés au scénario courant. |
| Comparaisons en cours | Calcul principal disponible ; indication d'attente dans la zone de comparaison. |
| Échec des comparaisons | Message et possibilité de réessayer ; résultat principal conservé. |
| Échec des données essentielles | Message explicite et action Réessayer ; aucun chargement infini. |

Si plusieurs calculs sont lancés rapidement, seul le résultat correspondant au dernier scénario validé peut être affiché.

## 7. Règles métier et méthode

### 7.1 Variables et formules

| Variable | Définition | Unité |
| --- | --- | --- |
| $P$ | Puissance de référence du matériel | $\text{W}$ |
| $t$ | Durée cumulée pour un seul matériel | $\text{h}$ |
| $I$ | Intensité carbone de l'électricité | $\text{kg CO}_2\text{eq/kWh}$ |
| $r$ | Taux de compensation documenté | $\%$ |
| $E$ | Énergie estimée | $\text{kWh}$ |
| $C$ | Émissions brutes estimées | $\text{kg CO}_2\text{eq}$ |
| $O$ | Compensation déclarée équivalente | $\text{kg CO}_2\text{eq}$ |
| $N$ | Solde arithmétique après compensation déclarée | $\text{kg CO}_2\text{eq}$ |

$$
\begin{aligned}
E &= \frac{P \times t}{1000} \\
C &= E \times I \\
O &= \frac{C \times r}{100} \\
N &= C - O
\end{aligned}
$$

Les intensités du catalogue exprimées en $\text{g CO}_2\text{eq/kWh}$ sont divisées par $1\,000$ pour obtenir des $\text{kg CO}_2\text{eq/kWh}$.

Le scénario P0 correspond à un seul GPU/TPU. Une durée peut être cumulée sur plusieurs expériences utilisant le même matériel. Une instance cloud contenant plusieurs GPU ne doit pas être interprétée comme un GPU unique sans explication.

En infrastructure privée et en mode grand public, aucune compensation n'est appliquée par défaut. Un taux cloud inconnu doit être présenté comme inconnu ; il ne peut pas être remplacé silencieusement par un engagement commercial général.

### 7.2 Arrondis — décision proposée pour la refonte

Le nouveau moteur conserve la précision pendant tous les calculs et arrondit uniquement à l'affichage. Cette règle est une évolution par rapport au calculateur historique, qui arrondit certaines étapes intermédiaires.

L'affichage courant utilise deux décimales pour l'énergie et les émissions. Pour une émission strictement positive inférieure à $0,01\text{ kg}$, afficher une unité plus petite ou « $< 0,01\text{ kg}$ », et ne pas afficher un zéro exact. Le zéro réel reste affiché comme zéro.

Le résultat, les équivalences, les comparaisons et les exports utilisent la même estimation non arrondie. La méthode porte un identifiant de version. Les éventuels écarts avec l'ancien site doivent être documentés comme un changement de méthode d'arrondi.

### 7.3 Limites à exposer

- Le TDP des GPU sert de puissance de référence et ne représente pas une mesure de consommation réelle. Les valeurs TPU peuvent être des consommations moyennes rapportées ; leur nature doit être indiquée.
- Le calcul P0 exclut le PUE, les autres composants, le réseau, le stockage, la fabrication et la fin de vie.
- L'intensité carbone représente la référence publiée dans le catalogue, sans promesse de correspondre à l'heure exacte d'exécution.
- **Inefficacité réelle de la compensation carbone :** Les émissions brutes restent la seule métrique physique de référence et demeurent toujours au premier plan, même lorsque la compensation déclarée par un fournisseur atteint $100\%$. La compensation financière ou comptable ne supprime pas les émissions réelles dans l'atmosphère et ne remplace pas une réduction à la source. Un lien explicite renvoie vers l'analyse détaillée de Greenpeace France : `https://www.greenpeace.fr/compensation-carbone-outil-de-greenwashing-ou-reelle-solution-pour-le-climat/`.

## 8. Résultats

Après un calcul valide, présenter dans cet ordre hiérarchique :

1. **Les émissions brutes**, mises en valeur comme chiffre principal de lecture, avec l'unité $\text{kg CO}_2\text{eq}$ et la mention « estimation ».
2. **L'énergie estimée** en $\text{kWh}$, en valeur secondaire directe.
3. **Le résumé des entrées** : matériel, puissance de référence, durée, mode, fournisseur/région éventuels, intensité utilisée.
4. **Un détail dépliable** présentant la formule renseignée, les sources, dates et limites.
5. **Une note secondaire très discrète (petite typographie, en bas de bloc)** sur la compensation déclarée (uniquement en mode chercheur cloud si documentée) : elle indique le taux déclaré par le fournisseur tout en précisant que cette compensation comptable ne réduit pas l'impact physique réel des émissions brutes, accompagnée du lien explicatif (`https://www.greenpeace.fr/compensation-carbone-outil-de-greenwashing-ou-reelle-solution-pour-le-climat/`).
6. **Un accès vers Publier** et vers les comparaisons disponibles.

Le résultat doit pouvoir être compris sans lire un graphique. En mode grand public, la compensation n'est pas affichée dans les résultats.

## 9. Équivalences pédagogiques — P1

Afficher des ordres de grandeur associés aux émissions brutes : kilomètres parcourus en voiture thermique moyenne et nombre de charges de smartphone.

$$
\text{Équivalence} = \frac{\text{émissions brutes}}{\text{facteur d'émission de l'activité}}
$$

Chaque facteur comporte sa valeur, son unité, son année, sa source et sa date de vérification. Les références du projet sont des moyennes américaines : le site doit préciser ce contexte. Ces équivalences ne sont pas des comparaisons complètes de cycle de vie.

Le site historique propose également le charbon brûlé et la séquestration par des jeunes arbres. Leur maintien est optionnel et exige une révision des hypothèses. La refonte doit afficher un seul ensemble cohérent de facteurs, sans dupliquer des cartes utilisant des références différentes.

Un facteur absent, non vérifié ou invalide rend uniquement l'équivalence concernée indisponible. Il ne bloque pas le calcul principal.

## 10. Comparaisons et recommandations — P1

Ces fonctionnalités reprennent le besoin couvert par `CPES`. Elles comparent les émissions brutes et restent des simulations théoriques.

### 10.1 Même travail sur un autre matériel

À partir d'une performance de référence $F$ exprimée en $\text{TFLOP/s}$ :

$$
\begin{aligned}
t_{\text{alternative}} &= \frac{t_{\text{utilisateur}} \times F_{\text{utilisateur}}}{F_{\text{alternative}}} \\
E_{\text{alternative}} &= \frac{P_{\text{alternative}} \times t_{\text{alternative}}}{1000} \\
C_{\text{alternative}} &= E_{\text{alternative}} \times I \\
\text{Gain}_{\text{kg}} &= C_{\text{utilisateur}} - C_{\text{alternative}} \\
\text{Gain}_{\%} &= \frac{100 \times \text{Gain}_{\text{kg}}}{C_{\text{utilisateur}}}, \quad \text{si } C_{\text{utilisateur}} > 0
\end{aligned}
$$

Tous les matériels d'une comparaison utilisent la même précision : FP32 en priorité ; FP16 peut être retenu si le matériel de référence le permet et si des candidats ne disposent que de cette précision. Un matériel sans performance dans la précision retenue est exclu et signalé.

Si la mémoire du matériel utilisateur est connue, les alternatives doivent avoir une mémoire connue au moins équivalente. Cela reste un filtre approximatif : il ne prouve pas la compatibilité avec la tâche.

Lorsqu'une liste d'instances exploitable existe pour le fournisseur, les alternatives sont limitées aux matériels représentés dans cette liste. La disponibilité dans une région, les quotas et les tarifs ne sont pas garantis. En l'absence de liste, la comparaison doit indiquer « disponibilité fournisseur non vérifiée ».

Les alias ambigus doivent être documentés ou exclus. Ils ne peuvent pas être affichés comme une correspondance certifiée.

### 10.2 Présentation des alternatives

Afficher jusqu'à dix matériels classés par émissions croissantes sous forme de tableau comparatif lisible (colonnes alignées à droite pour les valeurs numériques) ; le matériel utilisateur reste visible et repérable lorsqu'il est comparable. Chaque entrée indique le matériel, la durée estimée, les émissions et la précision de calcul.

Identifier le choix de l'utilisateur et l'alternative la moins émettrice. Si aucune alternative n'est meilleure, le dire. Une hausse d'émissions doit être présentée comme une hausse, sans pourcentage de réduction trompeur.

### 10.3 Recommandations

Proposer trois recommandations parmi les choix éligibles, y compris le choix initial lorsqu'il est comparable :

| Recommandation | Règle |
| --- | --- |
| Moins d'émissions | Minimum d'émissions ; puis durée minimale en cas d'égalité. |
| Plus rapide | Durée minimale ; puis émissions minimales en cas d'égalité. |
| Compromis durée/émissions | Minimum du produit $\text{émissions} \times \text{durée}$ ; puis durée minimale. |

Pour les égalités restantes, utiliser un ordre stable par nom du matériel. Si le même matériel remporte plusieurs catégories, le signaler clairement. Le compromis n'intègre pas le coût financier.

Un graphique optionnel représente la durée estimée et les émissions ; les choix non dominés peuvent être identifiés. Une option domine une autre lorsqu'elle n'est ni plus lente ni plus émettrice et qu'elle améliore au moins un des deux critères.

### 10.4 Changement de région

Pour un scénario cloud, conserver matériel et durée et comparer les régions du même fournisseur selon leur intensité carbone. Présenter la région courante et une région ayant l'intensité la plus faible.

$$
C_{\text{région\_alternative}} = E_{\text{utilisateur}} \times I_{\text{région\_alternative}}
$$

La formule doit rester valide lorsque l'intensité courante est nulle : éviter toute division par zéro. Dans ce cas, aucune région d'intensité non négative ne peut réduire les émissions sous zéro.

Si la région choisie est déjà parmi les moins carbonées, l'indiquer. La disponibilité du matériel et les contraintes de latence, de réglementation ou de résidence des données ne sont pas vérifiées.

Le bloc région n'est pas affiché en infrastructure privée ni en mode grand public.

### 10.5 Cas de données insuffisantes

- Sans performance du matériel utilisateur, conserver son estimation principale. Proposer éventuellement un classement par unité de calcul, sans annoncer de gain relatif à son scénario.
- Cette comparaison de remplacement utilise une $\text{TFLOP-heure}$ de travail, avec durée $\frac{1}{F}$, énergie $\frac{P}{1\,000 \times F}$ et émissions correspondantes. Son unité est explicitement affichée.
- Sans candidat éligible, afficher une explication ; aucun graphique vide ou classement inventé.
- Lorsque les émissions brutes sont nulles, afficher des valeurs nulles et aucune division de gain par zéro.
- Les hypothèses et matériels exclus sont consultables dans chaque bloc pertinent.

## 11. Publication et partage

### 11.1 Modèle LaTeX — P0

Après un calcul valide, générer un modèle comprenant le contexte cloud ou privé, le matériel, la puissance, la durée, l'énergie, l'intensité et sa source, les émissions brutes, la mention de réserve sur la compensation si documentée, la méthode et ses limites, ainsi que la référence à l'article fondateur.

Le modèle contient un lien vers le calculateur et la citation : *Quantifying the Carbon Emissions of Machine Learning*, Lacoste, Luccioni, Schmidt et Dandres, 2019, arXiv:1910.09700.

Le bloc LaTeX utilise une typographie à chasse fixe avec retour à la ligne maîtrisé ou défilement horizontal interne propre. Un bouton permet de copier le texte et confirme la réussite directement sur le libellé du bouton. Si le presse-papiers est indisponible, le texte reste sélectionnable. Les noms de matériel, fournisseurs et régions doivent être rendus correctement, y compris lorsqu'ils contiennent des caractères spéciaux LaTeX.

Avant un calcul, un exemple peut être présenté comme tel ; il ne doit pas pouvoir être confondu avec une estimation personnelle. Après modification des paramètres, l'export du résultat obsolète est désactivé ou clairement signalé.

### 11.2 Partage

P0 peut proposer le partage du lien du site et de sa référence, par copie du lien ou via les réseaux sociaux. Une action de partage est toujours déclenchée par l'utilisateur.

Le partage reproductible d'un scénario par URL est une extension P2. S'il est retenu, il doit inclure les entrées et la version des données/méthode, gérer les paramètres invalides et expliquer qu'un lien rend ces informations accessibles à ses destinataires.

## 12. Comprendre, agir et à propos

L'espace Comprendre explique les unités $\text{W}$, $\text{kWh}$ et $\text{kg CO}_2\text{eq}$ ; la différence entre puissance et énergie ; le mix électrique ; les énergies renouvelables ; le TDP et le PUE. Une sous-section dédiée précise pourquoi la **compensation carbone** (et les certificats d'énergie renouvelable associés) ne constitue pas une solution efficace ni équivalente à une réduction réelle des émissions, en renvoyant vers l'article de référence de Greenpeace France : `https://www.greenpeace.fr/compensation-carbone-outil-de-greenwashing-ou-reelle-solution-pour-le-climat/`.

Les explications courtes sont accessibles depuis les champs et résultats. Les articles détaillés peuvent être présentés en accordéons accessibles ou en colonne de lecture éditoriale structurée (largeur maximale de ligne de 65 à 75 caractères pour le confort de lecture). Les sources doivent être liées et les contenus datés lorsque leur validité évolue.

L'espace Agir propose des actions contextualisées : réduire les calculs inutiles, choisir un matériel adapté, limiter les recherches d'hyperparamètres coûteuses, examiner une région moins carbonée et utiliser CodeCarbon pour mieux documenter les consommations. La réduction physique des émissions est présentée comme l'unique levier véritable, à l'opposé de la compensation.

L'espace À propos présente les objectifs, la méthode, l'article scientifique, les auteurs et contributeurs, le dépôt, la licence et la procédure de contribution. Les biographies et les affirmations héritées doivent être actualisées ; un texte affirmant qu'une fonction n'existe pas doit être retiré si elle est désormais disponible.

## 13. Contact

Proposer soit un formulaire avec message obligatoire et adresse de réponse valide, soit un lien explicite vers le canal de contribution/contact.

Si un formulaire est retenu, il affiche les états envoi, succès et échec ; conserve le message en cas d'échec ; explique l'usage de l'adresse et des données transmises. Le choix du service de traitement reste ouvert. Le calculateur doit fonctionner même si ce service est indisponible.

## 14. Catalogue de données

| Objet | Informations attendues |
| --- | --- |
| Matériel | Identifiant stable, nom et variante, catégorie GPU/TPU, puissance et nature de la mesure, mémoire, performances FP32/FP16 lorsqu'elles existent, sources et dates. |
| Fournisseur/région | Identifiants stables, noms, intensité et unité, localisation utile, source, date, compensation documentée éventuelle. |
| Instance cloud | Fournisseur, nom de l'instance, correspondance matériel, statut certain ou ambigu ; nombre de GPU si connu. |
| Équivalence | Identifiant, libellé, facteur, unité, territoire de référence, source, année, date de vérification. |
| Version publiée | Identifiant, date de publication, version de méthode et description des modifications. |

Une valeur manquante n'est pas égale à zéro. Les lignes mal formées sont rejetées ou mises à l'écart avec une raison ; elles ne doivent pas être réparées par supposition.

La présence d'une puissance valide autorise le calcul principal. La comparaison de matériel exige en plus des performances exploitables et les métadonnées nécessaires aux filtres.

Toute mise à jour doit permettre de connaître les données employées par un résultat et de vérifier les conversions d'unités. Un jeu cohérent doit être publié : le calculateur et les comparaisons ne doivent pas charger des catalogues de versions différentes.

## 15. Direction artistique, UI et principes d'interface

L'interface doit dégager la rigueur d'un **instrument scientifique et d'une publication technique soignée** (carnet de laboratoire, rapport de recherche), en évitant l'esthétique générique des pages générées par IA ou des gabarits SaaS marketing.

### 15.1 Posture visuelle et anti-clichés

| Principe | Exigence d'interface |
| --- | --- |
| Sobriété chromatique | Palette claire par défaut (fond minéral ou papier légèrement chaud, texte encre très sombre à fort contraste), soutenue par **une seule couleur d'accent fonctionnelle** (ex. vert forêt profond ou bleu ardoise technique) pour les actions primaires et repères actifs. |
| Interdictions visuelles | Aucun dégradé néon (violet/cyan/rose), aucun mode sombre par défaut, aucun effet *glassmorphism* (flous d'arrière-plan décoratifs), aucune illustration générique ou abstraite sans valeur informative. |
| Séparation structurelle | Privilégier les filets fins (`1px`), les changements de tonalité de surface subtils et les espacements francs plutôt que des grilles répétitives de cartes à coins très arrondis et ombres portées lourdes (*bento grids*). |
| Rupture de rythme | Adapter la mise en page au rôle du contenu : formulaire compact et aligné, bloc de résultat ouvert à forte hiérarchie typographique, tableaux denses pour les comparaisons matérielles, colonne éditoriale fluide pour *Comprendre* et *À propos*. |
| Discrétion de la compensation | La mention relative à la compensation déclarée est reléguée en note de bas de bloc en corps réduit (`0.75rem` à `0.8125rem`), sans mise en valeur visuelle ni badge positif, et accompagnée systématiquement de son avertissement et du lien Greenpeace. |

### 15.2 Typographie et hiérarchie des données

- **Association typographique :** Une police éditoriale de caractère ou géométrique sobre pour les titres, une sans-serif neutre à haute lisibilité pour les libellés et paragraphes, et une police à chasse fixe (*monospace*) pour le code LaTeX et les formules.
- **Chiffres tabulaires (`tabular-nums`) :** Toutes les valeurs numériques (puissance, durée, énergie, émissions, pourcentages, colonnes de tableaux) doivent utiliser des chiffres alignés verticalement pour faciliter la lecture comparative.
- **Contraste d'échelle :** Établir un écart net entre la valeur principale d'émission (corps dominant), les grandeurs secondaires (énergie), le corps courant et la note de compensation en très petit corps.

### 15.3 Calibrage éditorial et micro-interactions

- **Micro-copie factuelle :** Titres directs et descriptifs (ex. *« Estimer les émissions d'un entraînement »*), libellés d'action explicites (*« Calculer les émissions »*, *« Copier le code LaTeX »*). Interdiction des badges promotionnels (*« Nouveau »*, *« IA »*, *« Révolutionnaire »*) et des adjectifs superlatifs.
- **Hiérarchie de l'écran Calculer :** Sur ordinateur, le formulaire et la zone de résultat doivent être visibles et utilisables dès l'ouverture sans défilement préalable à travers une bannière marketing.
- **Animations utilitaires :** Transitions courtes ($\le 150\text{ ms}$) et discrètes, strictement liées à un changement d'état (ouverture d'un détail méthodologique, confirmation de copie, passage en mode chercheur). Aucune animation continue ou décorative.

## 16. Architecture technique React.js et modularité des visualisations

L'application front-end est développée avec **React.js** (avec typage strict recommandé via TypeScript) selon une architecture modulaire séparant strictement le moteur de calcul, les données, l'interface formulaire et la couche de visualisation.

### 16.1 Arborescence des fichiers imposée

```text
src/
├── main.tsx                        # Point d'entrée React et montage du routeur
├── App.tsx                         # Structure globale, navigation et gestion des routes
├── styles/
│   ├── tokens.css                  # Variables CSS (couleurs, typographie, espacements, filets)
│   └── global.css                  # Règles globales, tabular-nums, accessibilité
├── data/
│   ├── catalogLoader.ts            # Chargement, validation et versionnage des catalogues
│   ├── schemas.ts                  # Validation de structure des données (GPU, régions, équivalences)
│   └── sources.ts                  # Métadonnées des sources scientifiques et liens externes
├── domain/                         # Moteur de calcul pur (0 dépendance React ou UI)
│   ├── emissions.ts                # Formules P0 (énergie, émissions brutes, arrondis d'affichage)
│   ├── comparisons.ts              # Calculs P1 (alternatives matériel, régions, frontière de Pareto)
│   ├── equivalences.ts             # Calcul des ordres de grandeur pédagogiques
│   └── latexGenerator.ts           # Génération et échappement du modèle LaTeX
├── hooks/
│   ├── useCalculatorState.ts       # État du formulaire, modes, validation et invalidation
│   └── useComparisons.ts           # Exécution asynchrone ou différée des comparaisons P1
├── components/
│   ├── layout/                     # Header, Navigation, Footer, Container éditorial
│   ├── calculator/                 # Formulaire, sélecteur matériel, champs région, validation
│   ├── results/
│   │   ├── PrimaryResults.tsx      # Émissions brutes, énergie, résumé des entrées
│   │   ├── MethodologyDrawer.tsx   # Détail dépliable des formules et hypothèses
│   │   └── OffsetDisclaimer.tsx    # Note compacte en petit corps + lien Greenpeace
│   ├── publish/                    # Bloc LaTeX monospace et bouton de copie
│   └── visualizations/             # Couche graphique isolée et facilement remplaçable
│       ├── types.ts                # Contrats de données normalisés pour tous les graphiques
│       ├── chartTheme.ts           # Palette, polices et styles partagés des graphiques
│       ├── VisualizationContainer.tsx # Enveloppe commune (titre, légende, résumé textuel WCAG, état vide/erreur)
│       ├── charts/
│       │   ├── ParetoScatterChart.tsx # Graphique durée / émissions (P1)
│       │   ├── HardwareBarChart.tsx   # Comparaison visuelle des matériels (P1)
│       │   └── RegionBarChart.tsx     # Comparaison visuelle des régions (P1)
│       └── index.ts                # Point d'export unique des visualisations
└── pages/
    ├── HomePage.tsx
    ├── ComputePage.tsx
    ├── PublishPage.tsx
    ├── LearnPage.tsx
    ├── ActPage.tsx
    ├── AboutPage.tsx
    └── ContactPage.tsx
```

### 16.2 Règles d'isolation pour faciliter la modification des visualisations

Afin de pouvoir modifier le style, le type de représentation ou même la bibliothèque graphique (ex. SVG natif, Chart.js, Recharts, Observable Plot) sans impacter le reste de l'application :

1. **Aucune logique de calcul dans les graphiques :** Les composants situés dans `src/components/visualizations/charts/` reçoivent uniquement des tableaux de données déjà calculés et normalisés conformes aux interfaces de `src/components/visualizations/types.ts`.
2. **Thème centralisé (`chartTheme.ts`) :** Toutes les couleurs de séries, épaisseurs de traits, tailles de police et marges des graphiques sont lues depuis `chartTheme.ts` (lui-même relié à `tokens.css`). Modifier l'apparence de tous les graphiques s'effectue à un seul endroit.
3. **Enveloppe standardisée (`VisualizationContainer.tsx`) :** Chaque graphique est encapsulé dans ce composant commun qui gère automatiquement le titre, les unités des axes, le basculement vers le tableau de données accessibles (WCAG) et l'affichage en cas de données insuffisantes.
4. **Import unique :** Les pages et résultats importent les graphiques exclusivement via `src/components/visualizations/index.ts`, permettant de substituer un composant graphique par un autre en modifiant une seule ligne d'export.

## 17. Exigences transversales de recette

- Utilisation sur mobile à partir de $360\text{ px}$ de largeur, sans défilement horizontal global.
- Navigation au clavier, focus visible, champs correctement étiquetés et messages annoncés aux technologies d'assistance ; objectif WCAG 2.2 niveau AA.
- Graphiques accompagnés de valeurs ou d'un résumé textuel ; aucune information portée uniquement par la couleur (doubler les repères par des formes, motifs ou étiquettes).
- Respect de la préférence de réduction des animations (`prefers-reduced-motion`) ; pas de déplacement de focus inattendu après calcul.
- Interface cohérente dans une langue. Proposition : français par défaut, anglais disponible ; noms officiels du matériel et sources conservés. La langue finale reste à confirmer.
- Le calcul principal ne dépend pas du chargement d'un réseau social, d'un service de statistiques ou d'une visualisation avancée.
- Objectif : résultat principal en moins d'une seconde après validation, données déjà chargées. Un chargement plus long des comparaisons doit être indiqué sans bloquer le formulaire.
- Toute attente externe a une issue explicite, avec message d'échec et possibilité de réessayer. Un seuil cible de $30\text{ secondes}$ est proposé pour signaler un chargement anormalement long des comparaisons.
- Les entrées de calcul ne sont pas transmises à un service tiers sauf besoin explicitement retenu et expliqué. Le contact est une action distincte.
- Les dépendances de partage et de suivi, si présentes, ne doivent pas être nécessaires à l'estimation.
- Le titre, la description et l'aperçu social présentent correctement le produit. Les liens et ressources fonctionnent depuis son chemin de publication.

## 18. Critères d'acceptation

| ID | Scénario | Résultat attendu |
| --- | --- | --- |
| REC-01 | Ouverture de l'URL canonique et d'un lien direct Calculer | Site chargé, calculateur accessible immédiatement sans défilement marketing, aucune ressource essentielle manquante. |
| REC-02 | Calcul personnalisé : $250\text{ W}$, $100\text{ h}$, $0,432\text{ kg/kWh}$ | $25\text{ kWh}$ et $10,80\text{ kg CO}_2\text{eq}$ bruts. |
| REC-03 | Même scénario cloud avec compensation documentée de $40\%$ | Émissions brutes ($10,80\text{ kg}$) affichées en valeur principale ; mention de la compensation affichée en très petit corps en bas de bloc avec réserve explicite et lien Greenpeace fonctionnel. |
| REC-04 | Intensité personnalisée égale à zéro | Émissions nulles ; affichage et comparaisons sans erreur. |
| REC-05 | Valeur vide, négative, non finie ou durée hors limites | Calcul refusé, erreur associée au champ, saisies conservées. |
| REC-06 | Changement de fournisseur ou de mode | Champs et régions cohérents ; champs inactifs ignorés ; résultat précédent invalidé. |
| REC-07 | Catalogue absent ou invalide | Message explicite et possibilité de réessayer ; pas de chargement infini. |
| REC-08 | Échec d'une comparaison | Résultat principal et modèle de publication toujours utilisables. |
| REC-09 | Deux scénarios calculés successivement pendant une comparaison | Seul le dernier scénario fournit les résultats affichés. |
| REC-10 | Matériel alternatif : $200\text{ W}$, performance double du matériel $250\text{ W}$ de REC-02 | $50\text{ h}$, $10\text{ kWh}$, $4,32\text{ kg}$ ; gain de $6,48\text{ kg}$, soit $60\%$. |
| REC-11 | Variante de région : $25\text{ kWh}$, intensité passant de $0,432$ à $0,100$ | $2,50\text{ kg}$ bruts ; gain de $8,30\text{ kg}$, soit environ $76,85\%$. |
| REC-12 | Région courante à intensité nulle | Aucun gain fictif ni division par zéro. |
| REC-13 | Performance du matériel utilisateur absente | Estimation principale conservée ; comparaison de remplacement clairement exprimée par unité de travail. |
| REC-14 | Candidat avec mémoire insuffisante ou précision incompatible | Exclusion de la comparaison et hypothèses consultables. |
| REC-15 | Facteur d'équivalence absent/non vérifié | Seule l'équivalence concernée est indisponible. |
| REC-16 | Copie du modèle LaTeX | Texte du dernier scénario valide, nombres cohérents, citation présente, caractères spéciaux pris en charge. |
| REC-17 | Émissions exactes strictement positives inférieures à $0,01\text{ kg}$ | Affichage distingué d'un zéro réel. |
| REC-18 | Utilisation sur mobile et uniquement au clavier | Formulaire, navigation, aides, résultats et copie utilisables. |
| REC-19 | Réseau social ou service de contact indisponible | Aucun impact sur le calcul principal. |
| REC-20 | Mise à jour des données | Version identifiable et même catalogue utilisé dans calcul, comparaison et restitution. |
| REC-21 | Lisibilité des valeurs et tableaux comparatifs | Chiffres alignés verticalement (`tabular-nums`), distinction claire entre champs saisissables et métadonnées en lecture seule. |
| REC-22 | Contraste et sobriété visuelle | Contraste conforme WCAG 2.2 AA sur fond clair, absence de dégradés néon décoratifs ou d'animations superflues. |
| REC-23 | Remplacement d'un composant graphique dans `components/visualizations/` | Modification isolée sans altération des fichiers `domain/` ni des calculs affichés. |

Les scénarios chiffrés utilisent des données de recette contrôlées ; ils ne doivent pas dépendre d'une valeur réelle susceptible de changer dans le catalogue.

## 19. Décisions à confirmer avant conception détaillée

Les hypothèses de ce document permettent de commencer la conception. Restent à confirmer :

1. Langue de lancement : français, anglais ou bilingue.
2. Livraison des comparaisons P1 dès la première version ou après le calculateur P0.
3. Adoption du calcul sans arrondi intermédiaire proposé, avec documentation des écarts historiques.
4. Sources scientifiques retenues et politique de mise à jour, notamment pour les intensités carbone régionales.
5. Maintien du contact par formulaire ou adoption d'un lien de contribution.
6. Adresse canonique et possibilité effective de contrôler la racine du domaine.
7. Sélection éventuelle d'extensions P2, en particulier nombre de GPU et PUE.
8. Validation du système graphique : choix définitif de la teinte d'accent principale, des polices et de la bibliothèque retenue pour les composants `charts/`.

## 20. Références du périmètre analysé

- Site public vérifié : `https://mlco2.github.io/impact/`.
- Navigation et contenus : `html/_head.html`, `_home.html`, `_compute.html`, `_publish.html`, `_learn.html`, `_act.html`, `_about.html`, `_authors.html`, `_foot.html`.
- Calcul et formulaire : `js/data.js`, `js/emissions.js`, `js/grayscale.js`.
- Comparaisons de la branche CPES : `viz/calc.py`, `viz/api.py`, `viz/strings.json`, `js/viz-loader.js`.
- Données et facteurs : `data/gpus.csv`, `data/impact.csv`, `data/instances.csv`, `data/equivalences.json`, `data/Readme.md`.

Ces références servent à comprendre le produit existant ; elles n'imposent ni ses anciennes dépendances techniques, ni son apparence à la refonte.