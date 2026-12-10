import { useLanguage } from '../../../i18n/LanguageContext';
import { useId } from 'react';
import type { ScatterDatum } from '../types';
import { chartTheme as theme } from '../chartTheme';
export function ParetoScatterChart({ data, xLabel, yLabel }: { data: ScatterDatum[]; xLabel: string; yLabel: string }) {
  const { t, locale } = useLanguage();
  const id = useId();
  const maxX = Math.max(...data.map(d => d.x),1e-12), maxY = Math.max(...data.map(d => d.y),1e-12);
  const left = 68, top = 24, width = theme.width-110, height = 260;
  return <><svg className="chart" viewBox={`0 0 ${theme.width} 350`} role="img" aria-labelledby={`${id}-title ${id}-desc`} style={{fontFamily:theme.font,fontSize:theme.fontSize}}>
    <title id={`${id}-title`}>{t("Durée estimée et émissions")}</title><desc id={`${id}-desc`}>{data.map(d => `${d.label} : ${d.xLabel}, ${d.yLabel}${d.pareto ? t(", choix non dominé") : ''}`).join('; ')}</desc>
    {[0,.25,.5,.75,1].map(t => <g key={t}><line x1={left} x2={left+width} y1={top+height*(1-t)} y2={top+height*(1-t)} stroke={theme.grid} strokeWidth={theme.strokeWidth} /><text x={left-8} y={top+height*(1-t)+4} textAnchor="end" fill={theme.muted}>{(maxY*t).toLocaleString(locale,{maximumSignificantDigits:3})}</text><text x={left+width*t} y={top+height+20} textAnchor="middle" fill={theme.muted}>{(maxX*t).toLocaleString(locale,{maximumSignificantDigits:3})}</text></g>)}
    <text x={left+width/2} y={340} textAnchor="middle" fill={theme.ink}>{xLabel}</text><text transform="translate(15,155) rotate(-90)" textAnchor="middle" fill={theme.ink}>{yLabel}</text>
    {data.map(d => { const x=left+d.x/maxX*width,y=top+height-d.y/maxY*height; return <g key={d.id}><title>{d.label} · {d.xLabel} · {d.yLabel}{d.user ? t(" · Votre choix") : ''}</title>{d.user ? <rect x={x-6} y={y-6} width={12} height={12} fill={theme.accent} stroke={theme.paper} strokeWidth={theme.strokeWidth}/> : <circle cx={x} cy={y} r={d.pareto ? 6 : 4} fill={d.pareto ? theme.paper : theme.alternative} stroke={d.pareto ? theme.accent : theme.ink} strokeWidth={theme.strokeWidth}/>}</g>; })}
  </svg><p className="field-hint">{t("■ Votre choix · ○ Choix non dominé · ● Autre matériel. Les valeurs détaillées sont disponibles dans le tableau.")}</p></>;
}
