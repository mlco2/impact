Le fichier `ecologitsElectricityMixes.json` est une copie inchangée de
`../ecologits/ecologits/data/electricity_mixes.json`, importée le 9 décembre 2026.
Il est distribué sous la licence MPL-2.0 reproduite dans `ECOLOGITS-LICENSE.txt`.

Origine : https://github.com/genai-impact/ecologits
Révision du dépôt local : `3a8e85ca7970c439d00ee44cfb1c5b29fd1afeff`.
SHA-256 du fichier importé : `e6433ae79645719812067079f3d20a6a8420c8b8e5406fccc94f73c9421fe917`.

Le champ `gwp` est exprimé en kg CO₂eq/kWh, comme documenté dans
`ecologits/electricity_mix_repository.py`. La documentation du dépôt attribue
les valeurs de GWP à Our World in Data : https://ourworldindata.org/electricity-mix.
Le fichier ne précise pas l’année de référence de chaque valeur ; la date
d’importation ne représente pas la date des mesures.

Le sélecteur utilise les 212 pays et territoires disposant d’un code ISO 3166
et d’une intensité strictement positive. La République centrafricaine (`CAF`),
renseignée à zéro dans la source, est exclue des choix et comparaisons. Aucune
valeur de remplacement n’est inventée ; la copie source reste inchangée.
Les agrégats `EEE` et `WOR` ne sont pas proposés comme pays.
Les noms français sont fournis par `Intl.DisplayNames` et les drapeaux sont
les emojis correspondant aux codes ISO alpha-2.

Le fichier `geography.ts` ajoute une classification locale fondée sur les
sous-régions ONU M49 : https://unstats.un.org/unsd/methodology/m49/.
L’Amérique du Nord inclut l’Amérique centrale et les Caraïbes ; l’Amérique
du Sud est traitée comme un continent distinct. Les territoires sont classés
par localisation géographique, indépendamment de leur souveraineté.
Les comparaisons locales utilisent les moyennes nationales existantes ;
elles ne créent pas d’intensités pour des régions à l’intérieur d’un pays.
