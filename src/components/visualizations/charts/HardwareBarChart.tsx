import { useId } from 'react';
import type { BarDatum } from '../types';
import { chartTheme as theme } from '../chartTheme';
export function HardwareBarChart({ data }: { data: BarDatum[] }) {
  const id = useId();
  const max = Math.max(...data.map(d => d.value), 1e-12);
  const width = theme.width - theme.margins.left - theme.margins.right;
  const height = theme.margins.top + data.length * theme.barHeight;
  return <svg className="chart" viewBox={`0 0 ${theme.width} ${height}`} role="img" aria-labelledby={`${id}-title ${id}-desc`} style={{fontFamily:theme.font,fontSize:theme.fontSize}}>
    <title id={`${id}-title`}>Comparaison des émissions brutes</title><desc id={`${id}-desc`}>{data.map(d => `${d.label}${d.user ? ', votre choix' : ''} : ${d.valueLabel}`).join('; ')}</desc>
    {data.map((d,i) => <g key={d.id} transform={`translate(0,${theme.margins.top+i*theme.barHeight})`}><text x={theme.margins.left-12} y={15} textAnchor="end" fill={theme.ink}>{d.label.length > 26 ? `${d.label.slice(0,24)}…` : d.label}<title>{d.label}</title></text><rect x={theme.margins.left} y={0} width={Math.max(d.value/max*width,d.value > 0 ? 1 : 0)} height={23} fill={d.user ? theme.accent : theme.alternative} /><text x={theme.margins.left+width+8} y={15} fill={theme.ink}>{d.valueLabel}</text>{d.user && <text x={theme.margins.left-12} y={29} textAnchor="end" fill={theme.accent} fontSize={10}>Votre choix</text>}</g>)}
  </svg>;
}
