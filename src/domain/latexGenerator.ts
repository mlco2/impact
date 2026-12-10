import type { Calculation } from './emissions';
import { SOURCES } from '../data/sources';
import { COUNTRY_SOURCE } from '../data/countries';
import type { Language } from '../i18n/LanguageContext';
export function escapeLatex(value: string): string {
  const replacements: Record<string, string> = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', '$': '\\$', '&': '\\&', '%': '\\%', '#': '\\#', '_': '\\_', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };
  return value.replace(/[\\{}$&%#_~^]/g, character => replacements[character]);
}
export function generateLatex(c: Calculation, language: Language = 'fr'): string {
  if (language === 'en') return generateEnglishLatex(c);
  const escape = escapeLatex;
  const context = c.region ? `${escape(c.region.provider_name)}, région ${escape(c.region.region_name)}` : c.country ? `une infrastructure située dans le pays ${escape(c.country.name)}` : 'une infrastructure privée';
  const offset = c.offsetPercent !== null ? `\nLe fournisseur déclare une compensation de ${c.offsetPercent}\\%. Cette compensation comptable ne réduit pas les émissions physiques. Voir \\href{${SOURCES.greenpeace}}{l'analyse de Greenpeace France}.` : '';
  return `\\usepackage{hyperref}

\\subsection{Émissions liées aux expériences}
Les expériences ont utilisé ${context}, sur un matériel ${escape(c.hardware.name)} (puissance de référence : ${c.hardware.tdp_watts} W), pendant ${c.hours} ${new Intl.PluralRules('fr').select(c.hours) === 'one' ? 'heure' : 'heures'}.
Avec une intensité carbone de ${c.intensity} kgCO$_2$eq/kWh, l'énergie est estimée à ${c.energy} kWh et les émissions brutes à ${c.gross} kgCO$_2$eq.${offset}

Il s'agit d'une estimation électrique par processeur graphique ou processeur spécialisé, fondée sur ${c.hardware.power_kind === 'tdp' ? 'la puissance de référence du constructeur' : 'une consommation moyenne rapportée'}, sans la consommation du bâtiment du datacenter, les autres composants, la fabrication ni la fin de vie. Les valeurs sont calculées sans arrondi intermédiaire.
Source matériel : ${escape(c.hardware.source || 'non renseignée')}.
Source intensité : ${escape(c.intensityCustomized ? 'valeur personnalisée par l’utilisateur' : c.region?.source || (c.country ? `EcoLogits / Our World in Data, moyenne nationale : ${COUNTRY_SOURCE}` : 'valeur personnalisée par l’utilisateur'))}.
Date de la source : ${escape(c.region?.source_date || 'non renseignée')}.
Catalogue : ${escape(c.dataVersion)} ; publié le ${c.publishedOn} ; méthode : ${escape(c.methodVersion)}.
Les références historiques doivent être vérifiées pour le contexte de l'étude.

Estimation avec le \\href{${SOURCES.site}#compute}{calculateur ML CO2 Impact}, décrit dans \\cite{lacoste2019quantifying}.

% À placer dans votre fichier .bib :
@article{lacoste2019quantifying,
  title={Quantifying the Carbon Emissions of Machine Learning},
  author={Lacoste, Alexandre and Luccioni, Alexandra and Schmidt, Victor and Dandres, Thomas},
  journal={arXiv preprint arXiv:1910.09700},
  year={2019}
}`;
}
function generateEnglishLatex(c: Calculation): string {
  const escape = escapeLatex;
  const name = c.country ? new Intl.DisplayNames(['en'], { type: 'region' }).of(c.country.iso2) || c.country.name : '';
  const context = c.region ? `${escape(c.region.provider_name)}, region ${escape(c.region.region_name)}` : c.country ? `infrastructure located in ${escape(name)}` : 'private infrastructure';
  const offset = c.offsetPercent !== null ? `\nThe provider reports offsetting ${c.offsetPercent}\\%. This accounting offset does not reduce physical emissions. See \\href{${SOURCES.greenpeace}}{Greenpeace France's analysis}.` : '';
  return `\\usepackage{hyperref}

\\subsection{Emissions associated with the experiments}
The experiments used ${context}, with ${escape(c.hardware.name)} hardware (reference power: ${c.hardware.tdp_watts} W), for ${c.hours} ${c.hours === 1 ? 'hour' : 'hours'}.
With a carbon intensity of ${c.intensity} kgCO$_2$eq/kWh, energy consumption is estimated at ${c.energy} kWh and gross emissions at ${c.gross} kgCO$_2$eq.${offset}

This is an electricity estimate per graphics processor or specialised processor, based on ${c.hardware.power_kind === 'tdp' ? 'the manufacturer’s reference power' : 'reported average power consumption'}, excluding data centre building energy consumption, other components, manufacturing and end of life. Values are calculated without intermediate rounding.
Hardware source: ${escape(c.hardware.source || 'not specified')}.
Intensity source: ${escape(c.intensityCustomized ? 'user-defined value' : c.region?.source || (c.country ? `EcoLogits / Our World in Data, national average: ${COUNTRY_SOURCE}` : 'user-defined value'))}.
Source date: ${escape(c.region?.source_date || 'not specified')}.
Catalogue: ${escape(c.dataVersion)}; published on ${c.publishedOn}; method: ${escape(c.methodVersion)}.
Historical references should be verified for the context of the study.

Estimated with the \\href{${SOURCES.site}#compute}{ML CO2 Impact calculator}, described in \\cite{lacoste2019quantifying}.

% Place in your .bib file:
@article{lacoste2019quantifying,
  title={Quantifying the Carbon Emissions of Machine Learning},
  author={Lacoste, Alexandre and Luccioni, Alexandra and Schmidt, Victor and Dandres, Thomas},
  journal={arXiv preprint arXiv:1910.09700},
  year={2019}
}`;
}
