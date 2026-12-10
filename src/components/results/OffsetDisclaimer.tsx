import { useLanguage } from '../../i18n/LanguageContext';
import type { Calculation } from '../../domain/emissions';
import { SOURCES } from '../../data/sources';
export function OffsetDisclaimer({ result }: { result: Calculation }) {
  const { t } = useLanguage();
  if (!result.region || result.offsetPercent === null) return null;
  return <p className="offset-note">{t("Compensation déclarée par le fournisseur :") + " "}{result.offsetPercent}{" " + t("%. Cette compensation comptable ne réduit pas les émissions physiques.") + " "}<a href={result.region.offset_source!} target="_blank" rel="noreferrer">{t("Source du taux")}</a> · <a href={SOURCES.greenpeace} target="_blank" rel="noreferrer">{t("Comprendre ses limites — Greenpeace France ↗")}</a></p>;
}
