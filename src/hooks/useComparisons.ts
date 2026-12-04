import { useEffect, useState } from 'react';
import type { Calculation } from '../domain/emissions';
import type { Catalog } from '../data/schemas';
import type { ComparisonModel } from '../domain/comparisons';
export function useComparisons(result: Calculation | null, catalog: Catalog | null, stale: boolean) {
  const [model, setModel] = useState<ComparisonModel | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let cancelled = false;
    setModel(null); setError(''); setLoading(false);
    if (!result || !catalog || stale) return;
    setLoading(true);
    const timer = setTimeout(() => { cancelled = true; setLoading(false); setError('Les comparaisons prennent trop de temps. Réessayez.'); }, 30000);
    import('../domain/comparisons').then(module => {
      if (!cancelled) { setModel(module.compare(result, catalog)); setLoading(false); }
    }).catch(() => { if (!cancelled) { setError('Les comparaisons sont indisponibles. Votre estimation reste utilisable.'); setLoading(false); } }).finally(() => clearTimeout(timer));
    return () => { cancelled = true; clearTimeout(timer); };
  }, [result, catalog, stale, attempt]);
  return { model, error, loading, retry: () => setAttempt(n => n+1) };
}
