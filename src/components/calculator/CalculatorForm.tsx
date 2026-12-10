import { useLanguage } from '../../i18n/LanguageContext';
import { type FormEvent } from 'react';
import { useCalculator } from '../../hooks/useCalculatorState';
import { formatNumber as numberFormatter } from '../../domain/emissions';
import { sourceUrl } from '../../data/sources';
import { countries, findCountry, COUNTRY_SOURCE, COUNTRY_METHOD } from '../../data/countries';
import { SearchableSelect } from './SearchableSelect';
import { FieldHelp } from './FieldHelp';
import { useDisplayUnits } from './useDisplayUnits';
export function CalculatorForm() {
  const { t, locale, countryName } = useLanguage();
  const formatNumber = (value: number, digits = 2) => numberFormatter(value, digits, locale);
  const state = useCalculator();
  const { memory, hourUnit } = useDisplayUnits();
  const { catalog, values, errors, update } = state;
  if (!catalog) return <section className="form-panel"><h2>{t("Votre scénario")}</h2>{state.loadError ? <div role="alert"><p>{t(state.loadError)}</p><button type="button" className="button" onClick={state.retry}>{t("Réessayer le chargement")}</button></div> : <p role="status">{t("Chargement du catalogue…")}</p>}</section>;
  const selected = catalog.hardware.find(h => h.id === values.hardware);
  const hardware = [...catalog.hardware].sort((a,b) => a.name.localeCompare(b.name));
  const country = findCountry(values.country);
  const cloud = values.researcher && values.provider !== 'custom';
  const regions = catalog.regions.filter(r => r.provider === values.provider).sort((a,b) => a.region_name.localeCompare(b.region_name));
  const region = regions.find(r => r.id === values.region);
  const providers = [...new Map(catalog.regions.map(r => [r.provider,r.provider_name])).entries()].sort((a,b) => a[1].localeCompare(b[1]));
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!state.submit()) requestAnimationFrame(() => document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }
  return <section className="form-panel" aria-labelledby="scenario-heading">
    <div className="panel-heading"><h2 id="scenario-heading">{t("Paramètres")}</h2></div>
    <div className="mode-row"><label className="switch-label"><input type="checkbox" role="switch" checked={values.researcher} onChange={e => update('researcher',e.target.checked)} aria-describedby={values.researcher ? 'mode-description' : undefined} /><span className="switch-track" aria-hidden="true" /><span>{t("Mode chercheur")}</span></label>{values.researcher && <p id="mode-description">{t("Fournisseur et région, ou infrastructure privée.")}</p>}</div>
    <form onSubmit={submit}>
      <div className="field"><div className="label-row"><div className="field-label"><label htmlFor="hardware">{t("Matériel")}</label><FieldHelp id="hardware-tooltip" label={t("Matériel")} text={t("Le matériel désigne le processeur (le plus souvent un processeur graphique) qui effectue vos calculs. Plus il est puissant, plus il consomme d'électricité.")} /></div><a href="#methodology">{t("Types de processeurs")}</a></div>
        <SearchableSelect id="hardware" value={values.hardware} onChange={value => update('hardware', value)} placeholder={t("Choisir un matériel…")} invalid={!!errors.hardware} describedBy={errors.hardware ? 'hardware-error' : 'hardware-reference'} options={hardware.map(h => ({ value: h.id, label: h.name, detail: `${formatNumber(h.tdp_watts, 0)} ${t('watts')}${h.memory_gb ? ` · ${memory(h.memory_gb)}` : ''}` }))} />
        {errors.hardware && <p className="field-error" id="hardware-error">{t(errors.hardware)}</p>}
        <p id="hardware-reference" className="field-hint">{selected && `${formatNumber(selected.tdp_watts,0)} ${t('watts')} · ${selected.power_kind === 'tdp' ? t("puissance de référence du constructeur") : t("consommation moyenne rapportée")}${selected.memory_gb ? ` · ${memory(selected.memory_gb)}` : ''}`}</p>
      </div>
      <div className="field"><div className="field-label"><label htmlFor="hours">{t("Durée d'utilisation")}</label><FieldHelp id="hours-tooltip" label={t("Durée d'utilisation")} text={t("Il s'agit de la durée d'utilisation du matériel, en heures, pendant laquelle il a été sollicité pour vos calculs.")} /></div><div className="input-with-unit duration-input"><input id="hours" type="number" inputMode="decimal" required min="0.5" max="999999.5" step="0.5" value={values.hours} onKeyDown={e => { if (['e', 'E', '+', '-'].includes(e.key) && !e.ctrlKey && !e.metaKey) e.preventDefault(); }} onChange={e => { if (/^\d*(?:[.,]\d*)?$/.test(e.target.value)) update('hours',e.target.value); }} aria-invalid={!!errors.hours} aria-describedby={errors.hours ? 'hours-unit hours-help hours-error' : 'hours-unit hours-help'} /><span id="hours-unit">{hourUnit(values.hours ? Number(values.hours.replace(",", ".")) : NaN)}</span></div><p id="hours-help" className="field-hint">{t("Pour un seul processeur graphique ou processeur spécialisé.")}</p>{errors.hours && <p className="field-error" id="hours-error">{t(errors.hours)}</p>}</div>
      {values.researcher && <div className="field"><label htmlFor="provider">{t("Fournisseur")}</label><select id="provider" value={values.provider} onChange={e => update('provider',e.target.value)} aria-invalid={!!errors.provider} aria-describedby={errors.provider ? 'provider-error' : undefined}>{providers.map(([id,name]) => <option key={id} value={id}>{name}</option>)}<option value="custom">{t("Infrastructure privée")}</option></select>{errors.provider && <p className="field-error" id="provider-error">{t(errors.provider)}</p>}</div>}
      {cloud ? <><div className="field"><label htmlFor="region">{t("Région de calcul")}</label><select id="region" value={values.region} onChange={e => update('region',e.target.value)} aria-invalid={!!errors.region} aria-describedby={errors.region ? 'region-error' : undefined}>{regions.map(r => <option key={r.id} value={r.id}>{r.region_name} — {r.city || r.country}</option>)}</select>{errors.region && <p className="field-error" id="region-error">{t(errors.region)}</p>}</div>{region && <div className="region-metadata"><dl><div><dt>{t("Référence du réseau")}</dt><dd>{formatNumber(region.impact_g_per_kwh/1000,3)} <span>kg CO₂eq/kWh</span></dd></div></dl><p className="field-hint">{t("Source :") + " "}{sourceUrl(region.source) ? <a href={sourceUrl(region.source)!} target="_blank" rel="noreferrer">{t("consulter la référence ↗")}</a> : region.source || t("non renseignée")}. Date : {region.source_date || t("non renseignée")}.</p><p className="field-hint">{t("Référence historique, à vérifier pour votre étude.")}</p></div>}</> : !values.researcher && <div className="field">
        <div className="field-label"><label htmlFor="country">{t("Pays de calcul")}</label><FieldHelp id="country-tooltip" label={t("Pays de calcul")} text={t("Le pays de calcul détermine l'intensité carbone moyenne de son électricité, c'est-à-dire la quantité de CO₂ émise pour produire 1 kWh. Elle dépend du mélange énergétique du pays : un réseau alimenté par du charbon émet beaucoup plus qu'un réseau nucléaire ou renouvelable.")} /></div>
        <SearchableSelect id="country" value={values.country || ''} onChange={value => update('country', value)} placeholder={t("Choisir un pays…")} invalid={!!errors.country} describedBy={errors.country ? 'country-error country-help' : 'country-help'} options={countries.map(c => ({ value: c.code, label: `${c.flag} ${countryName(c.iso2, c.name)}`, searchText: `${c.code} ${c.iso2} ${c.name}`, detail: `${formatNumber(c.intensity * 1000, 2)} g CO₂eq/kWh` })).sort((a,b) => a.label.slice(5).localeCompare(b.label.slice(5), locale))} />
        {errors.country && <p className="field-error" id="country-error">{t(errors.country)}</p>}
        <p id="country-help" className="field-hint">{country ? <>{t("Intensité carbone moyenne :") + " "}<strong>{formatNumber(country.intensity, 5)} kg CO₂eq/kWh</strong>.</> : t("Choisissez le pays où le calcul est exécuté. Son mix électrique détermine l’intensité carbone utilisée.")}</p>
        <p className="field-hint">{t("Moyennes nationales issues d’")}<a href={COUNTRY_SOURCE} target="_blank" rel="noreferrer">EcoLogits ↗</a> (<a href={COUNTRY_METHOD} target="_blank" rel="noreferrer">Our World in Data ↗</a>{t("), sans variation horaire.")}</p>
      </div>}
      {values.researcher && <div className="field"><div className="label-row"><label htmlFor="intensity">{t("Intensité carbone")}</label><a href="#methodology">{t("Quelle valeur ?")}</a></div><div className="input-with-unit"><input id="intensity" inputMode="decimal" value={values.intensity} onChange={e => update('intensity', e.target.value)} aria-invalid={!!errors.intensity} aria-describedby={errors.intensity ? 'intensity-error intensity-help' : 'intensity-help'} /><span>kg CO₂eq/kWh</span></div><p id="intensity-help" className="field-hint">{cloud ? t("La région sélectionnée renseigne sa valeur de référence. Vous pouvez la modifier selon vos propres données.") : t("Saisissez une intensité carbone strictement positive correspondant à votre réseau électrique et à la période étudiée.")}</p>{errors.intensity && <p className="field-error" id="intensity-error">{t(errors.intensity)}</p>}</div>}
      {state.calculationError && <p role="alert" className="field-error">{t(state.calculationError)}</p>}
      <button className="button primary calculate-button" type="submit">{t("Calculer les émissions")}</button>
      <p className="form-footnote">{t("Estimation électrique par matériel. Sans la consommation du bâtiment du datacenter ni la fabrication du matériel.")}</p>
    </form>
  </section>;
}
