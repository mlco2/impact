import { LatexBlock } from './LatexBlock';
import { SOURCES } from '../../data/sources';
export function PublicationSection() {
  return <section id="publish" className="publication-section" aria-labelledby="publication-heading">
    <details><summary id="publication-heading">Publier cette estimation</summary>
      <LatexBlock />
      <p className="field-hint">Le texte reprend les valeurs, les sources et la version du dernier scénario valide.</p>
      <a className="text-link" href={SOURCES.paper} target="_blank" rel="noreferrer">Article et référence bibliographique ↗</a>
    </details>
  </section>;
}
