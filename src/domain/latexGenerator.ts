import type { Calculation } from './emissions';
import { SOURCES } from '../data/sources';
import { COUNTRY_SOURCE } from '../data/countries';
export function escapeLatex(value: string): string {
  const replacements: Record<string, string> = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', '$': '\\$', '&': '\\&', '%': '\\%', '#': '\\#', '_': '\\_', '~': '\\textasciitilde{}', '^': '\\textasciicircum{}' };
  return value.replace(/[\\{}$&%#_~^]/g, character => replacements[character]);
}
export function generateLatex(c: Calculation): string {
  const escape = escapeLatex;
  const context = c.region ? `${escape(c.region.provider_name)}, région ${escape(c.region.region_name)}` : c.country ? `une infrastructure située dans le pays ${escape(c.country.name)}` : 'une infrastructure privée';
  const offset = c.offsetPercent !== null ? `\nLe fournisseur déclare une compensation de ${c.offsetPercent}\\%. Cette compensation comptable ne réduit pas les émissions physiques. Voir \\href{${SOURCES.greenpeace}}{l'analyse de Greenpeace France}.` : '';
  return `\\usepackage{hyperref}

\\subsection{Émissions liées aux expériences}
Les expériences ont utilisé ${context}, sur un matériel ${escape(c.hardware.name)} (puissance de référence : ${c.hardware.tdp_watts} W), pendant ${c.hours} heures.
Avec une intensité carbone de ${c.intensity} kgCO$_2$eq/kWh, l'énergie est estimée à ${c.energy} kWh et les émissions brutes à ${c.gross} kgCO$_2$eq.${offset}

Il s'agit d'une estimation électrique par GPU/TPU, fondée sur ${c.hardware.power_kind === 'tdp' ? 'le TDP' : 'une consommation moyenne rapportée'}, sans PUE, autres composants, fabrication ni fin de vie. Les valeurs sont calculées sans arrondi intermédiaire.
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
