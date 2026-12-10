import { useLanguage } from '../../i18n/LanguageContext';
import type { Calculation } from '../../domain/emissions';
import { formatNumber as numberFormatter } from '../../domain/emissions';
import { sourceUrl } from '../../data/sources';
import { COUNTRY_SOURCE } from '../../data/countries';
import { useDisplayUnits } from '../calculator/useDisplayUnits';
export function MethodologyDrawer({ result: c }: { result: Calculation }) {
  const { t, locale, countryName } = useLanguage();
  const { hourUnit } = useDisplayUnits();
  const formatNumber = (value: number, digits = 2) => numberFormatter(value, digits, locale);
  const source = sourceUrl(c.hardware.source);
  const intensitySource = c.region && sourceUrl(c.region.source);
  return <details className="methodology"><summary>{t("Méthode, sources et limites") + " "}<span aria-hidden="true">+</span></summary><div>
    <p className="formula">{t("Énergie")} = {c.hardware.tdp_watts} W × {c.hours} {hourUnit(c.hours)} ÷ 1 000 = {formatNumber(c.energy)} kWh<br />{t("Émissions")} = {formatNumber(c.energy)} kWh × {c.intensity} kg CO₂eq/kWh = {formatNumber(c.gross)} kg CO₂eq</p>
    <p>{t("Les calculs conservent leur précision. Seul l'affichage est arrondi. Méthode :") + " "}<code>{c.methodVersion}</code>.</p>
    <p>{t("Puissance :") + " "}{source ? <a href={source} target="_blank" rel="noreferrer">{t("source du matériel ↗")}</a> : c.hardware.source || t("source non renseignée")} ; date : {c.hardware.source_date || t("non renseignée")}.</p>
    <p>{t("Intensité :") + " "}{c.region ? intensitySource ? <a href={intensitySource} target="_blank" rel="noreferrer">{t("source de la région ↗")}</a> : c.region.source || t("source non renseignée") : c.country ? <><a href={COUNTRY_SOURCE} target="_blank" rel="noreferrer">{t("EcoLogits — moyenne nationale pour") + " "}{countryName(c.country.iso2, c.country.name)} ↗</a>{" " + t("(Our World in Data). Année de référence non précisée dans le fichier source") + ""}</> : t("valeur personnalisée par l’utilisateur")}. {c.region && `Date : ${c.region.source_date || t("non renseignée")}.`}</p>
    <p>{t("Le") + " "}{c.hardware.power_kind === 'tdp' ? t("constructeur indique une puissance de référence, pas une consommation mesurée") : t("catalogue rapporte une consommation moyenne pour ce processeur spécialisé")}{t(". La consommation du bâtiment du datacenter, les autres composants, le réseau, le stockage, la fabrication et la fin de vie sont exclus.")}</p>
    <p className="metadata">{t("Catalogue") + " "}<code>{c.dataVersion}</code>{" " + t("· publication :") + " "}{c.publishedOn}{t(". Données historiques, sans garantie de correspondance à la date et à l'heure de votre calcul.")}</p>
  </div></details>;
}
