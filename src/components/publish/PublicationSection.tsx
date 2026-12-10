import { useLanguage } from '../../i18n/LanguageContext';
import { LatexBlock } from './LatexBlock';
import { SOURCES } from '../../data/sources';
export function PublicationSection() {
  const { t } = useLanguage();
  return <section id="publish" className="publication-section" aria-labelledby="publication-heading">
    <details><summary id="publication-heading">{t("Publier cette estimation")}</summary>
      <LatexBlock />
      <p className="field-hint">{t("Le texte reprend les valeurs, les sources et la version du dernier scénario valide.")}</p>
      <a className="text-link" href={SOURCES.paper} target="_blank" rel="noreferrer">{t("Article et référence bibliographique ↗")}</a>
    </details>
  </section>;
}
