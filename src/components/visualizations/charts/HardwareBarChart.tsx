import { useLanguage } from '../../../i18n/LanguageContext';
import { useId } from 'react';
import type { BarDatum } from '../types';
import { chartTheme as theme } from '../chartTheme';
import { formatNumber as numberFormatter } from '../../../domain/emissions';

export function HardwareBarChart({ data, unit = 'kg CO₂eq' }: { data: BarDatum[]; unit?: string }) {
  const { t, locale } = useLanguage();
  const formatNumber = (value: number, digits = 2) => numberFormatter(value, digits, locale);
  const id = useId().replace(/:/g, '');
  const width = 1000, left = 250, plotWidth = 500, top = 38, rowHeight = 43;
  const max = Math.max(...data.map(d => d.value), 1e-12);
  const axisMax = max * 1.12;
  const x = (value: number) => left + value / axisMax * plotWidth;
  const bottom = top + data.length * rowHeight;
  const user = data.find(d => d.user);
  return <div className="chart-scroll" tabIndex={0} role="region" aria-label={t("Graphique des équipements, défilement horizontal sur petit écran")}>
    <svg className="chart hardware-chart" viewBox={`0 0 ${width} ${bottom + 64}`} role="img" aria-labelledby={`${id}-title ${id}-desc`} style={{ fontFamily: theme.font, fontSize: 14 }}>
      <title id={`${id}-title`}>{t("Émissions de CO₂ et durée par équipement")}</title><desc id={`${id}-desc`}>{data.map(d => `${d.label}${d.user ? t(", votre choix") : d.best ? t(", le moins émetteur") : ''} : ${d.valueLabel}, ${d.detailLabel || ''}`).join('; ')}</desc>
      <defs><pattern id={`${id}-best`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(40)"><rect width="7" height="7" fill={theme.best} /><rect width="2" height="7" fill="white" opacity=".5" /></pattern></defs>
      {[0, 1, 2, 3, 4].map(t => { const value = axisMax * t / 4; return <g key={t}><line x1={x(value)} x2={x(value)} y1={top - 8} y2={bottom} stroke={theme.grid} /><text x={x(value)} y={bottom + 21} textAnchor="middle" fill={theme.muted}>{value === 0 ? '0' : formatNumber(value, axisMax < 1 ? 3 : 1)}</text></g>; })}
      {user && <><line x1={x(user.value)} x2={x(user.value)} y1={top - 12} y2={bottom} stroke={theme.accent} strokeWidth="2" strokeDasharray="3 4" /><text x={x(user.value)} y="17" textAnchor="middle" fill={theme.accent} fontWeight="600">{t("Votre choix")}</text></>}
      {data.map((d, i) => <g key={d.id} transform={`translate(0,${top + i * rowHeight})`}>
        <text x={left - 12} y="19" textAnchor="end" fill={d.user ? theme.accent : theme.ink} fontWeight={d.user ? 600 : 400}>{d.label.length > 31 ? `${d.label.slice(0, 29)}…` : d.label}<title>{d.label}</title></text>
        <rect x={left} width={Math.max(x(d.value) - left, d.value > 0 ? 2 : 0)} height="27" fill={d.user ? theme.accent : d.best ? `url(#${id}-best)` : theme.alternative} />
        <text x={x(d.value) + 9} y="19" fill={d.best ? theme.best : theme.ink} fontWeight={d.best ? 600 : 400}>{d.valueLabel}{d.detailLabel ? ` · ${d.detailLabel}` : ''}</text>
      </g>)}
      <text x={left + plotWidth / 2} y={bottom + 51} textAnchor="middle" fill={theme.muted}>{t("Émissions (")}{unit})</text>
    </svg>
  </div>;
}
