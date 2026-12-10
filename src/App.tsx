import { useLanguage } from './i18n/LanguageContext';
import { Component, useEffect, useState, type ReactNode } from 'react';
import { CalculatorContext, useCalculatorState } from './hooks/useCalculatorState';
import { Navigation } from './components/layout/Navigation';
import { Footer } from './components/layout/Footer';
import { ComputePage } from './pages/ComputePage';
import { MethodologyPage } from './pages/MethodologyPage';
import { ActPage } from './pages/ActPage';
import { AboutPage } from './pages/AboutPage';
function currentRoute() {
  const raw = window.location.hash.replace(/^#\/?/,'').split('/')[0];
  const aliases: Record<string,string> = { home:'compute', 'page-top':'compute', publish:'compute', learn:'methodology', co2eq:'methodology', authors:'about', contact:'about' };
  return aliases[raw] || raw || 'compute';
}
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? <ErrorFallback /> : this.props.children; }
}
function ErrorFallback() {
  const { t } = useLanguage();
  return <main className="fatal-error"><h1>{t('Le site n’a pas pu afficher cette page.')}</h1><p>{t('Rechargez pour reprendre votre estimation.')}</p><button type="button" className="button primary" onClick={() => window.location.reload()}>{t('Recharger')}</button></main>;
}
export default function App() {
  const { t } = useLanguage();
  const calculator = useCalculatorState();
  const [route,setRoute] = useState(currentRoute);
  useEffect(() => {
    function change() {
      setRoute(currentRoute());
      requestAnimationFrame(() => {
        const raw = window.location.hash.slice(1);
        const section = raw === 'publish' || raw === 'contact' ? document.getElementById(raw) : null;
        if (section) {
          if (raw === 'publish') { const details = section.querySelector('details'); if (details) details.open = true; }
          section.scrollIntoView({ block:'start', behavior:'instant' });
        } else window.scrollTo({top:0,behavior:'instant'});
      });
    }
    window.addEventListener('hashchange',change);
    return () => window.removeEventListener('hashchange',change);
  },[]);
  useEffect(() => { document.title = 'ML CO₂'; },[]);
  const pages: Record<string,ReactNode> = { compute:<ComputePage/>, methodology:<MethodologyPage/>, act:<ActPage/>, about:<AboutPage/> };
  return <CalculatorContext.Provider value={calculator}><a className="skip-link" href="#main-content" onClick={e => { e.preventDefault(); document.getElementById('main-content')?.focus(); }}>{t("Aller au contenu")}</a><div className="site-shell"><Navigation route={route}/><main id="main-content" tabIndex={-1}>{pages[route] || <div className="editorial-page"><h1>{t("Cette page n’existe pas.")}</h1><a className="button primary" href="#compute">{t("Ouvrir le calculateur")}</a></div>}</main><Footer/></div></CalculatorContext.Provider>;
}
