export interface Hardware {
  id: string; name: string; type: 'gpu' | 'tpu'; tdp_watts: number;
  tflops32: number | null; tflops16: number | null; memory_gb: number | null;
  power_kind: string; source: string; source_date: string | null; comparable: boolean;
}
export interface Region {
  id: string; provider: string; provider_name: string; region: string; region_name: string;
  impact_g_per_kwh: number; offset_percent: number | null;
  country: string; city: string; source: string; source_date: string | null;
  offset_source: string | null; offset_source_date: string | null;
}
export interface Instance { provider: string; id: string; gpu: string; ambiguous: boolean; gpu_alias: string }
export interface Equivalence { id: string; value: number; unit: string; source_url: string; year: number; verified: boolean }
export interface Catalog {
  schema_version: number; version: string; published_on: string; method_version: string;
  data_status: string; hardware: Hardware[]; regions: Region[]; instances: Instance[];
  equivalences: Equivalence[]; equivalences_verified_on: string | null;
  excluded: { name: string; reasons: string[] }[];
}
type RecordValue = Record<string, unknown>;
function record(value: unknown): value is RecordValue { return !!value && typeof value === 'object' && !Array.isArray(value); }
function finite(value: unknown, minimum = 0): value is number { return typeof value === 'number' && Number.isFinite(value) && value >= minimum; }
function optionalPositive(value: unknown) { return value === null || (finite(value) && value > 0); }
function text(value: unknown): value is string { return typeof value === 'string'; }
function dateOrNull(value: unknown) { return value === null || text(value); }
export function validateCatalog(value: unknown): Catalog {
  if (!record(value) || value.schema_version !== 1 || !text(value.version) || !text(value.method_version) ||
      !text(value.published_on) || !text(value.data_status) || !dateOrNull(value.equivalences_verified_on)) throw new Error('La version du catalogue est invalide.');
  if (!Array.isArray(value.hardware) || !value.hardware.length || !value.hardware.every(h => record(h) &&
    text(h.id) && text(h.name) && (h.type === 'gpu' || h.type === 'tpu') && finite(h.tdp_watts) && h.tdp_watts > 0 &&
    optionalPositive(h.tflops32) && optionalPositive(h.tflops16) && optionalPositive(h.memory_gb) &&
    text(h.power_kind) && text(h.source) && dateOrNull(h.source_date) && typeof h.comparable === 'boolean')) throw new Error('Les données de matériel sont invalides.');
  if (!Array.isArray(value.regions) || !value.regions.length || !value.regions.every(r => record(r) &&
    ['id','provider','provider_name','region','region_name','country','city','source'].every(k => text(r[k])) &&
    finite(r.impact_g_per_kwh) && (r.offset_percent === null || (finite(r.offset_percent) && r.offset_percent <= 100)) &&
    dateOrNull(r.source_date) && dateOrNull(r.offset_source) && dateOrNull(r.offset_source_date))) throw new Error('Les données des régions sont invalides.');
  for (const key of ['hardware', 'regions'] as const) {
    const ids = (value[key] as { id: string }[]).map(row => row.id);
    if (new Set(ids).size !== ids.length) throw new Error('Le catalogue contient des identifiants dupliqués.');
  }
  if (!Array.isArray(value.instances) || !value.instances.every(i => record(i) && ['provider','id','gpu','gpu_alias'].every(k => text(i[k])) && typeof i.ambiguous === 'boolean')) throw new Error('Les correspondances cloud sont invalides.');
  const equivalences = Array.isArray(value.equivalences) ? value.equivalences.filter(e => record(e) &&
    text(e.id) && finite(e.value) && e.value > 0 && text(e.unit) && text(e.source_url) && /^https?:\/\//.test(e.source_url) &&
    finite(e.year) && typeof e.verified === 'boolean') : [];
  const excluded = Array.isArray(value.excluded) ? value.excluded.filter(e => record(e) && text(e.name) && Array.isArray(e.reasons) && e.reasons.every(text)) : [];
  const regions = value.regions.filter(r => (r as { impact_g_per_kwh: number }).impact_g_per_kwh > 0);
  if (!regions.length) throw new Error('Aucune région avec une intensité carbone strictement positive dans le catalogue.');
  return { ...value, regions, equivalences, excluded } as unknown as Catalog;
}
