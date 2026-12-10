import { useLanguage } from '../../../i18n/LanguageContext';
import { useId } from 'react';
import type { BarDatum } from '../types';
import { chartTheme as theme } from '../chartTheme';
import { formatNumber as numberFormatter } from '../../../domain/emissions';

export function RegionBarChart({ data, currentLabel = 'Votre région' }: { data: BarDatum[]; currentLabel?: string }) {
  const { t, locale } = useLanguage();
  const formatNumber = (value: number, digits = 2) => numberFormatter(value, digits, locale);
  const id = useId().replace(/:/g, '');
  const left = 330, plotWidth = 460, max = Math.max(...data.map(d => d.value), 1e-12);
  const bottom = 34 + data.length * 105;
  return <div className="chart-scroll" tabIndex={0} role="region" aria-label={t("Graphique des régions, défilement horizontal sur petit écran")}>
    <svg className="chart region-chart" viewBox={`0 0 1000 ${bottom + 60}`} role="img" aria-labelledby={`${id}-title ${id}-desc`} style={{ fontFamily: theme.font, fontSize: 15 }}>
      <title id={`${id}-title`}>{t("Émissions selon le mix électrique de la région")}</title><desc id={`${id}-desc`}>{data.map(d => `${d.label}, ${d.secondaryLabel} : ${d.valueLabel}`).join('; ')}{t(". La quantité d’énergie consommée reste identique.")}</desc>
      <defs><pattern id={`${id}-best`} width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="8" height="8" fill={theme.best} /><rect width="2" height="8" fill="white" opacity=".5" /></pattern></defs>
      {[0, 1, 2, 3, 4].map(t => <g key={t}><line x1={left + t * plotWidth / 4} x2={left + t * plotWidth / 4} y1="20" y2={bottom} stroke={theme.grid} /><text x={left + t * plotWidth / 4} y={bottom + 23} textAnchor="middle" fill={theme.muted}>{t === 0 ? '0' : formatNumber(max * t / 4, max < 1 ? 3 : 1)}</text></g>)}
      {data.map((d, i) => { const barWidth = Math.max(d.value / max * plotWidth, d.value > 0 ? 3 : 0); return <g key={d.id} transform={`translate(0,${34 + i * 105})`}>
        <text x="0" y="16" fill={theme.muted} fontSize="13">{d.user ? t(currentLabel) : d.detailLabel || t("Mix électrique le moins carboné")}</text>
        <text x="0" y="42" fill={d.user ? theme.accent : d.best ? theme.best : theme.ink} fontWeight="600">{d.label.length > 36 ? `${d.label.slice(0, 34)}…` : d.label}<title>{d.label}</title></text>
        <text x="0" y="66" fill={theme.muted} fontSize="13">{d.secondaryLabel?.split(' · ')[1]}</text>
        <rect x={left} y="7" width={barWidth} height="48" fill={d.user ? theme.accent : d.best ? `url(#${id}-best)` : theme.alternative} />
        <text x={left + barWidth + 12} y="38" fill={d.best ? theme.best : theme.ink} fontWeight="600">{d.valueLabel}</text>
      </g>; })}
      <text x={left + plotWidth / 2} y={bottom + 53} textAnchor="middle" fill={theme.muted}>{t("Émissions (kg CO₂eq) · énergie consommée identique")}</text>
    </svg>
  </div>;
}
