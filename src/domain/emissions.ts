import type { Catalog, Hardware, Region } from '../data/schemas';
import { findCountry, COUNTRY_DATA_VERSION, type ElectricityCountry } from '../data/countries';
export interface FormValues { hardware: string; hours: string; intensity: string; researcher: boolean; provider: string; region: string; country?: string }
export type FieldErrors = Partial<Record<keyof FormValues, string>>;
export interface Calculation {
  hardware: Hardware; hours: number; intensity: number; energy: number; gross: number;
  region: Region | null; country?: ElectricityCountry | null; intensityCustomized?: boolean; researcher: boolean; offsetPercent: number | null;
  offset: number | null; net: number | null; dataVersion: string; methodVersion: string; publishedOn: string;
}
export function decimal(value: string): number {
  const normalized = value.trim().replace(',', '.');
  return normalized === '' ? NaN : Number(normalized);
}
export function validateForm(values: FormValues, catalog: Catalog): FieldErrors {
  const errors: FieldErrors = {};
  const hours = decimal(values.hours);
  if (!Number.isFinite(hours) || hours < .5 || hours > 999999.5 || !Number.isInteger(hours * 2)) errors.hours = 'Durée invalide.';
  if (!catalog.hardware.some(h => h.id === values.hardware)) errors.hardware = 'Sélectionnez un matériel du catalogue.';
  if (values.researcher && values.provider !== 'custom') {
    if (!catalog.regions.some(r => r.provider === values.provider)) errors.provider = 'Sélectionnez un fournisseur disponible.';
    if (!catalog.regions.some(r => r.id === values.region && r.provider === values.provider && r.impact_g_per_kwh > 0)) errors.region = 'Sélectionnez une région de ce fournisseur avec une intensité carbone renseignée et positive.';
  }
  if (values.researcher || values.country === undefined) {
    if (!Number.isFinite(decimal(values.intensity)) || decimal(values.intensity) <= 0) errors.intensity = 'Saisissez une intensité carbone strictement positive, en kg CO₂eq/kWh.';
  } else {
    if (!findCountry(values.country)) errors.country = 'Sélectionnez un pays dans la liste.';
  }
  return errors;
}
export function calculateEnergy(watts: number, hours: number): number {
  if (!Number.isFinite(watts) || watts <= 0 || !Number.isFinite(hours) || hours <= 0) throw new Error('Puissance ou durée invalide.');
  return watts * hours / 1000;
}
export function calculate(values: FormValues, catalog: Catalog): Calculation {
  if (Object.keys(validateForm(values, catalog)).length) throw new Error('Scénario invalide.');
  const hardware = catalog.hardware.find(h => h.id === values.hardware)!;
  const region = values.researcher && values.provider !== 'custom' ? catalog.regions.find(r => r.id === values.region && r.provider === values.provider)! : null;
  const country = values.researcher ? null : findCountry(values.country) || null;
  const hours = decimal(values.hours), intensity = country ? country.intensity : decimal(values.intensity);
  const energy = calculateEnergy(hardware.tdp_watts, hours), gross = energy * intensity;
  if (!Number.isFinite(gross)) throw new Error('Le résultat dépasse les limites numériques. Réduisez les valeurs saisies.');
  const offsetPercent = region?.offset_source ? region.offset_percent : null;
  const offset = offsetPercent === null ? null : gross * offsetPercent / 100;
  return { hardware, hours, intensity, energy, gross, region, country, intensityCustomized: !!region && intensity !== region.impact_g_per_kwh / 1000, researcher: values.researcher,
    offsetPercent, offset, net: offset === null ? null : gross - offset,
    dataVersion: country ? `${catalog.version} / ${COUNTRY_DATA_VERSION}` : catalog.version, methodVersion: catalog.method_version, publishedOn: catalog.published_on };
}
export function formatNumber(value: number, digits = 2, locale = 'fr-FR'): string {
  return new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}
export function formatQuantity(value: number, locale = 'fr-FR'): string { return value > 0 && value < .01 ? `< ${formatNumber(.01, 2, locale)}` : formatNumber(value, 2, locale); }
