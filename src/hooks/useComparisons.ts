import { useEffect, useState } from 'react';
import type { Calculation } from '../domain/emissions';
import type { Catalog } from '../data/schemas';
import { compare, type ComparisonModel } from '../domain/comparisons';

export function useComparisons(result: Calculation | null, catalog: Catalog | null, stale: boolean) {
  const [model, setModel] = useState<ComparisonModel | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    setModel(null); setError('');
    if (!result || !catalog || stale) return;
    try { setModel(compare(result, catalog)); }
    catch (cause) { setError(cause instanceof Error ? cause.message : 'Les comparaisons sont indisponibles. Votre estimation reste utilisable.'); }
  }, [result, catalog, stale, attempt]);
  return { model, error, loading: false, retry: () => setAttempt(n => n + 1) };
}
