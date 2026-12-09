import type { Catalog, Hardware, Region } from '../data/schemas';
import type { Calculation } from './emissions';
import { countries } from '../data/countries';
type ComparisonRegion = Pick<Region, 'id' | 'region_name' | 'provider_name' | 'impact_g_per_kwh'>;
export interface GeographicAlternative { scope: 'continent' | 'subregion'; scopeName: string; alternative: ComparisonRegion; gross: number; savings: number }
export interface ComparisonRow { id: string; name: string; hours: number; gross: number; energy: number; user: boolean; hardware: Hardware }
export interface Recommendation { kind: 'lowest' | 'fastest' | 'compromise'; row: ComparisonRow; saving: { kg: number; percent: number | null } }
export interface ComparisonModel {
  rows: ComparisonRow[]; bars: ComparisonRow[]; recommendations: Recommendation[]; pareto: ComparisonRow[];
  anchored: boolean; precision: 'FP32' | 'FP16'; omitted: string[]; providerChecked: boolean;
  alternativesCount: number; improvesBaseline: boolean;
  ambiguous: string[]; region: { current: ComparisonRegion; alternative: ComparisonRegion; gross: number; savings: number; nearby?: GeographicAlternative[] } | null;
}
const stable = (a: ComparisonRow, b: ComparisonRow) => a.name.localeCompare(b.name);
export function sameWork(user: Hardware, other: Hardware, calculation: Pick<Calculation, 'hours' | 'intensity'>, precision: 'FP32' | 'FP16'): ComparisonRow {
  const key = precision === 'FP32' ? 'tflops32' : 'tflops16';
  if (!user[key] || !other[key]) throw new Error('Performances incompatibles.');
  const hours = calculation.hours * user[key] / other[key];
  const energy = other.tdp_watts * hours / 1000;
  return { id: other.id, name: other.name, hours, energy, gross: energy * calculation.intensity, user: false, hardware: other };
}
export function regionEmissions(energy: number, intensityKg: number): number { return energy * intensityKg; }
export function savings(gross: number, alternative: number) { return { kg: gross - alternative, percent: gross > 0 ? (gross - alternative) / gross * 100 : null }; }
export function paretoFront(rows: ComparisonRow[]) {
  return rows.filter(row => !rows.some(other => other.hours <= row.hours && other.gross <= row.gross && (other.hours < row.hours || other.gross < row.gross)));
}
export function compare(calculation: Calculation, catalog: Catalog): ComparisonModel {
  const user = calculation.hardware;
  const offered = calculation.region ? catalog.instances.filter(i => i.provider === calculation.region!.provider) : [];
  const offeredNames = new Set(offered.map(i => i.gpu));
  let pool = catalog.hardware.filter(h => h.comparable && (!offered.length || offeredNames.has(h.name)) &&
    (user.memory_gb === null || (h.memory_gb !== null && h.memory_gb >= user.memory_gb)));
  let precision: 'FP32' | 'FP16' = 'FP32';
  if (user.comparable && user.tflops16 && (!user.tflops32 || pool.some(h => !h.tflops32 && h.tflops16))) precision = 'FP16';
  let key: 'tflops32' | 'tflops16' = precision === 'FP32' ? 'tflops32' : 'tflops16';
  const anchored = !!(user.comparable && user[key]);
  if (!anchored) { precision = pool.some(h => h.tflops32) ? 'FP32' : 'FP16'; key = precision === 'FP32' ? 'tflops32' : 'tflops16'; }
  const omitted = pool.filter(h => !h[key]).map(h => h.name);
  pool = pool.filter(h => h[key]);
  const baseline: ComparisonRow = { id: user.id, name: user.name, hours: calculation.hours, gross: calculation.gross, energy: calculation.energy, hardware: user, user: true };
  const userPerformance = user[key];
  const normalizedUser: ComparisonRow | null = !anchored && userPerformance ? {
    id: user.id, name: user.name, hours: 1 / userPerformance, energy: user.tdp_watts / (1000 * userPerformance),
    gross: user.tdp_watts / (1000 * userPerformance) * calculation.intensity, user: true, hardware: user,
  } : null;
  const candidates = pool.filter(h => h.id !== user.id).map(h => anchored ? sameWork(user, h, calculation, precision) : {
    id: h.id, name: h.name, hours: 1 / h[key]!, energy: h.tdp_watts / (1000 * h[key]!),
    gross: h.tdp_watts / (1000 * h[key]!) * calculation.intensity, user: false, hardware: h,
  });
  if (candidates.some(row => !Number.isFinite(row.gross) || !Number.isFinite(row.hours))) throw new Error('Les comparaisons dépassent les limites numériques.');
  const reference = anchored ? baseline : normalizedUser;
  const rows = (reference ? [reference, ...candidates] : candidates).sort((a,b) => a.gross - b.gross || a.hours - b.hours || stable(a,b));
  const bars = rows.slice(0,10);
  if (reference && !bars.includes(reference)) { bars[bars.length - 1] = reference; bars.sort((a,b) => a.gross-b.gross || a.hours-b.hours || stable(a,b)); }
  const criteria = [
    { kind: 'lowest' as const, sort: (a: ComparisonRow,b: ComparisonRow) => a.gross-b.gross || a.hours-b.hours || stable(a,b) },
    { kind: 'fastest' as const, sort: (a: ComparisonRow,b: ComparisonRow) => a.hours-b.hours || a.gross-b.gross || stable(a,b) },
    { kind: 'compromise' as const, sort: (a: ComparisonRow,b: ComparisonRow) => a.gross*a.hours-b.gross*b.hours || a.hours-b.hours || stable(a,b) },
  ];
  const recommendations = rows.length ? criteria.map(c => {
    const row = [...rows].sort(c.sort)[0];
    return { kind: c.kind, row, saving: savings(calculation.gross, row.gross) };
  }) : [];
  let region: ComparisonModel['region'] = null;
  if (calculation.region) {
    const current = { ...calculation.region, impact_g_per_kwh: calculation.intensity * 1000 };
    const alternative = catalog.regions.filter(r => r.provider === current.provider && r.impact_g_per_kwh > 0).sort((a,b) => a.impact_g_per_kwh-b.impact_g_per_kwh || a.id.localeCompare(b.id))[0];
    if (alternative) {
      const gross = regionEmissions(calculation.energy, alternative.impact_g_per_kwh / 1000);
      region = { current, alternative, gross, savings: calculation.gross-gross };
    }
  } else if (calculation.country) {
    const best = [...countries].sort((a, b) => a.intensity - b.intensity || a.name.localeCompare(b.name, 'fr'))[0];
    const asRegion = (country: typeof best): ComparisonRegion => ({ id: country.code, region_name: country.name, provider_name: 'Pays et territoires', impact_g_per_kwh: country.intensity * 1000 });
    const gross = regionEmissions(calculation.energy, best.intensity);
    const selected = calculation.country;
    const nearby: GeographicAlternative[] = (['subregion', 'continent'] as const).flatMap(scope => {
      const scopeName = selected[scope];
      if (!scopeName || (scope === 'subregion' && selected.subregion === selected.continent)) return [];
      const alternative = [...countries].filter(c => c[scope] === scopeName).sort((a, b) => a.intensity - b.intensity || a.name.localeCompare(b.name, 'fr'))[0];
      if (!alternative) return [];
      const localGross = regionEmissions(calculation.energy, alternative.intensity);
      return [{ scope, scopeName, alternative: asRegion(alternative), gross: localGross, savings: calculation.gross - localGross }];
    });
    region = { current: asRegion(selected), alternative: asRegion(best), gross, savings: calculation.gross - gross, nearby };
  }
  return { rows, bars, recommendations, pareto: paretoFront(rows), anchored, precision, omitted,
    alternativesCount: candidates.length, improvesBaseline: anchored && candidates.some(row => row.gross < calculation.gross),
    providerChecked: offered.length > 0, ambiguous: [...new Set(offered.filter(i => i.ambiguous).map(i => `${i.gpu_alias} → ${i.gpu}`))], region };
}
