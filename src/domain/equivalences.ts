import type { Catalog } from '../data/schemas';
export function equivalences(gross: number, catalog: Catalog) {
  if (!Number.isFinite(gross) || gross < 0) throw new Error('Émissions invalides.');
  return ['car', 'phone'].map(id => {
    const factor = catalog.equivalences.find(e => e.id === id);
    return { id, factor, value: factor?.verified ? gross / factor.value : null };
  });
}
