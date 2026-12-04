import type { Calculation } from '../../domain/emissions';
import { SOURCES } from '../../data/sources';
export function OffsetDisclaimer({ result }: { result: Calculation }) {
  if (!result.region || result.offsetPercent === null) return null;
  return <p className="offset-note">Compensation déclarée par le fournisseur : {result.offsetPercent} %. Cette compensation comptable ne réduit pas les émissions physiques. <a href={result.region.offset_source!} target="_blank" rel="noreferrer">Source du taux</a> · <a href={SOURCES.greenpeace} target="_blank" rel="noreferrer">Comprendre ses limites — Greenpeace France ↗</a></p>;
}
