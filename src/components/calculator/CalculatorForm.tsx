import { type FormEvent } from 'react';
import { useCalculator } from '../../hooks/useCalculatorState';
import { formatNumber } from '../../domain/emissions';
import { sourceUrl } from '../../data/sources';
import { countries, findCountry, COUNTRY_SOURCE, COUNTRY_METHOD } from '../../data/countries';
import { SearchableSelect } from './SearchableSelect';
export function CalculatorForm() {
  const state = useCalculator();
  const { catalog, values, errors, update } = state;
  if (!catalog) return <section className="form-panel"><h2>Votre scénario</h2>{state.loadError ? <div role="alert"><p>{state.loadError}</p><button type="button" className="button" onClick={state.retry}>Réessayer le chargement</button></div> : <p role="status">Chargement du catalogue…</p>}</section>;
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
    <div className="panel-heading"><h2 id="scenario-heading">Paramètres</h2></div>
    <div className="mode-row"><label className="switch-label"><input type="checkbox" role="switch" checked={values.researcher} onChange={e => update('researcher',e.target.checked)} aria-describedby={values.researcher ? 'mode-description' : undefined} /><span className="switch-track" aria-hidden="true" /><span>Mode chercheur</span></label>{values.researcher && <p id="mode-description">Fournisseur et région, ou infrastructure privée.</p>}</div>
    <form onSubmit={submit}>
      <div className="field"><div className="label-row"><label htmlFor="hardware">Matériel</label><a href="#methodology">GPU / TPU</a></div>
        <SearchableSelect id="hardware" value={values.hardware} onChange={value => update('hardware', value)} placeholder="Choisir un matériel…" invalid={!!errors.hardware} describedBy={errors.hardware ? 'hardware-error' : 'hardware-reference'} options={hardware.map(h => ({ value: h.id, label: h.name, detail: `${formatNumber(h.tdp_watts, 0)} W${h.memory_gb ? ` · ${h.memory_gb} Go` : ''}` }))} />
        {errors.hardware && <p className="field-error" id="hardware-error">{errors.hardware}</p>}
        <p id="hardware-reference" className="field-hint">{selected && `${formatNumber(selected.tdp_watts,0)} W · ${selected.power_kind === 'tdp' ? 'TDP de référence' : 'consommation moyenne rapportée'}${selected.memory_gb ? ` · ${selected.memory_gb} Go` : ''}`}</p>
      </div>
      <div className="field"><label htmlFor="hours">Durée cumulée</label><div className="input-with-unit duration-input"><input id="hours" type="number" inputMode="decimal" required min="0.5" max="999999.5" step="0.5" value={values.hours} onKeyDown={e => { if (['e', 'E', '+', '-'].includes(e.key) && !e.ctrlKey && !e.metaKey) e.preventDefault(); }} onChange={e => { if (/^\d*(?:[.,]\d*)?$/.test(e.target.value)) update('hours',e.target.value); }} aria-invalid={!!errors.hours} aria-describedby="hours-unit hours-help" /><span id="hours-unit">heures</span></div><p id="hours-help" className="field-hint">Pour un seul GPU ou TPU.</p></div>
      {values.researcher && <div className="field"><label htmlFor="provider">Fournisseur</label><select id="provider" value={values.provider} onChange={e => update('provider',e.target.value)} aria-invalid={!!errors.provider} aria-describedby={errors.provider ? 'provider-error' : undefined}>{providers.map(([id,name]) => <option key={id} value={id}>{name}</option>)}<option value="custom">Infrastructure privée</option></select>{errors.provider && <p className="field-error" id="provider-error">{errors.provider}</p>}</div>}
      {cloud ? <><div className="field"><label htmlFor="region">Région de calcul</label><select id="region" value={values.region} onChange={e => update('region',e.target.value)} aria-invalid={!!errors.region} aria-describedby={errors.region ? 'region-error' : undefined}>{regions.map(r => <option key={r.id} value={r.id}>{r.region_name} — {r.city || r.country}</option>)}</select>{errors.region && <p className="field-error" id="region-error">{errors.region}</p>}</div>{region && <div className="region-metadata"><dl><div><dt>Référence du réseau</dt><dd>{formatNumber(region.impact_g_per_kwh/1000,3)} <span>kg CO₂eq/kWh</span></dd></div></dl><p className="field-hint">Source : {sourceUrl(region.source) ? <a href={sourceUrl(region.source)!} target="_blank" rel="noreferrer">consulter la référence ↗</a> : region.source || 'non renseignée'}. Date : {region.source_date || 'non renseignée'}.</p><p className="field-hint">Référence historique, à vérifier pour votre étude.</p></div>}</> : !values.researcher && <div className="field">
        <label htmlFor="country">Pays de calcul</label>
        <SearchableSelect id="country" value={values.country || ''} onChange={value => update('country', value)} placeholder="Choisir un pays…" invalid={!!errors.country} describedBy={errors.country ? 'country-error country-help' : 'country-help'} options={countries.map(c => ({ value: c.code, label: `${c.flag} ${c.name}`, searchText: `${c.code} ${c.iso2}`, detail: `${formatNumber(c.intensity * 1000, 2)} g CO₂eq/kWh` }))} />
        {errors.country && <p className="field-error" id="country-error">{errors.country}</p>}
        <p id="country-help" className="field-hint">{country ? <>Intensité carbone moyenne : <strong>{formatNumber(country.intensity, 5)} kg CO₂eq/kWh</strong>.</> : 'Choisissez le pays où le calcul est exécuté. Son mix électrique détermine l’intensité carbone utilisée.'}</p>
        <p className="field-hint">Moyennes nationales issues d’<a href={COUNTRY_SOURCE} target="_blank" rel="noreferrer">EcoLogits ↗</a> (<a href={COUNTRY_METHOD} target="_blank" rel="noreferrer">Our World in Data ↗</a>), sans variation horaire.</p>
      </div>}
      {values.researcher && <div className="field"><div className="label-row"><label htmlFor="intensity">Intensité carbone</label><a href="#methodology">Quelle valeur ?</a></div><div className="input-with-unit"><input id="intensity" inputMode="decimal" value={values.intensity} onChange={e => update('intensity', e.target.value)} aria-invalid={!!errors.intensity} aria-describedby={errors.intensity ? 'intensity-error intensity-help' : 'intensity-help'} /><span>kg CO₂eq/kWh</span></div><p id="intensity-help" className="field-hint">{cloud ? 'La région sélectionnée renseigne sa valeur de référence. Vous pouvez la modifier selon vos propres données.' : 'Saisissez une intensité carbone strictement positive correspondant à votre réseau électrique et à la période étudiée.'}</p>{errors.intensity && <p className="field-error" id="intensity-error">{errors.intensity}</p>}</div>}
      {state.calculationError && <p role="alert" className="field-error">{state.calculationError}</p>}
      <button className="button primary calculate-button" type="submit">Calculer les émissions <span aria-hidden="true">↗</span></button>
      <p className="form-footnote">Estimation électrique par matériel. Sans PUE ni fabrication.</p>
    </form>
  </section>;
}
