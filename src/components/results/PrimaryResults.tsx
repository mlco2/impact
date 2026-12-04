import { useCalculator } from '../../hooks/useCalculatorState';
import { formatNumber, formatQuantity } from '../../domain/emissions';
import { MethodologyDrawer } from './MethodologyDrawer';
import { OffsetDisclaimer } from './OffsetDisclaimer';
export function PrimaryResults() {
  const { result, stale } = useCalculator();
  if (!result) return null;
  return <section className="result-panel" aria-labelledby="result-heading">
    <div className="panel-heading"><h2 id="result-heading">Résultats</h2></div>
    <>
      {stale && <p className="status-note" role="status">Paramètres modifiés. Relancez le calcul pour actualiser le résultat et la publication.</p>}
      <div className={stale ? 'result-content is-stale' : 'result-content'}>
        <div className="emission-metric" role="status" aria-live="polite" aria-atomic="true"><p className="eyebrow">Émissions brutes estimées</p><p className="metric-number" data-testid="gross-result">{formatQuantity(result.gross)}</p><p className="metric-unit">kg CO₂eq</p></div>
        <div className="energy-metric"><span>Énergie estimée</span><strong data-testid="energy-result">{formatQuantity(result.energy)} <span>kWh</span></strong></div>
        <dl className="scenario-summary"><div><dt>Matériel</dt><dd>{result.hardware.name}</dd></div><div><dt>Puissance / durée</dt><dd>{formatNumber(result.hardware.tdp_watts,0)} W / {formatNumber(result.hours,1)} h</dd></div><div><dt>Infrastructure</dt><dd>{result.region ? `${result.region.provider_name} · ${result.region.region_name}` : 'Privée · intensité personnalisée'}</dd></div><div><dt>Intensité carbone</dt><dd>{formatNumber(result.intensity,3)} kg CO₂eq/kWh</dd></div></dl>
        <MethodologyDrawer result={result} /><OffsetDisclaimer result={result} />
      </div>
      {!stale && <div className="result-actions"><a className="text-link" href="#publish">Publier cette estimation <span aria-hidden="true">→</span></a><a href="#methodology">Comprendre les unités</a></div>}
    </>
  </section>;
}
