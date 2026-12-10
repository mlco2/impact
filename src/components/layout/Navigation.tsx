import { useLanguage } from '../../i18n/LanguageContext';
import { useState } from 'react';
const links = [['compute','Calculer'],['methodology','Méthodologie'],['act','Agir'],['about','À propos']] as const;
export function Navigation({ route }: { route: string }) {
  const { t, language, setLanguage } = useLanguage();
  const [open, setOpen] = useState(false);
  return <header className="site-header">
    <a className="wordmark" href="#compute" onClick={() => setOpen(false)} aria-label={t("ML CO₂ Impact, calculateur")}>ML CO₂ Impact</a>
    <button className="menu-toggle" type="button" aria-expanded={open} aria-controls="main-navigation" onClick={() => setOpen(!open)}>Menu <span aria-hidden="true">{open ? '−' : '+'}</span></button>
    <nav id="main-navigation" aria-label={t("Navigation principale")} className={open ? 'navigation is-open' : 'navigation'}>
      {links.map(([id,label]) => <a key={id} href={`#${id}`} aria-current={route === id ? 'page' : undefined} onClick={() => setOpen(false)}>{t(label)}</a>)}
    </nav>
    <div className="language-switch" role="group" aria-label={language === 'fr' ? 'Langue du site' : 'Site language'}>
      <button type="button" lang="fr" aria-label="Français" aria-pressed={language === 'fr'} onClick={() => setLanguage('fr')}>🇫🇷</button>
      <span aria-hidden="true">/</span>
      <button type="button" lang="en" aria-label="English" aria-pressed={language === 'en'} onClick={() => setLanguage('en')}>🇬🇧</button>
    </div>
  </header>;
}
