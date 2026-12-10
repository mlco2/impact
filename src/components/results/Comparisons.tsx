import { useLanguage } from '../../i18n/LanguageContext';
import { useCalculator } from '../../hooks/useCalculatorState';
import { useComparisons } from '../../hooks/useComparisons';
import { formatNumber as numberFormatter, formatQuantity as quantityFormatter } from '../../domain/emissions';
import { HardwareBarChart, RegionBarChart, VisualizationContainer, type BarDatum } from '../visualizations';
import { findCountry } from '../../data/countries';
import { GEOGRAPHY_SOURCE } from '../../data/geography';
import { calculatorCopy } from '../../i18n/calculatorCopy';
import { useDisplayUnits } from '../calculator/useDisplayUnits';

export function Comparisons() {
  const { t, locale, countryName } = useLanguage();
  const formatNumber = (value: number, digits = 2) => numberFormatter(value, digits, locale);
  const formatQuantity = (value: number) => quantityFormatter(value, locale);
  const { result, catalog, stale } = useCalculator();
  const { model, error, loading, retry } = useComparisons(result, catalog, stale);
  const { duration, precision } = useDisplayUnits();
  if (!result || !catalog || stale) return null;
  const lowest = model?.recommendations.find(r => r.kind === 'lowest');
  const hardwareSaving = lowest && model?.anchored ? lowest.saving.percent : null;
  const bestAlternative = lowest && !lowest.row.user && (!model?.anchored || model.improvesBaseline) ? lowest.row.id : null;
  const region = model?.region;
  const locationName = (location: { id: string; region_name: string }) => {
    const country = result.country ? findCountry(location.id) : undefined;
    return country ? countryName(country.iso2, country.name) : location.region_name;
  };
  const regionSaving = region && result.gross > 0 ? region.savings / result.gross * 100 : null;
  const scale = model?.anchored ? 1 : 1000;
  const hardwareUnit = model?.anchored ? 'kg CO₂eq' : t("g CO₂eq / TFLOP-heure");
  const geographicOptions = region ? [
    ...(region.nearby || []).map(option => ({ id: option.scope, label: (t("Minimum en ") + (t(option.scopeName)) + ""), alternative: option.alternative, gross: option.gross, best: false })),
    { id: 'global', label: result.country ? t("Minimum mondial") : t("Mix électrique le moins carboné"), alternative: region.alternative, gross: region.gross, best: true },
  ] : [];
  const regionBars: BarDatum[] = region ? [
    { id: 'current', label: locationName(region.current), secondaryLabel: (t("Votre choix · ") + (formatNumber(region.current.impact_g_per_kwh, 2)) + " g CO₂eq/kWh"), value: result.gross, valueLabel: `${formatQuantity(result.gross)} kg CO₂eq`, user: true },
    ...geographicOptions.map(option => ({ id: option.id, label: locationName(option.alternative), secondaryLabel: `${option.label} · ${formatNumber(option.alternative.impact_g_per_kwh, 2)} g CO₂eq/kWh`, detailLabel: option.label, value: option.gross, valueLabel: `${formatQuantity(option.gross)} kg CO₂eq`, user: false, best: option.best })),
  ] : [];
  return <div className="comparison-area">
    {loading && <p role="status">{t("Préparation des comparaisons…")}</p>}
    {error && <div role="alert" className="status-block"><p>{t(error)}</p><button type="button" className="button" onClick={retry}>{t("Réessayer les comparaisons")}</button></div>}
    {model && <>
      <section className="hardware-section" aria-labelledby="hardware-heading">
        <h2 id="hardware-heading">{model.anchored ? t("Quel équipement consommerait moins ?") : t("Comparer par unité de calcul")}</h2>
        {!model.anchored && <p className="section-description">{t(calculatorCopy.hardware)}</p>}
        {lowest && model.anchored && hardwareSaving !== null && hardwareSaving > 0 ? <>
          <p className="comparison-lead">{t("Avec") + " "}{lowest.row.name}{t(", vous émettriez") + " "}<span>{formatNumber(hardwareSaving, 1)}{" " + t("% de CO₂ en moins") + ""}</span>.</p>
          <p className="section-description">{t("Durée estimée :")} {duration(lowest.row.hours)}, {t("contre")} {duration(result.hours)} {t("avec votre équipement.")}</p>
        </> : model.anchored ? <p className="comparison-lead">{model.alternativesCount ? t("Votre équipement est déjà parmi les moins émetteurs des options comparées.") : t("Aucun autre équipement ne satisfait les critères de comparaison.")}</p> : <p className="section-description"><strong>{t("Votre matériel :")} {result.hardware.name}.</strong>{!model.bars.some(r => r.user) && <> {t("Ses performances ne permettent pas de calculer une valeur par TFLOP-heure.")}</>}{result.hardware.memory_gb === null ? t(" Mémoire non renseignée.") : ''}</p>}
        {model.anchored && <p className="section-description">{t("La quantité de calcul et le mix électrique sont identiques. La puissance et la durée varient selon l’équipement.")}</p>}
        {!model.anchored && <p className="metadata">{t("Précision commune :")} <strong>{precision(model.precision)}</strong> · {model.providerChecked ? t("Équipements répertoriés chez votre fournisseur ; disponibilité régionale non vérifiée.") : t("Disponibilité chez les fournisseurs non vérifiée.")}</p>}
        <VisualizationContainer title={t("Émissions et durée par équipement")} unit={hardwareUnit} table={{ columns: [t("Équipement"), model.anchored ? t("Durée (heures)") : t("Durée (heures par TFLOP-heure)"), `${t("Émissions (")}${hardwareUnit})`, model.anchored ? t("Énergie (kWh)") : t("Énergie (kWh / TFLOP-heure)")], rows: model.bars.map(r => [`${r.name}${r.user ? t(" — Votre choix") : ''}`, duration(r.hours), formatQuantity(r.gross * scale), formatQuantity(r.energy)]) }}>
          <HardwareBarChart unit={hardwareUnit} data={model.bars.map(r => ({ id: r.id, label: r.name, value: r.gross * scale, valueLabel: `${formatQuantity(r.gross * scale)} ${model.anchored ? 'kg' : 'g'}`, user: r.user, best: !r.user && bestAlternative === r.id, detailLabel: `${duration(r.hours)}${!model.anchored ? t(' par TFLOP-heure') : ''}` }))} />
        </VisualizationContainer>
        {!!model.bars.length && <div className="chart-legend" aria-label={t("Légende du graphique")}>{model.bars.some(r => r.user) && <span><i className="legend-user" />{t("Votre équipement")}</span>}{bestAlternative && <span><i className="legend-best" />{t("Le moins émetteur")}</span>}<span><i className="legend-other" />{t("Autres équipements")}</span></div>}
        <details className="assumptions"><summary>{t("Hypothèses de comparaison")}</summary><p>{t("Les durées reposent sur les performances de pointe")} ({precision(model.precision)}){t(", sans garantie de vitesse pour votre tâche. Les alternatives doivent avoir au moins la mémoire connue de votre équipement. L’énergie est estimée à partir de sa puissance de référence ; le refroidissement et les autres composants sont exclus.")}</p>{model.omitted.length > 0 && <p>{t("Performances absentes pour cette précision :") + " "}{model.omitted.join(', ')}.</p>}{model.ambiguous.length > 0 && <p>{t("Correspondances cloud approximatives :") + " "}{model.ambiguous.join(' ; ')}.</p>}<p><a href="#about">{t("Consulter les sources du catalogue")}</a>.</p></details>
      </section>
      {region && <section className="region-section" aria-labelledby="region-heading">
        <h2 id="region-heading">{result.country ? t("Et si vous changiez de pays ?") : t("Et si vous changiez de région ?")}</h2>
        {result.country && <>
          <p className="section-description">{t(calculatorCopy.country)}</p>
          <p className="section-description"><strong>{t(calculatorCopy.changeRegionTitle)}</strong> {t(calculatorCopy.changeRegion)}</p>
        </>}
        {regionSaving !== null && regionSaving > 0 ? <p className="comparison-lead">{result.country ? (t("Selon ces moyennes, en ") + (locationName(region.alternative)) + "") : (t("Dans la région ") + (locationName(region.alternative)) + "")}{t(", vous émettriez") + " "}<span>{formatNumber(regionSaving, 1)}{" " + t("% de CO₂ en moins") + ""}</span>.</p> : <p className="comparison-lead">{result.country ? t("Votre pays est déjà parmi les moins carbonés de la base.") : t("Votre région est déjà parmi les moins carbonées de ce fournisseur.")}</p>}
        {!!region.nearby?.length && <div className="geographic-options">{region.nearby.map(option => <p key={option.scope}><strong>{t(option.scopeName)} :</strong> {locationName(option.alternative)} · {formatQuantity(option.gross)} kg CO₂eq{option.savings > 0 && result.gross > 0 ? (" · " + (formatNumber(option.savings / result.gross * 100, 1)) + t(" % de moins")) : t(" · votre pays atteint déjà ce minimum")}.</p>)}</div>}
        <p className="section-description">{t("Même équipement, même durée (")}{duration(result.hours)}{t("), même énergie consommée (")}{formatQuantity(result.energy)} kWh).</p>
        <VisualizationContainer title={result.country ? t("Votre pays, les minima régionaux et le minimum mondial") : t("Votre région et le mix électrique le moins carboné")} unit="kg CO₂eq" summary={result.country ? undefined : `${t('Comparaison des régions de ')}${region.current.provider_name}${t(". L’intensité carbone du réseau est le seul paramètre modifié.")}`} table={{ columns: [result.country ? t("Pays / zone de comparaison") : t("Région"), t("Intensité carbone (g CO₂eq/kWh)"), t("Énergie (kWh)"), t("Émissions (kg CO₂eq)")], rows: [[("" + (locationName(region.current)) + t(" — Votre choix")), formatNumber(region.current.impact_g_per_kwh, 2), formatQuantity(result.energy), formatQuantity(result.gross)], ...geographicOptions.map(option => [`${locationName(option.alternative)} — ${option.label}`, formatNumber(option.alternative.impact_g_per_kwh, 2), formatQuantity(result.energy), formatQuantity(option.gross)])] }}>
          <RegionBarChart currentLabel={result.country ? t("Votre pays") : t("Votre région")} data={regionBars} />
        </VisualizationContainer>
        {result.country && <p className="field-hint">{t("Zones géographiques :") + " "}<a href={GEOGRAPHY_SOURCE} target="_blank" rel="noreferrer">{t("classification locale fondée sur les sous-régions des Nations unies M49 ↗")}</a>{t(". Les intensités restent des moyennes par pays.")}</p>}
        <p className="field-hint">{t("Les intensités carbone proviennent de données historiques. La disponibilité des équipements, la latence et la résidence des données ne sont pas vérifiées.")}</p>
      </section>}
    </>}
  </div>;
}
