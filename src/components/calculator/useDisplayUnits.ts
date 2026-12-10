import { useLanguage } from '../../i18n/LanguageContext';
import { formatNumber, formatQuantity } from '../../domain/emissions';

// Presentation only: the calculation keeps its original values and precision.
export function useDisplayUnits() {
  const { t, language, locale } = useLanguage();
  const plurals = new Intl.PluralRules(language);
  const unit = (value: number, singular: string, plural: string) => t(plurals.select(value) === 'one' ? singular : plural);
  return {
    duration: (value: number, digits?: number) => {
      const displayed = digits === undefined ? formatQuantity(value, locale) : formatNumber(value, digits, locale);
      const rounded = Number(value.toFixed(digits ?? 2));
      return `${displayed} ${unit(rounded, 'heure', 'heures')}`;
    },
    hourUnit: (value: number) => unit(value, 'heure', 'heures'),
    memory: (value: number) => `${new Intl.NumberFormat(locale).format(value)} ${unit(value, 'gigaoctet', 'gigaoctets')}`,
    precision: (value: 'FP16' | 'FP32') => t(value === 'FP16' ? 'calculs en virgule flottante sur 16 bits' : 'calculs en virgule flottante sur 32 bits'),
  };
}
