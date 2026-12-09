import { createContext, useContext, useEffect, useState } from 'react';
import { loadCatalog } from '../data/catalogLoader';
import type { Catalog } from '../data/schemas';
import { calculate, validateForm, type Calculation, type FieldErrors, type FormValues } from '../domain/emissions';

export function useCalculatorState() {
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loadError, setLoadError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const [values, setValues] = useState<FormValues>({ hardware: '', hours: '', intensity: '', researcher: false, provider: 'gcp', region: '', country: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [result, setResult] = useState<Calculation | null>(null);
  const [stale, setStale] = useState(false);
  const [calculationError, setCalculationError] = useState('');
  useEffect(() => {
    const controller = new AbortController();
    setLoadError(''); setCatalog(null); setResult(null); setStale(false);
    loadCatalog(controller.signal).then(data => {
      setCatalog(data);
      setValues(v => {
        const provider = data.regions.some(r => r.provider === v.provider) ? v.provider : data.regions[0].provider;
        return { ...v, provider,
          hardware: data.hardware.some(h => h.id === v.hardware) ? v.hardware : '',
          region: data.regions.some(r => r.id === v.region && r.provider === provider) ? v.region : data.regions.find(r => r.provider === provider)!.id };
      });
    }).catch(error => { if (!controller.signal.aborted) setLoadError(error instanceof Error ? error.message : 'Le catalogue est indisponible.'); });
    return () => controller.abort();
  }, [attempt]);
  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setValues(v => {
      const next = { ...v, [key]: value };
      if (key === 'provider' && catalog && value !== 'custom') {
        const regions = catalog.regions.filter(r => r.provider === value);
        if (!regions.some(r => r.id === next.region)) next.region = regions[0]?.id || '';
      }
      if (catalog && next.researcher && next.provider !== 'custom' && (key === 'researcher' || key === 'provider' || key === 'region')) {
        const selectedRegion = catalog.regions.find(r => r.id === next.region && r.provider === next.provider);
        if (selectedRegion) next.intensity = String(selectedRegion.impact_g_per_kwh / 1000).replace('.', ',');
      }
      return next;
    });
    setErrors({}); setCalculationError(''); if (result) setStale(true);
  }
  function submit() {
    if (!catalog) return false;
    const validation = validateForm(values, catalog);
    setErrors(validation); setCalculationError('');
    if (Object.keys(validation).length) return false;
    try { setResult(calculate(values, catalog)); setStale(false); return true; }
    catch (error) { setCalculationError(error instanceof Error ? error.message : 'Calcul indisponible.'); return false; }
  }
  return { catalog, loadError, retry: () => setAttempt(a => a+1), values, update, errors, submit, result, stale, calculationError };
}
export type CalculatorState = ReturnType<typeof useCalculatorState>;
export const CalculatorContext = createContext<CalculatorState | null>(null);
export function useCalculator() {
  const state = useContext(CalculatorContext);
  if (!state) throw new Error('Calculateur non initialisé.');
  return state;
}
