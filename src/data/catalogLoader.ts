import { validateCatalog, type Catalog } from './schemas';
export async function loadCatalog(signal?: AbortSignal): Promise<Catalog> {
  const response = await fetch(`${import.meta.env.BASE_URL}data/catalog.json`, {
    signal: AbortSignal.any([AbortSignal.timeout(15000), ...(signal ? [signal] : [])]),
  });
  if (!response.ok) throw new Error('Le catalogue ne peut pas être chargé.');
  return validateCatalog(await response.json());
}
