import { useLanguage } from '../../i18n/LanguageContext';
import { useCalculator } from '../../hooks/useCalculatorState';
import { formatNumber as numberFormatter, formatQuantity as quantityFormatter } from '../../domain/emissions';
import { equivalences } from '../../domain/equivalences';
import { MethodologyDrawer } from './MethodologyDrawer';
import { useDisplayUnits } from '../calculator/useDisplayUnits';
import { calculatorCopy } from '../../i18n/calculatorCopy';
function EquivalenceIcon({ kind }: { kind: string }) {
  return <svg className="equivalence-icon" viewBox="0 0 80 80" aria-hidden="true">
    {kind === 'car' ? <>
      <path fill="currentColor" d="M12 43h6l10-20h26l12 20h3a7 7 0 0 1 7 7v12h-8a11 11 0 0 0-22 0H32a11 11 0 0 0-22 0H5V50a7 7 0 0 1 7-7Z" />
      <path fill="var(--surface)" d="m31 28-7 15h14V28Zm12 0v15h17l-9-15Z" />
      <circle cx="21" cy="63" r="8" fill="currentColor" /><circle cx="57" cy="63" r="8" fill="currentColor" />
    </> : <>
      <rect x="23" y="10" width="35" height="61" rx="5" fill="currentColor" />
      <rect x="28" y="16" width="25" height="45" rx="1" fill="var(--surface)" />
      <path fill="var(--accent)" d="m43 21-11 22h9l-4 15 13-23h-9Z" />
      <circle cx="40.5" cy="66" r="2" fill="var(--surface)" />
    </>}
  </svg>;
}
export function PrimaryResults() {
  const { t, locale, countryName } = useLanguage();
  const formatNumber = (value: number, digits = 2) => numberFormatter(value, digits, locale);
  const formatQuantity = (value: number) => quantityFormatter(value, locale);
  const { result, catalog, stale } = useCalculator();
  const { duration } = useDisplayUnits();
  if (!result) return null;
  const eq = catalog ? equivalences(result.gross, catalog) : [];
  return <section className="result-panel" aria-labelledby="result-heading">
    <h2 id="result-heading">{t("Votre impact")}</h2>
    <p className="section-description">{t(calculatorCopy.impact)}</p>
    {stale && <p className="status-note" role="status">{t("Paramètres modifiés. Relancez le calcul pour actualiser le résultat et la publication.")}</p>}
    <div className={stale ? 'result-content is-stale' : 'result-content'}>
      <div className="impact-total" role="status" aria-live="polite" aria-atomic="true">
        <strong className="metric-number" data-testid="gross-result">{formatQuantity(result.gross)}</strong><span className="impact-unit">kg CO₂eq</span>
      </div>
      <p className="impact-scenario">{result.hardware.name} · {duration(result.hours, 1)} · {result.region ? `${result.region.provider_name} · ${result.region.region_name}` : result.country ? `${result.country.flag} ${countryName(result.country.iso2, result.country.name)}` : t("Intensité carbone personnalisée")}</p>
      <div className="impact-equation" aria-label={t("Énergie consommée multipliée par l’intensité carbone de l’électricité égale émissions de CO₂")}>
        <div className="equation-block"><strong data-testid="energy-result">{formatQuantity(result.energy)} kWh</strong><span>{t("Énergie consommée estimée")}</span><small>{formatNumber(result.hardware.tdp_watts, 0)} W × {duration(result.hours, 1)}</small></div>
        <span className="equation-operator" aria-hidden="true">×</span>
        <div className="equation-block"><strong>{formatNumber(result.intensity * 1000, 2)} g CO₂eq/kWh</strong><span>{t("Intensité carbone de l’électricité")}</span><small>{t("Selon le mix énergétique du réseau")}</small></div>
        <span className="equation-operator" aria-hidden="true">=</span>
        <div className="equation-block equation-result"><strong>{formatQuantity(result.gross)} kg</strong><span>{t("d’équivalent CO₂")}</span></div>
      </div>
      {!stale && <>
        <div className="impact-equivalences">{eq.map(e => <article key={e.id}>
          <EquivalenceIcon kind={e.id} /><div><strong>{e.value === null ? t("Indisponible") : formatNumber(e.value, e.id === 'phone' ? 0 : 1)}</strong><p>{e.id === 'car' ? t("kilomètres en voiture thermique moyenne") : t("charges de smartphone")}</p>{e.factor?.verified && <a href={e.factor.source_url} target="_blank" rel="noreferrer">{t("Agence américaine de protection de l'environnement (")}{e.factor.year}) ↗</a>}</div>
        </article>)}</div>
        <p className="field-hint">{t("Équivalences indicatives fondées sur des moyennes américaines, hors comparaison de cycle de vie.")}</p>
      </>}
      <MethodologyDrawer result={result} />
    </div>
    {!stale && <div className="result-actions"><a className="text-link" href="#publish">{t("Publier cette estimation") + " "}<span aria-hidden="true">→</span></a><a href="#methodology">{t("Comprendre les unités")}</a></div>}
  </section>;
}
