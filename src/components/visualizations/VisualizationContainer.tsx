import { useLanguage } from '../../i18n/LanguageContext';
import { useId, useState, type ReactNode } from 'react';
import type { ChartTable } from './types';
export function VisualizationContainer({ title, summary, unit, table, children }: { title: string; summary?: string; unit: string; table: ChartTable; children: ReactNode }) {
  const { t } = useLanguage();
  const id = useId();
  const [showTable, setShowTable] = useState(false);
  return <figure className="visualization" aria-labelledby={id}>
    <figcaption id={id}><strong>{title}</strong><span>{unit}</span></figcaption>
    {summary && <p className="field-hint">{summary}</p>}
    {table.rows.length ? <><button type="button" className="text-button" onClick={() => setShowTable(!showTable)} aria-expanded={showTable} aria-controls={`${id}-data`}>{showTable ? t("Afficher le graphique") : t("Afficher les données en tableau")}</button>
      <div id={`${id}-data`}>{showTable ? <div className="table-scroll" tabIndex={0} role="region" aria-label={(t("Données : ") + (title) + "")}><table><caption className="sr-only">{title}</caption><thead><tr>{table.columns.map(c => <th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{table.rows.map((row,i) => <tr key={i}>{row.map((cell,j) => j === 0 ? <th scope="row" key={j}>{cell}</th> : <td key={j}>{cell}</td>)}</tr>)}</tbody></table></div> : children}</div></> : <p role="status">{t("Les données sont insuffisantes pour cette représentation.")}</p>}
  </figure>;
}
