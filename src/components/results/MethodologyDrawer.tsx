import type { Calculation } from '../../domain/emissions';
import { formatNumber } from '../../domain/emissions';
import { sourceUrl } from '../../data/sources';
export function MethodologyDrawer({ result: c }: { result: Calculation }) {
  const source = sourceUrl(c.hardware.source);
  const intensitySource = c.region && sourceUrl(c.region.source);
  return <details className="methodology"><summary>Méthode, sources et limites <span aria-hidden="true">+</span></summary><div>
    <p className="formula">E = {c.hardware.tdp_watts} W × {c.hours} h ÷ 1 000 = {formatNumber(c.energy)} kWh<br />C = {formatNumber(c.energy)} kWh × {c.intensity} kg CO₂eq/kWh = {formatNumber(c.gross)} kg CO₂eq</p>
    <p>Les calculs conservent leur précision. Seul l'affichage est arrondi. Méthode : <code>{c.methodVersion}</code>.</p>
    <p>Puissance : {source ? <a href={source} target="_blank" rel="noreferrer">source du matériel ↗</a> : c.hardware.source || 'source non renseignée'} ; date : {c.hardware.source_date || 'non renseignée'}.</p>
    <p>Intensité : {c.region ? intensitySource ? <a href={intensitySource} target="_blank" rel="noreferrer">source de la région ↗</a> : c.region.source || 'source non renseignée' : 'valeur personnalisée par l’utilisateur'}. {c.region && `Date : ${c.region.source_date || 'non renseignée'}.`}</p>
    <p>Le {c.hardware.power_kind === 'tdp' ? 'TDP est une puissance de référence, pas une consommation mesurée' : 'catalogue rapporte une consommation moyenne pour ce TPU'}. Le PUE, les autres composants, le réseau, le stockage, la fabrication et la fin de vie sont exclus.</p>
    {c.region && c.offsetPercent === null && <p>Le taux de compensation cloud n'est pas documenté par une source dédiée dans ce catalogue. Il est traité comme inconnu.</p>}
    <p className="metadata">Catalogue <code>{c.dataVersion}</code> · publication : {c.publishedOn}. Données historiques, sans garantie de correspondance à la date et à l'heure de votre calcul.</p>
  </div></details>;
}
