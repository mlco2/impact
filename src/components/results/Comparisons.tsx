import { useCalculator } from '../../hooks/useCalculatorState';
import { useComparisons } from '../../hooks/useComparisons';
import { formatNumber, formatQuantity } from '../../domain/emissions';
import { HardwareBarChart, RegionBarChart, VisualizationContainer, type BarDatum } from '../visualizations';
import { GEOGRAPHY_SOURCE } from '../../data/geography';

export function Comparisons() {
  const { result, catalog, stale } = useCalculator();
  const { model, error, loading, retry } = useComparisons(result, catalog, stale);
  if (!result || !catalog || stale) return null;
  const lowest = model?.recommendations.find(r => r.kind === 'lowest');
  const hardwareSaving = lowest && model?.anchored ? lowest.saving.percent : null;
  const bestAlternative = lowest && !lowest.row.user && (!model?.anchored || model.improvesBaseline) ? lowest.row.id : null;
  const region = model?.region;
  const regionSaving = region && result.gross > 0 ? region.savings / result.gross * 100 : null;
  const scale = model?.anchored ? 1 : 1000;
  const hardwareUnit = model?.anchored ? 'kg CO₂eq' : 'g CO₂eq / TFLOP-heure';
  const geographicOptions = region ? [
    ...(region.nearby || []).map(option => ({ id: option.scope, label: `Minimum en ${option.scopeName}`, alternative: option.alternative, gross: option.gross, best: false })),
    { id: 'global', label: result.country ? 'Minimum mondial' : 'Mix électrique le moins carboné', alternative: region.alternative, gross: region.gross, best: true },
  ] : [];
  const regionBars: BarDatum[] = region ? [
    { id: 'current', label: region.current.region_name, secondaryLabel: `Votre choix · ${formatNumber(region.current.impact_g_per_kwh, 2)} g CO₂eq/kWh`, value: result.gross, valueLabel: `${formatQuantity(result.gross)} kg CO₂eq`, user: true },
    ...geographicOptions.map(option => ({ id: option.id, label: option.alternative.region_name, secondaryLabel: `${option.label} · ${formatNumber(option.alternative.impact_g_per_kwh, 2)} g CO₂eq/kWh`, detailLabel: option.label, value: option.gross, valueLabel: `${formatQuantity(option.gross)} kg CO₂eq`, user: false, best: option.best })),
  ] : [];
  return <div className="comparison-area">
    {loading && <p role="status">Préparation des comparaisons…</p>}
    {error && <div role="alert" className="status-block"><p>{error}</p><button type="button" className="button" onClick={retry}>Réessayer les comparaisons</button></div>}
    {model && <>
      <section className="hardware-section" aria-labelledby="hardware-heading">
        <h2 id="hardware-heading">{model.anchored ? 'Quel équipement consommerait moins ?' : 'Comparer par unité de calcul'}</h2>
        {lowest && model.anchored && hardwareSaving !== null && hardwareSaving > 0 ? <>
          <p className="comparison-lead">Avec {lowest.row.name}, vous émettriez <span>{formatNumber(hardwareSaving, 1)} % de CO₂ en moins</span>.</p>
          <p className="section-description">Durée estimée : {formatQuantity(lowest.row.hours)} h, contre {formatQuantity(result.hours)} h avec votre équipement.{lowest.row.hours < result.hours ? ' Le calcul serait aussi plus rapide.' : ''}</p>
        </> : model.anchored ? <p className="comparison-lead">{model.alternativesCount ? 'Votre équipement est déjà parmi les moins émetteurs des options comparées.' : 'Aucun autre équipement ne satisfait les critères de comparaison.'}</p> : <><p className="section-description">La comparaison porte sur une TFLOP-heure de calcul. Les données disponibles ne permettent pas de vérifier que les équipements conviennent à votre tâche.</p><p className="section-description"><strong>Votre matériel : {result.hardware.name}.</strong> {model.bars.some(r => r.user) ? 'Il est indiqué en vert dans le graphique.' : 'Ses performances ne permettent pas de calculer une valeur par TFLOP-heure.'}{result.hardware.memory_gb === null ? ' Mémoire non renseignée.' : ''}</p></>}
        <p className="section-description">{model.anchored ? 'La quantité de calcul et le mix électrique sont identiques. La puissance et la durée varient selon l’équipement.' : 'Le mix électrique reste identique pour tous les équipements.'}</p>
        <p className="metadata">Précision commune : <strong>{model.precision}</strong> · {model.providerChecked ? 'Équipements répertoriés chez votre fournisseur ; disponibilité régionale non vérifiée.' : 'Disponibilité chez les fournisseurs non vérifiée.'}</p>
        <VisualizationContainer title="Émissions et durée par équipement" unit={hardwareUnit} summary="Durées théoriques estimées à partir des performances de pointe. Les résultats dépendent de la tâche exécutée." table={{ columns: ['Équipement', model.anchored ? 'Durée (h)' : 'Durée (h / TFLOP-heure)', `Émissions (${hardwareUnit})`, model.anchored ? 'Énergie (kWh)' : 'Énergie (kWh / TFLOP-heure)'], rows: model.bars.map(r => [`${r.name}${r.user ? ' — Votre choix' : ''}`, formatQuantity(r.hours), formatQuantity(r.gross * scale), formatQuantity(r.energy)]) }}>
          <HardwareBarChart unit={hardwareUnit} data={model.bars.map(r => ({ id: r.id, label: r.name, value: r.gross * scale, valueLabel: `${formatQuantity(r.gross * scale)} ${model.anchored ? 'kg' : 'g'}`, user: r.user, best: !r.user && bestAlternative === r.id, detailLabel: `${formatQuantity(r.hours)} h${!model.anchored ? ' / TFLOP-h' : ''}` }))} />
        </VisualizationContainer>
        {!!model.bars.length && <div className="chart-legend" aria-label="Légende du graphique">{model.bars.some(r => r.user) && <span><i className="legend-user" />Votre équipement</span>}{bestAlternative && <span><i className="legend-best" />Le moins émetteur</span>}<span><i className="legend-other" />Autres équipements</span></div>}
        <details className="assumptions"><summary>Hypothèses de comparaison</summary><p>Les durées reposent sur les performances de pointe {model.precision}, sans garantie de vitesse pour votre tâche. Les alternatives doivent avoir au moins la mémoire connue de votre équipement. L’énergie est estimée à partir de sa puissance de référence ; le refroidissement et les autres composants sont exclus.</p>{model.omitted.length > 0 && <p>Performances absentes pour cette précision : {model.omitted.join(', ')}.</p>}{model.ambiguous.length > 0 && <p>Correspondances cloud approximatives : {model.ambiguous.join(' ; ')}.</p>}<p><a href="#about">Consulter les sources du catalogue</a>.</p></details>
      </section>
      {region && <section className="region-section" aria-labelledby="region-heading">
        <h2 id="region-heading">{result.country ? 'Et si vous changiez de pays ?' : 'Et si vous changiez de région ?'}</h2>
        {regionSaving !== null && regionSaving > 0 ? <p className="comparison-lead">{result.country ? `Selon ces moyennes, en ${region.alternative.region_name}` : `Dans la région ${region.alternative.region_name}`}, vous émettriez <span>{formatNumber(regionSaving, 1)} % de CO₂ en moins</span>.</p> : <p className="comparison-lead">{result.country ? 'Votre pays est déjà parmi les moins carbonés de la base.' : 'Votre région est déjà parmi les moins carbonées de ce fournisseur.'}</p>}
        {!!region.nearby?.length && <div className="geographic-options">{region.nearby.map(option => <p key={option.scope}><strong>{option.scopeName} :</strong> {option.alternative.region_name} · {formatQuantity(option.gross)} kg CO₂eq{option.savings > 0 && result.gross > 0 ? ` · ${formatNumber(option.savings / result.gross * 100, 1)} % de moins` : ' · votre pays atteint déjà ce minimum'}.</p>)}</div>}
        <p className="section-description">Même équipement, même durée ({formatQuantity(result.hours)} h), même énergie consommée ({formatQuantity(result.energy)} kWh).</p>
        <p className="mix-explanation"><strong>C’est le mix énergétique qui change les émissions.</strong> Un réseau alimenté davantage par des sources bas carbone émet moins de CO₂ pour chaque kWh consommé.</p>
        <VisualizationContainer title={result.country ? 'Votre pays, les minima régionaux et le minimum mondial' : 'Votre région et le mix électrique le moins carboné'} unit="kg CO₂eq" summary={`${result.country ? 'Comparaison des moyennes nationales de la base EcoLogits, dans votre sous-région, votre continent et dans le monde' : `Comparaison des régions de ${region.current.provider_name}`}. L’intensité carbone du réseau est le seul paramètre modifié.`} table={{ columns: [result.country ? 'Pays / zone de comparaison' : 'Région', 'Intensité carbone (g CO₂eq/kWh)', 'Énergie (kWh)', 'Émissions (kg CO₂eq)'], rows: [[`${region.current.region_name} — Votre choix`, formatNumber(region.current.impact_g_per_kwh, 2), formatQuantity(result.energy), formatQuantity(result.gross)], ...geographicOptions.map(option => [`${option.alternative.region_name} — ${option.label}`, formatNumber(option.alternative.impact_g_per_kwh, 2), formatQuantity(result.energy), formatQuantity(option.gross)])] }}>
          <RegionBarChart currentLabel={result.country ? 'Votre pays' : 'Votre région'} data={regionBars} />
        </VisualizationContainer>
        {result.country && <p className="field-hint">Zones géographiques : <a href={GEOGRAPHY_SOURCE} target="_blank" rel="noreferrer">classification locale fondée sur les sous-régions ONU M49 ↗</a>. Les intensités restent des moyennes par pays.</p>}
        <p className="field-hint">Les intensités carbone proviennent de données historiques. La disponibilité des équipements, la latence et la résidence des données ne sont pas vérifiées.</p>
      </section>}
    </>}
  </div>;
}
