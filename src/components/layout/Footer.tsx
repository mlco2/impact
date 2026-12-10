import { useLanguage } from '../../i18n/LanguageContext';
import { SOURCES } from '../../data/sources';
export function Footer() {
  const { t } = useLanguage(); return <footer className="site-footer"><p><strong>ML CO₂ Impact</strong></p><div><a href={SOURCES.repository} target="_blank" rel="noreferrer">{t("Code & données ↗")}</a><a href="#contact">Contact</a><a href={SOURCES.paper} target="_blank" rel="noreferrer">{t("Article scientifique ↗")}</a></div><small>{t("Les estimations ne sont pas conservées après la session.")}</small></footer>; }
